// A tiny MQTT 3.1.1 client over WebSocket (QoS 0 only), used as a fallback route when a direct
// WebRTC connection between a phone and the big screen cannot be opened (strict routers, mobile data...).
// Messages go through free public MQTT brokers, so they are not private: only game moves travel this way.

export const BROKERS = [
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://broker.emqx.io:8084/mqtt',
];

const enc = new TextEncoder(), dec = new TextDecoder();
const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(type, body) {
  const len = []; let n = body.length;
  do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; len.push(d); } while (n > 0);
  return new Uint8Array([type, ...len, ...body]);
}

export class Mqtt {
  // will: { topic, payload } sent by the broker if we vanish
  constructor(url, { clientId, will, keepAlive = 20 } = {}) {
    Object.assign(this, { url, will, keepAlive });
    this.clientId = clientId || 'tc' + Math.random().toString(36).slice(2, 12);
    this.handlers = new Map(); this.onclose = null; this.connected = false; this.pid = 1;
  }

  connect(timeout = 6000) {
    return new Promise((ok, fail) => {
      const ws = this.ws = new WebSocket(this.url, ['mqtt']);
      ws.binaryType = 'arraybuffer';
      const timer = setTimeout(() => { fail(new Error('timeout')); ws.close(); }, timeout);
      ws.onopen = () => {
        const flags = 0x02 | (this.will ? 0x04 : 0);
        const body = [...str('MQTT'), 4, flags, this.keepAlive >> 8, this.keepAlive & 255, ...str(this.clientId)];
        if (this.will) body.push(...str(this.will.topic), ...str(this.will.payload));
        ws.send(packet(0x10, body));
      };
      let buf = new Uint8Array(0);
      ws.onmessage = e => {
        const chunk = new Uint8Array(e.data), b = new Uint8Array(buf.length + chunk.length);
        b.set(buf); b.set(chunk, buf.length); buf = b;
        for (;;) { // split the stream into MQTT packets
          let len = 0, mul = 1, i = 1, byte;
          do { if (i >= buf.length) return; byte = buf[i++]; len += (byte & 127) * mul; mul *= 128; } while (byte & 128);
          if (buf.length < i + len) return;
          const type = buf[0] >> 4, body = buf.subarray(i, i + len);
          buf = buf.slice(i + len);
          if (type === 2) { // CONNACK
            clearTimeout(timer);
            if (body[1] !== 0) { fail(new Error('refused')); ws.close(); return; }
            this.connected = true;
            this.ping = setInterval(() => ws.readyState === 1 && ws.send(new Uint8Array([0xc0, 0])), this.keepAlive * 500);
            ok(this);
          } else if (type === 3) { // PUBLISH (QoS 0)
            const tl = (body[0] << 8) | body[1];
            const topic = dec.decode(body.subarray(2, 2 + tl)), payload = dec.decode(body.subarray(2 + tl));
            for (const [filter, fn] of this.handlers) if (matches(filter, topic)) try { fn(payload, topic); } catch (err) { console.warn(err); }
          }
        }
      };
      ws.onerror = () => {};
      ws.onclose = () => {
        clearTimeout(timer); clearInterval(this.ping);
        const was = this.connected; this.connected = false;
        if (!was) fail(new Error('closed')); else this.onclose?.();
      };
    });
  }

  subscribe(filter, fn) {
    this.handlers.set(filter, fn);
    const id = this.pid = (this.pid % 65535) + 1;
    this.ws.send(packet(0x82, [id >> 8, id & 255, ...str(filter), 0]));
  }
  unsubscribe(filter) {
    this.handlers.delete(filter);
    const id = this.pid = (this.pid % 65535) + 1;
    if (this.ws.readyState === 1) this.ws.send(packet(0xa2, [id >> 8, id & 255, ...str(filter)]));
  }
  publish(topic, payload, retain = false) {
    if (this.ws?.readyState !== 1) return false;
    this.ws.send(packet(0x30 | (retain ? 1 : 0), [...str(topic), ...enc.encode(payload)]));
    return true;
  }
  close() { this.connected = false; clearInterval(this.ping); try { this.ws.send(new Uint8Array([0xe0, 0])); } catch {} this.ws?.close(); }
}

function matches(filter, topic) {
  if (filter === topic) return true;
  if (filter.endsWith('/#')) return topic.startsWith(filter.slice(0, -1));
  const f = filter.split('/'), t = topic.split('/');
  return f.length === t.length && f.every((x, i) => x === '+' || x === t[i]);
}
