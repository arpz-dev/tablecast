// Flat flags with rounded corners for the language picker, drawn as SVG (60 × 42).
const W = 60, H = 42;
const hz = (...c) => c.map((f, i) => `<rect y="${i * H / c.length}" width="${W}" height="${H / c.length + 0.5}" fill="${f}"/>`).join('');
const vt = (...c) => c.map((f, i) => `<rect x="${i * W / c.length}" width="${W / c.length + 0.5}" height="${H}" fill="${f}"/>`).join('');

const ART = {
  es: `<rect width="60" height="42" fill="#c60b1e"/><rect y="10.5" width="60" height="21" fill="#ffc400"/>
    <g transform="translate(17 21)"><rect x="-5" y="-6" width="10" height="11" rx="2" fill="#c60b1e"/><rect x="-5" y="-6" width="5" height="5.5" fill="#ffc400" opacity=".6"/><rect x="-8" y="-6" width="2" height="11" fill="#9b9b9b"/><rect x="6" y="-6" width="2" height="11" fill="#9b9b9b"/><path d="M-5 -6 Q0 -11 5 -6Z" fill="#c60b1e"/></g>`,
  en: `<rect width="60" height="42" fill="#012169"/><path d="M0 0 L60 42 M60 0 L0 42" stroke="#fff" stroke-width="8"/>
    <path d="M0 0 L60 42 M60 0 L0 42" stroke="#c8102e" stroke-width="3"/><path d="M30 0 V42 M0 21 H60" stroke="#fff" stroke-width="12"/><path d="M30 0 V42 M0 21 H60" stroke="#c8102e" stroke-width="6.5"/>`,
  fr: vt('#0055a4', '#ffffff', '#ef4135'),
  pt: `<rect width="60" height="42" fill="#da291c"/><rect width="24" height="42" fill="#046a38"/><circle cx="24" cy="21" r="8.5" fill="#ffe100"/><circle cx="24" cy="21" r="5.5" fill="#fff"/><path d="M20.5 17 H27.5 V22 Q24 27 20.5 22Z" fill="#da291c"/>`,
  it: vt('#009246', '#ffffff', '#ce2b37'),
  de: hz('#1a1a1a', '#dd0000', '#ffce00'),
  ca: hz('#fcdd09', '#da121a', '#fcdd09', '#da121a', '#fcdd09', '#da121a', '#fcdd09', '#da121a', '#fcdd09'),
  gl: `<rect width="60" height="42" fill="#fff"/><path d="M-2 -1 L62 43" stroke="#0099cc" stroke-width="10"/>`,
  eu: `<rect width="60" height="42" fill="#d52b1e"/><path d="M0 0 L60 42 M60 0 L0 42" stroke="#009b48" stroke-width="5"/><path d="M30 0 V42 M0 21 H60" stroke="#fff" stroke-width="5"/>`,
  nl: hz('#ae1c28', '#ffffff', '#21468b'),
  pl: hz('#ffffff', '#dc143c'),
  ro: vt('#002b7f', '#fcd116', '#ce1126'),
};

const cache = {};
export function flagSrc(code) {
  return cache[code] ||= 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><clipPath id="r"><rect width="${W}" height="${H}" rx="8"/></clipPath>` +
    `<g clip-path="url(#r)">${ART[code] || '<rect width="60" height="42" fill="#888"/>'}</g>` +
    `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="7.5" fill="none" stroke="#000" stroke-opacity=".18"/></svg>`);
}
export const flag = (code, cls = 'flag') => `<img class="${cls}" src="${flagSrc(code)}" alt="" draggable="false">`;
