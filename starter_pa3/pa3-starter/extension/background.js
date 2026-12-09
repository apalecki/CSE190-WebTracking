const RULE_FILES = ["rules/level1.json", "rules/level2.json", "rules/level3.json"];

async function loadRuleFile(path) {
    const response = await fetch(chrome.runtime.getURL(path));
    if (!response.ok) throw new Error(`could not read ${path}: HTTP ${response.status}`);
    return response.json();
}

async function loadAllRules() {
    const results = await Promise.allSettled(RULE_FILES.map(loadRuleFile));
    const files = [];
    results.forEach((result, i) => {
        if (result.status === "fulfilled" && result.value) files.push(result.value);
        else console.error(`PA3: skipping ${RULE_FILES[i]}:`, result.reason);
    });
    return files;
}

function mergeNetworkRules(files) {
    const rules = [];
    const used = new Set();
    for (const file of files) {
        for (const rule of file.network || []) {
            if (rule && Number.isInteger(rule.id) && rule.id >= 1 && !used.has(rule.id)) {
                used.add(rule.id);
                rules.push(rule);
            } else if (rule) {
                rules.push({...rule, id: undefined});
            }
        }
    }
    let next = 1;
    for (const rule of rules) {
        if (rule.id !== undefined) continue;
        while (used.has(next)) next++;
        rule.id = next;
        used.add(next);
    }
    return rules;
}

function mergeCosmetic(files) {
    const merged = {generic: [], byHost: {}, exceptionsByHost: {}};
    const addAll = (target, list) => {
        for (const sel of list || []) {
            if (typeof sel === "string" && sel.trim() && !target.includes(sel)) target.push(sel);
        }
    };
    for (const file of files) {
        const cosmetic = file.cosmetic || {};
        addAll(merged.generic, cosmetic.generic);
        for (const key of ["byHost", "exceptionsByHost"]) {
            for (const [host, list] of Object.entries(cosmetic[key] || {})) {
                const h = host.toLowerCase();
                merged[key][h] = merged[key][h] || [];
                addAll(merged[key][h], list);
            }
        }
    }
    return merged;
}

function mergeScriptlets(files) {
    const scriptlets = [];
    for (const file of files) {
        for (const s of file.scriptlets || []) {
            if (s && typeof s.name === "string") scriptlets.push(s);
        }
    }
    return scriptlets;
}

async function installNetworkRules(rules) {
    const existing = await chrome.declarativeNetRequest.getDynamicRules();
    const removeRuleIds = existing.map((r) => r.id);
    try {
        await chrome.declarativeNetRequest.updateDynamicRules({removeRuleIds, addRules: rules});
        return rules.length;
    } catch (error) {
        console.warn("PA3: batch rule install failed, retrying rule by rule:", error);
    }
    await chrome.declarativeNetRequest.updateDynamicRules({removeRuleIds});
    let installed = 0;
    for (const rule of rules) {
        try {
            await chrome.declarativeNetRequest.updateDynamicRules({addRules: [rule]});
            installed++;
        } catch (error) {
            console.warn("PA3: rejected rule", rule.id, error);
        }
    }
    return installed;
}

async function install() {
    await chrome.storage.local.set({ready: false});
    const files = await loadAllRules();

    await chrome.storage.local.set({
        cosmetic: mergeCosmetic(files),
        scriptlets: mergeScriptlets(files),
    });

    const count = await installNetworkRules(mergeNetworkRules(files));
    console.log(`PA3: installed ${count} network rules`);

    await chrome.storage.local.set({ready: true});
}

let installing = null;
function runInstall() {
    if (!installing) {
        installing = install()
            .catch((error) => console.error("PA3: rule install failed:", error))
            .finally(() => { installing = null; });
    }
    return installing;
}

chrome.runtime.onInstalled.addListener(() => { runInstall(); });
chrome.runtime.onStartup.addListener(() => { runInstall(); });
