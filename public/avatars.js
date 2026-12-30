// Original avatars: little toy figures modelled and rendered in 3D (three.js) and saved as images in public/avatars/.
// Players store a short id ('a00'…'a35'); bots use 'bot'. Old emoji avatars map to one of these.

export const AVATAR_IDS = Array.from({ length: 36 }, (_, i) => 'a' + String(i).padStart(2, '0'));

const BASE = new URL('./avatars/', import.meta.url).href;
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7);
// any stored value -> a valid avatar id (old emoji avatars get a stable new one)
export const avatarId = v => v === 'bot' || v === '🤖' ? 'bot' : AVATAR_IDS.includes(v) ? v : AVATAR_IDS[hash(v || 'x') % AVATAR_IDS.length];
export const avatarSrc = v => BASE + avatarId(v) + '.webp';
// <img> to drop into HTML wherever an avatar is shown
export const av = (v, cls = 'avi') => `<img class="${cls}" src="${avatarSrc(v)}" alt="" draggable="false">`;
