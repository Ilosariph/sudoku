// Language support (English / German) shared by the siwi.li games (copied,
// not imported) – keep the copies in sync.
//
// English source text is the key: t with "Play again" gives "Nochmals spielen"
// when German is active, else the text itself. Placeholders in braces:
// "{name} wins!" with { name } as second argument.
// German strings live in the game's own ./de.js (default export: { en: de }),
// shared UI strings in COMMON below. Swiss spelling (ss, no ß).
//
// Language: ?lang=en|de (from the landing page, saved and stripped from the
// URL) → saved choice (localStorage 'lang') → browser language → English.
// On import the static page is translated: <html lang>, title, meta
// description, every text node and title/placeholder/aria-label attribute
// whose text is a key, and the innerHTML of [data-i18n] elements (for text
// with inline markup). #langToggle switches language and reloads the page.
import de from './de.js';

export const COMMON = {
  'How to play': 'Spielanleitung',
  'How to play (?)': 'Spielanleitung (?)',
  Back: 'Zurück',
  Next: 'Weiter',
  'Got it': 'Verstanden',
  Close: 'Schliessen',
  'Close (Esc)': 'Schliessen (Esc)',
  'Toggle dark mode': 'Dunkelmodus umschalten',
  'Toggle theme': 'Design umschalten',
  Menu: 'Menü',
  Settings: 'Einstellungen',
};

const KEY = 'lang';
const LANGS = ['en', 'de'];
const hasDom = typeof document !== 'undefined';

function store(v) {
  try {
    if (v === undefined) return localStorage.getItem(KEY);
    localStorage.setItem(KEY, v);
  } catch { /* storage blocked */ }
  return null;
}

function pick() {
  if (!hasDom) return 'en';
  try {
    const url = new URL(location.href);
    const q = url.searchParams.get('lang');
    if (q !== null) {
      if (LANGS.includes(q)) store(q);
      url.searchParams.delete('lang');
      history.replaceState(history.state, '', url);
    }
  } catch { /* ignore */ }
  const saved = store();
  if (LANGS.includes(saved)) return saved;
  const prefs = navigator.languages?.length ? navigator.languages : [navigator.language || ''];
  const first = prefs.map(l => l.slice(0, 2).toLowerCase()).find(l => LANGS.includes(l));
  return first || 'en';
}

export const lang = pick();
export const isDe = lang === 'de';
const dict = isDe ? { ...COMMON, ...de } : {};

export function t(s, vars) {
  let r = dict[s] ?? s;
  if (vars) r = r.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return r;
}

// Number formatting in the active language (1'234 in Swiss German).
export const fmt = n => n.toLocaleString(isDe ? 'de-CH' : 'en');

const ATTRS = ['title', 'placeholder', 'aria-label'];

export function translateDom(root = document) {
  if (!isDe) return;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: n => (n.parentElement?.closest('script, style, [data-i18n], [data-i18n-skip]')
      ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  for (const n of nodes) {
    const s = n.nodeValue.trim();
    if (s && s in dict) n.nodeValue = n.nodeValue.replace(s, dict[s]);
  }
  for (const a of ATTRS) {
    root.querySelectorAll(`[${a}]`).forEach(e => {
      const v = e.getAttribute(a);
      if (v in dict) e.setAttribute(a, dict[v]);
    });
  }
  root.querySelectorAll('[data-i18n]').forEach(e => {
    const s = e.innerHTML.trim().replace(/\s+/g, ' ');
    if (s in dict) e.innerHTML = dict[s];
  });
}

if (hasDom) {
  document.documentElement.lang = lang;
  if (isDe) {
    if (document.title in dict) document.title = dict[document.title];
    const meta = document.querySelector('meta[name="description"]');
    if (meta && meta.content in dict) meta.content = dict[meta.content];
    translateDom();
  }
  const btn = document.getElementById('langToggle');
  if (btn) {
    const other = isDe ? 'en' : 'de';
    btn.textContent = other.toUpperCase();
    btn.title = isDe ? 'Switch to English' : 'Auf Deutsch wechseln';
    btn.setAttribute('aria-label', btn.title);
    btn.lang = other;
    btn.addEventListener('click', () => {
      store(other);
      location.reload();
    });
  }
}
