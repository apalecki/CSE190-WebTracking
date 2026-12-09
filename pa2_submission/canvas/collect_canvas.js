import { hash, canon, FONTS } from "./helpers.js";

function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
}

function readPixels(canvas, ctx) {
    try {
        const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let h1 = 0x811c9dc5, h2 = 0x01000193;
        for (let i = 0; i < d.length; i++) {
            h1 = Math.imul(h1 ^ d[i], 0x01000193) >>> 0;
            h2 = Math.imul(h2 ^ d[i] ^ (i & 0xff), 0x5bd1e995) >>> 0;
        }
        return `px:${canvas.width}x${canvas.height}:${h1.toString(16)}:${h2.toString(16)}`;
    } catch {}
    try { return "url:" + canvas.toDataURL("image/png"); } catch {}
    return "";
}

function textCanvasFingerprint() {
    const canvas = makeCanvas(600, 220);
    const ctx = canvas.getContext("2d");

    const pangram = "Cwm fjordbank glyphs vext quiz, \u{1F603}\u{1F44D}\u{1F3FD} ";
    const extra = "éßΩЖאع中文あก ☃♥ 1.0ffi";

    const fonts = [
        "18pt Arial",
        "italic 16px 'Times New Roman', serif",
        "bold 15px 'Courier New', monospace",
        "14px sans-serif",
        "13px serif",
        "12px monospace",
        "16px system-ui",
        "16px 'NoSuchFontCSE190'",
    ];

    ctx.textBaseline = "top";
    let y = 2;
    fonts.forEach((font, i) => {
        ctx.font = font;
        ctx.fillStyle = i % 2 ? "#069" : "rgba(102, 204, 0, 0.7)";
        ctx.fillText(pangram + extra, 2, y);
        y += 24;
    });

    try {
    ctx.font = "bold 26px Georgia, serif";
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "center";
    ctx.strokeStyle = "#f60";
    ctx.lineWidth = 1;
    ctx.strokeText("Pixel Perfect \u{1F600}", 300, 215);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(255, 0, 128, 0.5)";
    ctx.fillText("\u{1F308} canvas", 598, 200);
    } catch {}

    let metrics = "";
    try {
        ctx.font = "16px sans-serif";
        const m = ctx.measureText(pangram + extra);
        metrics = [m.width, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent,
                   m.actualBoundingBoxLeft, m.actualBoundingBoxRight,
                   m.fontBoundingBoxAscent, m.fontBoundingBoxDescent].join(",");
    } catch {}

    const fp = readPixels(canvas, ctx) + "|" + metrics;
    return hash(fp);
}

function detectInstalledFonts() {
    const canvas = makeCanvas(10, 10);
    const ctx = canvas.getContext("2d");
    const testString = "mmmmmmmmmmlliWW@#&%0OQgjyéß";
    const size = "72px";
    const bases = ["monospace", "sans-serif", "serif"];

    const measure = family => {
        ctx.font = `${size} ${family}`;
        const m = ctx.measureText(testString);
        return [
            m.width,
            m.actualBoundingBoxAscent,
            m.actualBoundingBoxDescent,
            m.fontBoundingBoxAscent,
            m.fontBoundingBoxDescent,
        ].map(v => (typeof v === "number" ? v : 0)).join(",");
    };

    const baseline = {};
    for (const b of bases) baseline[b] = measure(b);

    const inferredFonts = [];
    for (const font of FONTS) {
        const quoted = `"${font.replace(/"/g, '\\"')}"`;
        const installed = bases.some(b => measure(`${quoted}, ${b}`) !== baseline[b]);
        if (installed) inferredFonts.push(font);
    }
    return inferredFonts;
}

function graphicalCanvasFingerprint() {
    const canvas = makeCanvas(300, 150);
    const ctx = canvas.getContext("2d");

    try {
        const lg = ctx.createLinearGradient(0, 0, 300, 150);
        lg.addColorStop(0, "#ff0080");
        lg.addColorStop(0.33, "rgba(0, 200, 255, 0.6)");
        lg.addColorStop(0.66, "#80ff00");
        lg.addColorStop(1, "rgba(30, 30, 120, 0.9)");
        ctx.fillStyle = lg;
        ctx.fillRect(0, 0, 300, 150);
    } catch {}

    try {
        const rg = ctx.createRadialGradient(80, 70, 5, 90, 75, 60);
        rg.addColorStop(0, "rgba(255,255,255,0.95)");
        rg.addColorStop(1, "rgba(255,120,0,0.3)");
        ctx.shadowBlur = 12;
        ctx.shadowOffsetX = 3;
        ctx.shadowOffsetY = 4;
        ctx.shadowColor = "rgba(0,0,0,0.6)";
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(90, 75, 55, 0, Math.PI * 2, true);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
    } catch {}

    try {
        const modes = ["multiply", "screen", "overlay", "difference", "exclusion", "hue", "color-dodge"];
        const colors = ["#f2f", "#2ff", "#ff2", "#f22", "#22f"];
        modes.forEach((mode, i) => {
            ctx.globalCompositeOperation = mode;
            ctx.fillStyle = colors[i % colors.length];
            ctx.beginPath();
            ctx.arc(170 + (i % 4) * 25, 45 + Math.floor(i / 4) * 45, 30, 0, Math.PI * 2, true);
            ctx.closePath();
            ctx.fill();
        });
        ctx.globalCompositeOperation = "source-over";
    } catch {}

    try {
        ctx.lineWidth = 3.7;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(20, 60, 200, 0.75)";
        ctx.beginPath();
        ctx.moveTo(10, 140);
        ctx.bezierCurveTo(60, 10, 140, 190, 290, 20);
        ctx.quadraticCurveTo(250, 140, 150, 110);
        ctx.stroke();
    } catch {}

    try {
        ctx.save();
        ctx.translate(230.3, 110.7);
        ctx.rotate(0.37);
        ctx.scale(1.13, 0.71);
        ctx.setLineDash([5, 3, 1.5]);
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = "#0a5";
        ctx.beginPath();
        if (ctx.ellipse) ctx.ellipse(0, 0, 40, 25, 0.2, 0, Math.PI * 1.7);
        else ctx.arc(0, 0, 30, 0, Math.PI * 1.7);
        ctx.stroke();
        ctx.restore();
        ctx.setLineDash([]);
    } catch {}

    try {
        ctx.fillStyle = "rgba(255, 220, 0, 0.55)";
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
            const a = (k * 4 * Math.PI) / 5 - Math.PI / 2;
            const x = 45 + 30 * Math.cos(a), yy = 115 + 30 * Math.sin(a);
            k === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
        }
        ctx.closePath();
        ctx.fill("evenodd");
    } catch {}

    try {
        ctx.imageSmoothingEnabled = true;
        if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
        ctx.drawImage(canvas, 0, 0, 20, 20, 255, 105, 43, 43);
    } catch {}

    try {
        if ("filter" in ctx) {
            ctx.filter = "blur(1.5px) hue-rotate(77deg)";
            ctx.fillStyle = "#c3f";
            ctx.fillRect(130, 120, 40, 22);
            ctx.filter = "none";
        }
    } catch {}

    let geometry = "";
    try {
        ctx.beginPath();
        ctx.rect(0, 0, 10, 10);
        ctx.rect(2, 2, 6, 6);
        geometry = String(ctx.isPointInPath(5, 5, "evenodd"));
    } catch {}

    const fp = readPixels(canvas, ctx) + "|" + geometry;
    return hash(fp);
}


export async function collect() {
    const out = {};
    try { out["part_one"]   = textCanvasFingerprint();      } catch { out["part_one"]   = null; }
    try { out["part_two"]   = detectInstalledFonts();       } catch { out["part_two"]   = null; }
    try { out["part_three"] = graphicalCanvasFingerprint(); } catch { out["part_three"] = null; }
    return out;
}
