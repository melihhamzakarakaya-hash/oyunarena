/* ===================== MASA OYUNLARI (sıra tabanlı düello) =====================
 * Amiral Battı ve Koridor. Odada arkadaşınla ya da bilgisayara karşı oynanır.
 * Skor: 1 = kazandın, 0.5 = berabere, 0 = kaybettin.
 */
(() => {
  const { h } = U;
  const RES = { 1: 'Kazandı 🏆', 0.5: 'Berabere 🤝', 0: 'Kaybetti' };
  const endWith = (ctx, s, delay = 1600) => ctx.timeout(() => ctx.finish(s, RES[s]), delay);
  const oppName = ctx => ctx.multi ? 'Rakip' : 'Bilgisayar';
  const rand = n => Math.floor(Math.random() * n);

  /* ---------- AMİRAL BATTI */
  reg({
    id: 'amiral', name: 'Amiral Battı', icon: '🚢', cat: 'Düello', better: 'high', duel: true,
    desc: 'Gemilerini gizlice yerleştir, rakibin filosunu ilk sen batır! İsabet ettirince bir atış daha yaparsın.',
    start(el, ctx) {
      const N = 10, FLEET = [5, 4, 3, 3, 2];
      const NAMES = { 5: 'Uçak Gemisi', 4: 'Muhrip', 3: 'Denizaltı', 2: 'Hücumbot' };
      const inB = (r, c) => r >= 0 && c >= 0 && r < N && c < N;
      const around = i => { const r = i / N | 0, c = i % N, a = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (inB(r + dr, c + dc)) a.push((r + dr) * N + c + dc); return a; };
      function cellsOf(r, c, len, vert) {
        if (vert) r = Math.min(r, N - len); else c = Math.min(c, N - len);
        return [...Array(len).keys()].map(k => (r + (vert ? k : 0)) * N + c + (vert ? 0 : k));
      }
      // Gemiler birbirine (çapraz dahil) değemez
      const fits = (grid, cells, ignore) => cells.every(i => around(i).every(j => grid[j] < 0 || grid[j] === ignore));
      function randomFleet() {
        for (;;) {
          const grid = Array(N * N).fill(-1), ships = [];
          for (const len of FLEET) {
            let ok = false;
            for (let t = 0; t < 300 && !ok; t++) {
              const vert = Math.random() < .5, cells = cellsOf(rand(N), rand(N), len, vert);
              if (fits(grid, cells, -1)) { ships.push({ cells, len, vert, hits: 0 }); cells.forEach(i => grid[i] = ships.length - 1); ok = true; }
            }
            if (!ok) break;
          }
          if (ships.length === FLEET.length) return { grid, ships };
        }
      }

      let { grid: own, ships: fleet } = randomFleet();
      const ownShot = Array(N * N).fill(0);      // rakibin bana attıkları: 1 boş, 2 isabet
      const tgt = Array(N * N).fill(0);          // benim atışlarım: 0 bilinmiyor, 1 boş, 2 isabet, 3 batık, 4 kesin boş
      let phase = 'place', sel = -1, meReady = false, oppReady = false, turn = 0, waiting = false, over = false;
      let oppSunk = 0, mySunk = 0;
      // Bilgisayar
      const bot = ctx.multi ? null : randomFleet();
      const botView = Array(N * N).fill(0);

      const W = el.clientWidth || window.innerWidth;
      const side = W >= 700;
      const S = Math.max(22, Math.min(36, Math.floor(side ? (W - 110) / (2 * N) : (W - 30) / N)));
      const info = h('div', { class: 'q' });
      const boards = h('div', { class: 'bs-wrap' });
      const btns = h('div', { class: 'row-btns' });
      const hint = h('div', { class: 'hint' });
      el.append(info, boards, btns, hint);

      function mkBoard(title, onTap) {
        const g = h('div', { class: 'bs-grid', style: { gridTemplateColumns: `repeat(${N}, ${S}px)`, gridAutoRows: `${S}px` } });
        const cells = [...Array(N * N).keys()].map(i => { const c = h('div', { class: 'bs-cell', onclick: () => onTap(i) }); g.append(c); return c; });
        const tt = h('div', { class: 'bs-title' }, title);
        return { box: h('div', { class: 'bs-board' }, tt, g), cells, tt };
      }
      const mine = mkBoard('⚓ Senin Filon', tapOwn);
      const theirs = mkBoard(`🎯 ${oppName(ctx)} Suları`, tapTgt);

      function rebuild() { own.fill(-1); fleet.forEach((s, k) => s.cells.forEach(i => own[i] = k)); }
      function tapOwn(i) {
        if (phase !== 'place' || meReady) return;
        const k = own[i];
        if (k >= 0 && k !== sel) sel = k;
        else if (k >= 0) {
          const s = fleet[k], a = s.cells[0], cells = cellsOf(a / N | 0, a % N, s.len, !s.vert);
          if (fits(own, cells, k)) { s.cells = cells; s.vert = !s.vert; rebuild(); U.beep(520, .04); } else U.beep(200, .08, 'square');
        } else if (sel >= 0) {
          const s = fleet[sel], cells = cellsOf(i / N | 0, i % N, s.len, s.vert);
          if (fits(own, cells, sel)) { s.cells = cells; rebuild(); U.beep(520, .04); } else U.beep(200, .08, 'square');
        }
        render();
      }
      function ready() {
        if (meReady) return;
        meReady = true; sel = -1; U.beep(700, .08);
        if (ctx.multi) ctx.send({ ready: 1 });
        else oppReady = true;
        maybeBattle();
      }
      function maybeBattle() {
        if (meReady && oppReady && phase === 'place') { phase = 'battle'; U.beep(900, .12); if (!ctx.multi && turn !== ctx.me) ctx.timeout(botShoot, 800); }
        render();
      }

      // Bana atılan atışı çöz
      function defend(i) {
        const k = own[i];
        let res;
        if (k >= 0 && ownShot[i] !== 2) {
          const s = fleet[k]; s.hits++; ownShot[i] = 2;
          const sunk = s.hits === s.len;
          if (sunk) mySunk++;
          res = { r: i, hit: 1, sunk: sunk ? s.cells : null, lost: mySunk === fleet.length ? 1 : 0 };
          U.beep(160, .2, 'square');
        } else { ownShot[i] = ownShot[i] || 1; res = { r: i, hit: 0, sunk: null, lost: 0 }; U.beep(300, .05); }
        turn = res.hit && !res.lost ? 1 - ctx.me : ctx.me;
        if (res.lost) { over = true; info.textContent = '😞 Filon battı, kaybettin'; endWith(ctx, 0, 2200); }
        render();
        return res;
      }
      // Kendi atışımın sonucu
      function onResult(res) {
        waiting = false;
        tgt[res.r] = res.hit ? 2 : 1;
        if (res.sunk) {
          oppSunk++;
          res.sunk.forEach(i => around(i).forEach(j => { if (tgt[j] === 0) tgt[j] = 4; }));
          res.sunk.forEach(i => tgt[i] = 3);
          U.beep(880, .15); setTimeout(() => U.beep(1100, .15), 120);
          flash(`💥 ${NAMES[res.sunk.length]} batırıldı!`);
        } else if (res.hit) U.beep(700, .1);
        else U.beep(250, .06);
        if (res.lost) { over = true; render(); info.textContent = '🎉 Tüm filoyu batırdın, kazandın!'; return endWith(ctx, 1, 2200); }
        turn = res.hit ? ctx.me : 1 - ctx.me;
        render();
        if (!ctx.multi && turn !== ctx.me) ctx.timeout(botShoot, 750);
      }
      let flashMsg = '', flashT = 0;
      function flash(t) { flashMsg = t; flashT = Date.now(); }
      function tapTgt(i) {
        if (phase !== 'battle' || over || waiting || turn !== ctx.me || tgt[i] !== 0) return;
        waiting = true;
        if (ctx.multi) { ctx.send({ s: i }); render(); }
        else onResult(botDefend(i));
      }
      function botDefend(i) {
        const k = bot.grid[i];
        if (k < 0) return { r: i, hit: 0, sunk: null, lost: 0 };
        const s = bot.ships[k]; s.hits++;
        const sunk = s.hits === s.len;
        return { r: i, hit: 1, sunk: sunk ? s.cells : null, lost: bot.ships.every(x => x.hits === x.len) ? 1 : 0 };
      }
      function botShoot() {
        if (over) return;
        const v = botView, unk = i => v[i] === 0;
        const hits = v.map((x, i) => x === 2 ? i : -1).filter(i => i >= 0);
        let cand = [];
        if (hits.length) {
          const sameRow = hits.length > 1 && hits.every(x => (x / N | 0) === (hits[0] / N | 0));
          const sameCol = hits.length > 1 && hits.every(x => x % N === hits[0] % N);
          for (const x of hits) {
            const r = x / N | 0, c = x % N;
            const dirs = sameRow ? [[0, 1], [0, -1]] : sameCol ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1], [1, 0], [-1, 0]];
            for (const [dr, dc] of dirs) if (inB(r + dr, c + dc) && unk((r + dr) * N + c + dc)) cand.push((r + dr) * N + c + dc);
          }
        }
        if (!cand.length) {
          cand = v.map((x, i) => x === 0 && ((i / N | 0) + i % N) % 2 === 0 ? i : -1).filter(i => i >= 0);
          if (!cand.length) cand = v.map((x, i) => x === 0 ? i : -1).filter(i => i >= 0);
        }
        const i = cand[rand(cand.length)];
        const res = defend(i);
        v[i] = res.hit ? 2 : 1;
        if (res.sunk) { res.sunk.forEach(x => around(x).forEach(j => { if (v[j] === 0) v[j] = 4; })); res.sunk.forEach(x => v[x] = 3); }
        if (!over && turn !== ctx.me) ctx.timeout(botShoot, 750);
      }

      function render() {
        boards.innerHTML = '';
        btns.innerHTML = '';
        // kendi tahtam
        mine.cells.forEach((c, i) => {
          const k = own[i];
          let cls = 'bs-cell';
          if (k >= 0) cls += ' ship' + (k === sel ? ' sel' : '');
          if (ownShot[i] === 2) cls += fleet[k].hits === fleet[k].len ? ' sunk' : ' hit';
          else if (ownShot[i] === 1) cls += ' miss';
          c.className = cls;
        });
        theirs.cells.forEach((c, i) => {
          c.className = 'bs-cell tg' + [' ', ' miss', ' hit', ' sunk', ' near'][tgt[i]] + (phase === 'battle' && turn === ctx.me && !over && !waiting && tgt[i] === 0 ? ' can' : '');
        });
        if (phase === 'place') {
          boards.append(mine.box);
          if (!meReady) {
            info.textContent = 'Gemilerini yerleştir';
            btns.append(
              h('button', { class: 'btn ghost', onclick: () => { ({ grid: own, ships: fleet } = randomFleet()); sel = -1; U.beep(500, .04); render(); } }, '🔀 Karıştır'),
              h('button', { class: 'btn glow', onclick: ready }, '✅ Hazırım'));
            hint.textContent = 'Bir gemiye dokun → seç. Boş kareye dokun → oraya taşı. Seçili gemiye tekrar dokun → döndür. Gemiler birbirine değemez.';
          } else { info.textContent = `${oppName(ctx)} gemilerini yerleştiriyor...`; hint.textContent = ''; }
        } else {
          boards.append(theirs.box, mine.box);
          theirs.tt.textContent = `🎯 ${oppName(ctx)} Suları — ${fleet.length - oppSunk} gemi kaldı`;
          mine.tt.textContent = `⚓ Senin Filon — ${fleet.length - mySunk} gemi kaldı`;
          theirs.box.classList.toggle('active', turn === ctx.me && !over);
          mine.box.classList.toggle('active', turn !== ctx.me && !over);
          if (!over) {
            const f = Date.now() - flashT < 1800 ? flashMsg + ' ' : '';
            info.textContent = f + (turn === ctx.me ? (waiting ? 'Atış yapılıyor...' : '🎯 Sıra sende — rakip sulara ateş et!') : `${oppName(ctx)} nişan alıyor...`);
          }
          hint.textContent = '💥 isabet · • boş · İsabet ettirirsen bir atış daha yaparsın.';
        }
        ctx.hud({ 'Batırdığın': `${oppSunk}/${fleet.length}`, 'Kaybettiğin': `${mySunk}/${fleet.length}`, 'Sıra': phase === 'place' ? 'Hazırlık' : turn === ctx.me ? 'Sende' : oppName(ctx) });
      }

      ctx.onMove(d => {
        if (d.ready) { oppReady = true; maybeBattle(); }
        else if (d.s !== undefined) { if (phase === 'battle' && !over && turn !== ctx.me) ctx.send(defend(d.s)); }
        else if (d.r !== undefined) { if (waiting) onResult(d); }
      });
      render();
    },
  });

  /* ---------- KORİDOR */
  reg({
    id: 'koridor', name: 'Koridor', icon: '🧱', cat: 'Düello', better: 'high', duel: true,
    desc: 'Piyonunu karşı kenara ilk ulaştıran kazanır. Sıran gelince ya ilerle ya da rakibinin yoluna duvar koy!',
    start(el, ctx) {
      const N = 9, GOAL = [0, 8], WALLS = 10;
      const pos = [[8, 4], [0, 4]], left = [WALLS, WALLS];
      const walls = new Set();
      const COL = ['#ff5d73', '#4da3ff'];
      let turn = 0, over = false, mode = 'move', preview = null, lastPtr = 'mouse';
      const flip = ctx.me === 1;
      const inB = (r, c) => r >= 0 && c >= 0 && r < N && c < N;
      const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

      function blocked(r, c, r2, c2) {
        if (r2 === r + 1) return walls.has(`h${r},${c}`) || walls.has(`h${r},${c - 1}`);
        if (r2 === r - 1) return blocked(r2, c, r, c);
        if (c2 === c + 1) return walls.has(`v${r},${c}`) || walls.has(`v${r - 1},${c}`);
        return blocked(r, c2, r, c);
      }
      function dist(from, goal) {
        const seen = new Set([from[0] * N + from[1]]);
        let q = [from], d = 0;
        while (q.length) {
          const nq = [];
          for (const [r, c] of q) {
            if (r === goal) return d;
            for (const [dr, dc] of DIRS) {
              const r2 = r + dr, c2 = c + dc, k = r2 * N + c2;
              if (inB(r2, c2) && !seen.has(k) && !blocked(r, c, r2, c2)) { seen.add(k); nq.push([r2, c2]); }
            }
          }
          q = nq; d++;
        }
        return -1;
      }
      function pawnMoves(p) {
        const [r, c] = pos[p], [or, oc] = pos[1 - p], res = [];
        for (const [dr, dc] of DIRS) {
          const r2 = r + dr, c2 = c + dc;
          if (!inB(r2, c2) || blocked(r, c, r2, c2)) continue;
          if (r2 === or && c2 === oc) {
            const r3 = r2 + dr, c3 = c2 + dc;
            if (inB(r3, c3) && !blocked(r2, c2, r3, c3)) res.push([r3, c3]);
            else for (const [er, ec] of (dr ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]])) {
              const r4 = r2 + er, c4 = c2 + ec;
              if (inB(r4, c4) && !blocked(r2, c2, r4, c4)) res.push([r4, c4]);
            }
          } else res.push([r2, c2]);
        }
        return res;
      }
      function wallOk(t, r, c) {
        if (r < 0 || c < 0 || r > 7 || c > 7) return false;
        const k = `${t}${r},${c}`;
        if (walls.has(k) || walls.has(`${t === 'h' ? 'v' : 'h'}${r},${c}`)) return false;
        if (t === 'h' && (walls.has(`h${r},${c - 1}`) || walls.has(`h${r},${c + 1}`))) return false;
        if (t === 'v' && (walls.has(`v${r - 1},${c}`) || walls.has(`v${r + 1},${c}`))) return false;
        walls.add(k);
        const ok = dist(pos[0], GOAL[0]) >= 0 && dist(pos[1], GOAL[1]) >= 0;
        walls.delete(k);
        return ok;
      }

      // ekran koordinatı <-> gerçek koordinat (2. oyuncu tahtayı ters görür, hep aşağıdan başlar)
      const dc = (r, c) => flip ? [8 - r, 8 - c] : [r, c];
      const wa = (r, c) => flip ? [7 - r, 7 - c] : [r, c];

      const W = el.clientWidth || window.innerWidth;
      const S = Math.max(28, Math.min(52, Math.floor((Math.min(W, 620) - 40) / 10.6))), G = Math.max(7, Math.round(S * .22));
      const STEP = S + G, SIZE = N * S + (N - 1) * G;
      const info = h('div', { class: 'q' });
      const oppBar = h('div', { class: 'kr-bar' });
      const board = h('div', { class: 'kr-board', style: { width: SIZE + 'px', height: SIZE + 'px' } });
      const myBar = h('div', { class: 'kr-bar' });
      const modes = h('div', { class: 'row-btns' });
      el.append(info, oppBar, board, myBar, modes, h('div', { class: 'hint' }, 'Duvar modunda bir kareye dokun: önizlemeyi gör, aynı kareye tekrar dokununca duvar yerleşir. Duvarlar rakibin yolunu tamamen kapatamaz.'));
      const cells = [];
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        const cell = h('div', { class: 'kr-cell', style: { left: c * STEP + 'px', top: r * STEP + 'px', width: S + 'px', height: S + 'px' } });
        cell.addEventListener('pointerdown', e => { lastPtr = e.pointerType; });
        cell.addEventListener('click', () => tap(r, c));
        cell.addEventListener('mouseenter', () => { if (mode !== 'move' && lastPtr === 'mouse') { preview = [mode, Math.min(r, 7), Math.min(c, 7)]; drawWalls(); } });
        board.append(cell); cells.push(cell);
      }
      board.addEventListener('mouseleave', () => { if (lastPtr === 'mouse' && preview) { preview = null; drawWalls(); } });
      const wallLayer = h('div', { class: 'kr-walls' });
      board.append(wallLayer);

      function wallEl(t, dr, dcc, cls) {
        const st = t === 'h'
          ? { left: dcc * STEP + 'px', top: dr * STEP + S + 'px', width: 2 * S + G + 'px', height: G + 'px' }
          : { left: dcc * STEP + S + 'px', top: dr * STEP + 'px', width: G + 'px', height: 2 * S + G + 'px' };
        return h('div', { class: 'kr-wall ' + cls, style: st });
      }
      function drawWalls() {
        wallLayer.innerHTML = '';
        for (const k of walls) {
          const t = k[0], [r, c] = k.slice(1).split(',').map(Number), [dr, dcc] = wa(r, c);
          wallLayer.append(wallEl(t, dr, dcc, ''));
        }
        if (preview && turn === ctx.me && !over) {
          const [t, dr, dcc] = preview, [r, c] = wa(dr, dcc);
          wallLayer.append(wallEl(t, dr, dcc, wallOk(t, r, c) ? 'pv' : 'pv bad'));
        }
      }
      function tap(drw, dcw) {
        if (over || turn !== ctx.me) return;
        if (mode === 'move') {
          const [r, c] = dc(drw, dcw);
          if (pawnMoves(ctx.me).some(([a, b]) => a === r && b === c)) act({ m: [r, c] });
          return;
        }
        const ar = Math.min(drw, 7), ac = Math.min(dcw, 7);
        const same = preview && preview[0] === mode && preview[1] === ar && preview[2] === ac;
        if (lastPtr !== 'mouse' && !same) { preview = [mode, ar, ac]; drawWalls(); return; }
        const [r, c] = wa(ar, ac);
        if (!wallOk(mode, r, c)) { U.beep(200, .08, 'square'); return; }
        act({ w: mode, r, c });
      }
      function act(mv) { if (ctx.multi) ctx.send(mv); apply(mv, ctx.me); }
      function apply(mv, p) {
        if (over || turn !== p) return;
        if (mv.m) {
          if (!pawnMoves(p).some(([a, b]) => a === mv.m[0] && b === mv.m[1])) return;
          pos[p] = mv.m.slice(); U.beep(p === ctx.me ? 560 : 400, .05);
        } else if (mv.w) {
          if (left[p] <= 0 || !wallOk(mv.w, mv.r, mv.c)) return;
          walls.add(`${mv.w}${mv.r},${mv.c}`); left[p]--; U.beep(p === ctx.me ? 300 : 240, .07, 'triangle');
        } else return;
        preview = null;
        if (pos[p][0] === GOAL[p]) {
          over = true; render();
          const s = p === ctx.me ? 1 : 0;
          info.textContent = s ? '🎉 Karşı kenara ulaştın, kazandın!' : '😞 Rakip kenara ulaştı';
          return endWith(ctx, s);
        }
        turn = 1 - p;
        if (left[ctx.me] <= 0) mode = 'move';
        render();
        if (!ctx.multi && turn !== ctx.me) ctx.timeout(bot, 650);
      }
      function bot() {
        const b = 1 - ctx.me, hu = ctx.me;
        const myD = dist(pos[b], GOAL[b]), opD = dist(pos[hu], GOAL[hu]);
        if (left[b] > 0 && (opD < myD || opD <= 2 || (opD === myD && Math.random() < .35))) {
          let best = null, bestG = 0;
          for (const t of ['h', 'v']) for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
            if (!wallOk(t, r, c)) continue;
            const k = `${t}${r},${c}`; walls.add(k);
            const g = dist(pos[hu], GOAL[hu]) - opD - (dist(pos[b], GOAL[b]) - myD) * 1.1 + Math.random() * .3;
            walls.delete(k);
            if (g > bestG) { bestG = g; best = { w: t, r, c }; }
          }
          if (best && (bestG >= 1.5 || (bestG >= 1 && opD <= myD))) return apply(best, b);
        }
        const moves = pawnMoves(b);
        let bm = moves[0], bd = Infinity;
        for (const m of moves) {
          const save = pos[b]; pos[b] = m;
          const d = dist(m, GOAL[b]) + Math.random() * .2;
          pos[b] = save;
          if (d < bd) { bd = d; bm = m; }
        }
        apply({ m: bm }, b);
      }

      function pawn(p) { return h('div', { class: 'kr-pawn', style: { background: COL[p], boxShadow: `0 0 0 3px ${p === ctx.me ? '#fff' : 'rgba(255,255,255,.35)'}` } }); }
      function render() {
        const targets = !over && turn === ctx.me && mode === 'move' ? pawnMoves(ctx.me) : [];
        cells.forEach(c => { c.innerHTML = ''; c.classList.remove('tgt'); });
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
          const [a, b] = dc(r, c), cell = cells[a * N + b];
          cell.classList.toggle('goal-me', r === GOAL[ctx.me]);
          cell.classList.toggle('goal-op', r === GOAL[1 - ctx.me]);
        }
        [0, 1].forEach(p => { const [a, b] = dc(...pos[p]); cells[a * N + b].append(pawn(p)); });
        targets.forEach(([r, c]) => { const [a, b] = dc(r, c); cells[a * N + b].classList.add('tgt'); });
        drawWalls();
        const bar = p => [h('span', { class: 'kr-dot', style: { background: COL[p] } }), h('b', {}, p === ctx.me ? 'Sen' : oppName(ctx)),
          h('span', { class: 'kr-wl' }, [...Array(WALLS)].map((_, i) => h('i', { class: i < left[p] ? 'on' : '' }))), h('span', { class: 'muted' }, `${left[p]} duvar`)];
        oppBar.replaceChildren(...bar(1 - ctx.me)); myBar.replaceChildren(...bar(ctx.me));
        modes.innerHTML = '';
        const mb = (m, label) => h('button', { class: 'btn ' + (mode === m ? '' : 'ghost'), disabled: m !== 'move' && left[ctx.me] <= 0, onclick: () => { mode = m; preview = null; render(); } }, label);
        modes.append(mb('move', '♟ Piyon'), mb('h', '━ Yatay Duvar'), mb('v', '┃ Dikey Duvar'));
        if (!over) info.innerHTML = turn === ctx.me ? `Sıra sende <span style="color:${COL[ctx.me]}">●</span> — ${mode === 'move' ? 'parlayan karelerden birine ilerle' : 'duvarı koyacağın yeri seç'}` : `${oppName(ctx)} düşünüyor...`;
        ctx.hud({ 'Senin yolun': dist(pos[ctx.me], GOAL[ctx.me]), 'Rakibin yolu': dist(pos[1 - ctx.me], GOAL[1 - ctx.me]), 'Sıra': turn === ctx.me ? 'Sende' : oppName(ctx) });
      }
      ctx.onMove(d => apply(d, 1 - ctx.me));
      render();
    },
  });
})();
