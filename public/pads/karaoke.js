import { once, countdown, escH } from './kit.js';

// Karaoke: the singer's phone listens to the microphone (volume and pitch, ten times a second) and sends it in small
// batches; the others vote with stars when the song ends.
let mic = null; // { ctx, stream, an, buf, timer }
function stopMic() { if (!mic) return; clearInterval(mic.timer); mic.stream.getTracks().forEach(t => t.stop()); mic.ctx.close(); mic = null; }
async function startMic(onBatch) {
  stopMic();
  if (!navigator.mediaDevices?.getUserMedia) return false;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const ctx = new AudioContext(), src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser();
    an.fftSize = 2048; src.connect(an);
    const buf = new Float32Array(an.fftSize); let batch = [];
    mic = { ctx, stream, an, buf, t0: performance.now() };
    mic.timer = setInterval(() => {
      // the song screen is gone (game over, left the game): stop listening
      if (performance.now() - mic.t0 > 4000 && !document.querySelector('.kastop')) return stopMic();
      an.getFloatTimeDomainData(buf);
      let rms = 0; for (const x of buf) rms += x * x; rms = Math.sqrt(rms / buf.length);
      batch.push([Math.min(1, rms * 5), rms > 0.012 ? pitch(buf, ctx.sampleRate) : 0]);
      if (batch.length >= 5) { onBatch(batch); batch = []; }
    }, 100);
    return true;
  } catch { return false; }
}
// autocorrelation pitch estimate (Hz) of a sung note, 0 when unclear
function pitch(buf, rate) {
  const n = buf.length, min = Math.floor(rate / 1000), max = Math.floor(rate / 70);
  let best = 0, bestK = 0;
  for (let k = min; k < max; k++) { let s = 0; for (let i = 0; i < n - k; i += 2) s += buf[i] * buf[i + k]; if (s > best) { best = s; bestK = k; } }
  let e = 0; for (let i = 0; i < n; i += 2) e += buf[i] * buf[i];
  return bestK && best / e > 0.35 ? Math.round(rate / bestK) : 0;
}

export default {
  mount(area) { area.innerHTML = '<div class="kinfo"></div><div class="kmain"></div>'; },
  update(area, ctx) {
    const st = ctx.st, t = ctx.t, main = area.querySelector('.kmain');
    area.querySelector('.kinfo').innerHTML = `<div class="ppbig"><b>${st.score}</b><span>${t('y.pts')}</span></div><div class="score"><span class="ktime"></span></div>`;
    countdown(area.querySelector('.ktime'), st.left);
    if (!(st.me && st.phase === 'sing')) stopMic();
    once(main, st.key, () => {
      if (st.me && st.phase === 'ready') {
        main.innerHTML = `<div class="kbig">🎤</div><p class="kp">${t('ka.how')}</p><button class="btn primary big kago">🎤 ${t('ka.start')}</button><button class="btn ghost kanomic">${t('ka.noMic')}</button>`;
        main.querySelector('.kago').onclick = async () => {
          const ok = await startMic(v => ctx.send({ t: 'act', a: 'mic', v }));
          if (!ok) ctx.toast(t('ka.micFail'));
          ctx.send({ t: 'act', a: 'go', mic: ok });
        };
        main.querySelector('.kanomic').onclick = () => ctx.send({ t: 'act', a: 'go', mic: false });
      } else if (st.me && st.phase === 'sing') {
        main.innerHTML = `<div class="kabig">🎶</div><p class="kp">${t('ka.singNow')}</p><button class="btn big kastop">⏹ ${t('ka.stop')}</button>`;
        main.querySelector('.kastop').onclick = () => ctx.send({ t: 'act', a: 'stop' });
      } else if (st.phase === 'vote' && !st.me && !st.voted) {
        main.innerHTML = `<p class="kp">${t('ka.rate', { name: escH(st.turnName) })}</p><div class="kastars">${[1, 2, 3, 4, 5].map(n => `<button data-n="${n}">⭐</button>`).join('')}</div>`;
        main.querySelector('.kastars').onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; ctx.vibrate(20); ctx.send({ t: 'act', a: 'star', n: +b.dataset.n }); };
      } else if (st.phase === 'result' && st.result) {
        main.innerHTML = `<div class="kbig">🏅</div><p class="kp">${t('ka.result', { name: escH(st.turnName), n: st.result.total })}</p>`;
      } else main.innerHTML = `<div class="kbig">${st.phase === 'sing' ? '👂' : '⏳'}</div><p class="kp">${st.phase === 'sing' ? t('ka.listen', { name: escH(st.turnName) }) : st.voted ? '⭐'.repeat(st.voted) : t('ka.next', { name: escH(st.turnName) })}</p>`;
    });
  },
};
