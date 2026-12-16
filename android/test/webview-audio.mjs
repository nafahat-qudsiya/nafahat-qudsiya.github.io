// اختبار آلي داخل محاكي أندرويد: يفتح موضوع «محبة النبي ﷺ» الأول ويشغّل الصوت ويتحقق من التظليل.
// يتصل بالـWebView عبر Chrome DevTools Protocol (المنفذ 9222 بعد adb forward).
const list = await (await fetch('http://127.0.0.1:9222/json')).json();
const pg = list.find(p => p.type === 'page' && /appassets/.test(p.url)) || list[0];
if (!pg) { console.error('NO PAGE', list); process.exit(2); }
console.log('page:', pg.url);
const ws = new WebSocket(pg.webSocketDebuggerUrl);
await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
let id = 0; const pend = new Map(); const logs = [];
ws.onmessage = ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
  if (m.method === 'Runtime.consoleAPICalled') logs.push('console.' + m.params.type + ': ' + m.params.args.map(a => a.value ?? a.description).join(' '));
  if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  if (m.method === 'Log.entryAdded') logs.push('log.' + m.params.entry.level + ': ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
};
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Runtime.enable'); await send('Log.enable');
const ev = async (fn) => {
  const r = await send('Runtime.evaluate', { expression: `(${fn})()`, awaitPromise: true, returnByValue: true, userGesture: true });
  return r.result?.result?.value ?? r.result?.exceptionDetails ?? r;
};
console.log('UA:', await ev(() => navigator.userAgent));

const result = await ev(async () => {
  const sl = ms => new Promise(r => setTimeout(r, ms));
  const byText = t => [...document.querySelectorAll('button')].find(b => b.textContent.trim().startsWith(t)) || { click() {} };
  const q = s => document.querySelector(s) || { click() {}, textContent: undefined };
  const out = {};
  await sl(1500);
  byText('العربية').click(); await sl(300);
  byText('دخول').click(); await sl(1200);
  byText('تخط').click(); await sl(800);
  q('[data-v="lib"]').click(); await sl(1500);
  if (!document.querySelector('[data-open="mahabba|m1"]')) { q('[data-book="mahabba"]').click(); await sl(1500); }
  q('[data-open="mahabba|m1"]').click();
  for (let k = 0; k < 100 && !document.querySelector('.rp-b'); k++) await sl(200);
  out.bar = !!document.querySelector('.rplay');
  out.words = document.querySelectorAll('.rw').length;
  out.timeBefore = q('.rp-t').textContent;
  q('.rp-b').click(); await sl(6000);
  out.app_time5s = q('.rp-t').textContent;
  out.ra = (typeof RA !== 'undefined' && RA) ? { t: RA.a.currentTime, paused: RA.a.paused, src: String(RA.a.src).slice(0, 24), err: RA.a.error && RA.a.error.code, rs: RA.a.readyState } : 'none';
  let fr = 0; const fc = () => { fr++; if (fr < 1000) requestAnimationFrame(fc) }; requestAnimationFrame(fc); await sl(1000); out.rafPerSec = fr;
  out.app_word5s = q('.rw.on').textContent || '(none)';
  const rng = document.querySelector('.rp-r');
  if (rng) { rng.value = 60 / 119.27 * 100; rng.dispatchEvent(new Event('input')); await sl(2000); }
  out.app_afterSeek60 = q('.rp-t').textContent + ' ' + (q('.rw.on').textContent || '(none)');
  q('.rp-b').click(); await sl(300);
  // مقارنة طرق التشغيل
  const probe = async (src, label) => {
    const a = new Audio(src);
    try { await a.play(); await sl(1500); const t1 = a.currentTime; a.currentTime = 60; await sl(1200); const t2 = a.currentTime; a.pause(); return `${label}: ok t1=${t1.toFixed(2)} afterSeek=${t2.toFixed(2)} dur=${a.duration}`; }
    catch (e) { return `${label}: ERR ${e.name} ${e.message} code=${a.error && a.error.code} ${a.error && a.error.message}`; }
  };
  out.probe_direct = await probe('mahabba-m1.mp3', 'direct');
  try {
    const r = await fetch('mahabba-m1.mp3'); const bl = await r.blob();
    out.fetch = `status=${r.status} type=${r.headers.get('content-type')} blobType=${bl.type} size=${bl.size}`;
    out.probe_blob = await probe(URL.createObjectURL(bl), 'blob');
    const ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume();
    const buf = await ctx.decodeAudioData(await new Response(bl).arrayBuffer());
    const s = ctx.createBufferSource(); s.buffer = buf; s.connect(ctx.destination); const t0 = ctx.currentTime; s.start(0, 60); await sl(1500); s.stop();
    out.probe_webaudio = `webaudio: ok dur=${buf.duration.toFixed(1)} advanced=${(ctx.currentTime - t0).toFixed(2)} state=${ctx.state}`;
  } catch (e) { out.probe_err = e.name + ' ' + e.message; }
  return out;
});
console.log(JSON.stringify(result, null, 2));
console.log('--- page logs ---\n' + logs.join('\n'));
ws.close();
const ok = result && result.bar && result.app_word5s && result.app_word5s !== '(none)' && !/^0:00/.test(result.app_time5s || '0:00');
console.log(ok ? 'RESULT: AUDIO OK' : 'RESULT: AUDIO FAILED');
process.exit(ok ? 0 : 1);
