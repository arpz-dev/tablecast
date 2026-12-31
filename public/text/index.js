// Every extra dictionary, merged into one per language (i18n.js adds them to its own).
import core from './core.js';
import connect4 from './connect4.js';
import checkers from './checkers.js';
import reversi from './reversi.js';
import battleship from './battleship.js';
import yacht from './yacht.js';
import bowling from './bowling.js';
import pingpong from './pingpong.js';
import darts from './darts.js';
import solo from './solo.js';
import more from './more.js';
import motion from './motion.js';
import games2 from './games2.js';
import games3 from './games3.js';
import games4 from './games4.js';
import games5 from './games5.js';
import games6 from './games6.js';
import games7 from './games7.js';
import home from './home.js';

const EXTRA = {};
for (const part of [core, connect4, checkers, reversi, battleship, yacht, bowling, pingpong, darts, solo, more, motion, games2, games3, games4, games5, games6, games7, home])
  for (const [lang, dict] of Object.entries(part)) Object.assign(EXTRA[lang] ||= {}, dict);
export default EXTRA;
