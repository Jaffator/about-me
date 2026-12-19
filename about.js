// O mně: kresba vedle textu. Pět obrázků, každý patří k jednomu odstavci; střídají se podle toho, který se právě čte.
(() => {
  const cv = document.querySelector(".me__pic canvas"); if (!cv) return;
  const BG = "#ededea", FG = "#0c0c0e", MUT = "#66666c", LINE = "rgba(12,12,14,.28)";
  const c = cv.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)");
  const L = (cs, en) => document.documentElement.lang === "en" ? en : cs;
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = x => 1 - (1 - cl(x)) ** 3, TAU = Math.PI * 2;
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  let t = 0, small = false;   // t = sekundy od začátku právě čteného odstavce; small = mobil (větší písmo, silnější čáry)
  const al = (a, f) => { if (a <= 0) return; c.save(); c.globalAlpha *= Math.min(1, a); f(); c.restore(); };
  const box = (x, y, w, h, f, s, r = 3) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = small ? 2.4 : 1.5; c.stroke(); } };
  const line = (P, s = LINE, w = 1.5, dash = []) => { c.beginPath(); P.forEach((q, i) => c[i ? "lineTo" : "moveTo"](...q)); c.strokeStyle = s; c.lineWidth = small ? w * 1.6 : w; c.setLineDash(dash); c.stroke(); c.setLineDash([]); };
  const dot = (x, y, r, f = FG) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = f; c.fill(); };
  const tx = (s, x, y, f = MUT, a = "left", size = 12, keep = 0) => { if (small && !keep) return; c.font = `500 ${small ? 21 : size}px "Geist Mono", monospace`; c.textAlign = a; c.textBaseline = "middle"; c.fillStyle = f; c.fillText(s, x, y); };

  // 1 · kód se píše, pak se po řádcích spustí
  const CODE = ["async function calibrate(station) {", "  const data = await station.measure()", "  const model = evaluate(data)", "", "  if (!model.withinTolerance) {", "    return retry(station)", "  }", "  return station.save(model)", "}"], TOT = CODE.join("").length, RUN = [0, 1, 2, 4, 7];
  function f1() {
    let left = Math.floor(t * 30); const fs = small ? 21 : 14, lh = small ? 41 : 35, x0 = small ? -10 : 56, y0 = small ? 34 : 56, cw = fs * .6, done = t - TOT / 30 - .8, at = done > 0 ? RUN[Math.floor(done / .75) % (RUN.length + 1)] : -1;
    let cur = [0, 0];
    CODE.forEach((l, n) => { const y = y0 + n * lh, shown = l.slice(0, Math.max(0, left)); if (left > 0 || !n) cur = [x0 + shown.length * cw, y]; left -= l.length;
      tx(String(n + 1), x0 - 22, y, MUT, "right");
      if (at === n) { const ind = l.search(/\S/); box(x0 + ind * cw - 7, y - lh * .39, (l.length - ind) * cw + 14, lh * .78, FG, null, 4); }
      let x = x0; shown.split(/(\b(?:async|function|const|await|if|return)\b)/).forEach(p => { tx(p, x, y, at === n ? BG : /^(async|function|const|await|if|return)$/.test(p) ? FG : MUT, "left", fs, 1); x += p.length * cw; }); });
    if (done < 0 && (left < 0 ? t * 2 % 1 < .5 : 1)) { c.fillStyle = FG; c.fillRect(cur[0] + 1, cur[1] - fs * .62, cw, fs * 1.2); }
  }
  // 2 · vzorky padají do histogramu, křivka se jim průběžně přizpůsobuje
  const NB = 21, SM = Array.from({ length: 250 }, (_, i) => cl(Math.round(10 + 3 * Math.sqrt(-2 * Math.log(hash(i + 1) * .998 + .001)) * Math.cos(TAU * hash(i + 900))), 0, NB - 1)), SK = [], cnt = Array(NB).fill(0); SM.forEach(b => SK.push(cnt[b]++));
  function f2() {
    const CY = 15, q = t % CY, x0 = 41, bw = 17.1, y0 = 362, h = 270 / Math.max(...cnt), out = b => b < 3 || b > 17; let n = 0;
    al(cl((CY - q) / .5), () => {
      SM.forEach((b, i) => { const a = (q - i * .035) / .55; if (a <= 0) return; if (a >= 1) n++; const y = y0 - (SK[i] + 1) * h, yy = 30 + (y - 30) * cl(a) ** 2; c.fillStyle = out(b) ? FG : "#a9a9a6"; c.globalAlpha = a < 1 ? .35 + .65 * cl(a) : 1; c.fillRect(x0 + b * bw + 1, yy, bw - 2.5, Math.max(1, h - 1.4)); c.globalAlpha = 1; });
      const m = SM.reduce((a, b) => a + b, 0) / SM.length, sd = Math.sqrt(SM.reduce((a, b) => a + (b - m) ** 2, 0) / SM.length), P = [];
      for (let u = -.5; u <= NB - .5; u += .25) P.push([x0 + (u + .5) * bw, y0 - 6 - n * h / (sd * 2.5066) * Math.exp(-((u - m) ** 2) / (2 * sd * sd))]); if (n > 12) line(P, FG, 2.2);
    });
    line([[34, y0 + 2], [406, y0 + 2]], MUT);
    [3, 18].forEach((b, i) => { const x = x0 + b * bw; line([[x, 62], [x, y0]], MUT, 1.2, [4, 5]); tx("limit", x + (i ? 6 : -6), 70, MUT, i ? "left" : "right"); });
  }
  // 3 · vektorový prostor: dotaz doletí mezi úryvky, najde pět nejbližších a předá je agentovi
  const CT = [[-.62, -.35, .4], [.6, -.45, .35], [.1, .55, .5], [-.45, .4, -.55], [.55, .2, -.55]], g = i => (hash(i) + hash(i + 50) + hash(i + 99) - 1.5) * .62;
  const PT = Array.from({ length: 170 }, (_, i) => CT[i % 5].map((v, k) => v + g(i * 3 + k * 1000)));
  const QS = CT.map((m, n) => { const q = m.map((v, k) => v + g(7000 + n * 10 + k) * .4); return { q, near: PT.map((p, i) => [Math.hypot(...p.map((v, k) => v - q[k])), i]).sort((a, b) => a[0] - b[0]).slice(0, 5).map(e => e[1]) }; });
  function f3() {
    const a = .5 + t * .16, proj = ([x, y, z]) => { const X = x * Math.cos(a) + z * Math.sin(a), Z = z * Math.cos(a) - x * Math.sin(a), Y = y * .94 - Z * .3, k = 1 / (1 - Z * .2); return [220 + X * 106 * k, 180 + Y * 84 * k, Z]; };
    const q = t % 5, { q: Q, near } = QS[Math.floor(t / 5) % 5], hit = k => ease((q - 1.1 - k * .16) / .35) * cl((5 - q) / .4);
    const V = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => [x, y, z]))); V.forEach((v, i) => V.forEach((w, j) => { if (j > i && v.filter((e, k) => e !== w[k]).length === 1) { const A = proj(v), B = proj(w); line([A.slice(0, 2), B.slice(0, 2)], "rgba(12,12,14,.16)", 1); } }));
    PT.map((p, i) => [proj(p), i]).sort((A, B) => A[0][2] - B[0][2]).forEach(([[x, y, z], i]) => al(ease((t - hash(i) * .6) / .5), () => dot(x, y, (small ? 4 : 2.6) + z * .8, `rgba(12,12,14,${(.3 + z * .16).toFixed(2)})`)));
    const e = proj(Q), k = ease((q - .2) / .8), x = -10 + (e[0] + 10) * k, y = 60 + (e[1] - 60) * k;
    near.forEach((i, n) => { const P = proj(PT[i]), h = hit(n); if (h > 0) { line([[x, y], [x + (P[0] - x) * h, y + (P[1] - y) * h]], FG, 1.6); al(h, () => dot(P[0], P[1], small ? 8 : 5.5)); } });
    al(cl((q - .2) / .2) * cl((5 - q) / .4), () => { dot(x, y, small ? 10 : 7, FG); dot(x, y, small ? 5 : 3.5, BG); if (q > 1 && q < 1.9) { c.beginPath(); c.arc(x, y, 8 + (q - 1) * 70, 0, TAU); c.strokeStyle = `rgba(12,12,14,${1 - (q - 1) / .9})`; c.lineWidth = 2; c.stroke(); } if (!small) { box(x - 64, y - 11, 48, 22, BG); tx(L("dotaz", "query"), x - 20, y, FG, "right"); }; });
    for (let n = 0; n < 5; n++) { box(30 + n * 25, 342, 19, 24, "rgba(12,12,14,.1)"); al(hit(n), () => { box(30 + n * 25, 342, 19, 24, FG); [349, 354, 359].forEach((yy, l) => line([[34 + n * 25, yy], [34 + n * 25 + (l < 2 ? 11 : 6), yy]], BG, 1.4)); }); }
    const s = ease((q - 2.1) / .4) * cl((5 - q) / .4); line([[158, 354], [196, 354]]); line([[284, 354], [322, 354]]);
    line([[158, 354], [158 + 38 * s, 354]], FG, 2); box(196, 335, 88, 38, s > .95 ? FG : BG, s > .95 ? FG : MUT); tx("AGENT", 240, 354.5, s > .95 ? BG : FG, "center", 13, 1);
    const o = ease((q - 2.7) / .4) * cl((5 - q) / .4); line([[284, 354], [284 + 38 * o, 354]], FG, 2);
    [345, 354, 363].forEach((yy, l) => { const w = [80, 80, 48][l], z = ease((q - 3 - l * .3) / .4) * cl((5 - q) / .4); box(332, yy - 2.5, w, 5, "rgba(12,12,14,.14)", null, 2); if (z) box(332, yy - 2.5, w * z, 5, FG, null, 2); });
  }
  // 4 · automatizace: různorodá data vstupují, pipeline je srovná a rozešle dál
  function f4() {
    const Y = [92, 200, 308], IN = ["CSV", "API", L("MĚŘENÍ", "SENSOR")], OUT = ["DB", "AGENT", "UI"], bz = (x0, y0, x1, y1, u) => { const v = 1 - u, m = (x0 + x1) / 2, a = v * v * v, b = 3 * v * v * u, d = 3 * v * u * u, e = u * u * u; return [a * x0 + b * m + d * m + e * x1, a * y0 + b * y0 + d * y1 + e * y1]; };
    const path = (...k) => Array.from({ length: 25 }, (_, i) => bz(...k, i / 24)), p = k => ease((t - k) / .5);
    Y.forEach((y, i) => { const L = [114, y, 172, 200 + (i - 1) * 22], R = [268, 200 + (i - 1) * 22, 326, y]; al(p(.2), () => { line(path(...L)); line(path(...R)); });
      for (let n = 0; n < 3; n++) { const s = t * .3 + n / 3 + i * .21, id = Math.floor(s) * 9 + n * 31 + i * 7, u = s % 1;
        if (t > .8) { const [x, yy] = bz(...L, u), k = (small ? 1.5 : 1) * (5 + hash(id) * 5); al(Math.min(u, 1 - u) * 9, () => { c.save(); c.translate(x, yy); c.rotate(hash(id + 3) * 3 + t * (hash(id + 5) - .5) * 2); c.fillStyle = "#8a8a90"; const w = k * (1 + hash(id + 8)); hash(id + 2) < .35 ? dot(0, 0, k * .7, "#8a8a90") : c.fillRect(-w / 2, -k / 2, w, k); c.restore(); }); }
        if (t > 1.6) { const [x, yy] = bz(...R, u), k = small ? 14 : 9; al(Math.min(u, 1 - u) * 9, () => { c.fillStyle = FG; c.fillRect(x - k / 2, yy - k / 2, k, k); }); } } });
    IN.forEach((s, i) => al(p(i * .08), () => { box(26, Y[i] - 23, 88, 46, BG, MUT); tx(s, 70, Y[i] + .5, FG, "center", 13, 1); }));
    OUT.forEach((s, i) => al(p(.5 + i * .08), () => { box(326, Y[i] - 23, 88, 46, BG, FG); tx(s, 370, Y[i] + .5, FG, "center", 13, 1); }));
    al(p(.25), () => { box(172, 148, 96, 104, BG, FG); const st = Math.floor(t * 1.2) % 4; for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const w = 13, on = r <= st, j = on ? 0 : 1, id = r * 4 + k; c.save(); c.translate(190 + k * 20 + j * (hash(id) - .5) * 9, 170 + r * 20 + j * (hash(id + 30) - .5) * 9); c.rotate(j * (hash(id + 60) - .5) * 1.6); c.fillStyle = on ? FG : "#a3a3a8"; c.fillRect(-w / 2, -w / 2, w, w); c.restore(); } });
    L(["načíst", "vyčistit", "ověřit", "odeslat"], ["load", "clean", "check", "send"]).forEach((s, i) => tx(s, 220, 276 + i * 19, Math.floor(t * 1.2) % 4 === i ? FG : MUT, "center"));
  }
  // 5 · git historie: větve se rozbíhají, učí se a vrací zpátky
  const LOG = [[0, ["nový nápad", "new idea"]], [1, ["zkusit to", "try it out"]], [2, ["naučit se", "learn"]], [1, ["ověřit", "verify"]], [0, ["sloučit", "merge"], 1], [2, ["sdílet know-how", "share know-how"]], [0, ["posunout dál", "move forward"]], [0, ["sloučit", "merge"], 1]], ED = [[0, 4], [4, 6], [6, 7], [7, 8], [0, 1], [1, 3], [3, 4], [0, 2], [2, 5], [5, 7]];
  function f5() {
    const H = 7.4 + t * .55, yb = 352, s = 39, X = l => 60 + l * 46, Yr = r => yb - (H - r) * s, lane = r => LOG[((r % 8) + 8) % 8][0];
    c.save(); c.beginPath(); c.rect(0, 0, 440, yb); c.clip();
    for (let b = Math.floor((H - 10) / 8) - 1; b <= H / 8; b++) ED.forEach(([f, g]) => { const r0 = b * 8 + f, r1 = b * 8 + g; if (r1 < 0 || Yr(r1) < 0 || r0 > H) return; const x0 = X(lane(r0)), x1 = X(lane(r1)), y0 = Yr(r0), y1 = Yr(r1), k = Math.max(lane(r0), lane(r1));
      c.beginPath(); c.moveTo(x0, y0); if (x0 === x1) c.lineTo(x1, y1); else if (x1 > x0) { c.bezierCurveTo(x0, y0 + s * .6, x1, y0 + s * .4, x1, y0 + s); c.lineTo(x1, y1); } else { c.lineTo(x0, y1 - s); c.bezierCurveTo(x0, y1 - s * .4, x1, y1 - s * .6, x1, y1); }
      c.strokeStyle = ["#0c0c0e", "#0c0c0e", "#9a9aa0"][k]; c.lineWidth = small ? 4 : 2.5; c.stroke(); });
    c.restore();
    for (let r = Math.max(0, Math.ceil(H - 9)); r <= H; r++) { const [l, m, mg] = LOG[r % 8], y = Yr(r), a = ease((H - r) / .35), x = X(l), R = (small ? 10 : 7) * a;
      dot(x, y, R + (small ? 4 : 3), BG); dot(x, y, R, mg || l === 1 ? FG : l ? "#9a9aa0" : FG); if (mg) dot(x, y, R * .45, BG);
      al(a, () => tx(L(...m), 196, y, r + 1 > H ? FG : MUT, "left", 14, 1)); }
    const G = c.createLinearGradient(0, 22, 0, 90); G.addColorStop(0, "#000"); G.addColorStop(1, "rgba(0,0,0,0)"); c.save(); c.globalCompositeOperation = "destination-out"; c.fillStyle = G; c.fillRect(0, 0, 440, 90); c.restore();
  }
  // [kresba, popisek česky, anglicky, okamžik pro stojící obrázek při omezeném pohybu]
  const FIG = [[f1, "Vývoj softwaru", "Software development", 8.2], [f2, "Vyhodnocení dat", "Data evaluation", 12], [f3, "RAG: hledání podle významu", "RAG: search by meaning", 14],
    [f4, "Automatizace dat", "Data automation", 6], [f5, "Učit se a sdílet", "Learning and sharing", 6]];

  let k = -1, last = 0, key = "", raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.1, Math.max(0, now - last) / 1000); last = now;
    const b = cv.getBoundingClientRect(), mid = innerHeight * (innerWidth <= 760 ? .55 : .5); let n = 0;
    document.querySelectorAll(".me__txt article").forEach((e, i) => { if (e.getBoundingClientRect().top < mid) n = i; });
    n = Math.min(n, FIG.length - 1); if (n !== k) { k = n; t = 0; }
    const D = Math.min(2, devicePixelRatio || 1), w = Math.round(b.width * D), h = Math.round(b.height * D); if (!w || !h) return;
    if (still.matches) { const id = [k, w, h, L("cs", "en")].join(); if (id === key) return; key = id; t = FIG[k][3]; } else { key = ""; t += dt; }
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    small = h / D < 300; const S = small ? h / 400 : Math.min(w, h) / 440;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, w, h); c.setTransform(S, 0, 0, S, (w - 440 * S) / 2, 0);
    FIG[k][0](); tx(L(FIG[k][1], FIG[k][2]), 30, 412, MUT);
  }
  // mimo obrazovku se nic nepočítá
  new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(frame); } }).observe(cv);
  document.fonts?.ready.then(() => { key = ""; });
})();
