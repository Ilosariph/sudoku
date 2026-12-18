import { Game } from './game.js';
import { UI } from './ui.js';
import { ScanView } from './scan-ui.js';
import { createTutorial } from './tutorial.js';
import { pages as howtoPages } from './howto.js';

const game = new Game();
const ui = new UI(game);
new ScanView(game, ui);

if (!game.restore()) game.newGame('lives', 'easy');
ui.render();

// How to play: pauses a running game while open.
createTutorial({ pages: howtoPages, button: document.querySelector('#help-btn'), onOpen: () => ui.setPaused(true) });
