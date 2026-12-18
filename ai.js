// Karty „Multi-agent AI v produkci“ pod projektem BikeCheck (#bikecheck-ai). Styly: ai.css.
// Obsah se skládá z dat níže, texty jsou vždy ve dvojici L(česky, anglicky); při přepnutí jazyka se sekce postaví znovu.
(() => {
  const root = document.querySelector("#bikecheck-ai");
  if (!root) return;

  const reduceMq = matchMedia("(prefers-reduced-motion: reduce)");
  const deckMq = matchMedia("(min-width: 1100px) and (min-height: 660px)");
  const narrowMq = matchMedia("(max-width: 1099px)");
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

  // ── obsah karet ─────────────────────────────────────────────────────────────
  const cards = (L, num) => {
    // RAG pipeline: čísla z disku a databáze 18. 12. 2026
    const PIPE = [
      ["PDF", L("4,5&nbsp;GB", "4.5&nbsp;GB"), L("Servisní manuály výrobců. Katalogy náhradních dílů do indexu nejdou.", "Manufacturers' service manuals. Spare parts catalogs are left out of the index."),
        L(["1&nbsp;148 souborů", "36&nbsp;923 stran", "10 značek"], ["1,148 files", "36,923 pages", "10 brands"])],
      ["Docling", L("58&nbsp;MB <span>textu</span>", "58&nbsp;MB <span>of text</span>"), L("PDF převedené na Markdown i&nbsp;s&nbsp;tabulkami. Značky stran zůstávají kvůli citacím.", "PDFs converted to Markdown, tables included. Page markers stay in for citations."),
        ["TableFormer FAST", L("OCR vypnuté", "OCR off"), "accelerator AUTO"]],
      ["Metadata", L("1&nbsp;148&nbsp;JSON", "1,148&nbsp;JSON"), L("LLM vytáhne značku, modely, typ dílu a&nbsp;rozsah ročníků.", "An LLM extracts the brand, models, part type and model year range."),
        ["gpt-6-luna", L("Zod schéma", "Zod schema"), L("8 souběžně", "8 in parallel")]],
      ["Chunking", L("31&nbsp;006", "31,006"), L("Dělení podle nadpisů. Každý chunk nese v&nbsp;hlavičce modely, ročníky a&nbsp;sekci.", "Split by headings. Each chunk carries the models, years and section in its header."),
        L(["1&nbsp;500 znaků", "překryv 200", "strana od–do"], ["1,500 characters", "overlap 200", "page from–to"])],
      ["Embedding", L("1&nbsp;536&nbsp;dim", "1,536&nbsp;dim"), L("Vektor pro každý chunk. Nezměněné manuály se přeskočí podle hashe.", "A vector for every chunk. Unchanged manuals are skipped by hash."),
        ["embedding-3-small", L("dávky po 128", "batches of 128"), "SHA-256"]],
      ["Postgres", "758&nbsp;MB", L("Vektory i&nbsp;fulltext v&nbsp;jedné tabulce. Do produkce jde hotový dump.", "Vectors and full text in a single table. A finished dump ships to production."),
        ["pgvector, HNSW", "tsvector, GIN", "cosine"]],
    ];

    // vývoj vyhledávání: pořadí správného úryvku u 12 otázek v pěti verzích (0 = nenalezen do 10. místa)
    const VERS = L(
      [["Text z&nbsp;PDF", "chunk 1&nbsp;000 znaků"], ["Markdown", "Docling, chunk 1&nbsp;500"], ["Hlavička", "model, ročník, sekce v&nbsp;chunku"], ["Filtr ročníku", "hledá jen správný rok"], ["Tabulky", "bez výplňových mezer"]],
      [["PDF text", "1,000-character chunks"], ["Markdown", "Docling, 1,500 chunks"], ["Header", "model, year, section in chunk"], ["Year filter", "searches the right year only"], ["Tables", "padding spaces removed"]],
    );
    const RANKS = [
      [L("Odskok při 106 psi, 2019", "Rebound at 106 psi, 2019"), 0, 0, 0, 6, 1],
      [L("Tlak pro 60 kg, 2019", "Pressure for 60 kg, 2019"), 0, 0, 9, 2, 2],
      [L("Komprese Grip X, 2026", "Grip X compression, 2026"), 0, 1, 1, 1, 1],
      [L("Max. tlak 36 FLOAT, 2016", "Max pressure 36 FLOAT, 2016"), 5, 0, 7, 3, 1],
      [L("Uchycení brzdy, 2027", "Brake mount, 2027"), 3, 9, 1, 1, 1],
      [L("HSC a LSC pro GRIP2, 2019", "HSC and LSC for GRIP2, 2019"), 0, 0, 0, 0, 0],
      ["LSC 36 Performance, 2018", 5, 2, 3, 1, 1],
      [L("Uchycení brzdy, 2016", "Brake mount, 2016"), 1, 3, 3, 2, 1],
      [L("Moment pinch boltu, 2027", "Pinch bolt torque, 2027"), 2, 3, 1, 1, 1],
      [L("Sag na 36mm vidlici", "Sag on a 36 mm fork"), 2, 1, 1, 1, 1],
      [L("Komprese Grip X, 2027", "Grip X compression, 2027"), 6, 2, 1, 1, 1],
      [L("Kliky LSC, 2016", "LSC clicks, 2016"), 10, 2, 1, 1, 2],
    ];
    const HIT = VERS.map((_, v) => RANKS.filter((r) => r[v + 1] && r[v + 1] <= 6).length / RANKS.length);
    const MRR = VERS.map((_, v) => RANKS.reduce((a, r) => a + (r[v + 1] ? 1 / r[v + 1] : 0), 0) / RANKS.length);
    const X = (i) => 10 + i * 20, pts = (d) => d.map((y, i) => `${X(i)},${100 - y * 100}`).join(" ");
    const dots = ([c, d]) => d.map((y, i) => {
      const at = `style="left: ${X(i)}%; bottom: ${y * 100}%"`, edge = i === 0 ? "start" : i === d.length - 1 ? "end" : "";
      return `<b class="lc__d ${c}" ${at}></b>${edge && `<span class="lc__v ${edge} ${c}" ${at}>${num(y, 2)}</span>`}`;
    }).join("");
    const chart = `<figure class="lc" aria-label="${L("Vývoj hit@6 a MRR ve verzích RAG; všechny hodnoty jsou v tabulce vedle", "hit@6 and MRR across RAG versions; all values are in the table next to it")}">
        <div class="lc__key"><span class="k-h">hit@6</span><span class="k-m">MRR</span></div>
        <div class="lc__plot">${[1, 0.5, 0].map((y) => `<i class="lc__g" style="bottom: ${y * 100}%"><em>${num(y)}</em></i>`).join("")}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline class="m" points="${pts(MRR)}"/><polyline class="h" points="${pts(HIT)}"/></svg>
          ${[["m", MRR], ["h", HIT]].map(dots).join("")}
          ${VERS.map(([n], i) => `<button class="lc__x" type="button" style="left: ${X(i) - 10}%" aria-label="${n.replace(/&nbsp;/g, " ")}: hit@6 ${num(HIT[i], 2)}, MRR ${num(MRR[i], 2)}"><span><strong>${num(HIT[i], 2)}</strong> hit@6<br><strong>${num(MRR[i], 2)}</strong> MRR</span></button>`).join("")}
        </div>
        <ol class="lc__l">${VERS.map(([n, d]) => `<li><b>${n}</b>${d}</li>`).join("")}</ol></figure>`;
    const cell = (r) => `<td class="${r === 1 ? "r1" : r && r <= 3 ? "r2" : r && r <= 6 ? "r3" : "r0"}">${r || "–"}</td>`;
    const matrix = `<div class="rk" tabindex="0" role="region" aria-label="${L("Pořadí správného úryvku podle otázky a verze", "Rank of the correct passage by question and version")}"><table>
        <thead><tr><th scope="col">${L("Pořadí správného úryvku", "Rank of the correct passage")}</th>${VERS.map(([n]) => `<th scope="col">${n}</th>`).join("")}</tr></thead>
        <tbody>${RANKS.map(([q, ...r]) => `<tr><th scope="row">${q}</th>${r.map(cell).join("")}</tr>`).join("")}</tbody>
        <tfoot>${[["hit@6", HIT], ["MRR", MRR]].map(([n, d]) => `<tr><th scope="row">${n}</th>${d.map((y) => `<td>${num(y, 2)}</td>`).join("")}</tr>`).join("")}</tfoot></table></div>`;

    // výběr modelu: jednotlivé běhy (1 = prošel)
    const CASES = L(
      ["vidlice 170&nbsp;mm", "šířka pláště", "lehčí kola", "kazeta XG-1275", "vidlice Author", "Lyrik 170&nbsp;mm"],
      ["170&nbsp;mm fork", "tire width", "lighter wheels", "XG-1275 cassette", "Author fork", "Lyrik 170&nbsp;mm"],
    );
    const MODELS = [
      ["gpt-6.1-terra", L("výchozí agent", "original agent"), "111 111 111 010 111 111", "$1 / $5"],
      ["gpt-6-luna", L("stejný commit", "same commit"), "111 111 110 111 111 111", L("$0,10 / $0,50", "$0.10 / $0.50")],
      ["gpt-6-luna", L("po úpravách agenta", "after agent changes"), "111 111 111 111 111 111", L("$0,10 / $0,50", "$0.10 / $0.50")],
    ];
    const runs = (x) => {
      const ok = [...x].filter((y) => y === "1").length;
      return `<td><span class="runs" role="img" aria-label="${L(`${ok} ze 3 běhů`, `${ok} of 3 runs`)}">${[...x].map((y) => `<i class="${y === "1" ? "ok" : "no"}"></i>`).join("")}</span></td>`;
    };
    const model = ([m, note, r, price], i) => `<tr class="${i === MODELS.length - 1 ? "is-best" : ""}"><th scope="row">${m}<small>${note}</small></th>${r.split(" ").map(runs).join("")}<td><b>${r.replace(/[^1]/g, "").length}</b> ${L("z", "of")}&nbsp;18</td><td>${price}</td></tr>`;

    // [záložka, nadpis, obsah]
    return [
      ["LangGraph", "Agentic workflow in LangGraph", `
        <div class="sc" role="group" aria-label="${L("Přehrávání dvou dotazů grafem agentů", "Playback of two questions through the agent graph")}">
          <div class="sc__top"><div class="sc__tabs" role="group" aria-label="${L("Ukázkový dotaz", "Sample question")}"><button type="button">${L("Olej ve vidlici", "Fork oil")}</button><button type="button">${L("Upgrade tlumiče", "Shock upgrade")}</button></div>
            <span class="sc__clock">${L("čas běhu", "run time")} <b>${num(0, 1)} s</b></span><button class="sc__play" type="button"></button></div>
          <div class="sc__wrap">
            <div class="sc__stage"><svg class="sc__edges" aria-hidden="true"></svg><button class="sc__ask" type="button" hidden>${L("Prohledat bazary", "Search listings")}</button><div class="sc__tip" hidden></div></div>
          </div>
          <div class="sc__out"><ol class="sc__trace"></ol><div class="sc__answer"></div></div>
        </div>`],
      ["RAG pipeline", L("RAG pipeline nad 1&nbsp;148 PDF manuály", "RAG pipeline over 1,148 PDF manuals"), `
        <ol class="pl">${PIPE.map(([n, v, d, p]) => `<li><h5>${n}</h5><strong>${v}</strong><p>${d}</p><ul>${p.map((x) => `<li>${x}</li>`).join("")}</ul></li>`).join("")}</ol>
        <div class="rq" role="group" aria-label="${L("Vyhledávání při dotazu", "Retrieval at query time")}">
          <p class="rq__h">${L("Při dotazu", "At query time")}</p>
          <div class="rq__c"><b>${L("Dotaz agenta", "Agent query")}</b><code>36 FIT4 2021 damper side … oil volume</code></div>
          <div class="rq__c"><b>${L("Filtr", "Filter")}</b><code>${L("Fox, ročník 2021", "Fox, year 2021")}</code></div>
          <div class="rq__c rq__c--two"><span><b>pgvector</b><code>cosine, top 20</code></span><span><b>tsvector</b><code>ts_rank, top 20</code></span></div>
          <div class="rq__c"><b>RRF</b><code>Σ 1 / (60 + ${L("pořadí", "rank")})</code></div>
          <div class="rq__c rq__c--out"><b>Top 6 → agent</b><code>hit@6 ${num(0.85, 2)} · MRR ${num(0.69, 2)}</code></div>
        </div>`],
      [L("Evaluace", "Evaluation"), L("Evaluace vyhledávání", "Retrieval evaluation"), `
        <div class="im">${chart}${matrix}</div>
        <dl class="fx">
          <div><dt>${L("Větší sada, 47&nbsp;otázek", "Larger set, 47&nbsp;questions")}</dt><dd>hit@6 <b>${num(0.96, 2)}</b>, MRR <b>${num(0.82, 2)}</b></dd></div>
          <div><dt>${L("Správné odpovědi s&nbsp;filtrem ročníku", "Correct answers with the year filter")}</dt><dd>40 → <b>43</b> ${L("ze", "of")} 47</dd></div>
          <div><dt>${L("Produkce, 33&nbsp;otázek, více značek", "Production, 33&nbsp;questions, several brands")}</dt><dd>hit@6 <b>${num(0.85, 2)}</b>, MRR <b>${num(0.69, 2)}</b></dd></div>
          <div><dt>${L("Správné odpovědi v&nbsp;produkci", "Correct answers in production")}</dt><dd><b>33</b> ${L("z", "of")}&nbsp;39</dd></div>
        </dl>`],
      [L("Výběr modelu", "Model choice"), L("Výběr modelu podle evalu", "Choosing a model by evals"), `
        <p class="t__in">${L("Agent compatibility, 6&nbsp;případů po 3&nbsp;bězích, webové hledání přehrávané z&nbsp;nahrávek. Menší model vyšel lépe za desetinu ceny.", "The compatibility agent, 6&nbsp;cases with 3&nbsp;runs each, web search replayed from recordings. The smaller model did better at a tenth of the price.")}</p>
        <div class="mx2" tabindex="0" role="region" aria-label="${L("Výsledky modelů po případech", "Model results by case")}"><table>
          <thead><tr><th scope="col">Model</th>${CASES.map((c) => `<th scope="col">${c}</th>`).join("")}<th scope="col">${L("Prošlo", "Passed")}</th><th scope="col">${L("1M tokenů<br>vstup / výstup", "1M tokens<br>input / output")}</th></tr></thead>
          <tbody>${MODELS.map(model).join("")}</tbody></table></div>
        <dl class="mx2__why">
          <div><dt>${L("Proč terra dvakrát selhala", "Why terra failed twice")}</dt><dd>${L("U&nbsp;kazety SRAM XG-1275 neověřila standard ořechu (freehub), na kterém kompatibilita stojí.", "For the SRAM XG-1275 cassette it didn't verify the freehub standard, which compatibility depends on.")}</dd></div>
          <div><dt>${L("Proč luna jednou selhala", "Why luna failed once")}</dt><dd>${L("U&nbsp;lehčích kol navrhla jediný díl, eval chce aspoň dva. Po úpravách agenta prošla všude.", "For the lighter wheels it suggested a single part, while the eval wants at least two. After the agent changes it passed everywhere.")}</dd></div>
        </dl>`],
    ];
  };

  // ── balíček karet ───────────────────────────────────────────────────────────
  // deck: stránka stojí a karty se vyměňují; stack: karty se překrývají při běžném scrollu; flat: omezený pohyb, karty pod sebou
  const deckOf = (signal) => {
    const $$ = (s) => [...root.querySelectorAll(s)], tiles = $$(".t"), btns = $$(".aix__nav button"), steps = $$(".pl > li"), N = tiles.length;
    const MOVE = 1, HOLD = [0.8, 1.8, 1.1, 0.8];   // délka výměny a jak dlouho která karta stojí; u RAG se přitom plní linka pipeline
    const START = HOLD.map((_, i) => HOLD.slice(0, i).reduce((x, y) => x + y + MOVE, 0)), LEN = START[N - 1] + HOLD[N - 1];
    const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);
    let mode = "", pos = null, cur = 0, step = -1, last = 0, live = false;

    const setMode = () => {
      const m = reduceMq.matches ? "flat" : deckMq.matches ? "deck" : "stack";
      if (mode === m) return;
      mode = root.dataset.mode = m; pos = null;
      tiles.forEach((t) => {
        t.inert = false; t.style.transform = ""; t.style.setProperty("--shade", 0);
        t.classList.remove("is-under"); t.classList.toggle("is-in", m === "flat");
      });
    };
    // vysoká karta (mobil) se nejdřív dočte a teprve pak ji překryje další
    // drop: o kolik musí čekající karta klesnout, aby i se stínem zmizela pod okrajem vysokého okna
    const track = root.querySelector(".aix__track");
    let drop = 0;
    const fit = () => {
      drop = innerHeight - track.offsetTop + 80;
      tiles.forEach((t) => t.style.setProperty("--top", Math.min(84, innerHeight - t.offsetHeight - 16) + "px"));
    };

    const deck = (dt) => {
      const r = root.getBoundingClientRect(), goal = clamp(-r.top / (r.height - innerHeight)) * LEN;
      pos = pos === null ? goal : pos + (goal - pos) * (1 - Math.exp(-dt / 95));   // dojezd: kolečko myši necuká
      if (Math.abs(goal - pos) < 0.0005) pos = goal;
      const k = START.findLastIndex((x) => pos >= x), p = k + (k < N - 1 ? ease(clamp((pos - START[k] - HOLD[k]) / MOVE)) : 0);
      const s = Math.min(steps.length - 1, Math.floor(clamp((pos - START[1]) / HOLD[1]) * steps.length));
      if (s !== step) { step = s; steps.forEach((x, j) => x.classList.toggle("is-done", j <= s)); }
      tiles.forEach((t, i) => {
        const q = p - i, up = clamp(-q), back = clamp(q, 0, 3);
        t.style.transform = q < 0
          ? `translate3d(0, calc(${up.toFixed(5)} * max(108%, ${drop}px)), 0) rotateX(${(-up * 9).toFixed(3)}deg) scale(${(1 - up * 0.03).toFixed(4)})`
          : `translate3d(0, ${(-back * 9).toFixed(2)}px, 0) scale(${(1 - back * 0.035).toFixed(4)})`;
        t.style.setProperty("--shade", clamp(back * 0.4, 0, 0.75).toFixed(3));
        t.classList.toggle("is-under", q >= 0.995);   // zcela zakrytou kartu nevykreslovat
        if (q > -0.42) t.classList.add("is-in");
        const off = Math.round(p) !== i; if (t.inert !== off) t.inert = off;
      });
      btns.forEach((b, i) => { const x = START[i] - (i ? MOVE / 2 : 0), y = START[i] + HOLD[i] + (i < N - 1 ? MOVE / 2 : 0); b.style.setProperty("--f", clamp((pos - x) / (y - x)).toFixed(3)); });
      const c = Math.round(p);
      if (c !== cur) { cur = c; btns.forEach((b, j) => (j === c ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"))); }
    };
    const stack = () => tiles.forEach((t, i) => {
      const y = t.getBoundingClientRect().top, next = tiles[i + 1];
      const c = next ? clamp((y + t.offsetHeight - next.getBoundingClientRect().top) / Math.min(t.offsetHeight, innerHeight)) : 0;
      t.style.setProperty("--shade", (c * 0.6).toFixed(3));
      if (y < innerHeight * 0.82) t.classList.add("is-in");
    });
    const loop = (now) => {
      if (!live || signal.aborted) return;
      const dt = Math.min(now - last, 60); last = now;
      if (mode === "deck") deck(dt); else if (mode === "stack") stack();
      requestAnimationFrame(loop);
    };

    setMode(); fit();
    [reduceMq, deckMq].forEach((m) => m.addEventListener("change", setMode, { signal }));
    const ro = new ResizeObserver(fit); tiles.forEach((t) => ro.observe(t)); addEventListener("resize", fit, { signal });
    const io = new IntersectionObserver((es) => {
      const was = live; live = es.at(-1).isIntersecting;
      if (live && !was) { last = performance.now(); requestAnimationFrame(loop); }
    }, { rootMargin: "20% 0px" });
    io.observe(root);
    signal.addEventListener("abort", () => { ro.disconnect(); io.disconnect(); });
    btns.forEach((b, i) => (b.onclick = () => {
      const r = root.getBoundingClientRect();
      scrollTo({ top: r.top + scrollY + ((i ? START[i] + 0.2 : 0) / LEN) * (r.height - innerHeight), behavior: "smooth" });
    }));
  };

  // ── graf agentů ─────────────────────────────────────────────────────────────
  // Zkrácené záznamy dvou skutečných běhů z 18. 12. 2026, časy v ms od položení dotazu. Vynechané části odpovědí: […]
  // krok: { go: [hrany], on: uzel, off: {uzel: čas}, tools: [[hrana, uzel, výsledek]], workers: [časy], wait, at, who, say }
  const runsOf = (L) => [
    {
      q: L("Kolik oleje patří na stranu tlumení v mé vidlici?", "How much oil goes into the damper side of my fork?"),
      steps: [
        { go: ["question>orchestrator"], on: "orchestrator", at: 1834, who: "orchestrator", say: L("množství oleje na straně tlumení vidlice", "oil volume on the damper side of the fork"), off: { orchestrator: 1765 } },
        { go: ["orchestrator>diagnostic"], on: "diagnostic", tools: [["diagnostic>t-garage", "t-garage"]], at: 3606, who: "get_garage", say: L("Canyon Spectral, vidlice Fox 36 Factory FIT4 2021", "Canyon Spectral, Fox 36 Factory FIT4 2021 fork") },
        { tools: [["diagnostic>t-manuals", "t-manuals"]], at: 7062, who: "search_manuals", say: L("filtr Fox a ročník 2021, první z 6 úryvků: 2021 Bath Oil Volume Chart, str. 2–3", "filter Fox and year 2021, first of 6 passages: 2021 Bath Oil Volume Chart, pp. 2–3") },
        { go: ["diagnostic>end"], at: 11351, who: "diagnostic", say: L("odpověď se zdrojem a stranou", "answer with source and page"), off: { diagnostic: 9506 } },
      ],
      answer: L(
        "<p>[…] patří <strong>15 ml oleje FOX 20wt Gold</strong>. […] Zdroj: Fox, 2021 Bath Oil Volume Chart, str. 2–3.</p>",
        "<p>[…] takes <strong>15 ml of FOX 20wt Gold oil</strong>. […] Source: Fox, 2021 Bath Oil Volume Chart, pp. 2–3.</p>",
      ),
    },
    {
      q: L("Jaký tlumič by se hodil na upgrade mého Spectralu?", "Which shock would be a good upgrade for my Spectral?"),
      steps: [
        { go: ["question>orchestrator"], on: "orchestrator", at: 1329, who: "orchestrator", say: L("výběr tlumiče pro upgrade Spectralu", "choosing a shock to upgrade the Spectral"), off: { orchestrator: 1301 } },
        { go: ["orchestrator>compatibility"], on: "compatibility", tools: [["compatibility>t-garage", "t-garage"], ["compatibility>t-parts", "t-parts"]], at: 4743, who: "get_garage, list_parts", say: L("Canyon Spectral 2021, velikost M, tlumič Fox Float X 230×60", "Canyon Spectral 2021, size M, Fox Float X 230×60 shock") },
        { tools: [["compatibility>t-web", "t-web"]], at: 15562, who: "web_search", say: L("5 hledání: rám Spectral, Fox Float X2, RockShox Super Deluxe, Cane Creek Kitsuma", "5 searches: Spectral frame, Fox Float X2, RockShox Super Deluxe, Cane Creek Kitsuma") },
        { go: ["compatibility>save"], on: "save", at: 27351, who: "compatibility", say: L("2 kandidáti 230×60; uchycení potvrdit nejde", "2 candidates in 230×60; the mount can't be confirmed"), off: { compatibility: 26004, save: 0 } },
        { go: ["save>gate"], on: "gate", wait: true, at: 27397, who: "shopper_gate", say: L("Prohledat bazary? Graf stojí, dokud uživatel neodpoví.", "Search listings? The graph waits until the user answers."), off: { gate: 0 } },
        { go: ["gate>shopper"], on: "shopper", workers: [10612, 10633, 25306, 4994, 5970, 30343, 21776], at: 60282, who: "shopper", say: L("7 zdrojů souběžně, žádný živý inzerát", "7 sources in parallel, no live listing"), off: { shopper: 32830 } },
        { go: ["shopper>end"], at: 60406, who: L("hotovo", "done"), say: L("nic nenašel, a tak nic nenabízí", "nothing found, so nothing is offered"), ms: 200 },
      ],
      answer: L(
        "<p>[…] bych jako první zvažoval <strong>FOX FLOAT X2 Factory 230×60</strong> […] kompatibilitu nemůžu potvrdit úplně […]. Žádný živý inzerát […] jsem nenašel.</p>",
        "<p>[…] I would consider the <strong>FOX FLOAT X2 Factory 230×60</strong> first […] I can't fully confirm compatibility […]. I found no live listing […].</p>",
      ),
    },
  ];

  const graph = (L, num, signal) => {
    const $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)];
    const SVG = "http://www.w3.org/2000/svg", RUNS = runsOf(L);
    const box = $(".sc"), stage = $(".sc__stage"), svg = $(".sc__edges"), tip = $(".sc__tip"), ask = $(".sc__ask");
    const trace = $(".sc__trace"), answer = $(".sc__answer"), clock = $(".sc__clock b"), playBtn = $(".sc__play");
    const still = reduceMq.matches;   // omezený pohyb: rovnou konečný stav
    const PAUSE = L("Pozastavit", "Pause"), RESUME = L("Pokračovat", "Resume"), AGAIN = L("Přehrát znovu", "Play again");

    // uzel: [popisek, druh, podtitul, detail, desktop x y w h, mobil x y w h]
    const W = ["bazos.cz", "bazos.sk", "cyklobazar", "mtbiker", "sbazar.cz", "zbozi.cz", "web"];
    const NODES = {
      question: ["", "Human", "", "", [0, 168, 172, 92], [0, 0, 335, 64]],
      orchestrator: ["orchestrator", "Agent", L("volí specialistu", "picks a specialist"), L("Agent v roli routeru. Přečte dotaz a předá ho jednomu agentovi. Sám odpovídá, jen když dotaz není o kolech.", "An agent acting as a router. It reads the question and hands it to one agent. It only answers itself when the question isn't about bikes."), [214, 192, 138, 44], [100, 90, 135, 44]],
      garage: ["garage", "Agent", L("data kola", "bike data"), L("Agent. Odpovídá na otázky o kolech, dílech, servisu a nákladech uživatele.", "Agent. Answers questions about the user's bikes, parts, service and costs."), [396, 100, 138, 44], [20, 170, 88, 44]],
      diagnostic: ["diagnostic", "Agent", L("závady", "faults"), L("Agent. Hledá příčinu závady a technické údaje. Jako jediný prohledává servisní manuály.", "Agent. Looks for the cause of a fault and for technical data. The only one that searches the service manuals."), [396, 192, 138, 44], [116, 170, 102, 44]],
      compatibility: ["compatibility", "Agent", L("co sedne", "what fits"), L("Agent. Ověřuje rozměry a standardy a navrhuje díly, které na kolo sednou.", "Agent. Checks dimensions and standards and suggests parts that fit the bike."), [396, 284, 138, 44], [124, 250, 92, 44]],
      market: ["market", "Agent", L("ceny", "prices"), L("Agent. Zjistí, jaké kolo nebo díl se má hledat v bazarech.", "Agent. Works out which bike or part to look for in the listings."), [396, 392, 138, 44], [238, 170, 97, 44]],
      save: ["save_before_pause", "Node", L("uloží odpověď", "saves the answer"), L("Uzel grafu. Odpověď se uloží ještě před pauzou, takže se neztratí, ani když uživatel odejde.", "Graph node. The answer is saved before the pause, so it isn't lost even if the user leaves."), [590, 284, 164, 44], [20, 390, 170, 44]],
      gate: ["shopper_gate", "Human", L("čeká na souhlas", "waits for approval"), L("Human-in-the-loop: interrupt zastaví graf, dokud uživatel nepotvrdí hledání.", "Human-in-the-loop: an interrupt stops the graph until the user confirms the search."), [590, 366, 164, 44], [20, 454, 170, 44]],
      shopper: ["shopper", "Agent", L("řídí", "coordinates"), L("Agent. Spustí na každý zdroj vlastní worker a výsledky spojí.", "Agent. Starts a separate worker for each source and merges the results."), [786, 366, 108, 44], [20, 518, 170, 44]],
      end: [L("odpověď", "answer"), "Output", "", L("Konec běhu.", "End of the run."), [952, 192, 120, 44], [20, 792, 315, 40]],
    };
    const kinds = { orchestrator: "k-agent", garage: "k-agent", diagnostic: "k-agent", compatibility: "k-agent", market: "k-agent", shopper: "k-agent", save: "k-node", gate: "k-human", question: "nd--q", end: "nd--end" };
    W.forEach((w, i) => {
      NODES["w" + i] = [w, "Agent", "", L("Agent search worker: prohledává jediný zdroj, všechny běží souběžně.", "Agent search worker: searches a single source, all of them run in parallel."), [906, 268 + i * 27, 166, 22], [20, 582 + i * 28, 190, 24]];
      kinds["w" + i] = "nd--w";
    });

    // nástroje: [id, název, popis, sloupec a řada desktop, sloupec a řada mobil]
    const TOOLS = [
      ["garage", "get_garage", L("Kola uživatele a díly, které na nich právě jsou.", "The user's bikes and the parts currently mounted on them."), 0, 0, 1, 0],
      ["parts", "list_parts", L("Podrobnosti o dílech.", "Part details."), 1, 0, 1, 1],
      ["services", "list_services", L("Servisní historie.", "Service history."), 2, 0, 0, 1],
      ["tracked", "list_tracked_actions", L("Opotřebení: kolik z intervalu už uběhlo.", "Wear: how much of the interval has passed."), 3, 0, 0, 0],
      ["setup", "get_setup", L("Nastavení kola, třeba tlaky a odskok.", "Bike setup, such as pressures and rebound."), 0, 1, 1, 2],
      ["reports", "list_reports", L("Servisní reporty.", "Service reports."), 1, 1, 1, 3],
      ["manuals", "search_manuals", L("RAG: hybridní hledání v 31 006 úryvcích manuálů, vrátí 6 nejlepších se stranou.", "RAG: hybrid search over 31,006 manual passages, returns the top 6 with page numbers."), 2, 1, 0, 2],
      ["web", "web_search", L("Hledání na webu.", "Web search."), 3, 1, 0, 3],
      ["search", "search", L("Hledá inzeráty na jednom zdroji.", "Searches listings on one source."), 4, 0, 1, 4],
      ["extract", "extract", L("Přečte celou stránku inzerátu.", "Reads the full listing page."), 4, 1, 0, 4],
    ];
    const HAS = { garage: ["garage", "parts", "services", "setup", "reports", "tracked", "web"], diagnostic: ["garage", "parts", "services", "tracked", "manuals", "web"], compatibility: ["garage", "parts", "web"], market: ["garage", "web"] };
    W.forEach((_, i) => (HAS["w" + i] = ["search", "extract"]));
    const TX = (c) => c * 216, MX = [[20, 186], [212, 123]];
    // mobil: pět řad nástrojů odsune vše pod nimi
    const sh = (y) => (y > 360 ? y + 96 : y), shp = (p) => p.replace(/V(\d+)/g, (_, y) => "V" + sh(+y)).replace(/M(\d+) (\d+)/g, (_, x, y) => `M${x} ${sh(+y)}`);
    for (const n of Object.values(NODES)) n[5][1] = sh(n[5][1]);
    for (const [id, name, what, c, r, mc, mr] of TOOLS) {
      const rag = id === "manuals";
      NODES["t-" + id] = [name, rag ? "RAG" : "Tool", "", what, [TX(c), r * 32, 208, 26], [MX[mc][0], 318 + mr * 28, MX[mc][1], 24]];
      kinds["t-" + id] = `${rag ? "k-rag" : "k-tool"} nd--tool nd--w`;
    }
    for (const a in HAS) NODES[a][3] += `<br>Tools: ${HAS[a].map((t) => TOOLS.find((x) => x[0] === t)[1]).join(", ")}`;

    // hrany: [desktop, mobil]; CALLS jsou volání nástrojů a workerů, ukážou se jen při volání
    const EDGES = {
      "question>orchestrator": ["M172 214H214", "M167 64V90"],
      "orchestrator>garage": ["M352 204H374V122H396", "M120 134V152H64V170"],
      "orchestrator>diagnostic": ["M352 214H396", "M167 134V170"],
      "orchestrator>compatibility": ["M352 224H374V306H396", "M112 134V272H124"],
      "orchestrator>market": ["M352 230H366V414H396", "M215 134V152H286V170"],
      "orchestrator>end": ["M283 192V72H1042V192", "M100 112H4V812H20"],
      "garage>end": ["M534 122H1012V192", "M28 214V228H12V806H20"],
      "diagnostic>end": ["M534 214H952", "M218 192H224V792"],
      "diagnostic>compatibility": ["M465 236V284", "M167 214V250"],
      "compatibility>save": ["M534 306H590", "M140 294V304H117V390"],
      "market>save": ["M534 414H562V316H590", "M250 214V304H231V412H190"],
      "save>gate": ["M666 328V366", "M105 434V454"],
      "gate>shopper": ["M754 388H786", "M105 498V518"],
      "shopper>end": ["M840 366V226H952", "M190 540H218V792"],
    };
    for (const e of Object.values(EDGES)) e[1] = shp(e[1]);
    const CALLS = {}, OUT = { garage: ["M500 100V86", "M64 214"], diagnostic: ["M500 192V158", "M205 214"], compatibility: ["M552 306V158", "M190 294"], market: ["M552 414V158", "M300 214"] };
    for (const a in OUT) for (const t of HAS[a]) {
      const [, , , c, r, mc, mr] = TOOLS.find((x) => x[0] === t), x = TX(c) + 104, gap = TX(c) + 212;
      CALLS[`${a}>t-${t}`] = [OUT[a][0] + (r ? `H${x}V58` : `H${gap}V29H${x}V26`), `${OUT[a][1]}V306H${MX[mc][0] + MX[mc][1] / 2}V${318 + mr * 28}`];
    }
    W.forEach((_, i) => (CALLS["shopper>w" + i] = [`M894 388H900V${279 + i * 27}H906`, shp(`M20 540H16V${594 + i * 28}H20`)]));

    // stavba
    const el = {}, ed = {}, tag = (kind) => `<em class="tag tag--${kind.toLowerCase()}">${kind}</em>`;
    const hideTip = () => { tip.hidden = true; for (const x in el) el[x].classList.remove("hl"); };
    for (const [id, [label, kind, sub, detail]] of Object.entries(NODES)) {
      const isQ = id === "question", b = document.createElement(isQ ? "div" : "button");
      b.className = "nd " + kinds[id];
      b.innerHTML = `<span>${label}</span>${sub && `<small>${sub}</small>`}${tag(kind)}`;
      stage.append(b); el[id] = b;
      if (isQ) continue;
      b.type = "button";
      b.onpointerenter = b.onfocus = b.onclick = () => {
        tip.innerHTML = `<b>${label}</b>${detail}`; tip.hidden = false;
        (HAS[id] || []).forEach((t) => el["t-" + t].classList.add("hl"));
        const s = stage.getBoundingClientRect(), r = b.getBoundingClientRect(), below = r.bottom - s.top + 8;
        tip.style.left = clamp(r.left - s.left + r.width / 2 - tip.offsetWidth / 2, 0, s.width - tip.offsetWidth) + "px";
        tip.style.top = (below + tip.offsetHeight > s.height ? r.top - s.top - tip.offsetHeight - 8 : below) + "px";
      };
      b.onpointerleave = b.onblur = hideTip;
    }
    for (const [k, d] of [...Object.entries(EDGES), ...Object.entries(CALLS)]) {
      const p = document.createElementNS(SVG, "path");
      p.setAttribute("class", "eg" + (k in CALLS ? " eg--t" : "")); svg.append(p); ed[k] = { p, d };
    }
    // popsané skupiny (jen široké rozložení)
    const FRAMES = [[L("Agenti", "Agents"), 386, 84, 158, 366, "fr fr--box"], ["Search workers", 906, 246, 110, 20, "fr fr--up"]].map(([t, x, y, w, h, c]) => {
      const d = document.createElement("div"); d.className = c; d.innerHTML = `<span>${t}</span>`; stage.prepend(d); return [d, x, y, w, h];
    });

    let sx = 4, sy = 4;
    const put = (e, s) => { for (const k in s) e.style[k] = s[k] + "px"; };
    const layout = () => {
      const m = narrowMq.matches, i = m ? 1 : 0, [w, h] = m ? [335, 928] : [1072, 462];
      const free = root.dataset.mode === "deck";   // v balíčku graf vyplní volnou výšku, jinak drží poměr stran
      if (free) stage.style.height = "";
      const kx = stage.clientWidth / w, ky = free ? stage.clientHeight / h : kx;
      if (!kx || !ky) return;
      sx = 4 / kx; sy = 4 / ky;
      if (!free) stage.style.height = h * kx + "px";
      svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      for (const id in NODES) {
        const [x, y, nw, nh] = NODES[id][4 + i], H = Math.max(nh * ky, nh > 30 ? 33 : 0);   // dva řádky textu se musí vejít i v nízkém okně
        put(el[id], { left: x * kx, top: y * ky - (H - nh * ky) / 2, width: nw * kx, height: H });
      }
      FRAMES.forEach(([d, x, y, fw, fh]) => { d.hidden = m; put(d, { left: x * kx, top: y * ky, width: fw * kx, height: fh * ky }); });
      const g = NODES.gate[4 + i];
      put(ask, m ? { left: stage.clientWidth - 134, top: g[1] * ky } : { left: g[0] * kx, top: (g[1] + 50) * ky });
      for (const { p, d } of Object.values(ed)) p.setAttribute("d", d[i]);
    };
    layout();
    const ro = new ResizeObserver(layout); ro.observe(stage);
    [reduceMq, deckMq, narrowMq].forEach((m) => m.addEventListener("change", layout, { signal }));

    // přehrávání; mimo obrazovku čeká bez překreslování
    let gen = 0, seen = false, wake = null, paused = false, manual = false, cur = 0, skip = null;
    const io = new IntersectionObserver((es) => { seen = es.at(-1).isIntersecting; if (seen) wake?.(); }, { threshold: 0.15 });
    io.observe(stage);
    signal.addEventListener("abort", () => { gen++; ro.disconnect(); io.disconnect(); });
    const run = async (id, ms, fn) => {
      let t = 0, last = performance.now();
      while (t < ms) {
        if (!seen) { await new Promise((r) => (wake = r)); last = performance.now(); }
        await new Promise(requestAnimationFrame);
        if (id !== gen) throw 0;
        const n = performance.now(); if (!paused) t += Math.min(n - last, 250); last = n;
        if (skip?.done) break;
        fn?.(Math.min(t / ms, 1));
      }
    };
    const fmt = (ms) => num(ms / 1000, 1) + " s";
    const line = (s) => { const li = document.createElement("li"); li.className = s.wait ? "is-wait" : ""; li.innerHTML = `<time>${fmt(s.at)}</time><div><b>${s.who}</b>${s.say}</div>`; trace.append(li); };
    const mark = (k, c) => { ed[k].p.classList.remove("is-on", "is-ok"); if (c) ed[k].p.classList.add(c); };
    const set = (n, c, sub) => {
      el[n].classList.remove("is-on", "is-ok"); if (c) el[n].classList.add(c);
      (HAS[n] || []).forEach((t) => el["t-" + t].classList.toggle("av", c === "is-on"));
      const small = $("small", el[n]); if (sub && small) small.textContent = sub;
    };
    const reset = (r) => {
      for (const id in el) if (id !== "question") set(id, "", NODES[id][2]);
      W.forEach((w, j) => (el["w" + j].firstChild.textContent = w));
      for (const k in ed) mark(k);
      $$(".tk", svg).forEach((x) => x.remove()); ask.hidden = true;
      el.question.innerHTML = `<span>${r.q}</span>${tag("Human")}`; trace.innerHTML = ""; answer.innerHTML = ""; clock.textContent = fmt(0); box.classList.remove("is-end");
    };
    const travel = async (id, keys, ms, back) => {
      if (still) return;
      const tk = keys.map((k) => {
        const c = document.createElementNS(SVG, "ellipse"), { p } = ed[k];
        p.classList.add("is-on"); c.setAttribute("rx", sx); c.setAttribute("ry", sy); c.setAttribute("class", "tk"); svg.append(c);
        return [p, c, p.getTotalLength()];
      });
      try {
        await run(id, ms, (p) => {
          const q = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2;
          tk.forEach(([e, c, len]) => { const a = e.getPointAtLength(len * (back ? 1 - q : q)); c.setAttribute("cx", a.x); c.setAttribute("cy", a.y); });
        });
      } finally { tk.forEach(([, c]) => c.remove()); }
    };

    const play = async (i) => {
      const id = ++gen, r = RUNS[i]; cur = i; skip = null; paused = false; playBtn.textContent = PAUSE;
      $$(".sc__tabs button").forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
      reset(r); let now = 0;
      const wait = (ms) => (still ? null : run(id, ms));
      const tick = async (to, ms) => { const from = now; now = to; if (still) clock.textContent = fmt(to); else await run(id, ms, (p) => (clock.textContent = fmt(from + (to - from) * p))); };
      try {
        await wait(700);
        for (const s of r.steps) {
          if (s.go) { await travel(id, s.go, 520); s.go.forEach((k) => mark(k, still ? "is-ok" : "is-on")); }
          if (s.on) set(s.on, "is-on");
          if (s.tools) {
            const keys = s.tools.map((t) => t[0]);
            await travel(id, keys, 480);
            s.tools.forEach(([k, n]) => { set(n, "is-on"); mark(k, "is-on"); });
            await tick(s.at, 700); line(s);
            await travel(id, keys, 480, true);
            s.tools.forEach(([k, n]) => { set(n, "is-ok"); mark(k); });
          } else if (s.workers) {
            await travel(id, W.map((_, j) => "shopper>w" + j), 600);
            ["t-search", "t-extract"].forEach((t) => set(t, "is-on")); W.forEach((_, j) => { set("w" + j, "is-on"); mark("shopper>w" + j, "is-on"); });
            // workery končí v pořadí a poměru skutečných časů
            const start = now; let prev = 0;
            for (const [ms, j] of s.workers.map((ms, j) => [ms, j]).sort((a, b) => a[0] - b[0])) {
              await tick(start + ms, (ms - prev) / 7); prev = ms;
              set("w" + j, "is-ok"); el["w" + j].firstChild.innerHTML = `${W[j]}<time>${fmt(ms)}</time>`; mark("shopper>w" + j, "is-ok");
            }
            await tick(s.at, 400); ["t-search", "t-extract"].forEach((t) => set(t, "is-ok")); line(s);
          } else if (s.wait) {
            line(s);
            if (!still) {
              ask.hidden = false; skip = { done: false };
              await run(id, 7000, (p) => ask.style.setProperty("--p", p)); skip = null; ask.hidden = true;
            }
          } else { await tick(s.at, s.ms || 600); line(s); }
          for (const [n, t] of Object.entries(s.off || {})) {
            set(n, "is-ok", t && fmt(t));
            for (const k in EDGES) if (k.endsWith(">" + n) && ed[k].p.classList.contains("is-on")) mark(k, "is-ok");
          }
          await wait(650);
        }
        set("end", "is-on"); box.classList.add("is-end"); answer.innerHTML = r.answer; playBtn.textContent = AGAIN;
        if (still) return;
        await run(id, 12000);
        if (!manual) play((i + 1) % RUNS.length);
      } catch (e) { if (e !== 0) throw e; }   // 0 = přehrávání nahradilo jiné
    };

    ask.onclick = () => { if (skip) skip.done = true; };
    $$(".sc__tabs button").forEach((b, i) => (b.onclick = () => { manual = true; play(i); }));
    playBtn.onclick = () => { manual = true; if (box.classList.contains("is-end")) return play(cur); paused = !paused; playBtn.textContent = paused ? RESUME : PAUSE; };
    play(0);
  };

  // ── sestavení ───────────────────────────────────────────────────────────────
  let ac;
  const mount = () => {
    ac?.abort(); ac = new AbortController();
    const en = document.documentElement.lang === "en", L = (cs, e) => (en ? e : cs);
    const num = (x, d) => { const s = d === undefined ? String(x) : x.toFixed(d); return en ? s : s.replace(".", ","); };
    const list = cards(L, num);
    root.innerHTML = `<div class="aix__pin">
        <div class="aix__top"><h4>${L("Multi-agent AI v&nbsp;produkci", "Multi-agent AI in production")}</h4>
          <nav class="aix__nav" aria-label="${L("Karty o AI v BikeChecku", "Cards about AI in BikeCheck")}">${list.map(([n], i) => `<button type="button"${i ? "" : ' aria-current="true"'}>${n}</button>`).join("")}</nav></div>
        <div class="aix__track">${list.map(([, h, b], i) => `<article class="t t--${i}" aria-labelledby="aix-${i}"><h4 id="aix-${i}">${h}</h4><div class="t__b">${b}</div></article>`).join("")}</div>
      </div>`;
    deckOf(ac.signal); graph(L, num, ac.signal);
  };
  mount();
  addEventListener("langchange", mount);
})();
