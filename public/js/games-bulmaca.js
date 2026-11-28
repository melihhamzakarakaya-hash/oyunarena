/* ===================== BULMACA OYUNLARI ===================== */
(() => {
  const { h } = U;
  const PCOL = ['#ff5d73', '#4da3ff', '#2ee59d', '#ffc94d', '#b47cff', '#ff9a3d'];

  /* ---------- Tangram Blok: rastgele bir şekli parçalara böler, oyuncu geri birleştirir */
  const norm = p => {
    const my = Math.min(...p.map(c => c[0])), mx = Math.min(...p.map(c => c[1]));
    return p.map(([y, x]) => [y - my, x - mx]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  };
  const rot = p => norm(p.map(([y, x]) => [x, -y]));

  reg({
    id: 'tangram', name: 'Tangram Blok', icon: '🧩', cat: 'Bulmaca', better: 'low',
    desc: 'Parçaları döndürüp hedef şeklin içine yerleştir. 3 şekli en hızlı tamamlayan kazanır!',
    start(el, ctx) {
      const r = ctx.rng, G = 6, K = (y, x) => y * G + x;
      const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      function gen(area, k) {
        for (let t = 0; t < 500; t++) {
          const shape = new Set([K(2, 2)]);
          while (shape.size < area) {
            const c = U.pick(r, [...shape]), [dy, dx] = U.pick(r, DIRS);
            const y = Math.floor(c / G) + dy, x = (c % G) + dx;
            if (y >= 0 && x >= 0 && y < G && x < G) shape.add(K(y, x));
          }
          const cells = [...shape], owner = new Map();
          U.shuffle(r, cells).slice(0, k).forEach((c, i) => owner.set(c, i));
          for (let g = 0; owner.size < cells.length && g < 3000; g++) {
            const i = U.ri(r, 0, k - 1), fr = [];
            for (const [c, o] of owner) if (o === i) for (const [dy, dx] of DIRS) {
              const y = Math.floor(c / G) + dy, x = (c % G) + dx, n = K(y, x);
              if (y >= 0 && x >= 0 && y < G && x < G && shape.has(n) && !owner.has(n)) fr.push(n);
            }
            if (fr.length) owner.set(U.pick(r, fr), i);
          }
          if (owner.size < cells.length) continue;
          const pieces = [...Array(k).keys()].map(i => cells.filter(c => owner.get(c) === i).map(c => [Math.floor(c / G), c % G]));
          if (pieces.some(p => p.length < 2 || p.length > 6)) continue;
          return { shape, pieces: pieces.map(p => { let q = norm(p); for (let n = U.ri(r, 1, 3); n > 0; n--) q = rot(q); return q; }) };
        }
      }
      const PUZ = [[9, 3], [12, 3], [15, 4]].map(([a, k]) => gen(a, k));
      let pi = 0, P, placed, owner, sel, hover = null;
      const sw = ctx.stopwatch(() => ({ 'Şekil': `${Math.min(pi + 1, 3)}/3` }));
      const S = Math.min(54, Math.floor((window.innerWidth - 90) / G));
      const board = h('div', { class: 'cells', style: { gridTemplateColumns: `repeat(${G}, ${S}px)`, gridAutoRows: `${S}px`, gap: '3px' } });
      const tray = h('div', { style: { display: 'flex', gap: '14px', flexWrap: 'wrap', justifyContent: 'center', minHeight: '80px' } });
      const rotBtn = h('button', { class: 'btn ghost', onclick: () => rotate() }, '⟳ Döndür (R)');
      el.append(board, h('div', { class: 'hint' }, 'Parça seç → şeklin üstüne tıkla. Seçili parçaya tekrar tıkla ya da R / sağ tık ile döndür. Yerleşmiş parçaya tıklarsan geri alırsın.'), tray, rotBtn);

      const anchor = p => {
        const cy = (Math.max(...p.map(c => c[0]))) / 2, cx = (Math.max(...p.map(c => c[1]))) / 2;
        return p.reduce((b, c) => (Math.hypot(c[0] - cy, c[1] - cx) < Math.hypot(b[0] - cy, b[1] - cx) ? c : b));
      };
      const cellsFor = (i, at) => {
        const p = P.pieces[i], [ay, ax] = anchor(p), hy = Math.floor(at / G), hx = at % G;
        return p.map(([y, x]) => [hy + y - ay, hx + x - ax]);
      };
      const valid = cs => cs.every(([y, x]) => y >= 0 && x >= 0 && y < G && x < G && P.shape.has(K(y, x)) && !owner.has(K(y, x)));

      function load() {
        P = PUZ[pi]; placed = new Set(); owner = new Map(); sel = 0; render();
      }
      function rotate() { if (sel == null) return; P.pieces[sel] = rot(P.pieces[sel]); U.beep(500, .03); render(); }
      function render() {
        const prev = new Map();
        if (sel != null && hover != null) { const cs = cellsFor(sel, hover), ok = valid(cs); cs.forEach(([y, x]) => prev.set(K(y, x), ok)); }
        board.innerHTML = '';
        for (let k = 0; k < G * G; k++) {
          const c = h('div', { class: 'cell', style: { borderRadius: '6px' } });
          if (owner.has(k)) c.style.background = PCOL[owner.get(k)];
          else if (P.shape.has(k)) { c.style.background = '#3a4180'; c.style.boxShadow = 'inset 0 0 0 2px #5a63b5'; }
          else { c.style.background = 'transparent'; c.style.cursor = 'default'; }
          if (prev.has(k)) { c.style.background = prev.get(k) ? PCOL[sel] + 'aa' : 'rgba(255,77,109,.45)'; }
          c.onmouseenter = () => { if (hover !== k) { hover = k; render(); } };
          c.onclick = () => clickCell(k);
          c.oncontextmenu = e => { e.preventDefault(); rotate(); };
          board.append(c);
        }
        tray.innerHTML = '';
        P.pieces.forEach((p, i) => {
          if (placed.has(i)) return;
          const hh = Math.max(...p.map(c => c[0])) + 1, ww = Math.max(...p.map(c => c[1])) + 1;
          const m = h('div', { class: 'cells', style: { gridTemplateColumns: `repeat(${ww}, 20px)`, gridAutoRows: '20px', gap: '2px', padding: '8px',
            borderRadius: '10px', cursor: 'pointer', outline: sel === i ? `2px solid ${PCOL[i]}` : '1px solid var(--line)', background: 'var(--bg2)' } });
          const set = new Set(p.map(([y, x]) => y * ww + x));
          for (let k = 0; k < hh * ww; k++) m.append(h('div', { style: { borderRadius: '4px', background: set.has(k) ? PCOL[i] : 'transparent' } }));
          m.onclick = () => { if (sel === i) rotate(); else { sel = i; render(); } };
          tray.append(m);
        });
      }
      function clickCell(k) {
        if (owner.has(k)) {
          const i = owner.get(k);
          for (const [kk, o] of [...owner]) if (o === i) owner.delete(kk);
          placed.delete(i); sel = i; U.beep(300, .04); return render();
        }
        if (sel == null) return;
        const cs = cellsFor(sel, k);
        if (!valid(cs)) { U.beep(160, .1, 'square'); return; }
        cs.forEach(([y, x]) => owner.set(K(y, x), sel));
        placed.add(sel); U.beep(700, .06);
        const left = P.pieces.map((_, i) => i).filter(i => !placed.has(i));
        sel = left.length ? left[0] : null;
        if (owner.size === P.shape.size) {
          render(); U.beep(1000, .15);
          if (++pi >= PUZ.length) { const s = +sw.sec().toFixed(1); return ctx.timeout(() => ctx.finish(s, `${s} saniye`), 400); }
          return ctx.timeout(load, 500);
        }
        render();
      }
      ctx.on(board, 'mouseleave', () => { if (hover != null) { hover = null; render(); } });
      ctx.key(e => { if (e.key === 'r' || e.key === 'R') rotate(); });
      load();
    },
  });

  /* ---------- Kayan Bulmaca */
  reg({
    id: 'slide', name: 'Kayan Bulmaca', icon: '🔲', cat: 'Bulmaca', better: 'low',
    desc: 'Karoları kaydırarak 1\'den 8\'e sırala. Boş kareye komşu karoya tıkla.',
    start(el, ctx) {
      const N = 3; let b = [1, 2, 3, 4, 5, 6, 7, 8, 0], moves = 0;
      const nb = i => [i - N, i + N, i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1].filter(j => j >= 0 && j < N * N);
      let last = -1;
      do {
        for (let k = 0; k < 120; k++) {
          const z = b.indexOf(0), opts = nb(z).filter(j => j !== last), j = U.pick(ctx.rng, opts);
          [b[z], b[j]] = [b[j], b[z]]; last = z;
        }
      } while (b.join() === '1,2,3,4,5,6,7,8,0');
      const sw = ctx.stopwatch(() => ({ 'Hamle': moves }));
      const S = Math.min(100, Math.floor((window.innerWidth - 90) / N));
      const g = h('div', { class: 'cells', style: { gridTemplateColumns: `repeat(${N}, ${S}px)`, gridAutoRows: `${S}px`, gap: '6px' } });
      el.append(g, h('div', { class: 'hint' }, 'Ok tuşlarıyla da oynayabilirsin.'));
      function render() {
        g.innerHTML = '';
        b.forEach((v, i) => g.append(h('div', { class: 'cell', style: { fontSize: '2.2rem', background: v ? (v === i + 1 ? '#2b7a5c' : '#3b3f8f') : 'transparent' }, onclick: () => tap(i) }, v || '')));
      }
      function tap(i) {
        const z = b.indexOf(0);
        if (!nb(z).includes(i)) return;
        [b[z], b[i]] = [b[i], b[z]]; moves++; U.beep(420, .03); render();
        if (b.join() === '1,2,3,4,5,6,7,8,0') { const s = +sw.sec().toFixed(1); ctx.timeout(() => ctx.finish(s, `${s} sn (${moves} hamle)`), 300); }
      }
      ctx.key(e => {
        const d = U.dirFromKey(e); if (!d) return; e.preventDefault();
        const z = b.indexOf(0), map = { up: z + N, down: z - N, left: z % N < N - 1 ? z + 1 : -1, right: z % N ? z - 1 : -1 };
        if (map[d] >= 0 && map[d] < N * N) tap(map[d]);
      });
      render();
    },
  });

  /* ---------- Işıkları Söndür */
  reg({
    id: 'lights', name: 'Işıkları Söndür', icon: '💡', cat: 'Bulmaca', better: 'low',
    desc: 'Bir lambaya tıklamak onu ve 4 komşusunu değiştirir. Tüm ışıkları söndür! (Sınır 3 dk)',
    start(el, ctx) {
      const N = 5; const press = (b, i) => { [i, i - N, i + N, i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1].forEach(j => { if (j >= 0 && j < N * N) b[j] ^= 1; }); };
      const init = Array(N * N).fill(0);
      U.shuffle(ctx.rng, [...init.keys()]).slice(0, 5).forEach(i => press(init, i));
      let b = init.slice(), moves = 0;
      const sw = ctx.stopwatch(() => ({ 'Hamle': moves, 'Yanık': b.filter(Boolean).length }));
      const S = Math.min(70, Math.floor((window.innerWidth - 90) / N));
      const g = h('div', { class: 'cells', style: { gridTemplateColumns: `repeat(${N}, ${S}px)`, gridAutoRows: `${S}px`, gap: '6px' } });
      const reset = h('button', { class: 'btn ghost', onclick: () => { b = init.slice(); render(); } }, '↺ Baştan');
      el.append(g, reset);
      function render() {
        g.innerHTML = '';
        b.forEach((v, i) => g.append(h('div', { class: 'cell', style: { fontSize: '1.8rem', background: v ? '#ffd400' : '#22264a', boxShadow: v ? '0 0 22px #ffd40099' : '' },
          onclick: () => { press(b, i); moves++; U.beep(v ? 300 : 600, .04); render(); if (!b.some(Boolean)) { const s = +sw.sec().toFixed(1); ctx.timeout(() => ctx.finish(s, `${s} sn (${moves} hamle)`), 300); } } }, v ? '💡' : '')));
      }
      ctx.interval(() => { if (sw.sec() > 180) ctx.finish(999, 'Süre doldu ⌛'); }, 500);
      render();
    },
  });

  /* ---------- Mayın Tarlası */
  reg({
    id: 'mines', name: 'Mayın Tarlası', icon: '💣', cat: 'Bulmaca', better: 'low',
    desc: '9×9 alanda 10 mayın. Sayılar komşu mayın sayısını gösterir. Hepsini temizle!',
    start(el, ctx) {
      const N = 9, M = 10; let mines = null, open = new Set(), flags = new Set(), flagMode = false;
      const nbs = i => { const y = Math.floor(i / N), x = i % N, out = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if ((dy || dx) && yy >= 0 && xx >= 0 && yy < N && xx < N) out.push(yy * N + xx); } return out; };
      const sw = ctx.stopwatch(() => ({ '🚩': `${flags.size}/${M}` }));
      const S = Math.min(42, Math.floor((window.innerWidth - 90) / N));
      const g = h('div', { class: 'cells', style: { gridTemplateColumns: `repeat(${N}, ${S}px)`, gridAutoRows: `${S}px`, gap: '3px' } });
      const fb = h('button', { class: 'btn ghost', onclick: () => { flagMode = !flagMode; fb.textContent = flagMode ? '🚩 Bayrak modu: AÇIK' : '⛏️ Kazma modu'; } }, '⛏️ Kazma modu');
      el.append(g, fb, h('div', { class: 'hint' }, 'Sağ tık = bayrak. Telefonda modu değiştir.'));
      const count = i => nbs(i).filter(j => mines.has(j)).length;
      const COLN = ['', '#4da3ff', '#2ee59d', '#ff5d73', '#b47cff', '#ff9a3d', '#00d4b4', '#fff', '#aaa'];
      function render(boom) {
        g.innerHTML = '';
        for (let i = 0; i < N * N; i++) {
          let txt = '', bg = '#3b3f8f', col = '#fff';
          if (open.has(i)) { bg = '#1a1d38'; const c = count(i); txt = c || ''; col = COLN[c]; }
          else if (boom && mines.has(i)) { txt = '💣'; bg = i === boom ? '#ff3b4e' : '#5a2030'; }
          else if (flags.has(i)) txt = '🚩';
          const c = h('div', { class: 'cell', style: { background: bg, color: col, fontSize: '1.1rem', borderRadius: '5px' } }, txt);
          c.onclick = () => (flagMode ? flag(i) : dig(i));
          c.oncontextmenu = e => { e.preventDefault(); flag(i); };
          g.append(c);
        }
      }
      function flag(i) { if (open.has(i)) return; flags.has(i) ? flags.delete(i) : flags.add(i); render(); }
      function dig(i) {
        if (flags.has(i) || open.has(i)) return;
        if (!mines) { // ilk tıklama her zaman güvenli
          const safe = new Set([i, ...nbs(i)]);
          mines = new Set(U.shuffle(ctx.rng, [...Array(N * N).keys()].filter(j => !safe.has(j))).slice(0, M));
        }
        if (mines.has(i)) { U.beep(90, .5, 'sawtooth'); render(i); return ctx.timeout(() => ctx.finish(999, '💥 Mayına bastın'), 1200); }
        const st = [i];
        while (st.length) { const j = st.pop(); if (open.has(j)) continue; open.add(j); flags.delete(j); if (count(j) === 0) nbs(j).forEach(n => { if (!open.has(n)) st.push(n); }); }
        U.beep(500, .03); render();
        if (open.size === N * N - M) { const s = +sw.sec().toFixed(1); U.beep(1000, .2); ctx.timeout(() => ctx.finish(s, `${s} saniye`), 500); }
      }
      render();
    },
  });

  /* ---------- Sayı Birleştir */
  reg({
    id: 'merge', name: 'Sayı Birleştir', icon: '🔷', cat: 'Bulmaca', better: 'high',
    desc: 'Aynı sayıları kaydırıp birleştir. 2 dakikada en yüksek puanı topla!',
    start(el, ctx) {
      const N = 4; let b = Array(16).fill(0), score = 0, best = 0;
      const spawn = () => { const e = b.map((v, i) => v ? -1 : i).filter(i => i >= 0); if (e.length) b[U.pick(ctx.rng, e)] = ctx.rng() < 0.9 ? 2 : 4; };
      const S = Math.min(88, Math.floor((window.innerWidth - 90) / N));
      const g = h('div', { class: 'cells', style: { gridTemplateColumns: `repeat(${N}, ${S}px)`, gridAutoRows: `${S}px`, gap: '8px', padding: '8px', background: '#14162c', borderRadius: '14px', touchAction: 'none' } });
      el.append(g, h('div', { class: 'hint' }, 'Ok tuşları / WASD ya da parmağınla kaydır'));
      const color = v => v ? `hsl(${(Math.log2(v) * 32) % 360}, 75%, ${Math.max(35, 62 - Math.log2(v) * 2)}%)` : '#262a50';
      function render() {
        g.innerHTML = '';
        b.forEach(v => g.append(h('div', { class: 'cell', style: { background: color(v), fontSize: v >= 1024 ? '1.4rem' : v >= 128 ? '1.7rem' : '2rem', cursor: 'default' } }, v || '')));
      }
      function line(d, i) {
        return [0, 1, 2, 3].map(k => d === 'left' ? i * N + k : d === 'right' ? i * N + (N - 1 - k) : d === 'up' ? k * N + i : (N - 1 - k) * N + i);
      }
      function move(d) {
        let moved = false;
        for (let i = 0; i < N; i++) {
          const idx = line(d, i), vals = idx.map(j => b[j]).filter(Boolean), out = [];
          for (let k = 0; k < vals.length; k++) {
            if (vals[k] === vals[k + 1]) { out.push(vals[k] * 2); score += vals[k] * 2; best = Math.max(best, vals[k] * 2); k++; }
            else out.push(vals[k]);
          }
          while (out.length < N) out.push(0);
          idx.forEach((j, k) => { if (b[j] !== out[k]) moved = true; b[j] = out[k]; });
        }
        if (!moved) return;
        spawn(); U.beep(380, .03); render();
        const canMove = b.some(v => !v) || b.some((v, i) => (i % N < N - 1 && v === b[i + 1]) || (i + N < 16 && v === b[i + N]));
        if (!canMove) ctx.timeout(() => ctx.finish(score, `${score} puan (en büyük: ${best})`), 600);
      }
      ctx.key(e => { const d = U.dirFromKey(e); if (d) { e.preventDefault(); move(d); } });
      U.swipe(ctx, g, move);
      ctx.timer(120, () => ctx.finish(score, `${score} puan (en büyük: ${best})`), () => ({ 'Puan': score }));
      spawn(); spawn(); render();
    },
  });
})();
