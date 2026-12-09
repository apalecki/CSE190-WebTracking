import { canon, fingerprint } from "./helpers.js";


function safe(fn) {
    try {
        const v = fn();
        return v === undefined ? null : v;
    } catch {
        return null;
    }
}

function navigatorFeatures() {
    const n = navigator;
    return {
        userAgent: safe(() => n.userAgent),
        appVersion: safe(() => n.appVersion),
        appName: safe(() => n.appName),
        appCodeName: safe(() => n.appCodeName),
        platform: safe(() => n.platform),
        product: safe(() => n.product),
        productSub: safe(() => n.productSub),
        vendor: safe(() => n.vendor),
        vendorSub: safe(() => n.vendorSub),
        oscpu: safe(() => n.oscpu),
        buildID: safe(() => n.buildID),
        cpuClass: safe(() => n.cpuClass),
        language: safe(() => n.language),
        languages: safe(() => Array.from(n.languages || [])),
        hardwareConcurrency: safe(() => n.hardwareConcurrency),
        deviceMemory: safe(() => n.deviceMemory),
        maxTouchPoints: safe(() => n.maxTouchPoints),
        cookieEnabled: safe(() => n.cookieEnabled),
        doNotTrack: safe(() => n.doNotTrack),
        msDoNotTrack: safe(() => n.msDoNotTrack),
        windowDoNotTrack: safe(() => window.doNotTrack),
        globalPrivacyControl: safe(() => n.globalPrivacyControl),
        pdfViewerEnabled: safe(() => n.pdfViewerEnabled),
        webdriver: safe(() => n.webdriver),
        javaEnabled: safe(() => (typeof n.javaEnabled === "function" ? n.javaEnabled() : null)),
        onLine: safe(() => n.onLine),
        plugins: safe(() =>
            Array.from(n.plugins || []).map(p => [
                p.name, p.filename, p.description,
                Array.from(p).map(m => [m.type, m.suffixes]),
            ])
        ),
        mimeTypes: safe(() =>
            Array.from(n.mimeTypes || []).map(m => [m.type, m.suffixes, m.description])
        ),
        uaData: safe(() =>
            n.userAgentData
                ? {
                      brands: n.userAgentData.brands.map(b => [b.brand, b.version]),
                      mobile: n.userAgentData.mobile,
                      platform: n.userAgentData.platform,
                  }
                : null
        ),
        connection: safe(() =>
            n.connection
                ? { type: n.connection.type, effectiveType: n.connection.effectiveType, saveData: n.connection.saveData }
                : null
        ),
        navigatorKeys: safe(() => {
            const keys = [];
            for (const k in n) keys.push(k);
            return keys.sort();
        }),
    };
}

function screenFeatures() {
    const s = window.screen;
    return {
        width: safe(() => s.width),
        height: safe(() => s.height),
        availWidth: safe(() => s.availWidth),
        availHeight: safe(() => s.availHeight),
        availLeft: safe(() => s.availLeft),
        availTop: safe(() => s.availTop),
        colorDepth: safe(() => s.colorDepth),
        pixelDepth: safe(() => s.pixelDepth),
        orientationType: safe(() => s.orientation && s.orientation.type),
        orientationAngle: safe(() => s.orientation && s.orientation.angle),
        isExtended: safe(() => s.isExtended),
        devicePixelRatio: safe(() => window.devicePixelRatio),
        innerWidth: safe(() => window.innerWidth),
        innerHeight: safe(() => window.innerHeight),
        outerWidth: safe(() => window.outerWidth),
        outerHeight: safe(() => window.outerHeight),
        visualViewport: safe(() =>
            window.visualViewport ? [window.visualViewport.width, window.visualViewport.height, window.visualViewport.scale] : null
        ),
    };
}

function intlFeatures() {
    return {
        timezone: safe(() => Intl.DateTimeFormat().resolvedOptions().timeZone),
        tzOffsetJan: safe(() => new Date(2020, 0, 1).getTimezoneOffset()),
        tzOffsetJul: safe(() => new Date(2020, 6, 1).getTimezoneOffset()),
        dateLocale: safe(() => Intl.DateTimeFormat().resolvedOptions().locale),
        calendar: safe(() => Intl.DateTimeFormat().resolvedOptions().calendar),
        numberingSystem: safe(() => Intl.DateTimeFormat().resolvedOptions().numberingSystem),
        hourCycle: safe(() => Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hourCycle),
        numberLocale: safe(() => Intl.NumberFormat().resolvedOptions().locale),
        formattedNumber: safe(() => (1234567.891).toLocaleString()),
        formattedDate: safe(() => new Date(Date.UTC(2020, 0, 2, 3, 4, 5)).toLocaleString()),
        collatorLocale: safe(() => Intl.Collator().resolvedOptions().locale),
        supportedValues: safe(() =>
            typeof Intl.supportedValuesOf === "function"
                ? ["calendar", "collation", "currency", "numberingSystem", "timeZone", "unit"].map(
                      k => Intl.supportedValuesOf(k).length
                  )
                : null
        ),
    };
}

function mediaFeatures() {
    const mq = q => safe(() => window.matchMedia(q).matches);
    const pick = (name, values) => {
        for (const v of values) if (mq(`(${name}: ${v})`)) return v;
        return null;
    };
    return {
        colorScheme: pick("prefers-color-scheme", ["dark", "light", "no-preference"]),
        reducedMotion: pick("prefers-reduced-motion", ["reduce", "no-preference"]),
        reducedTransparency: pick("prefers-reduced-transparency", ["reduce", "no-preference"]),
        contrast: pick("prefers-contrast", ["more", "less", "custom", "no-preference"]),
        forcedColors: pick("forced-colors", ["active", "none"]),
        invertedColors: pick("inverted-colors", ["inverted", "none"]),
        colorGamut: pick("color-gamut", ["rec2020", "p3", "srgb"]),
        dynamicRange: pick("dynamic-range", ["high", "standard"]),
        pointer: pick("pointer", ["fine", "coarse", "none"]),
        anyPointer: pick("any-pointer", ["fine", "coarse", "none"]),
        hover: pick("hover", ["hover", "none"]),
        anyHover: pick("any-hover", ["hover", "none"]),
        displayMode: pick("display-mode", ["fullscreen", "standalone", "minimal-ui", "browser"]),
        monochrome: mq("(monochrome)"),
        scripting: pick("scripting", ["enabled", "initial-only", "none"]),
    };
}

function webglFeatures() {
    return safe(() => {
        const canvas = document.createElement("canvas");
        const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
        if (!gl) return null;
        const dbg = gl.getExtension("WEBGL_debug_renderer_info");
        const params = [
            "MAX_TEXTURE_SIZE", "MAX_RENDERBUFFER_SIZE", "MAX_VIEWPORT_DIMS",
            "MAX_VERTEX_ATTRIBS", "MAX_VERTEX_UNIFORM_VECTORS", "MAX_FRAGMENT_UNIFORM_VECTORS",
            "MAX_VARYING_VECTORS", "MAX_COMBINED_TEXTURE_IMAGE_UNITS", "MAX_TEXTURE_IMAGE_UNITS",
            "MAX_VERTEX_TEXTURE_IMAGE_UNITS", "MAX_CUBE_MAP_TEXTURE_SIZE",
            "ALIASED_LINE_WIDTH_RANGE", "ALIASED_POINT_SIZE_RANGE",
            "RED_BITS", "GREEN_BITS", "BLUE_BITS", "ALPHA_BITS", "DEPTH_BITS", "STENCIL_BITS",
            "SHADING_LANGUAGE_VERSION", "VERSION", "VENDOR", "RENDERER",
        ];
        const out = {};
        for (const p of params) {
            out[p] = safe(() => {
                const v = gl.getParameter(gl[p]);
                return v && typeof v === "object" && "length" in v ? Array.from(v) : v;
            });
        }
        out.unmaskedVendor = dbg ? safe(() => gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL)) : null;
        out.unmaskedRenderer = dbg ? safe(() => gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : null;
        out.extensions = safe(() => (gl.getSupportedExtensions() || []).slice().sort());
        out.antialias = safe(() => gl.getContextAttributes().antialias);
        return out;
    });
}

function apiPresence() {
    const names = [
        "Bluetooth", "USB", "HID", "Serial", "XRSystem", "Gamepad", "PaymentRequest",
        "Notification", "PushManager", "ServiceWorker", "SharedWorker", "BroadcastChannel",
        "OffscreenCanvas", "WebGL2RenderingContext", "GPU", "AudioContext", "webkitAudioContext",
        "OfflineAudioContext", "RTCPeerConnection", "webkitRTCPeerConnection", "mozRTCPeerConnection",
        "SpeechSynthesis", "speechSynthesis", "webkitSpeechRecognition", "SpeechRecognition",
        "MediaRecorder", "MediaSource", "ManagedMediaSource", "WebTransport", "WebSocket",
        "indexedDB", "localStorage", "sessionStorage", "openDatabase", "caches", "crypto",
        "PerformanceObserver", "IntersectionObserver", "ResizeObserver", "ReportingObserver",
        "Atomics", "SharedArrayBuffer", "WebAssembly", "chrome", "safari", "InstallTrigger",
        "netscape", "opera", "brave", "showDirectoryPicker", "showOpenFilePicker", "EyeDropper",
        "CookieStore", "cookieStore", "documentPictureInPicture", "Sanitizer", "Scheduler",
        "scheduler", "TrustedTypePolicy", "trustedTypes", "Highlight", "NavigationHistoryEntry",
        "CSSLayerBlockRule", "ViewTransition", "CloseWatcher", "launchQueue", "BarcodeDetector",
        "FaceDetector", "PresentationRequest", "Credential", "PublicKeyCredential",
        "IdentityCredential", "DeviceMotionEvent", "DeviceOrientationEvent", "TouchEvent",
        "PointerEvent", "VirtualKeyboard", "WakeLock", "Keyboard", "Ink", "ContactsManager",
        "mozInnerScreenX", "onmozfullscreenchange", "webkitRequestFileSystem", "requestIdleCallback",
    ];
    const out = {};
    for (const name of names) out[name] = safe(() => name in window);
    out.navBluetooth = safe(() => "bluetooth" in navigator);
    out.navGpu = safe(() => "gpu" in navigator);
    out.navXr = safe(() => "xr" in navigator);
    out.navStorage = safe(() => "storage" in navigator);
    out.navMediaDevices = safe(() => "mediaDevices" in navigator);
    out.navClipboard = safe(() => "clipboard" in navigator);
    out.navShare = safe(() => "share" in navigator);
    out.navWakeLock = safe(() => "wakeLock" in navigator);
    out.navVibrate = safe(() => "vibrate" in navigator);
    out.navGetBattery = safe(() => "getBattery" in navigator);
    return out;
}

function engineFeatures() {
    return {
        errorMessage: safe(() => { try { null.x; } catch (e) { return e.message; } }),
        stackFormat: safe(() => {
            const s = new Error("x").stack || "";
            return s.split("\n")[0].replace(/\d+/g, "#");
        }),
        mathTan: safe(() => Math.tan(-1e300)),
        mathPow: safe(() => Math.pow(Math.PI, -100)),
        mathExpm1: safe(() => Math.expm1(1)),
        mathAcosh: safe(() => Math.acosh(1e300)),
        mathSinh: safe(() => Math.sinh(1)),
        funcToString: safe(() => Function.prototype.toString.call(Math.max).length),
        evalLength: safe(() => eval.toString().length),
        maxStackFrames: safe(() => Error.stackTraceLimit),
    };
}

function documentFeatures() {
    return {
        characterSet: safe(() => document.characterSet),
        compatMode: safe(() => document.compatMode),
        documentLang: safe(() => document.documentElement.lang),
        defaultFont: safe(() => getComputedStyle(document.documentElement).fontFamily),
        defaultFontSize: safe(() => getComputedStyle(document.documentElement).fontSize),
        scrollbarWidth: safe(() => {
            const d = document.createElement("div");
            d.style.cssText = "width:100px;height:100px;overflow:scroll;position:absolute;top:-9999px";
            document.body.appendChild(d);
            const w = d.offsetWidth - d.clientWidth;
            d.remove();
            return w;
        }),
        cssSupports: safe(() =>
            [
                "display: grid", "backdrop-filter: blur(1px)", "-webkit-backdrop-filter: blur(1px)",
                "text-wrap: balance", "container-type: inline-size", "anchor-name: --a",
                "field-sizing: content", "-moz-appearance: none", "zoom: 1", "color: oklch(0 0 0)",
                "selector(:has(a))", "font-palette: dark", "view-transition-name: a",
                "text-box-trim: trim-both", "interpolate-size: allow-keywords",
            ].map(s => CSS.supports(s.startsWith("selector") ? s : `(${s})`))
        ),
    };
}

export async function collect() {
    const out = {};
    try { out["userAgent"] = navigator.userAgent; } catch { out["userAgent"] = null; }
    try { out["navigator"] = navigatorFeatures(); } catch { out["navigator"] = null; }
    try { out["screen"] = screenFeatures(); } catch { out["screen"] = null; }
    try { out["intl"] = intlFeatures(); } catch { out["intl"] = null; }
    try { out["media"] = mediaFeatures(); } catch { out["media"] = null; }
    try { out["webgl"] = webglFeatures(); } catch { out["webgl"] = null; }
    try { out["apis"] = apiPresence(); } catch { out["apis"] = null; }
    try { out["engine"] = engineFeatures(); } catch { out["engine"] = null; }
    try { out["document"] = documentFeatures(); } catch { out["document"] = null; }
    return fingerprint(out);
}
