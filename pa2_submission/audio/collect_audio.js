const SAMPLE_RATE = 44100;
const LENGTH = 5000;
const SUM_FROM = 4500;
const DECIMALS = 6;

function getOfflineContextCtor() {
    return window.OfflineAudioContext || window.webkitOfflineAudioContext;
}

async function renderCompressed() {
    const Ctx = getOfflineContextCtor();
    const ctx = new Ctx(1, LENGTH, SAMPLE_RATE);

    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(10000, 0);

    const comp = ctx.createDynamicsCompressor();
    const set = (param, v) => { try { comp[param].setValueAtTime(v, 0); } catch {} };
    set("threshold", -50);
    set("knee", 40);
    set("ratio", 12);
    set("attack", 0);
    set("release", 0.25);

    osc.connect(comp);
    comp.connect(ctx.destination);
    osc.start(0);
    return await ctx.startRendering();
}

async function renderOnes() {
    const Ctx = getOfflineContextCtor();
    const ctx = new Ctx(1, LENGTH, SAMPLE_RATE);
    let src;
    if (typeof ctx.createConstantSource === "function") {
        src = ctx.createConstantSource();
        src.offset.setValueAtTime(1, 0);
    } else {
        const b = ctx.createBuffer(1, LENGTH, SAMPLE_RATE);
        b.getChannelData(0).fill(1);
        src = ctx.createBufferSource();
        src.buffer = b;
    }
    src.connect(ctx.destination);
    src.start(0);
    return await ctx.startRendering();
}

function sumAbs(samples) {
    let s = 0;
    for (let i = SUM_FROM; i < LENGTH; i++) s += Math.abs(samples[i]);
    return s;
}

function report(sum) {
    return Number(sum.toFixed(DECIMALS));
}

function readViaCopy(buffer) {
    const out = new Float32Array(buffer.length);
    buffer.copyFromChannel(out, 0);
    return out;
}
function readViaGet(buffer) {
    return Float32Array.from(buffer.getChannelData(0));
}

function arraysEqual(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false;
    return true;
}

async function tryExactRead() {
    for (const read of [readViaCopy, readViaGet]) {
        try {
            const a = read(await renderCompressed());
            const b = read(await renderCompressed());
            if (!arraysEqual(a, b)) continue;
            const ones = read(await renderOnes());
            let clean = true;
            for (let i = 0; i < ones.length; i++) if (ones[i] !== 1) { clean = false; break; }
            if (clean) return a;
        } catch {}
    }
    return null;
}

function estimate(observations, n) {
    const N = observations.length;
    const mid = new Float64Array(n);
    const sd = new Float64Array(n);
    for (let i = 0; i < n; i++) {
        let lo = Infinity, hi = -Infinity;
        for (let k = 0; k < N; k++) {
            const v = observations[k][i];
            if (v < lo) lo = v;
            if (v > hi) hi = v;
        }
        mid[i] = (lo + hi) / 2;
        sd[i] = (hi - lo) / (Math.SQRT2 * N);
    }
    return { mid, sd };
}

async function collectReads(render, rounds, readsPerRender) {
    const obs = [];
    for (let r = 0; r < rounds; r++) {
        const buf = await render();
        for (let k = 0; k < readsPerRender; k++) {
            obs.push(readViaGet(buf).slice(SUM_FROM, LENGTH));
            try { obs.push(readViaCopy(buf).slice(SUM_FROM, LENGTH)); } catch {}
        }
    }
    return obs;
}

function reportNoisy(sum, stdErr) {
    const q = Math.max(1e-6, Math.pow(10, Math.ceil(Math.log10(20 * stdErr))));
    const decimals = Math.max(0, Math.round(-Math.log10(q)));
    return Number((Math.round(sum / q) * q).toFixed(decimals));
}

async function denoisedSum(rounds, readsPerRender, useReference) {
    const n = LENGTH - SUM_FROM;
    const t = estimate(await collectReads(renderCompressed, rounds, readsPerRender), n);

    let sum = 0, variance = 0;
    if (!useReference) {
        for (let i = 0; i < n; i++) {
            sum += Math.abs(t.mid[i]);
            variance += t.sd[i] * t.sd[i];
        }
        return { sum, stdErr: Math.sqrt(variance) };
    }

    const r = estimate(await collectReads(renderOnes, rounds, readsPerRender), n);
    for (let i = 0; i < n; i++) {
        const ref = r.mid[i] !== 0 ? r.mid[i] : 1;
        const x = t.mid[i] / ref;
        sum += Math.abs(x);
        const rel = (t.sd[i] / (Math.abs(t.mid[i]) || 1)) ** 2 + (r.sd[i] / Math.abs(ref)) ** 2;
        variance += x * x * rel;
    }
    return { sum, stdErr: Math.sqrt(variance) };
}

async function audioSum(){
    const buffer = await renderCompressed();
    let samples;
    try { samples = readViaCopy(buffer); } catch { samples = buffer.getChannelData(0); }
    return report(sumAbs(samples));
}

async function audioSumWithSimpleFarbling() {
    const exact = await tryExactRead();
    if (exact) return report(sumAbs(exact));

    const { sum, stdErr } = await denoisedSum(60, 20, false);
    return reportNoisy(sum, stdErr);
}

async function audioSumWithComplexFarbling() {
    const exact = await tryExactRead();
    if (exact) return report(sumAbs(exact));

    const { sum, stdErr } = await denoisedSum(60, 20, true);
    return reportNoisy(sum, stdErr);
}


export async function collect() {
    const out = {};
    try { out["audio_sum"] = await audioSum(); } catch { out["audio_sum"] = null; }
    try { out["audio_sum_simple_farbled"] = await audioSumWithSimpleFarbling(); } catch { out["audio_sum_simple_farbled"] = null; }
    try { out["audio_sum_complex_farbled"] = await audioSumWithComplexFarbling(); } catch { out["audio_sum_complex_farbled"] = null; }
    return out;
}
