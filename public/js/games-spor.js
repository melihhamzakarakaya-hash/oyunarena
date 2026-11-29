/* ===================== SPOR OYUNLARI =====================
 * Penaltı Düellosu (arkadaşına / bilgisayara karşı), Penaltı Atışı, Kaleci, Basket Atışı.
 */
(() => {
  const { h } = U;
  const canvas = (el, w, hh) => {
    const c = h('canvas', { class: 'gcanvas', width: w, height: hh });
    c.style.width = Math.max(260, Math.min(w, window.innerWidth - 48, (window.innerHeight - 260) * w / hh)) + 'px';
    el.append(c);
    return [c, c.getContext('2d')];
  };
  const pos = (c, e) => { const b = c.getBoundingClientRect(); return [(e.clientX - b.left) * c.width / b.width, (e.clientY - b.top) * c.height / b.height]; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const RES = { 1: 'Kazandı 🏆', 0.5: 'Berabere 🤝', 0: 'Kaybetti' };

  /* ---------- ortak futbol sahnesi */
  const W = 480, H = 360, G = { l: 90, r: 390, t: 70, b: 210 }, SPOT = { x: 240, y: 318 }, KEEP_Y = G.b - 52;
  const CROWD = [...Array(170)].map((_, i) => [(i * 37 + (i * i) % 11) % W, (i * 23) % (G.t - 6) + 3, `hsl(${(i * 47) % 360},55%,${40 + (i * 13) % 30}%)`]);

  function scene(g) {
    const sky = g.createLinearGradient(0, 0, 0, G.b);
    sky.addColorStop(0, '#10153a'); sky.addColorStop(1, '#232c5c');
    g.fillStyle = sky; g.fillRect(0, 0, W, G.b);
    CROWD.forEach(([x, y, c]) => { g.fillStyle = c; g.fillRect(x, y, 4, 4); });
    g.fillStyle = '#0f5f8f'; g.fillRect(0, G.t - 4, W, 10);
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#2f8f3f' : '#38a34a'; g.fillRect(0, G.b + i * (H - G.b) / 6, W, (H - G.b) / 6 + 1); }
    // ağ
    g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(G.l, G.t, G.r - G.l, G.b - G.t);
    g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1; g.beginPath();
    for (let x = G.l; x <= G.r; x += 12) { g.moveTo(x, G.t); g.lineTo(x, G.b); }
    for (let y = G.t; y <= G.b; y += 12) { g.moveTo(G.l, y); g.lineTo(G.r, y); }
    g.stroke();
    // saha çizgileri
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.beginPath();
    g.moveTo(0, G.b); g.lineTo(W, G.b);
    g.moveTo(G.l - 30, G.b); g.lineTo(G.l - 50, G.b + 40); g.lineTo(G.r + 50, G.b + 40); g.lineTo(G.r + 30, G.b);
    g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(SPOT.x, SPOT.y + 12, 6, 2.5, 0, 0, 7); g.fill();
    // direkler
    g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath();
    g.moveTo(G.l, G.b); g.lineTo(G.l, G.t); g.lineTo(G.r, G.t); g.lineTo(G.r, G.b); g.stroke(); g.lineCap = 'butt';
  }
  function ball(g, x, y, r) {
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, y + r * 0.9, r * 0.9, r * 0.3, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = '#222'; g.beginPath(); g.arc(x, y, r * 0.36, 0, 7); g.fill();
    [0, 1.26, 2.51, 3.77, 5.03].forEach(a => { g.beginPath(); g.arc(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78, r * 0.2, 0, 7); g.fill(); });
    g.strokeStyle = '#333'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
  }
  function keeper(g, x, y, ang, col = '#ffb000') {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.strokeStyle = col; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath();
    g.moveTo(-11, -14); g.lineTo(-32, -38); g.moveTo(11, -14); g.lineTo(32, -38); g.stroke();
    g.fillStyle = '#f4f4f4'; [-32, 32].forEach(ax => { g.beginPath(); g.arc(ax, -40, 7.5, 0, 7); g.fill(); });
    g.fillStyle = '#1d1d2b'; g.fillRect(-12, 26, 9, 26); g.fillRect(3, 26, 9, 26);
    g.fillStyle = '#222a55'; g.fillRect(-13, 14, 26, 14);
    g.fillStyle = col; g.fillRect(-13, -20, 26, 36);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-2, -16, 4, 26);
    g.fillStyle = '#f1c27d'; g.beginPath(); g.arc(0, -30, 10, 0, 7); g.fill();
    g.fillStyle = '#3a2412'; g.beginPath(); g.arc(0, -33, 10, Math.PI, 0); g.fill();
    g.restore();
  }
  // Kaleci gövdesi (eller dahil) topa değiyor mu?
  function hits(k, bx, by, pad = 0) {
    const dx = bx - k.x, dy = by - k.y, c = Math.cos(-k.ang), s = Math.sin(-k.ang);
    const lx = dx * c - dy * s, ly = dx * s + dy * c;
    if (ly < -50 - pad || ly > 54 + pad) return false;
    return Math.abs(lx) < (ly < -8 ? 42 : 20) + pad;
  }
  // Kalecinin bir noktaya uzanırken aldığı duruş
  function pose(tx, ty) {
    const ang = clamp((tx - 240) / 150, -1, 1) * 1.1;
    return { x: clamp(tx, G.l + 12, G.r - 12), y: clamp(ty, G.t + 28, KEEP_Y + Math.abs(Math.sin(ang)) * 25), ang };
  }
  const inGoal = p => p.x > G.l + 3 && p.x < G.r - 3 && p.y > G.t + 3 && p.y < G.b;
  const LABEL = { goal: ['GOL!', '#2ee59d'], save: ['KURTARDI!', '#ffd27a'], miss: ['DIŞARI!', '#ff8fa3'], post: ['DİREK!', '#ff8fa3'] };
  function bigText(g, txt, col, y = 150) {
    g.font = 'bold 52px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 7; g.strokeStyle = 'rgba(0,0,0,.65)'; g.strokeText(txt, W / 2, y);
    g.fillStyle = col; g.fillText(txt, W / 2, y);
  }
  // Şut animasyonu. a = { t (0..2), T: hedef, K: kalecinin uzandığı nokta, out: goal|save|miss|post, col }
  function drawShot(g, a) {
    const e = clamp((a.t - 0.08) / 0.6, 0, 1), ee = 1 - (1 - e) * (1 - e), P = pose(a.K.x, a.K.y);
    const t = Math.min(a.t, 1);
    let bx = lerp(SPOT.x, a.T.x, t), by = lerp(SPOT.y, a.T.y, t) - Math.sin(Math.PI * t) * 25, r = lerp(12, 7, t);
    if (a.t > 1) {
      const u = a.t - 1, side = a.T.x < 240 ? -1 : 1;
      if (a.out === 'save') { bx = a.T.x + side * u * 170; by = a.T.y - u * 80 + u * u * 320; r = 7 + u * 5; }
      else if (a.out === 'post') { bx = a.T.x - side * u * 90; by = a.T.y + u * 120 + u * u * 80; r = 7 + u * 3; }
      else if (a.out === 'miss') { bx = a.T.x + (a.T.x - 240) * u * 0.5; by = a.T.y - u * 30; r = Math.max(3, 7 - u * 4); }
      else by = Math.min(G.b - 7, a.T.y + u * u * 140);
    }
    const behind = a.out === 'goal' && a.t > 0.95;
    if (behind) ball(g, bx, by, r);
    keeper(g, lerp(240, P.x, ee), lerp(KEEP_Y, P.y, ee), P.ang * ee, a.col);
    if (!behind) ball(g, bx, by, r);
    if (a.t > 1.02) bigText(g, ...LABEL[a.out]);
  }

  /* ---------- Penaltı Düellosu */
  const ZC = [0, 1, 2, 3, 4, 5].map(z => ({ x: [G.l + 50, 240, G.r - 50][z % 3], y: z < 3 ? G.t + 35 : G.b - 30 }));
  reg({
    id: 'penalti', name: 'Penaltı Düellosu', icon: '⚽', cat: 'Spor', better: 'high', duel: true,
    desc: 'Sırayla şut çekip kaleyi korursunuz. Köşeni seç, kaleciyi kandır! 5 penaltı, eşitlikte seri penaltı.',
    start(el, ctx) {
      const opName = ctx.multi ? 'Rakip' : 'Bilgisayar';
      const info = h('div', { class: 'q' });
      el.append(info);
      const [cv, g] = canvas(el, W, H);
      const board = h('div', { class: 'pn-board' });
      el.append(board, h('div', { class: 'hint' }, 'Kalenin 6 bölgesinden birine dokun (klavye: 7 8 9 / 1 2 3). Üst köşeler auta gidebilir; aynı yere atlayan kaleci çoğu zaman kurtarır.'));
      const res = [[], []], mine = {}, opp = {};
      let k = 0, phase = 'pick', anim = null, hover = -1, over = false;
      const shooter = n => n % 2, goals = p => res[p].filter(Boolean).length;
      const amShooter = () => shooter(k) === ctx.me;
      const zoneAt = (x, y) => (x < G.l || x > G.r || y < G.t - 6 || y > G.b) ? -1 : clamp(Math.floor((x - G.l) / ((G.r - G.l) / 3)), 0, 2) + (y < (G.t + G.b) / 2 ? 0 : 3);

      function updateUI() {
        const row = p => {
          const n = Math.max(5, res[0].length, res[1].length), dots = [];
          for (let i = 0; i < n; i++) dots.push(h('i', { class: i < res[p].length ? (res[p][i] ? 'g' : 'x') : '' }, i < res[p].length ? (res[p][i] ? '⚽' : '✕') : ''));
          return h('div', { class: 'pn-row' + (shooter(k) === p && !over ? ' on' : '') }, h('span', {}, p === ctx.me ? 'Sen' : opName), h('div', { class: 'pn-dots' }, dots), h('b', {}, goals(p)));
        };
        board.innerHTML = ''; board.append(row(ctx.me), row(1 - ctx.me));
        if (!over) info.innerHTML = phase === 'pick' ? (amShooter() ? '⚽ <b>Şut sırası sende</b>: köşeni seç!' : '🧤 <b>Kalecisin</b>: atlayacağın yeri seç!')
          : phase === 'wait' ? `${opName} seçiyor...` : '&nbsp;';
        ctx.hud({ 'Skor': `${goals(ctx.me)} - ${goals(1 - ctx.me)}`, 'Penaltı': k < 10 ? `${Math.floor(k / 2) + 1}/5` : 'Seri' });
      }
      function choose(z) {
        if (over || phase !== 'pick' || z < 0) return;
        mine[k] = z; phase = 'wait'; U.beep(520, .05);
        if (ctx.multi) ctx.send({ k, z }); else opp[k] = botPick();
        updateUI(); tryReveal();
      }
      function botPick() {
        const w = shooter(k) === ctx.me ? [0.8, 0.7, 0.8, 1.3, 0.9, 1.3] : [1.1, 0.6, 1.1, 1.4, 0.7, 1.4];
        let r = Math.random() * w.reduce((a, b) => a + b);
        for (let i = 0; i < 6; i++) if ((r -= w[i]) < 0) return i;
        return 5;
      }
      function tryReveal() {
        if (phase !== 'wait' || mine[k] == null || opp[k] == null) return;
        const s = shooter(k), shotZ = s === ctx.me ? mine[k] : opp[k], keepZ = s === ctx.me ? opp[k] : mine[k];
        // İki tarafta aynı sırayla aynı sayıda rng çağrısı: durum eşit kalır
        const r1 = ctx.rng(), r2 = ctx.rng(), jx = (ctx.rng() - 0.5) * 36, jy = (ctx.rng() - 0.5) * 24;
        let out = 'goal', T = { x: ZC[shotZ].x + jx, y: ZC[shotZ].y + jy };
        if ((shotZ === 0 || shotZ === 2) && r1 < 0.15) { out = r1 < 0.05 ? 'post' : 'miss'; T = out === 'post' ? { x: shotZ ? G.r : G.l, y: G.t + 20 } : { x: shotZ ? G.r + 28 : G.l - 28, y: G.t - 16 }; }
        else if (keepZ === shotZ) { if (r2 < 0.82) out = 'save'; }
        else if (keepZ % 3 === shotZ % 3 && r2 < 0.28) out = 'save';
        let K = out === 'save' ? T : { ...ZC[keepZ] };
        if (out === 'goal' && keepZ === shotZ) K = { x: K.x + (K.x < 240 ? 38 : -38), y: K.y + 16 };
        res[s].push(out === 'goal');
        phase = 'anim'; anim = { t: 0, T, K, out, col: s === ctx.me ? '#4da3ff' : '#ffb000', s };
        U.beep(300, .08, 'triangle');
        updateUI();
      }
      function after() {
        anim = null;
        k++;
        const g0 = goals(0), g1 = goals(1), t0 = res[0].length, t1 = res[1].length;
        let w = null;
        if (t0 === t1 && t0 >= 5 && g0 !== g1) w = g0 > g1 ? 0 : 1;
        else if (t0 <= 5 && t1 <= 5) { if (g0 > g1 + 5 - t1) w = 0; else if (g1 > g0 + 5 - t0) w = 1; }
        if (w === null && t0 === t1 && t0 >= 15) w = 0.5;
        if (w !== null) {
          over = true; phase = 'over';
          const sc = w === 0.5 ? 0.5 : w === ctx.me ? 1 : 0;
          info.innerHTML = sc === 1 ? `🎉 <b>Kazandın!</b> (${goals(ctx.me)}-${goals(1 - ctx.me)})` : sc ? '🤝 Berabere' : `😞 Kaybettin (${goals(ctx.me)}-${goals(1 - ctx.me)})`;
          updateUI();
          if (sc === 1) { U.beep(660, .1); setTimeout(() => U.beep(990, .2), 130); }
          return ctx.timeout(() => ctx.finish(sc, RES[sc]), 1600);
        }
        phase = 'pick'; updateUI(); tryReveal();
      }
      ctx.onMove(d => { if (d.k >= k && opp[d.k] == null) { opp[d.k] = d.z; tryReveal(); } });
      ctx.on(cv, 'pointermove', e => { const [x, y] = pos(cv, e); hover = zoneAt(x, y); });
      ctx.on(cv, 'pointerleave', () => { hover = -1; });
      ctx.on(cv, 'pointerdown', e => { const [x, y] = pos(cv, e); choose(zoneAt(x, y)); });
      ctx.key(e => { const z = { 7: 0, 8: 1, 9: 2, 1: 3, 2: 4, 3: 5 }[e.key]; if (z != null) choose(z); });
      ctx.loop(dt => {
        scene(g);
        if (anim) {
          const was = anim.t; anim.t += dt / 0.85;
          if (was <= 1 && anim.t > 1) {
            if (anim.out === 'goal') U.beep(anim.s === ctx.me ? 880 : 220, .25, anim.s === ctx.me ? 'sine' : 'square');
            else U.beep(anim.s === ctx.me ? 200 : 760, .2, anim.s === ctx.me ? 'square' : 'sine');
          }
          drawShot(g, anim);
          if (anim.t > 2.3) after();
          return;
        }
        if (phase === 'pick' || phase === 'wait') {
          const show = phase === 'wait' ? mine[k] : hover;
          const W3 = (G.r - G.l) / 3, Hh = (G.b - G.t) / 2;
          for (let z = 0; z < 6; z++) {
            const x = G.l + (z % 3) * W3, y = G.t + (z < 3 ? 0 : Hh);
            g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1; g.strokeRect(x, y, W3, Hh);
            if (z === show) { g.fillStyle = amShooter() ? 'rgba(255,210,122,.35)' : 'rgba(77,163,255,.35)'; g.fillRect(x, y, W3, Hh); }
          }
          keeper(g, 240, KEEP_Y, 0, amShooter() ? '#ffb000' : '#4da3ff');
          ball(g, SPOT.x, SPOT.y, 12);
          if (show >= 0 && show != null) {
            g.font = '28px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText(amShooter() ? '🎯' : '🧤', ZC[show].x, ZC[show].y);
          }
        } else { keeper(g, 240, KEEP_Y, 0); }
      });
      updateUI();
    },
  });

  /* ---------- Penaltı Atışı (tek kişilik) */
  reg({
    id: 'penaltiat', name: 'Penaltı Atışı', icon: '🥅', cat: 'Spor', better: 'high',
    desc: '10 penaltı! Önce nişangâh sağa sola gider, dokun; sonra yukarı aşağı gider, tekrar dokun. Kaleciyi geç, direğe dikkat!',
    start(el, ctx) {
      const [cv, g] = canvas(el, W, H);
      el.append(h('div', { class: 'hint' }, 'Dokun / tıkla / boşluk: önce yönü, sonra yüksekliği kilitle.'));
      const N = 10, log = [];
      let i = 0, goalsN = 0, phase = 'aimx', tt = ctx.rng() * 6, ax = 240, ay = 140, anim = null;
      const w = () => 2.3 + i * 0.22;
      const hud = () => ctx.hud({ 'Gol': goalsN, 'Şut': `${Math.min(i + 1, N)}/${N}` });
      function lock() {
        if (phase === 'aimx') { phase = 'aimy'; tt = ctx.rng() * 6; U.beep(500, .05); }
        else if (phase === 'aimy') shoot();
      }
      function shoot() {
        const T = { x: ax, y: ay };
        let out;
        const nearPost = Math.abs(T.x - G.l) < 7 || Math.abs(T.x - G.r) < 7 || Math.abs(T.y - G.t) < 7;
        if (nearPost && T.x > G.l - 7 && T.x < G.r + 7 && T.y > G.t - 7) out = 'post';
        else if (!inGoal(T)) out = 'miss';
        const read = ctx.rng() < 0.2 + i * 0.045;
        const K = read ? { x: T.x + (ctx.rng() - 0.5) * 50, y: T.y + (ctx.rng() - 0.5) * 40 } : { ...U.pick(ctx.rng, ZC) };
        if (!out) out = hits(pose(K.x, K.y), T.x, T.y) ? 'save' : 'goal';
        if (out === 'save') Object.assign(K, T);
        if (out === 'goal') goalsN++;
        log.push(out === 'goal');
        anim = { t: 0, T, K, out, col: '#ffb000' }; phase = 'fly';
        U.beep(300, .08, 'triangle'); hud();
      }
      ctx.on(cv, 'pointerdown', lock);
      ctx.key(e => { if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) lock(); } });
      ctx.loop(dt => {
        scene(g);
        // skor şeridi
        g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '15px serif';
        for (let n = 0; n < N; n++) g.fillText(n < log.length ? (log[n] ? '⚽' : '❌') : '⚪', 10 + n * 22, H - 16);
        if (anim) {
          const was = anim.t; anim.t += dt / 0.8;
          if (was <= 1 && anim.t > 1) anim.out === 'goal' ? U.beep(880, .25) : U.beep(180, .25, 'square');
          drawShot(g, anim);
          if (anim.t > 2.2) {
            anim = null; i++;
            if (i >= N) return ctx.finish(goalsN, `${goalsN}/${N} gol`);
            phase = 'aimx'; tt = ctx.rng() * 6; hud();
          }
          return;
        }
        tt += dt;
        if (phase === 'aimx') ax = 240 + 188 * Math.sin(tt * w());
        else ay = 128 + 84 * Math.sin(tt * w() * 1.15);
        keeper(g, 240 + Math.sin(performance.now() / 300) * 10, KEEP_Y, 0);
        ball(g, SPOT.x, SPOT.y, 12);
        g.strokeStyle = '#ffd27a'; g.lineWidth = 2; g.setLineDash([6, 5]); g.beginPath();
        if (phase === 'aimx') { g.moveTo(ax, G.t - 30); g.lineTo(ax, G.b); }
        else { g.moveTo(G.l - 40, ay); g.lineTo(G.r + 40, ay); g.moveTo(ax, G.t - 30); g.lineTo(ax, G.b); }
        g.stroke(); g.setLineDash([]);
        if (phase === 'aimy') { g.font = '26px serif'; g.textAlign = 'center'; g.fillText('🎯', ax, ay); }
        g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(W / 2 - 110, 6, 220, 26);
        g.font = 'bold 15px sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(phase === 'aimx' ? 'Yönü seç: dokun!' : 'Yüksekliği seç: dokun!', W / 2, 19);
      });
      hud();
    },
  });

  /* ---------- Kaleci (tek kişilik) */
  reg({
    id: 'kaleci', name: 'Kaleci', icon: '🧤', cat: 'Spor', better: 'high',
    desc: 'Kaleyi koru! Kaleciyi fare / parmak ya da ok tuşlarıyla yönet, şutları kurtar. 3 gol yersen oyun biter, şutlar gittikçe hızlanır.',
    start(el, ctx) {
      const [cv, g] = canvas(el, W, H);
      el.append(h('div', { class: 'hint' }, 'Fareyi / parmağını kalede gezdir, ya da ok tuşlarını kullan. Yukarı gidersen kaleci zıplar.'));
      const kc = { x: 240, y: KEEP_Y, ang: 0 }, P = { x: 240, y: KEEP_Y }, keys = {};
      let saves = 0, conceded = 0, n = 0, shot = null, msg = null;
      const hud = () => ctx.hud({ 'Kurtarış': saves, 'Can': '❤️'.repeat(3 - conceded) + '🖤'.repeat(conceded) });
      function newShot() {
        n++;
        const T = { x: lerp(G.l - 18, G.r + 18, ctx.rng()), y: lerp(G.t - 12, G.b - 9, ctx.rng()) };
        shot = { st: 'pre', t: 0, wait: 0.75, dur: Math.max(0.42, 1.05 - n * 0.032), S: { x: 240 + (ctx.rng() - 0.5) * 40, y: SPOT.y }, T,
          c: n > 4 ? (ctx.rng() - 0.5) * Math.min(130, n * 8) : 0, res: null, B: null, u: 0 };
      }
      const bpos = s => { const t = s.t; return [lerp(s.S.x, s.T.x, t) + s.c * Math.sin(Math.PI * t), lerp(s.S.y, s.T.y, t) - Math.sin(Math.PI * t) * 22, lerp(12, 7, t)]; };
      const setP = e => { const [x, y] = pos(cv, e); P.x = x; P.y = y; };
      ctx.on(cv, 'pointermove', setP); ctx.on(cv, 'pointerdown', setP);
      ctx.key(e => { if (e.key.startsWith('Arrow')) { e.preventDefault(); keys[e.key] = true; } });
      ctx.on(window, 'keyup', e => { keys[e.key] = false; });
      ctx.loop(dt => {
        // kaleci hareketi
        const sp = 430 * dt;
        if (keys.ArrowLeft) P.x -= sp; if (keys.ArrowRight) P.x += sp; if (keys.ArrowUp) P.y -= sp; if (keys.ArrowDown) P.y += sp;
        P.x = clamp(P.x, G.l - 20, G.r + 20); P.y = clamp(P.y, G.t - 20, G.b + 40);
        const ang = clamp((kc.x - 240) / 150, -1, 1) * 0.7;
        const tx = clamp(P.x, G.l + 14, G.r - 14), ty = clamp(P.y, G.t + 28, KEEP_Y + Math.abs(Math.sin(ang)) * 20);
        const dx = tx - kc.x, dy = ty - kc.y, d = Math.hypot(dx, dy), mx = 1000 * dt;
        if (d > mx) { kc.x += dx / d * mx; kc.y += dy / d * mx; } else { kc.x = tx; kc.y = ty; }
        kc.ang = ang;
        // şut
        let bx = 0, by = 0, br = 12;
        if (shot.st === 'pre') { shot.wait -= dt; [bx, by] = [shot.S.x, shot.S.y]; if (shot.wait <= 0) { shot.st = 'fly'; U.beep(300, .07, 'triangle'); } }
        else if (shot.st === 'fly') {
          shot.t = Math.min(1, shot.t + dt / shot.dur);
          [bx, by, br] = bpos(shot);
          if (shot.t > 0.8 && hits(kc, bx, by, 4)) {
            shot.st = 'after'; shot.res = 'save'; shot.B = { x: bx, y: by, dir: bx < kc.x ? -1 : 1 }; saves++; U.beep(760, .15); hud();
          } else if (shot.t >= 1) {
            shot.st = 'after'; shot.res = inGoal(shot.T) ? 'goal' : (Math.abs(shot.T.x - G.l) < 6 || Math.abs(shot.T.x - G.r) < 6 || Math.abs(shot.T.y - G.t) < 6) ? 'post' : 'miss';
            shot.B = { x: bx, y: by, dir: bx < 240 ? 1 : -1 };
            if (shot.res === 'goal') { conceded++; U.beep(160, .35, 'sawtooth'); hud(); } else U.beep(600, .1);
          }
        }
        if (shot.st === 'after') {
          shot.u += dt; const u = shot.u, B = shot.B;
          if (shot.res === 'save') { bx = B.x + B.dir * u * 190; by = B.y - u * 90 + u * u * 380; br = 7 + u * 5; }
          else if (shot.res === 'goal') { bx = B.x; by = Math.min(G.b - 7, B.y + u * u * 150); br = 7; }
          else if (shot.res === 'post') { bx = B.x + B.dir * u * 80; by = B.y + u * 140; br = 7 + u * 3; }
          else { bx = B.x + (B.x - 240) * u * 0.5; by = B.y - u * 25; br = Math.max(3, 7 - u * 4); }
          msg = LABEL[shot.res === 'goal' ? 'goal' : shot.res];
          if (shot.res === 'save') msg = ['KURTARDIN!', '#2ee59d']; else if (shot.res === 'goal') msg = ['GOL YEDİN', '#ff4d6d'];
          if (u > 1.1) {
            msg = null;
            if (conceded >= 3) return ctx.finish(saves, `${saves} kurtarış`);
            newShot();
          }
        }
        scene(g);
        const behind = shot.st === 'after' && shot.res === 'goal';
        if (behind) ball(g, bx, by, br);
        keeper(g, kc.x, kc.y, kc.ang, '#4da3ff');
        if (!behind) ball(g, bx, by, br);
        if (shot.st === 'pre') { g.font = 'bold 16px sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(`${n}. şut geliyor...`, W / 2, H - 14); }
        if (msg) bigText(g, msg[0], msg[1]);
      });
      newShot(); hud();
    },
  });

  /* ---------- Basket Atışı */
  reg({
    id: 'basket', name: 'Basket Atışı', icon: '🏀', cat: 'Spor', better: 'high',
    desc: '45 saniyede kaç sayı atabilirsin? Topu sapan gibi geri çek ve bırak. Çizginin gerisinden atış 3 sayı, potaya girdikçe pota hareket eder!',
    start(el, ctx) {
      const BW = 400, BH = 560, R = 17, GR = 1500, FLOOR = 520, RIM_Y = 210, RIM = 36, THREE = 112;
      const [cv, g] = canvas(el, BW, BH);
      el.append(h('div', { class: 'hint' }, 'Ekrana bas, geriye (aşağı-sola) çek, bırak. Ne kadar çekersen o kadar sert.'));
      let hx = 290, pts = 0, made = 0, tm = 0, b, drag = null, flash = null;
      const spawn = () => { b = { x: 55 + ctx.rng() * 135, y: 470, vx: 0, vy: 0, st: 'ready', life: 0, scored: false }; b.three = b.x < THREE; };
      const timer = ctx.timer(45, () => ctx.finish(pts, `${pts} sayı`), () => ({ 'Sayı': pts, 'Basket': made }));
      void timer;
      const vel = () => { const dx = drag.sx - drag.x, dy = drag.sy - drag.y, d = Math.hypot(dx, dy), m = Math.min(d, 175) / (d || 1); return [dx * m * 7, dy * m * 7]; };
      ctx.on(cv, 'pointerdown', e => { if (b.st !== 'ready') return; const [x, y] = pos(cv, e); drag = { sx: x, sy: y, x, y }; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* sentetik olay */ } });
      ctx.on(cv, 'pointermove', e => { if (drag) [drag.x, drag.y] = pos(cv, e); });
      const release = () => {
        if (!drag) return;
        const [vx, vy] = vel(); drag = null;
        if (Math.hypot(vx, vy) < 120) return;
        Object.assign(b, { vx, vy, st: 'fly' }); U.beep(400, .05, 'triangle');
      };
      ctx.on(cv, 'pointerup', release); ctx.on(cv, 'pointercancel', release);
      function rimHit(px, py) {
        const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy);
        if (d >= R + 4 || d === 0) return;
        const nx = dx / d, ny = dy / d, dot = b.vx * nx + b.vy * ny;
        b.x = px + nx * (R + 4); b.y = py + ny * (R + 4);
        if (dot < 0) { b.vx -= 1.75 * dot * nx; b.vy -= 1.75 * dot * ny; U.beep(260, .04, 'square', .05); }
      }
      function step(dt) {
        const py = b.y;
        b.vy += GR * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life += dt;
        rimHit(hx - RIM, RIM_Y); rimHit(hx + RIM, RIM_Y);
        const bx = hx + RIM + 10;
        if (b.x + R > bx && b.x < bx + 8 && b.y > RIM_Y - 90 && b.y < RIM_Y + 8 && b.vx > 0) { b.x = bx - R; b.vx *= -0.65; U.beep(180, .05, 'square', .05); }
        if (!b.scored && py < RIM_Y && b.y >= RIM_Y && b.vy > 0 && b.x > hx - RIM + 5 && b.x < hx + RIM - 5) {
          b.scored = true; const p = b.three ? 3 : 2; pts += p; made++;
          flash = { txt: `+${p}`, t: 0, x: hx, three: b.three }; U.beep(880, .12); setTimeout(() => U.beep(1180, .15), 110);
        }
        if (b.y + R > FLOOR) { b.y = FLOOR - R; b.vy *= -0.55; b.vx *= 0.8; }
        if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * 0.6; }
        if (b.x > BW + 40 || b.life > 3.2 || (b.y + R >= FLOOR - 1 && Math.abs(b.vy) < 60 && b.life > 0.6)) spawn();
      }
      ctx.loop(dt => {
        tm += dt;
        if (made >= 4) hx = 290 + Math.sin(tm * (1.1 + Math.min(made, 14) * 0.06)) * 50;
        if (b.st === 'fly') for (let s = 0; s < 4; s++) step(dt / 4);
        // sahne
        const bg = g.createLinearGradient(0, 0, 0, FLOOR); bg.addColorStop(0, '#1a1f45'); bg.addColorStop(1, '#2c2560');
        g.fillStyle = bg; g.fillRect(0, 0, BW, FLOOR);
        g.fillStyle = '#c8874a'; g.fillRect(0, FLOOR, BW, BH - FLOOR);
        g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 1; for (let x = 0; x < BW; x += 28) { g.beginPath(); g.moveTo(x, FLOOR); g.lineTo(x - 10, BH); g.stroke(); }
        g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(THREE, FLOOR); g.lineTo(THREE, FLOOR + 12); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.8)'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillText('3 SAYI', THREE / 2, FLOOR + 26);
        g.fillText('2 SAYI', (THREE + BW) / 2 - 60, FLOOR + 26);
        // pota direği ve pano
        const bx = hx + RIM + 10;
        g.fillStyle = '#555c78'; g.fillRect(bx + 8, RIM_Y - 60, 10, FLOOR - RIM_Y + 60);
        g.fillStyle = '#f4f6ff'; g.fillRect(bx, RIM_Y - 95, 8, 110);
        g.fillStyle = '#ff4d6d'; g.fillRect(bx, RIM_Y - 40, 8, 32);
        // top
        const drawBall = () => {
          g.save(); g.translate(b.x, b.y); g.rotate(b.x / 30);
          g.fillStyle = '#f07c1e'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
          g.strokeStyle = '#4a2408'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, R, 0, 7);
          g.moveTo(-R, 0); g.lineTo(R, 0); g.moveTo(0, -R); g.lineTo(0, R); g.stroke();
          g.beginPath(); g.arc(-R * 1.25, 0, R * 0.95, -0.85, 0.85); g.stroke(); g.beginPath(); g.arc(R * 1.25, 0, R * 0.95, Math.PI - 0.85, Math.PI + 0.85); g.stroke();
          g.restore();
        };
        drawBall();
        // file ve çember (topun önünde)
        g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; g.beginPath();
        for (let i = 0; i <= 6; i++) { const x0 = hx - RIM + i * RIM / 3, x1 = hx - RIM * 0.6 + i * RIM * 0.2; g.moveTo(x0, RIM_Y); g.lineTo(x1, RIM_Y + 44); }
        for (let j = 1; j <= 3; j++) { const yy = RIM_Y + j * 14, ww = RIM - (RIM * 0.4) * j / 3; g.moveTo(hx - ww, yy); g.lineTo(hx + ww, yy); }
        g.stroke();
        g.strokeStyle = '#ff6a00'; g.lineWidth = 5; g.beginPath(); g.moveTo(hx - RIM, RIM_Y); g.lineTo(hx + RIM + 10, RIM_Y); g.stroke();
        // nişan
        if (drag && b.st === 'ready') {
          const [vx, vy] = vel();
          g.fillStyle = 'rgba(255,255,255,.8)';
          for (let s = 1; s <= 12; s++) { const t = s * 0.03; g.beginPath(); g.arc(b.x + vx * t, b.y + vy * t + GR * t * t / 2, 3.2 - s * 0.18, 0, 7); g.fill(); }
          g.strokeStyle = 'rgba(255,210,122,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(drag.sx, drag.sy); g.lineTo(drag.x, drag.y); g.stroke();
        } else if (b.st === 'ready') {
          g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '14px sans-serif'; g.textAlign = 'center'; g.fillText(b.three ? '3 sayılık atış!' : 'Çek ve bırak', b.x + 10, b.y + 40);
        }
        if (flash) {
          flash.t += dt;
          g.globalAlpha = Math.max(0, 1 - flash.t / 0.9); g.font = 'bold 40px sans-serif'; g.textAlign = 'center';
          g.fillStyle = flash.three ? '#ffd27a' : '#2ee59d'; g.fillText(flash.txt, flash.x, RIM_Y - 110 - flash.t * 40); g.globalAlpha = 1;
          if (flash.t > 0.9) flash = null;
        }
      });
      spawn();
    },
  });
  /* ---------- Bowling */
  reg({
    id: 'bowling', name: 'Bowling', icon: '🎳', cat: 'Spor', better: 'high',
    desc: '10 frame bowling! Topu bırakmak istediğin yere bas, geri çek ve bırak. Strike ve spare bonusları gerçek kurallarla sayılır.',
    start(el, ctx) {
      const BW = 300, BH = 600, L = 70, Rl = 230, BR = 12, PR = 8, LINE = 520;
      const card = h('div', { class: 'bw-card' });
      el.append(card);
      const [cv, g] = canvas(el, BW, BH);
      el.append(h('div', { class: 'hint' }, 'Topun başlayacağı yere bas, aşağı doğru çek, bırak. Çektiğin yönün tersine gider.'));
      const SPOTS = [];
      for (let r = 0; r < 4; r++) for (let j = 0; j <= r; j++) SPOTS.push({ x: 150 + (j - r / 2) * 26, y: 130 - r * 24 });
      let pins, ball, phase = 'aim', drag = null, rolls = [], frame = 0, inFrame = 0, standing, rollT = 0, msg = null;
      const resetPins = keep => { pins = SPOTS.map((s, i) => ({ x: s.x, y: s.y, vx: 0, vy: 0, i, up: keep ? keep.has(i) : true, down: false })).filter(p => p.up); };
      const newBall = () => { ball = { x: 150, y: 555, vx: 0, vy: 0, gut: false }; phase = 'aim'; };
      function total(upto = 10) {
        let s = 0, i = 0; const fr = [];
        for (let f = 0; f < upto; f++) {
          if (i >= rolls.length) break;
          if (rolls[i] === 10) { if (rolls[i + 2] === undefined) break; s += 10 + rolls[i + 1] + rolls[i + 2]; i++; }
          else if (rolls[i + 1] === undefined) break;
          else if (rolls[i] + rolls[i + 1] === 10) { if (rolls[i + 2] === undefined) break; s += 10 + rolls[i + 2]; i += 2; }
          else { s += rolls[i] + rolls[i + 1]; i += 2; }
          fr.push(s);
        }
        return fr;
      }
      // frame başına atış listesi (tablo için)
      function frames() {
        const out = []; let i = 0;
        for (let f = 0; f < 10; f++) {
          if (f < 9) { if (rolls[i] === 10) { out.push([10]); i++; } else { out.push(rolls.slice(i, i + 2)); i += 2; } }
          else out.push(rolls.slice(i));
        }
        return out;
      }
      function renderCard() {
        const fr = frames(), cum = total();
        card.innerHTML = '';
        fr.forEach((r, f) => {
          let rack = 10;
          const marks = r.map(v => { let m; if (rack === 10 && v === 10) m = 'X'; else if (v === rack) m = '/'; else m = v || '-'; rack = v === rack ? 10 : rack - v; return m; });
          card.append(h('div', { class: 'bw-f' + (f === frame && phase !== 'over' ? ' on' : '') }, h('small', {}, f + 1), h('div', { class: 'bw-m' }, marks.join(' ') || ' '), h('b', {}, cum[f] ?? '')));
        });
        const t = total(); ctx.hud({ 'Skor': t.length ? t[t.length - 1] : 0, 'Frame': Math.min(frame + 1, 10) });
      }
      const knocked = p => !p.up || p.down || Math.hypot(p.x - SPOTS[p.i].x, p.y - SPOTS[p.i].y) > 5;
      function endRoll() {
        const before = standing.size;
        const keep = new Set(pins.filter(p => !knocked(p)).map(p => p.i));
        const n = before - keep.size; rolls.push(n);
        let reset = false, next = false;
        if (frame < 9) {
          if (inFrame === 0 && n === 10) { msg = ['STRIKE!', '#ffd27a']; next = true; }
          else if (inFrame === 1) { msg = keep.size === 0 ? ['SPARE!', '#2ee59d'] : n === 0 ? ['Iska', '#ff8fa3'] : [`${n} lobut`, '#fff']; next = true; }
          else msg = n ? [`${n} lobut`, '#fff'] : ['Kanal!', '#ff8fa3'];
        } else {
          const r = rolls.slice(rolls.length - inFrame - 1);
          if (keep.size === 0) { reset = true; msg = n === 10 && before === 10 ? ['STRIKE!', '#ffd27a'] : ['SPARE!', '#2ee59d']; }
          else msg = [`${n} lobut`, '#fff'];
          const done = inFrame === 2 || (inFrame === 1 && r[0] + r[1] < 10 && r[0] !== 10);
          if (done) next = true;
        }
        if (n === 10 || msg[0] === 'STRIKE!' || msg[0] === 'SPARE!') U.beep(880, .2); else U.beep(300, .1);
        phase = 'show';
        ctx.timeout(() => {
          msg = null;
          if (next) { frame++; inFrame = 0; if (frame >= 10) { phase = 'over'; renderCard(); const t = total(); return ctx.finish(t[9], `${t[9]} puan`); } resetPins(); standing = new Set(SPOTS.map((_, i) => i)); }
          else { inFrame++; if (reset) { resetPins(); standing = new Set(SPOTS.map((_, i) => i)); } else { resetPins(keep); standing = keep; } }
          newBall(); renderCard();
        }, 1300);
        renderCard();
      }
      ctx.on(cv, 'pointerdown', e => {
        if (phase !== 'aim') return;
        const [x, y] = pos(cv, e); ball.x = clamp(x, L + BR, Rl - BR); drag = { sx: x, sy: y, x, y };
        try { cv.setPointerCapture(e.pointerId); } catch (_) { /* sentetik olay */ }
      });
      ctx.on(cv, 'pointermove', e => { if (drag) [drag.x, drag.y] = pos(cv, e); else if (phase === 'aim' && e.pointerType === 'mouse') ball.x = clamp(pos(cv, e)[0], L + BR, Rl - BR); });
      const vel = () => { let dx = drag.sx - drag.x, dy = drag.sy - drag.y; const d = Math.hypot(dx, dy) || 1, sp = clamp(d * 6, 0, 900); return [dx / d * sp, dy / d * sp, d]; };
      const release = () => {
        if (!drag) return;
        const [vx, vy, d] = vel(); drag = null;
        if (d < 25 || vy > -150) return;
        Object.assign(ball, { vx, vy: Math.min(vy, -260) }); phase = 'roll'; rollT = 0; U.beep(120, .3, 'triangle', .06);
      };
      ctx.on(cv, 'pointerup', release); ctx.on(cv, 'pointercancel', release);
      function collide(a, b, ra, rb, ma, mb) {
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), rs = ra + rb;
        if (d >= rs || d === 0) return false;
        const nx = dx / d, ny = dy / d, ov = rs - d;
        a.x -= nx * ov * mb / (ma + mb); a.y -= ny * ov * mb / (ma + mb); b.x += nx * ov * ma / (ma + mb); b.y += ny * ov * ma / (ma + mb);
        const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rel > 0) { const j = 1.85 * rel / (1 / ma + 1 / mb); a.vx -= j / ma * nx; a.vy -= j / ma * ny; b.vx += j / mb * nx; b.vy += j / mb * ny; }
        return true;
      }
      function step(dt) {
        ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        if (!ball.gut && (ball.x - BR < L - 4 || ball.x + BR > Rl + 4)) { ball.gut = true; ball.x = ball.x < 150 ? L - 9 : Rl + 9; ball.vx = 0; }
        for (const p of pins) {
          if (!p.up) continue;
          if (!ball.gut && collide(ball, p, BR, PR, 7, 1)) { if (!p.down) U.beep(500 + Math.random() * 300, .05, 'square', .04); p.down = true; }
          for (const q of pins) if (q !== p && q.up && q.i > p.i && collide(p, q, PR, PR, 1, 1)) { if (Math.hypot(p.vx, p.vy) > 30) q.down = true; if (Math.hypot(q.vx, q.vy) > 30) p.down = true; }
          const f = Math.exp(-1.0 * dt); p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x < L - 2 || p.x > Rl + 2 || p.y < 40 || p.y > BH) { p.up = false; p.down = true; }
        }
      }
      ctx.loop(dt => {
        if (phase === 'roll') {
          rollT += dt;
          for (let s = 0; s < 6; s++) step(dt / 6);
          const still = pins.every(p => !p.up || Math.hypot(p.vx, p.vy) < 6);
          if ((ball.y < 20 && still) || rollT > 5) endRoll();
        }
        // sahne
        g.fillStyle = '#141632'; g.fillRect(0, 0, BW, BH);
        g.fillStyle = '#2a2d52'; g.fillRect(L - 16, 0, 16, BH); g.fillRect(Rl, 0, 16, BH);
        const wood = g.createLinearGradient(L, 0, Rl, 0); wood.addColorStop(0, '#d9a868'); wood.addColorStop(.5, '#e8bf86'); wood.addColorStop(1, '#d9a868');
        g.fillStyle = wood; g.fillRect(L, 0, Rl - L, BH);
        g.strokeStyle = 'rgba(120,70,20,.18)'; g.lineWidth = 1; for (let x = L + 8; x < Rl; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, BH); g.stroke(); }
        g.fillStyle = '#0b0c1a'; g.fillRect(L - 16, 0, Rl - L + 32, 40);
        g.fillStyle = '#c0392b'; g.fillRect(L, LINE, Rl - L, 3);
        g.fillStyle = 'rgba(120,60,20,.6)'; for (let k = 0; k < 7; k++) { const x = L + 12 + k * 22.5; g.beginPath(); g.moveTo(x, 360); g.lineTo(x - 4, 370); g.lineTo(x + 4, 370); g.fill(); }
        SPOTS.forEach(s => { g.fillStyle = 'rgba(0,0,0,.15)'; g.beginPath(); g.arc(s.x, s.y, 3, 0, 7); g.fill(); });
        // lobutlar
        for (const p of pins) {
          if (!p.up) continue;
          g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(p.x + 2, p.y + 2, PR, 0, 7); g.fill();
          g.fillStyle = p.down ? '#d5d5d5' : '#fff'; g.beginPath(); g.arc(p.x, p.y, PR, 0, 7); g.fill();
          g.strokeStyle = '#d0102b'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, PR - 3, 0, 7); g.stroke();
        }
        // top
        g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(ball.x + 2, ball.y + 3, BR, 0, 7); g.fill();
        const bg = g.createRadialGradient(ball.x - 4, ball.y - 4, 2, ball.x, ball.y, BR); bg.addColorStop(0, '#8fa0ff'); bg.addColorStop(1, '#2b2f8f');
        g.fillStyle = bg; g.beginPath(); g.arc(ball.x, ball.y, BR, 0, 7); g.fill();
        g.fillStyle = '#111'; [[-3, -4], [2, -5], [0, 0]].forEach(([dx, dy]) => { g.beginPath(); g.arc(ball.x + dx, ball.y + dy, 1.6, 0, 7); g.fill(); });
        if (drag && phase === 'aim') {
          const [vx, vy, d] = vel();
          if (d > 10) {
            g.strokeStyle = vy < -150 ? 'rgba(255,255,255,.75)' : 'rgba(255,80,100,.7)'; g.setLineDash([6, 6]); g.lineWidth = 2; g.beginPath();
            g.moveTo(ball.x, ball.y); g.lineTo(ball.x + vx * 0.5, ball.y + vy * 0.5); g.stroke(); g.setLineDash([]);
            g.fillStyle = '#fff'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText(`Güç %${Math.round(Math.hypot(vx, vy) / 9)}`, ball.x, ball.y + 34);
          }
        } else if (phase === 'aim') { g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '14px sans-serif'; g.textAlign = 'center'; g.fillText('Bas, aşağı çek, bırak', 150, 585); }
        if (msg) {
          g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.6)';
          g.strokeText(msg[0], 150, 290); g.fillStyle = msg[1]; g.fillText(msg[0], 150, 290); g.textBaseline = 'alphabetic';
        }
      });
      resetPins(); standing = new Set(SPOTS.map((_, i) => i)); newBall(); renderCard();
    },
  });

  /* ---------- Hava Hokeyi */
  reg({
    id: 'hokey', name: 'Hava Hokeyi', icon: '🏒', cat: 'Arcade', better: 'high',
    desc: 'Bilgisayara karşı hava hokeyi! Raketini fare / parmakla sür, diski rakip kaleye gönder. 5 gole ilk ulaşan kazanır. Skor = averaj.',
    start(el, ctx) {
      const HW = 360, HH = 600, MR = 26, PKR = 15, GOAL = 130, MAXV = 1050;
      const [cv, g] = canvas(el, HW, HH);
      el.append(h('div', { class: 'hint' }, 'Raketini kendi yarı sahanda gezdir (fare, parmak ya da ok tuşları).'));
      const me = { x: HW / 2, y: HH - 80, vx: 0, vy: 0 }, ai = { x: HW / 2, y: 80, vx: 0, vy: 0 }, puck = { x: HW / 2, y: HH / 2, vx: 0, vy: 0 };
      const T = { x: me.x, y: me.y }, keys = {};
      let sc = [0, 0], pause = 0.8, msg = null, stall = 0;
      const hud = () => ctx.hud({ 'Sen': sc[0], 'Bilgisayar': sc[1] });
      ctx.on(cv, 'pointermove', e => { [T.x, T.y] = pos(cv, e); });
      ctx.on(cv, 'pointerdown', e => { [T.x, T.y] = pos(cv, e); });
      ctx.key(e => { if (e.key.startsWith('Arrow')) { e.preventDefault(); keys[e.key] = true; } });
      ctx.on(window, 'keyup', e => { keys[e.key] = false; });
      function resetPuck(toward) { puck.x = HW / 2; puck.y = toward === 0 ? HH / 2 + 70 : HH / 2 - 70; puck.vx = puck.vy = 0; pause = 0.9; }
      function moveMallet(m, tx, ty, maxSp, dt, top) {
        tx = clamp(tx, MR, HW - MR); ty = top ? clamp(ty, MR, HH / 2 - MR) : clamp(ty, HH / 2 + MR, HH - MR);
        const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy), mx = maxSp * dt;
        const ox = m.x, oy = m.y;
        if (d > mx) { m.x += dx / d * mx; m.y += dy / d * mx; } else { m.x = tx; m.y = ty; }
        m.vx = (m.x - ox) / dt; m.vy = (m.y - oy) / dt;
      }
      function hit(m) {
        const dx = puck.x - m.x, dy = puck.y - m.y, d = Math.hypot(dx, dy);
        if (d >= MR + PKR || d === 0) return;
        const nx = dx / d, ny = dy / d;
        puck.x = m.x + nx * (MR + PKR); puck.y = m.y + ny * (MR + PKR);
        const rel = (puck.vx - m.vx) * nx + (puck.vy - m.vy) * ny;
        if (rel < 0) { puck.vx -= 1.9 * rel * nx; puck.vy -= 1.9 * rel * ny; U.beep(520, .03, 'square', .05); }
      }
      function goal(who) {
        sc[who]++; hud(); msg = who === 0 ? ['GOL! ⚽', '#2ee59d'] : ['Gol yedin', '#ff4d6d'];
        U.beep(who === 0 ? 880 : 180, .3, who === 0 ? 'sine' : 'sawtooth');
        if (sc[who] >= 5) { const d = sc[0] - sc[1]; return ctx.timeout(() => ctx.finish(d, `${sc[0]}-${sc[1]} ${d > 0 ? 'kazandın 🏆' : 'kaybettin'}`), 900); }
        resetPuck(who === 0 ? 1 : 0);
      }
      ctx.loop(dt => {
        const ks = 520 * dt;
        if (keys.ArrowLeft) T.x -= ks; if (keys.ArrowRight) T.x += ks; if (keys.ArrowUp) T.y -= ks; if (keys.ArrowDown) T.y += ks;
        T.x = clamp(T.x, 0, HW); T.y = clamp(T.y, HH / 2, HH);
        // yapay zekâ
        let ax, ay;
        if (puck.y < HH / 2 + 30 && (puck.vy < 200 || puck.y < ai.y + 40)) {
          if (puck.y < ai.y + 5) { ax = puck.x + (puck.x < HW / 2 ? 40 : -40); ay = puck.y - 45; }
          else { const gx = HW / 2 - puck.x, gy = HH - puck.y, gd = Math.hypot(gx, gy); ax = puck.x - gx / gd * 30; ay = puck.y - gy / gd * 30; }
        } else { ax = HW / 2 + (puck.x - HW / 2) * 0.6; ay = 70; }
        const sub = 4, h2 = dt / sub;
        for (let s = 0; s < sub; s++) {
          moveMallet(me, T.x, T.y, 1500, h2, false);
          moveMallet(ai, ax, ay, 480 + Math.min(sc[0], 4) * 40, h2, true);
          if (pause > 0) continue;
          puck.x += puck.vx * h2; puck.y += puck.vy * h2;
          hit(me); hit(ai);
          const sp = Math.hypot(puck.vx, puck.vy); if (sp > MAXV) { puck.vx *= MAXV / sp; puck.vy *= MAXV / sp; }
          if (puck.x < PKR) { puck.x = PKR; puck.vx = Math.abs(puck.vx) * 0.92; }
          if (puck.x > HW - PKR) { puck.x = HW - PKR; puck.vx = -Math.abs(puck.vx) * 0.92; }
          const inG = Math.abs(puck.x - HW / 2) < GOAL / 2;
          if (puck.y < PKR) { if (inG) { if (puck.y < -PKR) return goal(0); } else { puck.y = PKR; puck.vy = Math.abs(puck.vy) * 0.92; } }
          if (puck.y > HH - PKR) { if (inG) { if (puck.y > HH + PKR) return goal(1); } else { puck.y = HH - PKR; puck.vy = -Math.abs(puck.vy) * 0.92; } }
        }
        const f = Math.exp(-0.35 * dt); puck.vx *= f; puck.vy *= f;
        // disk bir köşede sıkışırsa ortaya doğru hafifçe it
        if (pause <= 0 && Math.hypot(puck.vx, puck.vy) < 45) stall += dt; else stall = 0;
        if (stall > 2) { stall = 0; puck.vx += (HW / 2 - puck.x) * 1.6; puck.vy += (HH / 2 - puck.y) * 1.6; }
        if (pause > 0) { pause -= dt; if (pause <= 0) msg = null; }
        // çiz
        g.fillStyle = '#e9f4ff'; g.fillRect(0, 0, HW, HH);
        g.strokeStyle = '#ff4d6d'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, HH / 2); g.lineTo(HW, HH / 2); g.stroke();
        g.strokeStyle = '#4da3ff'; g.beginPath(); g.arc(HW / 2, HH / 2, 50, 0, 7); g.stroke();
        g.beginPath(); g.arc(HW / 2, 0, 70, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(HW / 2, HH, 70, Math.PI, 0); g.stroke();
        g.fillStyle = '#1b1e3a'; g.fillRect(HW / 2 - GOAL / 2, 0, GOAL, 6); g.fillRect(HW / 2 - GOAL / 2, HH - 6, GOAL, 6);
        g.strokeStyle = '#8a93b8'; g.lineWidth = 8; g.strokeRect(0, 0, HW, HH);
        g.fillStyle = '#1b1e3a'; g.fillRect(HW / 2 - GOAL / 2, 0, GOAL, 5); g.fillRect(HW / 2 - GOAL / 2, HH - 5, GOAL, 5);
        g.fillStyle = 'rgba(27,30,58,.12)'; g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(sc[1], HW / 2, HH / 4); g.fillText(sc[0], HW / 2, HH * 3 / 4);
        const mallet = (m, c) => {
          g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.arc(m.x + 3, m.y + 4, MR, 0, 7); g.fill();
          g.fillStyle = c; g.beginPath(); g.arc(m.x, m.y, MR, 0, 7); g.fill();
          g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(m.x, m.y, MR * 0.55, 0, 7); g.fill();
          g.fillStyle = c; g.beginPath(); g.arc(m.x, m.y, MR * 0.35, 0, 7); g.fill();
        };
        mallet(ai, '#ff4d6d'); mallet(me, '#3a7bff');
        g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.arc(puck.x + 2, puck.y + 3, PKR, 0, 7); g.fill();
        g.fillStyle = '#1b1e3a'; g.beginPath(); g.arc(puck.x, puck.y, PKR, 0, 7); g.fill();
        g.strokeStyle = '#ffd27a'; g.lineWidth = 2; g.beginPath(); g.arc(puck.x, puck.y, PKR - 4, 0, 7); g.stroke();
        if (msg) {
          g.font = 'bold 40px sans-serif'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeText(msg[0], HW / 2, HH / 2 - 40);
          g.fillStyle = msg[1]; g.fillText(msg[0], HW / 2, HH / 2 - 40);
        }
        g.textBaseline = 'alphabetic';
      });
      resetPuck(0); hud();
    },
  });
})();
