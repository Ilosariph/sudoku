// Tutorial pages: scripted moves on a mini board and number row built with the real board CSS.
import { caption, el, keycap, pointer, steps } from './tutorial.js';

const SOLUTION = '534678912672195348198342567859761423426853791713924856961537284287419635345286179';
const GIVEN = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';
const row = i => Math.floor(i / 9);
const col = i => i % 9;
const box = i => Math.floor(row(i) / 3) * 3 + Math.floor(col(i) / 3);
const peers = i => [...Array(81).keys()].filter(j => j !== i && (row(j) === row(i) || col(j) === col(i) || box(j) === box(i)));
const at = (r, c) => r * 9 + c;

function miniBoard(stage, size = 160) {
  const wrap = el('div', '', stage);
  Object.assign(wrap.style, { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' });
  const board = el('div', 'board', wrap);
  board.style.width = `${size}px`;
  board.style.setProperty('--cell-font', `${Math.round(size / 13)}px`);
  const cells = [...Array(81).keys()].map(i => {
    const c = el('div', `cell r${row(i)} c${col(i)}`, board);
    el('span', 'value', c);
    const notes = el('div', 'notes', c);
    for (let n = 1; n <= 9; n++) el('span', '', notes);
    return c;
  });
  let pad = null;
  return {
    cells,
    wrap,
    numpad() {
      pad = el('div', '', wrap);
      Object.assign(pad.style, { display: 'grid', gridTemplateColumns: 'repeat(9, 1fr)', gap: '3px', width: `${size + 20}px` });
      return [...Array(9).keys()].map(k => {
        const b = el('div', 'num', pad, `<span class="digit">${k + 1}</span>`);
        Object.assign(b.style, { fontSize: '0.8rem', height: '22px', display: 'grid', placeItems: 'center', minHeight: '0', padding: '0' });
        return b;
      });
    },
    // values: 81-char string ('.' = empty), sel: selected index, notes: {index: [digits]}, wrong: Set
    set(values, { sel = null, notes = {}, wrong = new Set(), hi = null, pop = -1 } = {}) {
      const related = new Set(sel != null ? peers(sel) : []);
      const selValue = hi ?? (sel != null && values[sel] !== '.' ? values[sel] : null);
      cells.forEach((c, i) => {
        const v = values[i] === '.' ? '' : values[i];
        c.firstChild.textContent = v;
        c.classList.toggle('given', GIVEN[i] !== '.');
        c.classList.toggle('selected', i === sel);
        c.classList.toggle('related', related.has(i));
        c.classList.toggle('same', !!selValue && v === selValue && i !== sel);
        c.classList.toggle('wrong', wrong.has(i));
        c.classList.toggle('popin', i === pop);
        const ns = notes[i] ?? [];
        [...c.lastChild.children].forEach((s, k) => { s.textContent = !v && ns.includes(k + 1) ? k + 1 : ''; });
      });
    },
  };
}
const put = (values, i, d) => values.slice(0, i) + d + values.slice(i + 1);

export const pages = [
  {
    title: 'The rule',
    text: 'Fill the grid so that every <b>row</b>, every <b>column</b> and every <b>3×3 box</b> contains the digits 1 to 9 exactly once. Bold digits are given. Every puzzle has exactly <b>one solution</b>.',
    scene(stage) {
      const b = miniBoard(stage, 150);
      const cap = caption(stage);
      const i = at(4, 4);
      return steps([1.2, 1.2, 1.2, 1.6], k => {
        b.set(k === 3 ? put(GIVEN, i, SOLUTION[i]) : GIVEN, { sel: i, pop: k === 3 ? i : -1 });
        b.cells.forEach((c, j) => {
          const on = [row(j) === 4, col(j) === 4, box(j) === 4][k];
          c.style.background = on ? 'var(--related)' : j === i ? 'var(--selected)' : 'transparent';
          if (k === 3) c.style.background = '';
        });
        cap.set(['Row has 4 8 3 1', 'Column has 7 9 6 2 1 8', 'Box has 6 8 3 2', 'Only 5 is left'][k]);
      });
    },
  },
  {
    title: 'Enter digits',
    text: '<b>Tap a cell</b>, then a digit in the number row below the board. The cell\'s row, column and box light up, and so does every <b>same digit</b>. On a keyboard: type <kbd>1</kbd>–<kbd>9</kbd>, arrows move.',
    scene(stage) {
      const b = miniBoard(stage, 140);
      const nums = b.numpad();
      const ptr = pointer(stage);
      const i = at(0, 2);
      const j = at(1, 1);
      return steps([0.9, 0.9, 1, 0.9, 0.9, 1.6], k => {
        let v = GIVEN;
        if (k >= 2) v = put(v, i, SOLUTION[i]);
        if (k >= 5) v = put(v, j, SOLUTION[j]);
        const sel = k === 0 ? null : k < 3 ? i : j;
        b.set(v, { sel, pop: k === 2 ? i : k === 5 ? j : -1 });
        const tap = [b.cells[i], nums[+SOLUTION[i] - 1], b.cells[i], b.cells[j], nums[+SOLUTION[j] - 1], null][k];
        if (k === 0) ptr.to(b.cells[i], { press: true });
        else if (k === 1) ptr.to(nums[+SOLUTION[i] - 1], { press: true });
        else if (k === 3) ptr.to(b.cells[j], { press: true });
        else if (k === 4) ptr.to(nums[+SOLUTION[j] - 1], { press: true });
        else if (!tap) ptr.hide();
      });
    },
  },
  {
    title: 'Notes',
    text: 'Not sure yet? Switch on <b>Notes</b> (or press <kbd>N</kbd>) and digits go in small as pencil marks – 1 top-left, 5 in the centre, 9 bottom-right. Placing a digit removes it from the notes in its row, column and box.',
    scene(stage) {
      const b = miniBoard(stage, 172);
      const key = keycap(stage);
      const i = at(6, 3);
      const j = at(6, 4);
      return steps([0.8, 0.7, 0.7, 0.7, 1.1, 1.6], k => {
        const notes = {};
        if (k >= 1) notes[i] = [5, 7].slice(0, k);
        if (k >= 3) notes[j] = k === 3 ? [3] : [3, 5, 7];
        let v = GIVEN;
        if (k >= 5) { v = put(v, i, '5'); notes[j] = [3, 7]; }
        b.set(v, { sel: k >= 5 ? i : k >= 3 ? j : i, notes, hi: k >= 5 ? '5' : null, pop: k === 5 ? i : -1 });
        key.press(['N', '5', '7', '3', '7', 'N 5'][k]);
      });
    },
  },
  {
    title: 'Lives or Normal',
    text: '<b>Lives</b>: every digit is checked at once – a wrong one turns red and costs one of <b>3 hearts</b>. <b>Normal</b>: no feedback while you type; use <b>Check</b> or <b>Show mistakes</b> when you want. Pick a difficulty from Easy to Expert.',
    scene(stage) {
      stage.style.flexDirection = 'column';
      stage.style.gap = '0.35rem';
      const lives = el('span', 'lives', stage);
      lives.style.fontSize = '1rem';
      const b = miniBoard(stage, 140);
      const i = at(0, 2);
      return steps([1, 1.8, 1.4], k => {
        lives.innerHTML = [0, 1, 2].map(n => `<span class="${k >= 1 && n === 2 ? 'lost' : ''}">&#9829;</span>`).join('');
        const v = k >= 1 ? put(GIVEN, i, '2') : GIVEN;
        b.set(v, { sel: i, wrong: k >= 1 ? new Set([i]) : new Set() });
        b.cells[i].classList.toggle('shake', k === 1);
      });
    },
  },
  {
    title: 'Tools',
    text: '<b>Undo</b>, <b>Erase</b> (<kbd>⌫</kbd>), <b>Hint</b> fills in one cell, the timer can be <b>paused</b>. Games save themselves. The 📷 button <b>scans a printed sudoku</b> from a photo, right in the browser. <kbd>?</kbd> opens this guide.',
    scene(stage) {
      const b = miniBoard(stage, 150);
      const cap = caption(stage);
      const order = [at(0, 2), at(1, 1), at(1, 2), at(0, 3), at(2, 0)];
      return steps([0.8, ...order.map(() => 0.6), 1.6], k => {
        let v = GIVEN;
        order.slice(0, k).forEach(i => { v = put(v, i, SOLUTION[i]); });
        b.set(v, { sel: order[k - 1] ?? null, pop: order[k - 1] ?? -1 });
        cap.set(k ? 'Hint' : '');
      });
    },
  },
];
