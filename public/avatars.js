// Avatars: every player is the same doll (public/doll.js) with their own skin, hair, sex and costume.
// Players store a doll code like "d2f3a"; bots use 'bot'. Older avatar values map to a stable random doll.
import { parseDoll, dollFrom, dollURL, dollNow } from './doll.js';

const BOT = new URL('./avatars/bot.webp', import.meta.url).href;
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
export const avatarId = v => v === 'bot' || v === '🤖' ? 'bot' : parseDoll(v) ? v : dollFrom(v || 'x');
// Promise of an image URL (used for 3D textures)
export const avatarURL = v => { const id = avatarId(v); return id === 'bot' ? Promise.resolve(BOT) : dollURL(id); };
// URL right now if it is ready (otherwise a blank image that fills in by itself, see below)
export const avatarSrc = v => { const id = avatarId(v); return id === 'bot' ? BOT : dollNow(id) || BLANK; };

// <img> to drop into HTML wherever an avatar is shown
export function av(v, cls = 'avi') {
  const id = avatarId(v), src = avatarSrc(id);
  if (src === BLANK) dollURL(id).then(fill);
  return `<img class="${cls}" src="${src}" data-av="${id}" alt="" draggable="false">`;
}
function fill() {
  for (const im of document.querySelectorAll('img[data-av]')) if (im.getAttribute('src') === BLANK) {
    const u = avatarSrc(im.dataset.av); if (u !== BLANK) im.src = u;
  }
}
// avatars put on the page after their image was drawn, or while it was being drawn
if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined')
  new MutationObserver(() => { if (document.querySelector(`img[data-av][src="${BLANK}"]`)) fill(); }).observe(document.documentElement, { childList: true, subtree: true });
