// Karaoke: sing any song you like into your phone. The phone listens (volume and pitch) and the big screen draws your
// voice live; holding notes steadily and singing the whole time scores up to 50. Then everyone else gives you 1 to 5
// stars, worth up to 50 more. No lyrics are shown: you pick the song.
import { msg } from './common.js';
import { Timed } from './party.js';

const READY = 30000, SING = 45000, VOTE = 20000, RESULT = 6000;

export default class Karaoke extends Timed {
  static meta = { cat: 'party', tag: 'new', name: 'Karaoke', min: 1, max: 10, botFill: 2, players: '1-10' };
  constructor(seats, opts) {
    super(seats, opts);
    const n = this.players.length; this.turns = n * (n <= 2 ? 2 : 1); this.turnN = 0; this.cur = -1;
    this.nextTurn();
  }
  get singer() { return this.players[this.cur]; }
  nextTurn() {
    if (this.turnN >= this.turns) return this.finish('ka.win');
    this.cur = this.turnN % this.players.length; this.turnN++;
    this.trail = []; this.stats = { n: 0, voiced: 0, steady: 0, last: 0 }; this.mic = true; this.votes = {}; this.result = null;
    this.clearBots(); this.setPhase('ready', READY); this.msg = msg('ka.ready', { name: this.singer.name });
    if (this.singer.bot) this.singer.botAt = this.now + 2500;
  }
  go() { this.setPhase('sing', SING); this.msg = msg('ka.singing', { name: this.singer.name }); if (this.singer.bot) { this.botSong = { base: 180 + Math.random() * 120, t: 0, skill: 0.35 + Math.random() * 0.6 }; this.singer.botAt = this.now + 500; } }
  // samples: [[level 0-1, pitch Hz or 0], ...] every 100 ms
  feed(samples) {
    for (const s of samples.slice(0, 20)) {
      const v = Math.max(0, Math.min(1, +s[0] || 0)), f = Math.max(0, Math.min(1500, +s[1] || 0));
      const st = this.stats; st.n++;
      if (v > 0.06 && f > 60) {
        st.voiced++;
        if (st.last && Math.abs(12 * Math.log2(f / st.last)) < 1) st.steady++;
        st.last = f;
      } else st.last = 0;
      this.trail.push([+v.toFixed(2), Math.round(f)]);
    }
    if (this.trail.length > 450) this.trail.splice(0, this.trail.length - 450);
  }
  machine() { const s = this.stats; if (!this.mic) return null; if (!s.n) return 0; return Math.round(Math.min(1, s.voiced / s.n / 0.7) * 25 + (s.voiced ? Math.min(1, s.steady / s.voiced / 0.6) : 0) * 25); }
  toVote() {
    this.clearBots(); this.setPhase('vote', VOTE); this.msg = msg('ka.vote', { name: this.singer.name });
    this.planBots(this.players.filter(p => p !== this.singer), 1500, 6000);
    if (!this.voters().length && !this.players.some(p => p.bot && p !== this.singer)) this.score();
  }
  voters() { return this.players.filter(p => p !== this.singer && !p.bot); }
  score() {
    const vs = Object.values(this.votes), stars = vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : 3;
    const m = this.machine(), fans = Math.round(stars * 10), total = m == null ? fans * 2 : m + fans;
    this.singer.score += total; this.result = { machine: m, stars: +stars.toFixed(1), total };
    this.clearBots(); this.setPhase('result', RESULT); this.msg = msg('ka.got', { name: this.singer.name, n: total });
  }
  timeout() {
    if (this.phase === 'ready') this.go();
    else if (this.phase === 'sing') this.toVote();
    else if (this.phase === 'vote') this.score();
    else this.nextTurn();
  }
  action(pid, m) {
    const p = this.of(pid); if (!p || this.over) return;
    if (p === this.singer) {
      if (m.a === 'go' && this.phase === 'ready') { this.mic = m.mic !== false; return void this.go(); }
      if (m.a === 'mic' && this.phase === 'sing' && Array.isArray(m.v)) { this.feed(m.v); return; }
      if (m.a === 'stop' && this.phase === 'sing') return void this.toVote();
    } else if (m.a === 'star' && this.phase === 'vote') {
      this.votes[p.id] = Math.max(1, Math.min(5, m.n | 0));
      if (this.voters().every(v => this.votes[v.id]) && this.players.filter(x => x.bot && x !== this.singer).every(b => this.votes[b.id])) this.score();
      return { push: true };
    }
  }
  botAct(b) {
    if (b === this.singer) {
      if (this.phase === 'ready') return this.go();
      if (this.phase === 'sing') {
        // a made-up melody: notes held for a while, small wobbles, breaths now and then
        const s = this.botSong, out = [];
        for (let k = 0; k < 5; k++) {
          s.t++; if (s.t % 8 === 0) s.note = s.base * Math.pow(2, [0, 2, 4, 5, 7, 4, 2][Math.floor(Math.random() * 7)] / 12);
          const breath = s.t % 37 > 33 - (1 - s.skill) * 14;
          out.push(breath ? [0.01, 0] : [0.3 + Math.random() * 0.4, (s.note || s.base) * (1 + (Math.random() - 0.5) * (0.02 + (1 - s.skill) * 0.16))]);
        }
        this.feed(out); b.botAt = this.now + 500;
      }
    } else if (this.phase === 'vote' && !this.votes[b.id]) {
      this.votes[b.id] = 3 + Math.floor(Math.random() * 3);
      if (this.voters().every(v => this.votes[v.id]) && this.players.filter(x => x.bot && x !== this.singer).every(x => this.votes[x.id])) this.score();
    }
  }
  publicState() {
    return { ...this.base(), players: this.players.map(p => ({ ...this.pubPlayer(p), voted: !!this.votes[p.id] })), cur: this.cur, turnId: this.singer?.id, trail: this.trail, mic: this.mic,
      live: this.phase === 'sing' ? this.machine() : null, result: this.result, turn: this.turnN, turns: this.turns };
  }
  phonePublic() { const s = this.publicState(); delete s.trail; return s; }
  privateState(pid) {
    const p = this.of(pid); if (!p) return { spectator: true, msg: this.msg };
    const me = p === this.singer;
    return { ...this.base(), myTurn: (me && (this.phase === 'ready' || this.phase === 'sing')) || (!me && this.phase === 'vote' && !this.votes[p.id]), turnName: this.singer?.name, me, score: p.score,
      voted: this.votes[p.id] || 0, result: this.result, key: `${this.turnN}:${this.phase}` };
  }
}
