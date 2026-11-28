/* Ortak araçlar ve oyun kayıt sistemi.
 *
 * Her oyun şu yapıdadır:
 *   reg({ id, name, icon, cat, desc, better: 'high'|'low', duel?: true,
 *         start(el, ctx) { ... ctx.finish(skor, 'gösterilecek metin') } })
 *
 * ctx: rng (tohumlu rastgele — iki oyuncuda aynı), hud({...}), interval, timeout,
 *      on(hedef, olay, fn), key(fn), loop(fn(dt)), timer(sn, onEnd), finish(skor, metin)
 *      Düello oyunlarında ayrıca: multi, me (0|1), send(veri), onMove(fn)
 */
const Games = [];
function reg(g) { Games.push(g); }

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const U = {
  ri: (rng, a, b) => a + Math.floor(rng() * (b - a + 1)),
  pick: (rng, arr) => arr[Math.floor(rng() * arr.length)],
  shuffle(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  },
  lower: s => String(s).toLocaleLowerCase('tr').trim(),
  h(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k in e && typeof v !== 'string') e[k] = v;
      else e.setAttribute(k, v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : String(c));
    return e;
  },
  flash(el, ok) {
    el.classList.remove('flash-ok', 'flash-no'); void el.offsetWidth;
    el.classList.add(ok ? 'flash-ok' : 'flash-no');
  },
  _ac: null,
  muted: localStorage.getItem('oa_mute') === '1',
  beep(freq = 440, dur = 0.12, type = 'sine', vol = 0.08) {
    if (U.muted) return;
    try {
      U._ac = U._ac || new (window.AudioContext || window.webkitAudioContext)();
      const ac = U._ac, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = freq; g.gain.value = vol;
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
    } catch (e) { /* ses yoksa sorun değil */ }
  },
  // Kaydırma (swipe) algılama: fn('up'|'down'|'left'|'right')
  swipe(ctx, el, fn) {
    let sx = 0, sy = 0;
    ctx.on(el, 'touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    ctx.on(el, 'touchend', e => {
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      fn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    });
  },
  dirFromKey(e) {
    return { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' }[e.key];
  },
  // Standart "süreli, +1 / -1" oyun döngüsü için yardımcı
  scoreText: (n, unit = 'puan') => `${n} ${unit}`,
};

function makeCtx(el, opts) {
  const cleanups = [];
  let done = false, moveHandler = null;
  const hudEl = opts.hudEl;
  const ctx = {
    el, rng: mulberry32(opts.seed), multi: !!opts.multi, me: opts.me || 0,
    get done() { return done; },
    hud(obj) {
      hudEl.innerHTML = '';
      for (const [k, v] of Object.entries(obj)) hudEl.append(U.h('span', { class: 'pill' }, k, U.h('b', {}, v)));
    },
    interval(fn, ms) { const id = setInterval(() => { if (!done) fn(); }, ms); cleanups.push(() => clearInterval(id)); return id; },
    timeout(fn, ms) { const id = setTimeout(() => { if (!done) fn(); }, ms); cleanups.push(() => clearTimeout(id)); return id; },
    clear(id) { clearInterval(id); clearTimeout(id); },
    on(t, ev, fn, o) { t.addEventListener(ev, fn, o); cleanups.push(() => t.removeEventListener(ev, fn, o)); },
    key(fn) {
      ctx.on(window, 'keydown', e => {
        if (done || e.target.closest && e.target.closest('#chat, .name-box')) return;
        fn(e);
      });
    },
    loop(fn) {
      let last = performance.now(), id;
      const step = now => { if (done) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; fn(dt); id = requestAnimationFrame(step); };
      id = requestAnimationFrame(step);
      cleanups.push(() => cancelAnimationFrame(id));
    },
    // Geri sayım: HUD'a 'Süre' yazar. extra() HUD'a eklenecek diğer alanları döndürür.
    timer(sec, onEnd, extra = () => ({})) {
      const end = Date.now() + sec * 1000;
      const t = {
        left: () => Math.max(0, (end + t.bonus - Date.now()) / 1000), bonus: 0,
        add(s) { t.bonus += s * 1000; },
      };
      const tick = () => {
        const l = t.left();
        ctx.hud({ 'Süre': l.toFixed(1) + 's', ...extra() });
        if (l <= 0) onEnd();
      };
      ctx.interval(tick, 100); tick();
      return t;
    },
    // Kronometre (yukarı sayar)
    stopwatch(extra = () => ({})) {
      const st = Date.now();
      const sw = { penalty: 0, sec: () => (Date.now() - st) / 1000 + sw.penalty };
      const tick = () => ctx.hud({ 'Süre': sw.sec().toFixed(1) + 's', ...extra() });
      ctx.interval(tick, 100); tick();
      return sw;
    },
    finish(score, text) {
      if (done) return;
      done = true;
      ctx.cleanup();
      opts.onFinish(score, text);
    },
    cleanup() { done = true; while (cleanups.length) { try { cleanups.pop()(); } catch (e) {} } },
    send(data) { opts.send && opts.send(data); },
    onMove(fn) { moveHandler = fn; },
    _move(data) { if (!done && moveHandler) moveHandler(data); },
  };
  return ctx;
}
