/* ===================== KLASİK TÜRK MASA OYUNLARI =====================
 * Mangala, Türk Daması, Tavla — arkadaşına karşı (odada) ya da bilgisayara karşı.
 * Durum her iki tarafta aynı sırayla aynı hamlelerle ilerler; zarlar ctx.rng ile atılır.
 */
(() => {
  const { h } = U;
  const RES = { 1: 'Kazandı 🏆', 0.5: 'Berabere 🤝', 0: 'Kaybetti' };
  const endWith = (ctx, s, delay = 1600) => ctx.timeout(() => ctx.finish(s, RES[s]), delay);
  const oppName = ctx => ctx.multi ? 'Rakip' : 'Bilgisayar';

  /* =================================================================== MANGALA */
  reg({
    id: 'mangala', name: 'Mangala', icon: '🪨', cat: 'Düello', better: 'high', duel: true,
    desc: 'Geleneksel Türk zekâ oyunu. Taşları kuyulara dağıt; son taş hazinene düşerse tekrar oynarsın, rakip kuyuyu çift yaparsan taşları senin!',
    start(el, ctx) {
      const ME = ctx.me, OP = 1 - ME;
      let P = Array(14).fill(4); P[6] = 0; P[13] = 0;
      let turn = 0, over = false, busy = false, hi = new Set();
      const store = p => p * 7 + 6, side = p => [0, 1, 2, 3, 4, 5].map(i => p * 7 + i), owner = i => (i < 7 ? 0 : 1);
      const next = (j, p) => { j = (j + 1) % 14; return j === store(1 - p) ? (j + 1) % 14 : j; };
      function sow(B, p, i) {
        B = B.slice(); const steps = []; let n = B[i], j = i; B[i] = 0;
        if (n === 1) { j = next(j, p); B[j]++; steps.push(j); }
        else { B[i] = 1; steps.push(i); n--; while (n-- > 0) { j = next(j, p); B[j]++; steps.push(j); } }
        let extra = false, note = '', cap = [];
        if (j === store(p)) { extra = true; note = 'son taş hazineye: bir daha oynar'; }
        else if (owner(j) !== p && B[j] % 2 === 0) { note = `${B[j]} taşı çift yapıp aldı`; B[store(p)] += B[j]; B[j] = 0; cap = [j]; }
        else if (owner(j) === p && B[j] === 1 && B[12 - j] > 0) { const c = B[12 - j] + 1; note = `boş kuyudan karşıdaki ${c - 1} taşı aldı`; B[store(p)] += c; B[12 - j] = 0; B[j] = 0; cap = [j, 12 - j]; }
        let end = false;
        for (const q of [p, 1 - p]) if (side(q).every(k => B[k] === 0)) {
          const s = side(1 - q).reduce((a, k) => a + B[k], 0); side(1 - q).forEach(k => { B[k] = 0; }); B[store(q)] += s; end = true;
          if (s) note += (note ? ', ' : '') + `kuyular bitti: ${s} taş ${q === p ? 'onun' : 'rakibin'} hazinesine`;
          break;
        }
        return { B, last: j, extra, steps, end, note, cap };
      }
      // tahta: üstte rakip kuyuları (sağdan sola), solda rakip hazinesi, altta benim kuyularım, sağda hazinem
      const board = h('div', { class: 'mg-board' }), cells = {};
      const pit = (i, cls) => { const e = h('div', { class: 'mg-pit ' + cls, onclick: () => click(i) }, h('div', { class: 'mg-st' }), h('b', {})); cells[i] = e; return e; };
      board.append(pit(store(OP), 'store op'));
      [5, 4, 3, 2, 1, 0].forEach(k => board.append(pit(OP * 7 + k, 'op')));
      board.append(pit(store(ME), 'store me'));
      [0, 1, 2, 3, 4, 5].forEach(k => board.append(pit(ME * 7 + k, 'me')));
      const info = h('div', { class: 'q' }), log = h('div', { class: 'clog' });
      el.append(info, h('div', { class: 'mg-lbl' }, `⬆ ${oppName(ctx)}`), board, h('div', { class: 'mg-lbl' }, '⬇ Sen'), log,
        h('div', { class: 'hint' }, 'Kendi kuyuna dokun: taşları alıp ilk taşı aynı kuyuya bırakarak saat yönünün tersine dağıtırsın.'));
      const STONE = ['#7fd1ff', '#ffd27a', '#ff8fa3', '#9cf5c2', '#c7a6ff'];
      function render(B = P) {
        for (const [k, e] of Object.entries(cells)) {
          const i = +k, n = B[i], st = e.firstChild;
          e.lastChild.textContent = n;
          st.innerHTML = '';
          for (let s = 0; s < Math.min(n, 18); s++) {
            const a = s * 2.39 + i, r = 6 + (s % 6) * 6;
            st.append(h('i', { style: `left:${50 + Math.cos(a) * r}%;top:${50 + Math.sin(a) * r * (e.classList.contains('store') ? 1.6 : 1)}%;background:${STONE[(s + i) % 5]}` }));
          }
          e.classList.toggle('can', !over && !busy && turn === ME && owner(i) === ME && i !== store(ME) && n > 0);
          e.classList.toggle('hi', hi.has(i));
        }
        if (!over) info.innerHTML = turn === ME ? (busy ? '&nbsp;' : '🟢 <b>Sıra sende</b>: bir kuyu seç') : `${oppName(ctx)} oynuyor...`;
        ctx.hud({ 'Hazine': `${B[store(ME)]} - ${B[store(OP)]}`, 'Sıra': turn === ME ? 'Sende' : oppName(ctx) });
      }
      const say = t => { log.prepend(h('div', {}, t)); while (log.children.length > 3) log.lastChild.remove(); };
      function play(p, i) {
        busy = true;
        const r = sow(P, p, i), cur = P.slice(); cur[i] = 0; hi = new Set([i]);
        let k = 0;
        const step = () => {
          if (k < r.steps.length) { cur[r.steps[k]]++; hi = new Set([r.steps[k]]); render(cur); U.beep(420 + k * 25, .03, 'triangle', .04); k++; return ctx.timeout(step, 140); }
          P = r.B; hi = new Set(r.cap.length ? r.cap : [r.last]);
          if (r.note) say(`${p === ME ? 'Sen' : oppName(ctx)}: ${r.note}`);
          if (r.cap.length) U.beep(p === ME ? 880 : 260, .15);
          busy = false;
          if (r.end) {
            over = true; render();
            const a = P[store(ME)], b = P[store(OP)], s = a > b ? 1 : a < b ? 0 : 0.5;
            info.innerHTML = s === 1 ? `🎉 <b>Kazandın!</b> (${a}-${b})` : s ? `🤝 Berabere (${a}-${b})` : `😞 Kaybettin (${a}-${b})`;
            return endWith(ctx, s);
          }
          if (!r.extra) turn = 1 - p;
          render();
          if (!ctx.multi && turn === OP) ctx.timeout(bot, 650);
        };
        step();
      }
      function click(i) {
        if (over || busy || turn !== ME || owner(i) !== ME || i === store(ME) || !P[i]) return;
        if (ctx.multi) ctx.send({ i });
        play(ME, i);
      }
      function mm(B, p, d) {
        const ms = side(p).filter(k => B[k] > 0);
        if (d === 0 || !ms.length) return B[store(OP)] - B[store(ME)];
        let best = p === OP ? -1e9 : 1e9;
        for (const k of ms) {
          const r = sow(B, p, k);
          const v = r.end ? (r.B[store(OP)] - r.B[store(ME)]) * 10 : mm(r.B, r.extra ? p : 1 - p, d - 1);
          best = p === OP ? Math.max(best, v) : Math.min(best, v);
        }
        return best;
      }
      function bot() {
        const ms = side(OP).filter(k => P[k] > 0);
        const sc = ms.map(k => { const r = sow(P, OP, k); return [k, (r.end ? (r.B[store(OP)] - r.B[store(ME)]) * 10 : mm(r.B, r.extra ? OP : ME, 3)) + Math.random() * 0.8]; });
        sc.sort((a, b) => b[1] - a[1]);
        play(OP, sc[0][0]);
      }
      const queue = [];
      ctx.onMove(d => {
        queue.push(d.i);
        const run = () => { if (busy) return ctx.timeout(run, 80); if (queue.length && turn === OP && !over) play(OP, queue.shift()); if (queue.length) ctx.timeout(run, 80); };
        run();
      });
      render();
    },
  });

  /* =================================================================== TÜRK DAMASI */
  reg({
    id: 'dama', name: 'Türk Daması', icon: '⛀', cat: 'Düello', better: 'high', duel: true,
    desc: 'Taşlar ileri ve yana gider, düz atlayarak yer. Yemek zorunlu ve en çok taşı yiyen hamle oynanmalı! Son sıraya varan taş dama olur.',
    start(el, ctx) {
      const ME = ctx.me, OP = 1 - ME;
      const inB = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8, ix = (r, c) => r * 8 + c;
      const mine = (v, p) => (p === 0 ? v > 0 : v < 0), enemy = (v, p) => v !== 0 && !mine(v, p), king = v => Math.abs(v) === 2, fwd = p => (p === 0 ? -1 : 1);
      let B = Array(64).fill(0);
      for (let c = 0; c < 8; c++) { B[ix(1, c)] = B[ix(2, c)] = -1; B[ix(5, c)] = B[ix(6, c)] = 1; }
      let turn = 0, over = false, sel = [], quiet = 0, lastMove = null, legal = [];
      const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      function dfs(B, p, v, s, path, caps, last, out) {
        let found = false; const r = s >> 3, c = s & 7;
        const dirs = king(v) ? ORTH : [[fwd(p), 0], [0, 1], [0, -1]];
        for (const [dr, dc] of dirs) {
          if (last && dr === -last[0] && dc === -last[1]) continue;
          if (king(v)) {
            let rr = r + dr, cc = c + dc;
            while (inB(rr, cc) && B[ix(rr, cc)] === 0) { rr += dr; cc += dc; }
            if (!inB(rr, cc) || !enemy(B[ix(rr, cc)], p)) continue;
            const a = ix(rr, cc); let lr = rr + dr, lc = cc + dc;
            while (inB(lr, lc) && B[ix(lr, lc)] === 0) {
              const l = ix(lr, lc), ev = B[a]; B[a] = 0; found = true;
              dfs(B, p, v, l, [...path, l], [...caps, a], [dr, dc], out);
              B[a] = ev; lr += dr; lc += dc;
            }
          } else {
            const lr = r + 2 * dr, lc = c + 2 * dc;
            if (!inB(lr, lc)) continue;
            const a = ix(r + dr, c + dc), l = ix(lr, lc);
            if (enemy(B[a], p) && B[l] === 0) { const ev = B[a]; B[a] = 0; found = true; dfs(B, p, v, l, [...path, l], [...caps, a], [dr, dc], out); B[a] = ev; }
          }
        }
        if (!found && caps.length) out.push({ path, caps });
      }
      function gen(B, p) {
        const caps = [];
        for (let s = 0; s < 64; s++) if (mine(B[s], p)) { const v = B[s]; B[s] = 0; dfs(B, p, v, s, [s], [], null, caps); B[s] = v; }
        if (caps.length) { const mx = Math.max(...caps.map(m => m.caps.length)); return caps.filter(m => m.caps.length === mx); }
        const out = [];
        for (let s = 0; s < 64; s++) if (mine(B[s], p)) {
          const r = s >> 3, c = s & 7;
          if (king(B[s])) for (const [dr, dc] of ORTH) { let rr = r + dr, cc = c + dc; while (inB(rr, cc) && B[ix(rr, cc)] === 0) { out.push({ path: [s, ix(rr, cc)], caps: [] }); rr += dr; cc += dc; } }
          else for (const [dr, dc] of [[fwd(p), 0], [0, 1], [0, -1]]) { const rr = r + dr, cc = c + dc; if (inB(rr, cc) && B[ix(rr, cc)] === 0) out.push({ path: [s, ix(rr, cc)], caps: [] }); }
        }
        return out;
      }
      function apply(B, p, m) {
        B = B.slice(); const v = B[m.path[0]]; B[m.path[0]] = 0; m.caps.forEach(a => { B[a] = 0; });
        const e = m.path[m.path.length - 1];
        B[e] = !king(v) && (e >> 3) === (p === 0 ? 0 : 7) ? v * 2 : v;
        return B;
      }
      const count = (B, p) => B.filter(v => mine(v, p)).length;
      // görünüm (ikinci oyuncu tahtayı ters görür)
      const grid = h('div', { class: 'dm-board' }), cells = [];
      for (let d = 0; d < 64; d++) {
        const s = ME === 0 ? d : 63 - d, r = d >> 3, c = d & 7;
        const e = h('div', { class: 'dm-cell ' + ((r + c) % 2 ? 'dk' : 'lt'), onclick: () => click(s) });
        cells[s] = e; grid.append(e);
      }
      const info = h('div', { class: 'q' });
      el.append(info, grid, h('div', { class: 'hint' }, 'Taşına dokun, sonra gideceği yere. Çoklu yemede her atlayışa sırayla dokun. Taşlar geri gidemez; dama ♛ her yöne uzun gider.'));
      function render() {
        const starts = new Set(turn === ME && !over ? legal.map(m => m.path[0]) : []);
        const nexts = new Set(sel.length ? legal.filter(m => sel.every((x, k) => m.path[k] === x)).map(m => m.path[sel.length]) : []);
        const capsSel = new Set(sel.length > 1 ? legal.filter(m => sel.every((x, k) => m.path[k] === x)).flatMap(m => m.caps.slice(0, sel.length - 1)) : []);
        for (let s = 0; s < 64; s++) {
          const e = cells[s], v = B[s];
          e.innerHTML = '';
          if (v && !(sel.length > 1 && s === sel[0])) e.append(h('div', { class: 'dm-pc ' + (v > 0 ? 'w' : 'b') + (king(v) ? ' k' : '') + (capsSel.has(s) ? ' gone' : '') }, king(v) ? '♛' : ''));
          if (sel.length > 1 && s === sel[sel.length - 1]) e.append(h('div', { class: 'dm-pc ' + (B[sel[0]] > 0 ? 'w' : 'b') + (king(B[sel[0]]) ? ' k' : '') }, king(B[sel[0]]) ? '♛' : ''));
          e.classList.toggle('can', starts.has(s) && !sel.length);
          e.classList.toggle('sel', sel.includes(s));
          e.classList.toggle('tgt', nexts.has(s));
          e.classList.toggle('last', !!lastMove && lastMove.includes(s));
        }
        const forced = legal.length && legal[0].caps.length;
        if (!over) info.innerHTML = turn === ME ? `Sıra sende <span class="dm-dot ${ME ? 'b' : 'w'}"></span>${forced ? ` — <b style="color:var(--warn)">yemek zorunlu (${legal[0].caps.length})</b>` : ''}` : `${oppName(ctx)} düşünüyor...`;
        ctx.hud({ 'Sen': count(B, ME), [oppName(ctx)]: count(B, OP) });
      }
      function play(p, m) {
        B = apply(B, p, m); lastMove = m.path; sel = [];
        const wasKing = king(B[m.path[m.path.length - 1]]);
        quiet = m.caps.length || !wasKing ? 0 : quiet + 1;
        U.beep(m.caps.length ? 760 : 480, .06);
        turn = 1 - p; legal = gen(B, turn);
        let res = null;
        if (!legal.length) res = p === ME ? 1 : 0;
        else if (quiet >= 60 || (count(B, 0) === 1 && count(B, 1) === 1 && B.filter(v => v && king(v)).length === 2)) res = 0.5;
        if (res !== null) {
          over = true; render();
          info.innerHTML = res === 1 ? '🎉 <b>Kazandın!</b>' : res ? '🤝 Berabere' : '😞 Kaybettin';
          return endWith(ctx, res);
        }
        render();
        if (!ctx.multi && turn === OP) ctx.timeout(bot, 500);
      }
      function click(s) {
        if (over || turn !== ME) return;
        if (!sel.length || (sel.length === 1 && mine(B[s], ME))) {
          sel = legal.some(m => m.path[0] === s) ? [s] : []; if (sel.length) U.beep(600, .03); return render();
        }
        const cand = legal.filter(m => sel.every((x, k) => m.path[k] === x) && m.path[sel.length] === s);
        if (!cand.length) { sel = []; return render(); }
        sel.push(s);
        const done = cand.find(m => m.path.length === sel.length);
        if (done) { if (ctx.multi) ctx.send({ p: done.path }); play(ME, done); }
        else render();
      }
      function evalB(B) {
        let v = 0;
        for (let s = 0; s < 64; s++) {
          const x = B[s]; if (!x) continue;
          const p = x > 0 ? 0 : 1, r = s >> 3, adv = p === 0 ? 7 - r : r;
          v += (p === OP ? 1 : -1) * (king(x) ? 3.3 : 1 + adv * 0.05);
        }
        return v;
      }
      function ab(B, p, d, a, b) {
        const ms = gen(B, p);
        if (!ms.length) return p === OP ? -100 - d : 100 + d;
        if (d === 0) return evalB(B);
        if (p === OP) { let v = -1e9; for (const m of ms) { v = Math.max(v, ab(apply(B, p, m), 1 - p, d - 1, a, b)); a = Math.max(a, v); if (a >= b) break; } return v; }
        let v = 1e9; for (const m of ms) { v = Math.min(v, ab(apply(B, p, m), 1 - p, d - 1, a, b)); b = Math.min(b, v); if (a >= b) break; } return v;
      }
      function bot() {
        const depth = legal.length > 25 ? 2 : 3;
        const sc = legal.map(m => [m, ab(apply(B, OP, m), ME, depth, -1e9, 1e9) + Math.random() * 0.3]);
        sc.sort((x, y) => y[1] - x[1]);
        play(OP, sc[0][0]);
      }
      ctx.onMove(d => {
        if (over || turn !== OP) return;
        const m = legal.find(x => x.path.length === d.p.length && x.path.every((s, k) => s === d.p[k]));
        if (m) play(OP, m);
      });
      legal = gen(B, turn);
      render();
    },
  });

  /* =================================================================== TAVLA */
  reg({
    id: 'tavla', name: 'Tavla', icon: '🎲', cat: 'Düello', better: 'high', duel: true,
    desc: 'Klasik tavla! Zarları at, pullarını evine (sağ alt) getir ve topla. Tek kalan pulu kırabilirsin; kırılan pul baştan girer. 15 pulu ilk toplayan kazanır.',
    start(el, ctx) {
      const ME = ctx.me, OP = 1 - ME;
      const pts0 = Array(24).fill(0);
      pts0[23] = 2; pts0[12] = 5; pts0[7] = 3; pts0[5] = 5; pts0[0] = -2; pts0[11] = -5; pts0[16] = -3; pts0[18] = -5;
      let S = { pts: pts0, bar: [0, 0], off: [0, 0] };
      let turn = 0, dice = null, rem = [], phase = 'roll', over = false, mv = [], snap = null, sel = null, legal = [], busy = false, lastPts = new Set();
      const cnt = (S, p, i) => (p === 0 ? Math.max(S.pts[i], 0) : Math.max(-S.pts[i], 0));
      const sgn = p => (p === 0 ? 1 : -1);
      const home = (p, i) => (p === 0 ? i <= 5 : i >= 18);
      const allHome = (S, p) => { if (S.bar[p]) return false; for (let i = 0; i < 24; i++) if (cnt(S, p, i) && !home(p, i)) return false; return true; };
      const target = (p, f, d) => (p === 0 ? (f === -1 ? 24 - d : f - d) : (f === -1 ? d - 1 : f + d));
      const OFF = 99;
      const tgtOf = (p, f, d) => { const t = target(p, f, d); return t < 0 || t > 23 ? OFF : t; };
      function canMove(S, p, f, d) {
        if (S.bar[p] && f !== -1) return false;
        if (f === -1 ? !S.bar[p] : !cnt(S, p, f)) return false;
        const t = target(p, f, d);
        if (t >= 0 && t <= 23) return cnt(S, 1 - p, t) <= 1;
        if (!allHome(S, p)) return false;
        if (t === (p === 0 ? -1 : 24)) return true;
        if (p === 0) { for (let i = f + 1; i <= 5; i++) if (cnt(S, 0, i)) return false; }
        else { for (let i = 18; i < f; i++) if (cnt(S, 1, i)) return false; }
        return true;
      }
      function doMove(S, p, f, d) {
        const N = { pts: S.pts.slice(), bar: S.bar.slice(), off: S.off.slice(), hit: false };
        if (f === -1) N.bar[p]--; else N.pts[f] -= sgn(p);
        const t = target(p, f, d);
        if (t < 0 || t > 23) N.off[p]++;
        else { if (cnt(N, 1 - p, t) === 1) { N.pts[t] = 0; N.bar[1 - p]++; N.hit = true; } N.pts[t] += sgn(p); }
        return N;
      }
      const srcs = (S, p) => (S.bar[p] ? [-1] : [...Array(24).keys()].filter(i => cnt(S, p, i)));
      const key = (S, ds) => S.pts.join(',') + '|' + S.bar + '|' + S.off + '|' + ds.slice().sort().join('');
      function maxUse(S, p, ds, memo) {
        if (!ds.length) return 0;
        const k = key(S, ds); if (memo.has(k)) return memo.get(k);
        let best = 0;
        outer: for (const d of new Set(ds)) for (const f of srcs(S, p)) if (canMove(S, p, f, d)) {
          const r = ds.slice(); r.splice(r.indexOf(d), 1);
          best = Math.max(best, 1 + maxUse(doMove(S, p, f, d), p, r, memo));
          if (best === ds.length) break outer;
        }
        memo.set(k, best); return best;
      }
      function legalFirst(S, p, ds, memo = new Map()) {
        const need = maxUse(S, p, ds, memo); if (!need) return [];
        let out = [];
        for (const d of new Set(ds)) for (const f of srcs(S, p)) if (canMove(S, p, f, d)) {
          const r = ds.slice(); r.splice(r.indexOf(d), 1);
          if (1 + maxUse(doMove(S, p, f, d), p, r, memo) === need) out.push([f, d]);
        }
        if (need === 1 && ds.length === 2 && ds[0] !== ds[1]) { const big = Math.max(...ds); if (out.some(m => m[1] === big)) out = out.filter(m => m[1] === big); }
        return out;
      }
      // ---- görünüm
      const D = i => (ME === 0 ? i : 23 - i);      // gerçek nokta -> ekrandaki nokta
      const R = d => (ME === 0 ? d : 23 - d);      // ekrandaki nokta -> gerçek nokta
      const boardEl = h('div', { class: 'tv-board' });
      const diceEl = h('div', { class: 'tv-dice' }), ctrl = h('div', { class: 'row-btns' }), info = h('div', { class: 'q' }), log = h('div', { class: 'clog' });
      el.append(info, boardEl, h('div', { class: 'tv-bar2' }, diceEl, ctrl), log,
        h('div', { class: 'hint' }, 'Pulunun olduğu haneye dokun, sonra parlayan hedefe. Kırılan pulun varsa önce onu (ortadaki bardan) oyuna sokmalısın.'));
      const FACE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
      const say = t => { log.prepend(h('div', {}, t)); while (log.children.length > 3) log.lastChild.remove(); };
      function checkers(n, who, top) {
        const box = h('div', { class: 'tv-stack' + (top ? ' up' : '') });
        for (let k = 0; k < Math.min(n, 5); k++) box.append(h('i', { class: 'tv-ck ' + who }, k === 4 && n > 5 ? n : ''));
        return box;
      }
      function render() {
        const myTurn = turn === ME && phase === 'move' && !over && !busy;
        const srcSet = new Set(myTurn ? legal.map(m => m[0]) : []);
        const tgts = new Set(myTurn && sel !== null ? legal.filter(m => m[0] === sel).map(m => tgtOf(ME, sel, m[1])) : []);
        boardEl.innerHTML = '';
        const pointEl = (d, top) => {
          const i = R(d), n = cnt(S, ME, i) || cnt(S, OP, i), who = cnt(S, ME, i) ? 'me' : 'op';
          const e = h('div', { class: `tv-pt ${top ? 'up' : 'dn'} ${d % 2 ? 'a' : 'b'}` + (srcSet.has(i) ? ' can' : '') + (sel === i ? ' sel' : '') + (tgts.has(i) ? ' tgt' : '') + (lastPts.has(i) ? ' last' : ''),
            onclick: () => click(i) });
          if (n) e.append(checkers(n, who, top));
          return e;
        };
        const barEl = top => {
          const p = top ? OP : ME, n = S.bar[p];
          const e = h('div', { class: 'tv-mid' + (!top && srcSet.has(-1) ? ' can' : '') + (!top && sel === -1 ? ' sel' : ''), onclick: () => { if (!top) click(-1); } });
          if (n) e.append(checkers(n, top ? 'op' : 'me', top));
          return e;
        };
        const offEl = top => {
          const p = top ? OP : ME;
          const e = h('div', { class: 'tv-off' + (!top && tgts.has(OFF) ? ' tgt' : ''), onclick: () => { if (!top) click(OFF); } },
            h('small', {}, top ? oppName(ctx) : 'Toplanan'), h('b', {}, S.off[p]));
          return e;
        };
        // üst sıra: 12..17 | bar | 18..23 | toplanan ; alt sıra: 11..6 | bar | 5..0 | toplanan
        for (let d = 12; d <= 17; d++) boardEl.append(pointEl(d, true));
        boardEl.append(barEl(true));
        for (let d = 18; d <= 23; d++) boardEl.append(pointEl(d, true));
        boardEl.append(offEl(true));
        for (let d = 11; d >= 6; d--) boardEl.append(pointEl(d, false));
        boardEl.append(barEl(false));
        for (let d = 5; d >= 0; d--) boardEl.append(pointEl(d, false));
        boardEl.append(offEl(false));
        // zarlar ve düğmeler
        diceEl.innerHTML = '';
        if (dice) {
          const used = dice[0] === dice[1] ? 4 - rem.length : 0, all = dice[0] === dice[1] ? [dice[0], dice[0], dice[0], dice[0]] : dice;
          const left = rem.slice();
          all.forEach((v, k) => {
            const on = dice[0] === dice[1] ? k >= used : left.includes(v) && (left.splice(left.indexOf(v), 1), true);
            diceEl.append(h('span', { class: 'tv-die' + (on ? '' : ' used') + (turn === ME ? ' me' : '') }, FACE[v]));
          });
        }
        ctrl.innerHTML = '';
        if (!over && turn === ME && !busy) {
          if (phase === 'roll') ctrl.append(h('button', { class: 'btn glow', onclick: myRoll }, '🎲 Zar At'));
          else {
            if (mv.length) ctrl.append(h('button', { class: 'btn ghost', onclick: undo }, '↩ Geri al'));
            if (!legal.length) ctrl.append(h('button', { class: 'btn good', onclick: endMyTurn }, '✔ Bitir'));
          }
        }
        if (!over) info.innerHTML = turn === ME
          ? (phase === 'roll' ? '🎲 <b>Sıra sende</b>: zarı at!' : legal.length ? (S.bar[ME] ? '⚠️ Kırık pulunu oyuna sok' : 'Pul seç ve oyna') : mv.length ? 'Hamlen bitti: <b>Bitir</b>e bas' : 'Oynayacak hamle yok')
          : `${oppName(ctx)} ${phase === 'roll' ? 'zar atıyor...' : 'oynuyor...'}`;
        ctx.hud({ 'Sen': ME ? '⚫' : '⚪', 'Toplanan': `${S.off[ME]} - ${S.off[OP]}` });
      }
      function roll() {
        const a = 1 + Math.floor(ctx.rng() * 6), b = 1 + Math.floor(ctx.rng() * 6);
        dice = [a, b]; rem = a === b ? [a, a, a, a] : [a, b]; phase = 'move'; mv = []; snap = { S, rem: rem.slice() }; sel = null;
        legal = legalFirst(S, turn, rem);
        U.beep(300, .05, 'square', .05); setTimeout(() => U.beep(380, .05, 'square', .05), 70);
        say(`${turn === ME ? 'Sen' : oppName(ctx)}: ${FACE[a]} ${FACE[b]}${a === b ? ' (çift!)' : ''}`);
      }
      function myRoll() {
        if (over || turn !== ME || phase !== 'roll') return;
        if (ctx.multi) ctx.send({ a: 'roll' });
        roll(); lastPts = new Set(); render();
        if (!legal.length) ctx.timeout(endMyTurn, 1500);
      }
      function click(i) {
        if (over || busy || turn !== ME || phase !== 'move') return;
        if (sel !== null && i !== sel) {
          const opts = legal.filter(m => m[0] === sel && tgtOf(ME, sel, m[1]) === i).sort((a, b) => a[1] - b[1]);
          if (opts.length) {
            const [f, d] = opts[0];
            S = doMove(S, ME, f, d); rem.splice(rem.indexOf(d), 1); mv.push([f, d]); sel = null; lastPts = new Set([f, i]);
            if (S.hit) { U.beep(820, .1); say('Sen: pul kırdın! 💥'); } else U.beep(520, .04);
            if (S.off[ME] === 15) { render(); return endMyTurn(); }
            legal = rem.length ? legalFirst(S, ME, rem) : [];
            if (legal.length) { const srcs1 = [...new Set(legal.map(m => m[0]))]; if (srcs1.length === 1 && srcs1[0] === -1) sel = -1; }
            return render();
          }
        }
        sel = legal.some(m => m[0] === i) && sel !== i ? i : null;
        render();
      }
      function undo() { if (!snap || busy) return; S = snap.S; rem = snap.rem.slice(); mv = []; sel = null; lastPts = new Set(); legal = legalFirst(S, ME, rem); render(); }
      function endMyTurn() {
        if (over || turn !== ME || phase !== 'move') return;
        if (ctx.multi) ctx.send({ a: 'turn', mv });
        finishTurn(ME);
      }
      function finishTurn(p) {
        if (S.off[p] === 15) {
          over = true; dice = null; render();
          const mars = S.off[1 - p] === 0, s = p === ME ? 1 : 0;
          info.innerHTML = s ? `🎉 <b>Kazandın!</b>${mars ? ' MARS! 🔥' : ''}` : `😞 Kaybettin${mars ? ' (mars oldun)' : ''}`;
          return endWith(ctx, s);
        }
        turn = 1 - p; phase = 'roll'; dice = null; rem = []; legal = []; sel = null; render();
        if (!ctx.multi && turn === OP) ctx.timeout(botTurn, 800);
      }
      // rakibin hamlelerini sırayla, görünür şekilde oyna
      function playSeq(p, list, done) {
        busy = true; let k = 0;
        const step = () => {
          if (k >= list.length) { busy = false; return done(); }
          const [f, d] = list[k++];
          if (!canMove(S, p, f, d)) { busy = false; return done(); }
          const t = tgtOf(p, f, d);
          S = doMove(S, p, f, d); const di = rem.indexOf(d); if (di >= 0) rem.splice(di, 1);
          lastPts = new Set([f, t]);
          if (S.hit) { U.beep(200, .12, 'square'); say(`${oppName(ctx)}: pulunu kırdı! 💥`); } else U.beep(440, .04);
          render(); ctx.timeout(step, 480);
        };
        render(); ctx.timeout(step, 600);
      }
      function evalS(S, p) {
        const o = 1 - p;
        const pip = q => { let s = S.bar[q] * 25; for (let i = 0; i < 24; i++) { const n = cnt(S, q, i); if (n) s += n * (q === 0 ? i + 1 : 24 - i); } return s; };
        let v = pip(o) - pip(p) + S.off[p] * 2 + S.bar[o] * 8;
        for (let i = 0; i < 24; i++) {
          const n = cnt(S, p, i);
          if (n >= 2) v += home(p, i) ? 3 : 1.5;
          else if (n === 1) {
            let threat = S.bar[o] > 0;
            for (let j = 0; j < 24 && !threat; j++) if (cnt(S, o, j)) { const dd = o === 0 ? j - i : i - j; if (dd > 0 && dd <= 12) threat = true; }
            v -= threat ? 5 : 1;
          }
        }
        return v;
      }
      function botTurn() {
        if (over) return;
        roll(); render();
        const res = [], seen = new Set();
        const rec = (s, ds, list) => {
          const k = key(s, ds); if (seen.has(k)) return; seen.add(k);
          const L = legalFirst(s, OP, ds);
          if (!L.length) { res.push({ s, list }); return; }
          for (const [f, d] of L) { const r = ds.slice(); r.splice(r.indexOf(d), 1); rec(doMove(s, OP, f, d), r, [...list, [f, d]]); }
        };
        rec(S, rem.slice(), []);
        const maxLen = Math.max(...res.map(r => r.list.length));
        let best = null, bv = -1e9;
        for (const r of res) if (r.list.length === maxLen) { const v = evalS(r.s, OP) + Math.random() * 0.5; if (v > bv) { bv = v; best = r; } }
        playSeq(OP, best ? best.list : [], () => finishTurn(OP));
      }
      const inbox = [];
      const pump = () => {
        if (busy || !inbox.length || over || turn !== OP) return;
        const d = inbox[0];
        if (d.a === 'roll' && phase === 'roll') { inbox.shift(); roll(); render(); pump(); }
        else if (d.a === 'turn' && phase === 'move') { inbox.shift(); playSeq(OP, d.mv || [], () => { finishTurn(OP); pump(); }); }
        else inbox.shift();
      };
      ctx.onMove(d => { inbox.push(d); pump(); });
      render();
    },
  });
})();
