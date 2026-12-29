// Editor na stránce: klik do textu a psaní, označení textu a návrh od AI, automatický překlad.
const boot = window.__editor;
const path = location.pathname;
const blocks = [...document.querySelectorAll('[data-ed]')];
let before = null; // text bloku před úpravou, pro Esc
let current = null; // blok, který se právě upravuje
let range = null; // poslední výběr v něm; pole pro pokyn ho jinak sebere
let busy = false;

async function api(action, body) {
  const response = await fetch(`/__api/${action}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-editor-token': boot.token },
    body: JSON.stringify({ path, ...body }),
  }).catch(() => null);
  if (!response) throw new Error('Editor neběží. Spusť ho znovu a obnov stránku.');
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// ---------- Stavový řádek ----------
const status = el('span', { role: 'status', textContent: boot.ai ? 'Klikni do textu a piš' : 'Klikni do textu a piš. AI je bez klíče vypnutá.' });
const undoButton = el('button', { type: 'button', textContent: 'Zpět', title: 'Vrátit poslední uloženou úpravu', disabled: boot.undo === 0, onclick: undo });
document.body.append(el('div', { className: 'ed-bar' }, status, undoButton));

function say(text, kind = '') {
  status.textContent = text;
  status.dataset.kind = kind;
}

// ---------- Ukládání ----------
function show(block) {
  const node = document.querySelector(`[data-ed="${block.index}"]`);
  node.innerHTML = block.html;
  node.dataset.h = block.hash;
  return node;
}

async function save(node) {
  const index = Number(node.dataset.ed);
  const html = node.innerHTML;
  say('Ukládám…');
  try {
    const result = await api('save', { index, hash: node.dataset.h, html });
    // Kdo se mezitím do bloku vrátil a píše dál, o rozepsaný text nepřijde.
    if (current === node || node.innerHTML !== html) node.dataset.h = result.block.hash;
    else show(result.block);
    if (current === node) before = result.block.html;
    if (result.unchanged) return say('Beze změny');
    undoButton.disabled = false;
    if (!result.translates || !boot.ai) return say('Uloženo');
    await translate(result.editId);
  } catch (error) {
    say(error.message, 'error');
    node.classList.add('ed-unsaved');
    return;
  }
  node.classList.remove('ed-unsaved');
}

async function translate(editId) {
  const other = path.startsWith('/en/') ? 'češtinu' : 'angličtinu';
  say(`Uloženo, upravuju ${other}…`);
  try {
    const result = await api('translate', { editId });
    if (result.skipped) return;
    say(result.unchanged ? `Uloženo, ${other} nebylo potřeba měnit` : `Uloženo i pro ${other}: ${result.text}`, 'ok');
  } catch (error) {
    say(`Uloženo. ${error.message}`, 'error');
  }
}

async function undo() {
  finish();
  try {
    const result = await api('undo', {});
    result.blocks.forEach((block) => show(block).classList.remove('ed-unsaved'));
    undoButton.disabled = result.left === 0;
    say(result.languages > 1 ? 'Vráceno v obou jazycích' : result.blocks.length ? 'Vráceno' : 'Vráceno na jiné stránce', 'ok');
  } catch (error) {
    say(error.message, 'error');
  }
}

// ---------- Úprava na místě ----------
function start(node) {
  if (current === node) return;
  finish();
  current = node;
  before = node.innerHTML;
  node.classList.add('ed-on');
}

function finish(keep = true) {
  if (!current) return;
  const node = current;
  current = null;
  range = null;
  node.classList.remove('ed-on');
  closePanel();
  if (!keep) node.innerHTML = before;
  else if (node.innerHTML !== before) save(node);
}

for (const node of blocks) {
  node.setAttribute('contenteditable', 'plaintext-only');
  node.spellcheck = false;
  node.addEventListener('focus', () => start(node));
  node.addEventListener('blur', (event) => {
    // Přepnutí do jiného okna nebo klik do panelu s AI úpravu nekončí.
    if (!document.hasFocus() || panel.contains(event.relatedTarget)) return;
    if (current === node) finish();
  });
  node.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      node.blur();
    } else if (event.key === 'Escape') {
      finish(false);
      node.blur();
      say('Úprava zahozená');
    }
  });
}

// Odkaz v upravovaném textu otevře jen Ctrl+klik.
document.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (link?.closest('[data-ed]') || link?.querySelector('[data-ed]')) {
    event.preventDefault();
    if (event.ctrlKey || event.metaKey) window.open(link.href, '_blank', 'noopener');
  }
}, true);

window.addEventListener('beforeunload', (event) => {
  if ((current && current.innerHTML !== before) || document.querySelector('.ed-unsaved')) event.preventDefault();
});

// ---------- Panel s AI ----------
const input = el('input', { type: 'text', placeholder: 'Vlastní pokyn, třeba „začni otázkou“', ariaLabel: 'Vlastní pokyn pro AI' });
const tools = el('form', { className: 'ed-tools' },
  el('button', { type: 'button', textContent: 'Kratší', onclick: () => suggest('Zkrať text, význam a fakta zachovej.') }),
  el('button', { type: 'button', textContent: 'Lidštěji', onclick: () => suggest('Přepiš text přirozeněji a lidštěji, jako když to vývojář vypráví kolegovi. Délku nech zhruba stejnou.') }),
  input,
  el('button', { type: 'submit', textContent: 'Navrhnout' }),
);
const answer = el('div', { className: 'ed-answer', hidden: true });
const panel = el('div', { className: 'ed-panel', hidden: true }, tools, answer);
document.body.append(panel);

// Klik na tlačítko nesmí sebrat výběr v textu.
panel.addEventListener('mousedown', (event) => { if (event.target !== input) event.preventDefault(); });
panel.addEventListener('focusout', (event) => {
  if (!document.hasFocus() || busy || panel.contains(event.relatedTarget) || event.relatedTarget === current) return;
  finish();
});
panel.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const node = current;
  closePanel();
  node?.focus();
});
tools.addEventListener('submit', (event) => {
  event.preventDefault();
  if (input.value.trim()) suggest(input.value.trim());
});

function closePanel() {
  panel.hidden = true;
  answer.hidden = true;
  input.value = '';
  CSS.highlights?.delete('ed-pick');
}

function place() {
  const box = range.getBoundingClientRect();
  const top = box.bottom + 10 + panel.offsetHeight > innerHeight - 60 && box.top > panel.offsetHeight + 80 ? box.top - panel.offsetHeight - 10 : box.bottom + 10;
  panel.style.top = `${top + scrollY}px`;
  panel.style.left = `${Math.max(12, Math.min(box.left, document.documentElement.clientWidth - panel.offsetWidth - 12)) + scrollX}px`;
}

document.addEventListener('selectionchange', () => {
  if (!boot.ai || busy || !current || panel.contains(document.activeElement)) return;
  const selection = getSelection();
  if (selection.rangeCount && !selection.isCollapsed && current.contains(selection.anchorNode) && current.contains(selection.focusNode)) {
    range = selection.getRangeAt(0).cloneRange();
    answer.hidden = true;
    tools.hidden = false;
    panel.hidden = false;
    // Výběr zůstane vidět, i když se píše do pole s pokynem.
    if (CSS.highlights) CSS.highlights.set('ed-pick', new Highlight(range));
    place();
  } else if (answer.hidden) {
    closePanel();
  }
});

// Text bloku s výběrem mezi ⟦ a ⟧. Mezery na okrajích výběru zůstanou venku.
function markedHtml() {
  const at = (node, offset) => {
    const probe = document.createRange();
    probe.setStart(current, 0);
    probe.setEnd(node, offset);
    return probe.toString().length;
  };
  const text = current.textContent;
  let from = at(range.startContainer, range.startOffset);
  let to = at(range.endContainer, range.endOffset);
  while (from < to && /\s/.test(text[from])) from++;
  while (to > from && /\s/.test(text[to - 1])) to--;

  const copy = current.cloneNode(true);
  const insert = (offset, mark, end) => {
    const walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
    let seen = 0;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (end ? offset <= seen + node.length : offset < seen + node.length) {
        node.insertData(offset - seen, mark);
        return;
      }
      seen += node.length;
    }
  };
  insert(to, '⟧', true);
  insert(from, '⟦', false);
  return copy.innerHTML;
}

async function suggest(instruction) {
  if (busy || !current || !range) return;
  const node = current;
  const html = markedHtml();
  busy = true;
  tools.hidden = true;
  answer.hidden = false;
  answer.replaceChildren(el('p', { className: 'ed-wait', textContent: 'Píšu návrh…' }));
  place();
  try {
    const result = await api('suggest', { index: Number(node.dataset.ed), hash: node.dataset.h, html, instruction });
    if (current !== node) return;
    const text = el('p');
    text.innerHTML = result.fragment;
    const changed = [...result.numbers.removed, ...result.numbers.added];
    answer.replaceChildren(
      text,
      ...(changed.length ? [el('p', { className: 'ed-warn', textContent: `Pozor, návrh mění čísla: ${changed.join(', ')}` })] : []),
      el('div', { className: 'ed-tools' },
        el('button', { type: 'button', className: 'is-main', textContent: 'Použít', onclick: () => { node.innerHTML = result.html; finish(); node.blur(); } }),
        el('button', { type: 'button', textContent: 'Jinak', onclick: () => suggest(instruction) }),
        el('button', { type: 'button', textContent: 'Zahodit', onclick: () => { closePanel(); node.focus(); } }),
      ),
    );
  } catch (error) {
    answer.replaceChildren(
      el('p', { className: 'ed-warn', textContent: error.message }),
      el('div', { className: 'ed-tools' }, el('button', { type: 'button', textContent: 'Zavřít', onclick: () => { closePanel(); node.focus(); } })),
    );
  } finally {
    busy = false;
  }
  if (!panel.hidden) place();
}
