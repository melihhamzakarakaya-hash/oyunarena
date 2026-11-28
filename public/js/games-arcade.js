/* ===================== ARCADE OYUNLARI ===================== */
(() => {
  const { h } = U;
  const canvas = (el, w, hh) => {
    const c = h('canvas', { class: 'gcanvas', width: w, height: hh });
    // Hem genişliğe hem yüksekliğe sığsın (mobilde HUD + başlık için pay bırak)
    c.style.width = Math.max(220, Math.min(w, window.innerWidth - 48, (window.innerHeight - 230) * w / hh)) + 'px';
    el.append(c);
    return [c, c.getContext('2d')];
  };
  const relX = (c, e) => { const b = c.getBoundingClientRect(); return (e.clientX - b.left) * c.width / b.width; };

  reg({
    id: 'snake', name: 'Yılan', icon: '🐍', cat: 'Arcade', better: 'high',
    desc: 'Elmaları ye, uza, kendine ve duvara çarpma! Yedikçe hızlanır.',
    start(el, ctx) {
      const N = 20, C = 20; const [cv, g] = canvas(el, N * C, N * C);
      el.append(h('div', { class: 'hint' }, 'Ok tuşları / WASD ya da kaydır'));
      let snake = [[10, 10], [10, 9], [10, 8]], dir = 'right', queue = [], apple, score = 0, acc = 0;
      const V = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }, OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
      const place = () => { do { apple = [U.ri(ctx.rng, 0, N - 1), U.ri(ctx.rng, 0, N - 1)]; } while (snake.some(s => s[0] === apple[0] && s[1] === apple[1])); };
      const turn = d => { const last = queue.length ? queue[queue.length - 1] : dir; if (d !== last && d !== OPP[last] && queue.length < 3) queue.push(d); };
      ctx.key(e => { const d = U.dirFromKey(e); if (d) { e.preventDefault(); turn(d); } });
      U.swipe(ctx, cv, turn);
      function step() {
        if (queue.length) dir = queue.shift();
        const [dy, dx] = V[dir], hd = [snake[0][0] + dy, snake[0][1] + dx];
        if (hd[0] < 0 || hd[1] < 0 || hd[0] >= N || hd[1] >= N || snake.slice(0, -1).some(s => s[0] === hd[0] && s[1] === hd[1])) {
          U.beep(100, .4, 'sawtooth'); return ctx.finish(score, `${score} elma`);
        }
        snake.unshift(hd);
        if (hd[0] === apple[0] && hd[1] === apple[1]) { score++; U.beep(800, .06); place(); } else snake.pop();
      }
      function draw() {
        g.fillStyle = '#0b0c1a'; g.fillRect(0, 0, cv.width, cv.height);
        g.fillStyle = '#14173a'; for (let y = 0; y < N; y++) for (let x = (y % 2); x < N; x += 2) g.fillRect(x * C, y * C, C, C);
        g.font = `${C - 2}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🍎', apple[1] * C + C / 2, apple[0] * C + C / 2 + 1);
        snake.forEach(([y, x], i) => { g.fillStyle = i ? `hsl(${150 + i * 3},70%,${50 - Math.min(20, i)}%)` : '#2ee59d'; g.fillRect(x * C + 1, y * C + 1, C - 2, C - 2); });
      }
      ctx.loop(dt => {
        acc += dt; const sp = Math.max(0.055, 0.13 - score * 0.004);
        while (acc >= sp && !ctx.done) { acc -= sp; step(); }
        draw(); ctx.hud({ 'Elma': score });
      });
      place();
    },
  });

  reg({
    id: 'flappy', name: 'Uçan Top', icon: '🐤', cat: 'Arcade', better: 'high',
    desc: 'Tıkla ya da boşluğa bas, topu borulara çarpmadan geçir. Kaç boru geçebilirsin?',
    start(el, ctx) {
      const W = 400, H = 560; const [cv, g] = canvas(el, W, H);
      let y = H / 2, vy = 0, pipes = [], t = 1.2, score = 0, started = false;
      const flap = () => { started = true; vy = -340; U.beep(660, .04, 'triangle'); };
      ctx.on(cv, 'pointerdown', flap);
      ctx.key(e => { if (e.code === 'Space' || e.key === 'ArrowUp') { e.preventDefault(); if (!e.repeat) flap(); } });
      ctx.loop(dt => {
        if (started) {
          vy += 1150 * dt; y += vy * dt; t += dt;
          if (t >= 1.45) { t = 0; pipes.push({ x: W + 10, gy: 110 + ctx.rng() * (H - 330), p: false }); }
          pipes.forEach(p => { p.x -= 170 * dt; if (!p.p && p.x + 60 < 100) { p.p = true; score++; U.beep(900, .05); } });
          pipes = pipes.filter(p => p.x > -70);
          const hit = y < 14 || y > H - 14 || pipes.some(p => 100 + 14 > p.x && 100 - 14 < p.x + 60 && (y - 14 < p.gy || y + 14 > p.gy + 155));
          if (hit) { U.beep(110, .4, 'sawtooth'); return ctx.finish(score, `${score} boru`); }
        }
        g.fillStyle = '#0e1a3a'; g.fillRect(0, 0, W, H);
        g.fillStyle = '#ffffff10'; for (let i = 0; i < 30; i++) g.fillRect((i * 97 + performance.now() / 40) % W, (i * 53) % H, 2, 2);
        pipes.forEach(p => {
          g.fillStyle = '#25c964'; g.fillRect(p.x, 0, 60, p.gy); g.fillRect(p.x, p.gy + 155, 60, H);
          g.fillStyle = '#1b9a4c'; g.fillRect(p.x - 4, p.gy - 18, 68, 18); g.fillRect(p.x - 4, p.gy + 155, 68, 18);
        });
        g.save(); g.translate(100, y); g.rotate(Math.max(-0.5, Math.min(1, vy / 600)));
        g.fillStyle = '#ffd400'; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(5, -4, 4, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(6, -4, 2, 0, 7); g.fill();
        g.fillStyle = '#ff8a00'; g.fillRect(10, 1, 9, 5); g.restore();
        g.fillStyle = '#fff'; g.font = 'bold 42px sans-serif'; g.textAlign = 'center'; g.fillText(score, W / 2, 60);
        if (!started) { g.font = '20px sans-serif'; g.fillText('Başlamak için tıkla / boşluk', W / 2, H / 2 + 60); }
        ctx.hud({ 'Boru': score });
      });
    },
  });

  reg({
    id: 'dodge', name: 'Meteor Yağmuru', icon: '☄️', cat: 'Arcade', better: 'high',
    desc: 'Gökten düşen meteorlardan kaç! Ne kadar uzun hayatta kalırsan o kadar iyi.',
    start(el, ctx) {
      const W = 400, H = 520; const [cv, g] = canvas(el, W, H);
      el.append(h('div', { class: 'hint' }, '← → / A D tuşları ya da fareyi/parmağını sürükle'));
      let px = W / 2, rocks = [], t = 0, spawn = 0, keys = {};
      ctx.key(e => { const d = U.dirFromKey(e); if (d === 'left' || d === 'right') { e.preventDefault(); keys[d] = true; } });
      ctx.on(window, 'keyup', e => { const d = U.dirFromKey(e); if (d) keys[d] = false; });
      const follow = e => { px = Math.max(16, Math.min(W - 16, relX(cv, e))); };
      ctx.on(cv, 'pointermove', follow); ctx.on(cv, 'pointerdown', follow);
      ctx.loop(dt => {
        t += dt; spawn -= dt;
        if (keys.left) px -= 330 * dt; if (keys.right) px += 330 * dt; px = Math.max(16, Math.min(W - 16, px));
        if (spawn <= 0) { spawn = Math.max(0.16, 0.7 - t * 0.017); const r = 10 + ctx.rng() * 18; rocks.push({ x: ctx.rng() * W, y: -30, r, v: 160 + t * 6 + ctx.rng() * 120 }); }
        rocks.forEach(o => o.y += o.v * dt); rocks = rocks.filter(o => o.y < H + 40);
        if (rocks.some(o => Math.hypot(o.x - px, o.y - (H - 30)) < o.r + 13)) { U.beep(100, .5, 'sawtooth'); const s = +t.toFixed(1); return ctx.finish(s, `${s} saniye hayatta kaldın`); }
        g.fillStyle = '#090a18'; g.fillRect(0, 0, W, H);
        rocks.forEach(o => { g.fillStyle = '#ff7a3d'; g.beginPath(); g.arc(o.x, o.y, o.r, 0, 7); g.fill(); g.fillStyle = '#ffb07a55'; g.beginPath(); g.arc(o.x, o.y - o.r * 0.9, o.r * 0.7, 0, 7); g.fill(); });
        g.font = '30px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🚀', px, H - 30);
        ctx.hud({ 'Süre': t.toFixed(1) + 's' });
      });
    },
  });

  reg({
    id: 'breakout', name: 'Tuğla Kır', icon: '🧱', cat: 'Arcade', better: 'high',
    desc: 'Raketle topu sektir, tüm tuğlaları kır. 3 canın var.',
    start(el, ctx) {
      const W = 420, H = 520; const [cv, g] = canvas(el, W, H);
      let pad = W / 2, lives = 3, score = 0, keys = {}, ball, stuck = true;
      const R = 6, COLS = 8, ROWS = 6, BW = (W - 20) / COLS, BH = 18;
      let bricks = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) bricks.push({ x: 10 + c * BW, y: 50 + r * (BH + 4), r, alive: true });
      const reset = () => { stuck = true; ball = { x: pad, y: H - 46, vx: (ctx.rng() < .5 ? -1 : 1) * 150, vy: -300 }; };
      const launch = () => { stuck = false; };
      ctx.key(e => { const d = U.dirFromKey(e); if (d === 'left' || d === 'right') { e.preventDefault(); keys[d] = true; } if (e.code === 'Space') { e.preventDefault(); launch(); } });
      ctx.on(window, 'keyup', e => { const d = U.dirFromKey(e); if (d) keys[d] = false; });
      ctx.on(cv, 'pointermove', e => { pad = relX(cv, e); });
      ctx.on(cv, 'pointerdown', e => { pad = relX(cv, e); launch(); });
      const end = () => ctx.finish(score, `${score} puan`);
      ctx.loop(dt => {
        if (keys.left) pad -= 400 * dt; if (keys.right) pad += 400 * dt; pad = Math.max(40, Math.min(W - 40, pad));
        if (stuck) { ball.x = pad; ball.y = H - 46; }
        else {
          ball.x += ball.vx * dt; ball.y += ball.vy * dt;
          if (ball.x < R) { ball.x = R; ball.vx *= -1; } if (ball.x > W - R) { ball.x = W - R; ball.vx *= -1; } if (ball.y < R) { ball.y = R; ball.vy *= -1; }
          if (ball.vy > 0 && ball.y > H - 40 - R && ball.y < H - 28 && Math.abs(ball.x - pad) < 46) {
            const sp = Math.min(560, Math.hypot(ball.vx, ball.vy) * 1.02), a = (ball.x - pad) / 46 * 1.05;
            ball.vx = Math.sin(a) * sp; ball.vy = -Math.cos(a) * sp; U.beep(440, .03);
          }
          for (const b of bricks) if (b.alive && ball.x > b.x && ball.x < b.x + BW - 4 && ball.y - R < b.y + BH && ball.y + R > b.y) {
            b.alive = false; ball.vy *= -1; score += (ROWS - b.r) * 10; U.beep(600 + (ROWS - b.r) * 60, .04); break;
          }
          if (ball.y > H + 20) { lives--; U.beep(140, .3, 'square'); if (lives <= 0) return end(); reset(); }
          if (!bricks.some(b => b.alive)) { score += lives * 100; return end(); }
        }
        g.fillStyle = '#0b0c1a'; g.fillRect(0, 0, W, H);
        bricks.forEach(b => { if (b.alive) { g.fillStyle = `hsl(${b.r * 45},80%,58%)`; g.fillRect(b.x, b.y, BW - 4, BH); } });
        g.fillStyle = '#7c5cff'; g.fillRect(pad - 46, H - 40, 92, 10);
        g.fillStyle = '#fff'; g.beginPath(); g.arc(ball.x, ball.y, R, 0, 7); g.fill();
        if (stuck) { g.font = '18px sans-serif'; g.textAlign = 'center'; g.fillText('Fırlatmak için tıkla / boşluk', W / 2, H / 2 + 40); }
        ctx.hud({ 'Puan': score, 'Can': '❤️'.repeat(lives) });
      });
      reset();
    },
  });
})();
