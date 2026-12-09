(function () {
    "use strict";

    const RULE_FILES = ["rules/level1.json", "rules/level2.json", "rules/level3.json"];
    const SCRIPTLET_ELEMENT_ID = "__pa3_scriptlets__";
    const STYLE_ELEMENT_ID = "__pa3_cosmetic__";
    const HIDDEN_ATTR = "data-pa3-hidden";

    const hostname = (location.hostname || "").toLowerCase();

    function hostMatches(host) {
        host = String(host || "").toLowerCase().replace(/^\*?\./, "");
        if (!host || host === "*") return true;
        return hostname === host || hostname.endsWith("." + host);
    }

    function selectorsFor(map) {
        const out = [];
        for (const [host, list] of Object.entries(map || {})) {
            if (hostMatches(host) && Array.isArray(list)) out.push(...list);
        }
        return out;
    }


    function readRuleFilesSync() {
        const files = [];
        for (const path of RULE_FILES) {
            try {
                const xhr = new XMLHttpRequest();
                xhr.open("GET", chrome.runtime.getURL(path), false);
                xhr.send();
                if ((xhr.status === 200 || xhr.status === 0) && xhr.responseText) {
                    files.push(JSON.parse(xhr.responseText));
                }
            } catch (e) {
            }
        }
        return files;
    }

    function mergeFiles(files) {
        const cosmetic = {generic: [], byHost: {}, exceptionsByHost: {}};
        const scriptlets = [];
        for (const file of files) {
            const c = (file && file.cosmetic) || {};
            cosmetic.generic.push(...(c.generic || []));
            for (const key of ["byHost", "exceptionsByHost"]) {
                for (const [host, list] of Object.entries(c[key] || {})) {
                    const h = host.toLowerCase();
                    cosmetic[key][h] = (cosmetic[key][h] || []).concat(list || []);
                }
            }
            scriptlets.push(...((file && file.scriptlets) || []));
        }
        return {cosmetic, scriptlets};
    }


    function scriptletsForHost(scriptlets) {
        return (scriptlets || []).filter((s) => {
            if (!s || typeof s.name !== "string") return false;
            const hosts = Array.isArray(s.hosts) ? s.hosts : [];
            return hosts.length === 0 || hosts.some(hostMatches);
        });
    }

    function publishScriptlets(scriptlets) {
        const root = document.documentElement;
        if (!root) return;
        const el = document.createElement("script");
        el.type = "application/json";
        el.id = SCRIPTLET_ELEMENT_ID;
        el.hidden = true;
        el.textContent = JSON.stringify(scriptlets);
        root.appendChild(el);
    }


    function isValidSelector(sel) {
        try {
            document.createDocumentFragment().querySelector(sel);
            return true;
        } catch (e) {
            return false;
        }
    }

    function computeSelectors(cosmetic) {
        const exceptions = new Set(selectorsFor(cosmetic.exceptionsByHost).map((s) => s.trim()));
        const selected = new Set();
        for (const sel of [...(cosmetic.generic || []), ...selectorsFor(cosmetic.byHost)]) {
            if (typeof sel !== "string") continue;
            const s = sel.trim();
            if (s && !exceptions.has(s) && isValidSelector(s)) selected.add(s);
        }
        return [...selected];
    }

    function startCosmetic(selectors) {
        if (selectors.length === 0) return;
        const combined = selectors.join(",");
        const css = selectors.map((s) => `${s} { display: none !important; }`).join("\n");

        function ensureStyle() {
            if (document.getElementById(STYLE_ELEMENT_ID)) return;
            const style = document.createElement("style");
            style.id = STYLE_ELEMENT_ID;
            style.textContent = css;
            (document.head || document.documentElement).appendChild(style);
        }

        function hide(el) {
            if (el.getAttribute(HIDDEN_ATTR) === "1" && el.style.getPropertyPriority("display") === "important") return;
            el.style.setProperty("display", "none", "important");
            el.setAttribute(HIDDEN_ATTR, "1");
        }

        function scan(node) {
            if (!node || node.nodeType !== Node.ELEMENT_NODE) return;
            if (node.matches(combined)) hide(node);
            node.querySelectorAll(combined).forEach(hide);
        }

        ensureStyle();
        if (document.documentElement) scan(document.documentElement);

        const observer = new MutationObserver((mutations) => {
            let styleRemoved = false;
            for (const m of mutations) {
                if (m.type === "childList") {
                    m.addedNodes.forEach(scan);
                    m.removedNodes.forEach((n) => {
                        if (n.id === STYLE_ELEMENT_ID) styleRemoved = true;
                    });
                } else if (m.type === "attributes" && m.target.nodeType === Node.ELEMENT_NODE) {
                    if (m.target.matches(combined)) hide(m.target);
                }
            }
            if (styleRemoved) ensureStyle();
        });
        observer.observe(document, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["class", "id", "style"],
        });

        document.addEventListener("DOMContentLoaded", () => {
            const style = document.getElementById(STYLE_ELEMENT_ID);
            if (style && document.head && style.parentNode !== document.head) {
                document.head.appendChild(style);
            }
            ensureStyle();
            scan(document.documentElement);
        }, {once: true});
    }

    function apply(cosmetic, scriptlets, includeScriptlets) {
        if (includeScriptlets) publishScriptlets(scriptletsForHost(scriptlets));
        startCosmetic(computeSelectors(cosmetic || {}));
    }

    const files = readRuleFilesSync();
    if (files.length > 0) {
        const merged = mergeFiles(files);
        apply(merged.cosmetic, merged.scriptlets, true);
    } else {
        publishScriptlets([]);
        chrome.storage.local.get(["cosmetic", "scriptlets"]).then((data) => {
            apply(data.cosmetic, data.scriptlets, false);
        }).catch(() => {});
    }
})();
