import { startDarts } from './darts.js';
import { startLawn } from './lawn.js';
import { showNews } from './news.js';

const byId = (id) => document.getElementById(id);

startLawn({ canvas: byId('lawn'), button: byId('lawn-run'), note: byId('lawn-note') });
startDarts({ canvas: byId('board'), grip: byId('board-grip'), button: byId('board-throw'), note: byId('board-note') });

// If this fails, the stories already in the page stay, under their own date.
showNews({ url: 'data/news.json', date: byId('news-date'), list: byId('news-list') })
  .catch((error) => console.warn('Kept the built-in stories:', error));
