// Minimal CDP screenshot driver (Node 22 stdlib only): navigate, wait, capture.
// Usage: node shot.js <url> <out.jpg> [waitMs]
import { writeFileSync } from 'node:fs';

const [url, out, waitArg] = process.argv.slice(2);
const waitMs = Number(waitArg) || 3000;
const port = 9222;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getTarget() {
  for (let i = 0; i < 30; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === 'page');
      if (page) return page;
    } catch { /* chrome still starting */ }
    await sleep(500);
  }
  throw new Error('no CDP page target found');
}

const target = await getTarget();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});
let nextId = 1;
const pending = new Map();
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message));
    else resolve(msg.result);
  }
};
function send(method, params) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params: params || {} }));
  });
}

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
await sleep(waitMs);
const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
writeFileSync(out, Buffer.from(shot.data, 'base64'));
console.log(`saved ${out}`);
ws.close();
process.exit(0);
