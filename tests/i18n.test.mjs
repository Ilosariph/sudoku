// Every English string the game translates must have a German entry.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { COMMON } from '../public/js/i18n.js';
import * as strings from '../public/js/de.js';

const { default: de, keep = [], dynamic = [] } = strings;

const pub = new URL('../public/', import.meta.url);
const dict = { ...COMMON, ...de };
const known = s => s in dict || keep.includes(s);
// Entities as the browser decodes them (innerHTML keeps &amp; &lt; &gt; &nbsp; escaped).
const ENT = { hellip: '…', middot: '·', times: '×', ndash: '–', mdash: '—', rarr: '→', larr: '←', uarr: '↑', darr: '↓', laquo: '«', raquo: '»', amp: '&', lt: '<', gt: '>', nbsp: '\u00a0', quot: '"', apos: "'" };
const decode = (s, keep = false) => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
  if (keep && /^(amp|lt|gt|nbsp)$/.test(e)) return m;
  if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
  return ENT[e] ?? m;
});
const unescape = s => s.replace(/\\(['"`\\])/g, '$1').replace(/\\n/g, '\n');

test('t() literals have German strings', () => {
  const missing = [];
  for (const f of readdirSync(new URL('js/', pub)).filter(f => f.endsWith('.js'))) {
    const src = readFileSync(new URL(`js/${f}`, pub), 'utf8');
    for (const m of src.matchAll(/\bt\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)) {
      const s = unescape(m[2]);
      if (m[1] === '`' && s.includes('${')) missing.push(`${f}: interpolated template ${s}`);
      else if (!known(s)) missing.push(`${f}: ${s}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('server messages have German strings', () => {
  const dir = new URL('../server/', import.meta.url);
  let files = [];
  try { files = readdirSync(dir).filter(f => f.endsWith('.js')); } catch { return; }
  const missing = [];
  for (const f of files) {
    for (const line of readFileSync(new URL(f, dir), 'utf8').split('\n')) {
      if (!/\b(msg|return)\b/.test(line)) continue;
      for (const m of line.matchAll(/(['"`])([A-Z][^'"`]*[.!?…])\1/g)) if (!known(m[2])) missing.push(`${f}: ${m[2]}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('static page text has German strings', () => {
  const html = readFileSync(new URL('index.html', pub), 'utf8')
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, '');
  const missing = [];
  const el = attr => new RegExp(`<([a-z0-9]+)\\b([^>]*\\s${attr}(?:[\\s=][^>]*)?)>([\\s\\S]*?)<\\/\\1>`, 'g');
  const body = html.replace(el('data-i18n-skip'), '');
  for (const m of body.matchAll(el('data-i18n'))) {
    const s = decode(m[3].trim().replace(/\s+/g, ' '), true);
    if (!known(s)) missing.push(`data-i18n: ${s}`);
  }
  const plain = body.replace(el('data-i18n'), m => m.replace(/>[\s\S]*</, '><'));
  for (const m of plain.matchAll(/>([^<>]+)</g)) {
    const s = decode(m[1]).trim();
    if (/[A-Za-z]{2}/.test(s) && !known(s)) missing.push(`text: ${s}`);
  }
  for (const m of plain.matchAll(/\s(?:title|placeholder|aria-label)="([^"]+)"/g)) {
    const a = decode(m[1]);
    if (/[A-Za-z]{2}/.test(a) && !known(a)) missing.push(`attr: ${a}`);
  }
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
  const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  for (const s of [title, desc].filter(Boolean).map(x => decode(x))) if (!known(s)) missing.push(`head: ${s}`);
  assert.deepEqual(missing, []);
});

test('strings looked up at runtime have German strings', () => {
  assert.deepEqual(dynamic.filter(s => !(s in dict)), []);
});

test('German strings keep their placeholders', () => {
  const bad = Object.entries(de).filter(([en, g]) => {
    const ph = s => (s.match(/\{\w+\}/g) || []).sort().join();
    return ph(en) !== ph(g);
  });
  assert.deepEqual(bad, []);
});

test('Swiss spelling: no ß', () => {
  assert.deepEqual(Object.values(dict).filter(s => s.includes('ß')), []);
});
