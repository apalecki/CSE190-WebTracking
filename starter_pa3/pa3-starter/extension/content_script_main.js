(function () {
    "use strict";

    const SCRIPTLET_ELEMENT_ID = "__pa3_scriptlets__";

    function readScriptlets() {
        const el = document.getElementById(SCRIPTLET_ELEMENT_ID);
        if (!el) return [];
        const text = el.textContent;
        el.remove();
        try {
            const parsed = JSON.parse(text);
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return [];
        }
    }


    function noopFunc() {}
    function noopTrue() { return true; }
    function noopFalse() { return false; }

    function parseConstant(raw) {
        switch (String(raw)) {
            case "true": return {ok: true, value: true};
            case "false": return {ok: true, value: false};
            case "null": return {ok: true, value: null};
            case "undefined": return {ok: true, value: undefined};
            case "0": return {ok: true, value: 0};
            case "1": return {ok: true, value: 1};
            case "emptyStr": case "''": case "\"\"": return {ok: true, value: ""};
            case "noopFunc": return {ok: true, value: noopFunc};
            case "noopTrue": case "trueFunc": return {ok: true, value: noopTrue};
            case "noopFalse": case "falseFunc": return {ok: true, value: noopFalse};
            case "emptyArr": case "[]": return {ok: true, value: []};
            case "emptyObj": case "{}": return {ok: true, value: {}};
        }
        if (/^\d{1,5}$/.test(String(raw))) return {ok: true, value: Number(raw)};
        return {ok: false};
    }


    function isObjectLike(v) {
        return v !== null && (typeof v === "object" || typeof v === "function");
    }

    function trapChain(owner, chain, defineLeaf) {
        const dot = chain.indexOf(".");
        if (dot === -1) {
            defineLeaf(owner, chain);
            return;
        }
        const prop = chain.slice(0, dot);
        const rest = chain.slice(dot + 1);

        let current;
        try { current = owner[prop]; } catch (e) { return; }
        if (isObjectLike(current)) {
            trapChain(current, rest, defineLeaf);
        }

        const desc = Object.getOwnPropertyDescriptor(owner, prop);
        if (desc && desc.configurable === false) return;
        const origGet = desc && desc.get;
        const origSet = desc && desc.set;
        let value = current;
        try {
            Object.defineProperty(owner, prop, {
                configurable: true,
                enumerable: desc ? desc.enumerable : true,
                get() {
                    return origGet ? origGet.call(this) : value;
                },
                set(v) {
                    if (origSet) origSet.call(this, v);
                    value = v;
                    if (isObjectLike(v)) trapChain(v, rest, defineLeaf);
                },
            });
        } catch (e) {
        }
    }


    function setConstant(path, rawValue) {
        if (typeof path !== "string" || !path) return;
        const parsed = parseConstant(rawValue);
        if (!parsed.ok) return;
        const constant = parsed.value;

        trapChain(window, path, (owner, prop) => {
            const desc = Object.getOwnPropertyDescriptor(owner, prop);
            if (desc && desc.configurable === false) {
                if (desc.writable) {
                    try { owner[prop] = constant; } catch (e) {}
                }
                return;
            }
            try {
                Object.defineProperty(owner, prop, {
                    configurable: false,
                    enumerable: desc ? desc.enumerable : true,
                    get() { return constant; },
                    set() {},
                });
            } catch (e) {}
        });
    }


    const ABORT_MARKER = "pa3-" + Math.random().toString(36).slice(2);
    let abortHandlerInstalled = false;

    function installAbortErrorHandler() {
        if (abortHandlerInstalled) return;
        abortHandlerInstalled = true;
        window.addEventListener("error", (event) => {
            const msg = String((event && event.message) || "");
            if (msg.includes(ABORT_MARKER)) event.preventDefault();
        }, true);
    }

    function abortOnPropertyRead(path) {
        if (typeof path !== "string" || !path) return;
        installAbortErrorHandler();
        trapChain(window, path, (owner, prop) => {
            const desc = Object.getOwnPropertyDescriptor(owner, prop);
            if (desc && desc.configurable === false) return;
            try {
                Object.defineProperty(owner, prop, {
                    configurable: false,
                    get() { throw new ReferenceError(ABORT_MARKER); },
                    set() {},
                });
            } catch (e) {}
        });
    }


    for (const s of readScriptlets()) {
        const args = Array.isArray(s.args) ? s.args : [];
        try {
            if (s.name === "set-constant") setConstant(args[0], args[1]);
            else if (s.name === "abort-on-property-read") abortOnPropertyRead(args[0]);
        } catch (e) {
        }
    }
})();
