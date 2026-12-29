// Práce s HTML článků: najít upravitelné bloky, vyčistit nový text a zapsat ho zpátky.
// Čisté funkce bez souborů a sítě, testy jsou v html.test.mjs.
import { createHash } from 'node:crypto';

const BLOCKS = new Set(['p', 'h2', 'h3', 'li', 'dd', 'figcaption']);
const VOID = new Set(['br', 'img', 'link', 'meta', 'hr', 'input', 'source']);
// Čísla, schémata a údaje, které se nepřepisují jako text.
const SKIP_CLASS = /(^|\s)(pipe|bars|wf|post__meta)(\s|$)/;
const TOKEN = /<!--[\s\S]*?-->|<(script|style|svg|pre|table)\b[\s\S]*?<\/\1>|<(\/?)([a-z][a-z0-9]*)((?:\s[^>]*)?)>/gi;
const NUMBER_SPAN = /^<span class="n">[^<]*<\/span>/;

export const collapse = (s) => s.replace(/[ \t\r\n]+/g, ' ').replace(/^ | $/g, '');
export const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 12);
export const plain = (s) =>
  collapse(s.replace(/<[^>]+>/g, '').replace(/&nbsp;|\u00a0/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));

// ---------- Bloky ----------
// Upravit jde jen blok v <main>, ve kterém už není další blok. start a end ohraničují jeho vnitřek v souboru.
export function findBlocks(html) {
  const stack = [];
  const found = [];
  for (const m of html.matchAll(TOKEN)) {
    const tag = m[3]?.toLowerCase();
    if (!tag || VOID.has(tag)) continue;
    if (!m[2]) {
      const parent = stack.at(-1);
      const cls = /\bclass="([^"]*)"/.exec(m[4])?.[1] ?? '';
      stack.push({
        tag,
        cls,
        open: m.index,
        start: m.index + m[0].length,
        inMain: tag === 'main' || (parent?.inMain ?? false),
        skip: (parent?.skip ?? false) || SKIP_CLASS.test(cls),
        inList: (parent?.inList ?? false) || /(^|\s)list(\s|$)/.test(cls),
        nested: false,
      });
      continue;
    }
    const at = stack.findLastIndex((el) => el.tag === tag);
    if (at === -1) continue;
    const el = stack[at];
    stack.length = at;
    if (!BLOCKS.has(tag)) continue;
    for (const outer of stack) outer.nested = true;
    // Nadpis v seznamu článků je název článku; ten je i v titulku, OG obrázku a JSON-LD.
    if (!el.inMain || el.skip || el.nested || (tag === 'h2' && el.inList)) continue;

    const number = NUMBER_SPAN.exec(html.slice(el.start, m.index))?.[0].length ?? 0;
    const start = el.start + number;
    const raw = html.slice(start, m.index);
    if (plain(raw) === '') continue;
    found.push({ tag, cls: el.cls, open: el.open, start, end: m.index, raw, html: collapse(raw), hash: hash(raw), numbered: number > 0 });
  }

  return found.sort((a, b) => a.start - b.start).map((block, index) => ({ ...block, index }));
}

// ---------- Značky pro editor ----------
// Jen do stránky, kterou server posílá prohlížeči. V souboru nikdy nejsou.
export function markBlocks(html) {
  let out = html;
  for (const b of findBlocks(html).reverse()) {
    const attrs = ` data-ed="${b.index}" data-h="${b.hash}"`;
    if (b.numbered) {
      out = `${out.slice(0, b.start)}<span${attrs}>${b.html}</span>${out.slice(b.end)}`;
    } else {
      const tagEnd = b.open + 1 + b.tag.length;
      out = out.slice(0, tagEnd) + attrs + out.slice(tagEnd, b.start) + b.html + out.slice(b.end);
    }
  }
  return out;
}

// ---------- Čištění ----------
// Projdou jen značky, které články v textu používají. Zbytek se zahodí a zůstane z něj text.
const INLINE = new Set(['strong', 'b', 'em', 'i', 'a', 'code', 'mark']);

export function sanitize(input) {
  const open = [];
  let out = '';
  const src = collapse(input.replace(/\u00a0/g, '&nbsp;').replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/gi, ''));
  for (const m of src.matchAll(/<(\/?)([a-z][a-z0-9]*)((?:\s[^>]*)?)\/?>|&(?:[a-z][a-z0-9]*|#\d+|#x[0-9a-f]+);|[<>&]|[^<>&]+/gi)) {
    const tag = m[2]?.toLowerCase();
    if (!tag) {
      out += { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[m[0]] ?? m[0];
    } else if (INLINE.has(tag)) {
      if (m[1]) {
        const at = open.lastIndexOf(tag);
        if (at === -1) continue;
        while (open.length > at) out += `</${open.pop()}>`;
      } else {
        let attrs = '';
        if (tag === 'a') {
          const href = /\bhref="((?:https?:\/\/|\/(?!\/)|#|mailto:)[^"<>]*)"/i.exec(m[3])?.[1];
          if (!href) continue;
          attrs = ` href="${href}"`;
          for (const name of ['hreflang', 'lang']) {
            const value = new RegExp(`\\s${name}="([a-z-]+)"`, 'i').exec(m[3])?.[1];
            if (value) attrs += ` ${name}="${value}"`;
          }
        }
        open.push(tag);
        out += `<${tag}${attrs}>`;
      }
    }
  }
  while (open.length) out += `</${open.pop()}>`;
  return collapse(out);
}

// Česká jednopísmenná předložka nebo spojka nezůstane na konci řádku.
export function bindPrepositions(html) {
  return html
    .split(/(<[^>]+>)/)
    .map((part, i) => {
      if (i % 2) return part;
      for (let n = 0; n < 2; n++) part = part.replace(/(^|[ („]|&nbsp;)([kKsSvVzZoOuUaAiI]) (?=\S|$)/g, '$1$2&nbsp;');
      return part;
    })
    .join('');
}

// ---------- Zápis ----------
// Zachová podobu bloku v souboru: víceřádkový se zalomí na 108 znaků, jednořádkový zůstane na řádku.
export function format(html, raw, lineIndent) {
  if (!/^[ \t]*\r?\n/.test(raw)) return html;
  const pad = `${lineIndent}  `;
  const lines = [''];
  for (const word of html.split(' ')) {
    const last = lines.at(-1);
    if (last && pad.length + last.length + 1 + word.length > 108) lines.push(word);
    else lines[lines.length - 1] = last ? `${last} ${word}` : word;
  }
  return `\n${lines.map((l) => pad + l).join('\n')}\n${lineIndent}`;
}

// Vrátí nový soubor a přesný text před a po, aby šla změna vrátit.
export function replaceBlock(file, index, expectedHash, newHtml) {
  const block = findBlocks(file)[index];
  if (!block || block.hash !== expectedHash) throw new Error('Text se mezitím v souboru změnil. Obnov stránku.');
  const lineIndent = /[ \t]*$/.exec(file.slice(0, block.open))[0];
  let after = format(newHtml, block.raw, lineIndent);
  if (file.includes('\r\n')) after = after.replace(/\r?\n/g, '\r\n');
  return { file: file.slice(0, block.start) + after + file.slice(block.end), before: block.raw, after };
}

// ---------- Čísla ----------
// 1 500, 1,500 a 1&nbsp;500 je totéž číslo; stejně tak 0,58 a 0.58.
export function numbers(html) {
  return (plain(html).match(/\d+(?:[ .,]\d+)*/g) ?? []).map((n) => n.replace(/[ .,]/g, '')).sort();
}

export function numberDiff(before, after) {
  const removed = numbers(before);
  const added = [];
  for (const n of numbers(after)) {
    const at = removed.indexOf(n);
    if (at === -1) added.push(n);
    else removed.splice(at, 1);
  }
  return { removed, added };
}

// Dvě jazykové verze k sobě patří, jen když mají stejné bloky ve stejném pořadí.
export const sameShape = (a, b) =>
  a.length === b.length && a.every((block, i) => block.tag === b[i].tag && block.cls === b[i].cls);
