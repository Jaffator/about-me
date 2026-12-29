import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindPrepositions, collapse, findBlocks, markBlocks, numberDiff, replaceBlock, sameShape, sanitize } from './html.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const cs = read('blog/rag-eval/index.html');
const en = read('en/blog/rag-eval/index.html');

test('česká a anglická verze článku mají stejné bloky', () => {
  assert.ok(findBlocks(cs).length > 40);
  assert.ok(sameShape(findBlocks(cs), findBlocks(en)));
});

test('kód, tabulky, schéma a hlavní nadpis upravit nejdou', () => {
  const texts = findBlocks(cs).map((b) => b.html).join('\n');
  for (const no of ['Damper-Side\n', 'findIndex', '1 148 souborů', '8 min', '9 min']) assert.ok(!texts.includes(no), no);
  assert.ok(!findBlocks(cs).some((b) => b.tag === 'h1'));
});

test('číslo kapitoly se do úpravy nedostane', () => {
  const h2 = findBlocks(cs).find((b) => b.tag === 'h2');
  assert.ok(h2.numbered && !h2.html.includes('class="n"'));
  assert.match(markBlocks(cs), /<h2><span class="n">01<\/span><span data-ed="\d+"/);
});

test('uložení stejného textu změní jen zalomení, ostatní bloky zůstanou na bajt stejné', () => {
  for (const file of [cs, en]) {
    for (const b of findBlocks(file)) {
      const clean = sanitize(b.html);
      assert.equal(collapse(clean), b.html);
      const out = replaceBlock(file, b.index, b.hash, clean).file;
      assert.equal(out.slice(0, b.start), file.slice(0, b.start));
      assert.ok(out.endsWith(file.slice(b.end)));
      assert.deepEqual(findBlocks(out).map((x) => x.html), findBlocks(file).map((x) => x.html));
    }
  }
});

test('zápis odmítne blok, který se v souboru mezitím změnil', () => {
  assert.throws(() => replaceBlock(cs, 0, 'jiny-hash', 'x'), /mezitím/);
});

test('čištění pustí jen textové značky a bezpečné odkazy', () => {
  assert.equal(sanitize('a <b onclick="x()">b</b><script>alert(1)</script><img src=x onerror=1> c'), 'a <b>b</b> c');
  assert.equal(sanitize('<a href="javascript:x">k</a> <a href="/blog/" class="z">m</a>'), 'k <a href="/blog/">m</a>');
  assert.equal(sanitize('<b>neuzavřené <i>x'), '<b>neuzavřené <i>x</i></b>');
  assert.equal(sanitize('5 < 6 & 7\u00a0cc'), '5 &lt; 6 &amp; 7&nbsp;cc');
});

test('předložky se spojí s dalším slovem', () => {
  assert.equal(bindPrepositions('text a v tom <b>o tom</b>'), 'text a&nbsp;v&nbsp;tom <b>o&nbsp;tom</b>');
});

test('čísla: zápis oddělovačů nevadí, jiná hodnota ano', () => {
  assert.deepEqual(numberDiff('1&nbsp;500 a 0,58', '1,500 and 0.58'), { removed: [], added: [] });
  assert.deepEqual(numberDiff('40 cc', '15 cc'), { removed: ['40'], added: ['15'] });
});
