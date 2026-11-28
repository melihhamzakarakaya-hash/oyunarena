/* ===================== DÜELLO OYUNLARI (sıra tabanlı) =====================
 * Arkadaşınla odada oynarsan hamleler karşı tarafa gider; tek başına oynarsan bilgisayara karşı.
 * Skor: 1 = kazandın, 0.5 = berabere, 0 = kaybettin.
 */
(() => {
  const { h } = U;
  const RES = { 1: 'Kazandı 🏆', 0.5: 'Berabere 🤝', 0: 'Kaybetti' };
  const endWith = (ctx, s, delay = 1300) => ctx.timeout(() => ctx.finish(s, RES[s]), delay);
  const oppName = ctx => ctx.multi ? 'Rakip' : 'Bilgisayar';

  /* ---------- XOX */
  reg({
    id: 'xox', name: 'XOX', icon: '❌', cat: 'Düello', better: 'high', duel: true,
    desc: 'Klasik üçte üç. Arkadaşına karşı ya da bilgisayara karşı oyna.',
    start(el, ctx) {
      const b = Array(9).fill(null), SYM = ['X', 'O'], COL = ['#ff5d73', '#4da3ff'];
      const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
      let turn = 0, over = false;
      const info = h('div', { class: 'q' });
      const S = Math.min(110, Math.floor((window.innerWidth - 90) / 3));
      const g = h('div', { class: 'cells', style: { gridTemplateColumns: `repeat(3, ${S}px)`, gridAutoRows: `${S}px`, gap: '8px' } });
      const cells = [...Array(9).keys()].map(i => { const c = h('div', { class: 'cell', style: { fontSize: '3.5rem' }, onclick: () => click(i) }); g.append(c); return c; });
      el.append(info, g);
      const win = bb => { for (const l of LINES) if (bb[l[0]] !== null && bb[l[0]] === bb[l[1]] && bb[l[1]] === bb[l[2]]) return l; return null; };
      function render(line) {
        b.forEach((v, i) => { cells[i].textContent = v === null ? '' : SYM[v]; cells[i].style.color = v === null ? '' : COL[v]; cells[i].style.background = line && line.includes(i) ? '#3d3f7a' : ''; });
        if (!over) info.innerHTML = turn === ctx.me ? `Sıra sende <b style="color:${COL[ctx.me]}">(${SYM[ctx.me]})</b>` : `${oppName(ctx)} düşünüyor...`;
        ctx.hud({ 'Sen': SYM[ctx.me], 'Sıra': turn === ctx.me ? 'Sende' : oppName(ctx) });
      }
      function play(i, who) {
        b[i] = who; turn = 1 - who; U.beep(who === ctx.me ? 600 : 400, .05);
        const l = win(b);
        if (l) { over = true; render(l); info.textContent = b[l[0]] === ctx.me ? '🎉 Kazandın!' : '😞 Kaybettin'; return endWith(ctx, b[l[0]] === ctx.me ? 1 : 0); }
        if (b.every(v => v !== null)) { over = true; render(); info.textContent = '🤝 Berabere'; return endWith(ctx, 0.5); }
        render();
        if (!ctx.multi && turn !== ctx.me) ctx.timeout(bot, 450);
      }
      function click(i) {
        if (over || turn !== ctx.me || b[i] !== null) return;
        if (ctx.multi) ctx.send({ i });
        play(i, ctx.me);
      }
      function bot() {
        const me = 1 - ctx.me, free = b.map((v, i) => v === null ? i : -1).filter(i => i >= 0);
        const tryWin = who => free.find(i => { const t = b.slice(); t[i] = who; return win(t); });
        let m = tryWin(me); if (m === undefined) m = tryWin(ctx.me);
        if (m === undefined && ctx.rng() < 0.85) m = b[4] === null ? 4 : [0, 2, 6, 8].filter(i => b[i] === null).sort(() => ctx.rng() - .5)[0];
        if (m === undefined) m = U.pick(ctx.rng, free);
        play(m, me);
      }
      ctx.onMove(d => { if (!over && turn !== ctx.me && b[d.i] === null) play(d.i, 1 - ctx.me); });
      render();
    },
  });

  /* ---------- Dört Bağlantı */
  reg({
    id: 'connect4', name: 'Dört Bağla', icon: '🔴', cat: 'Düello', better: 'high', duel: true,
    desc: 'Pulları sütunlara bırak, yatay, dikey ya da çapraz 4 tane yan yana getiren kazanır.',
    start(el, ctx) {
      const R = 6, C = 7, b = Array(R * C).fill(null), COL = ['#ff3b4e', '#ffd400'];
      let turn = 0, over = false;
      const info = h('div', { class: 'q' });
      const S = Math.min(60, Math.floor((window.innerWidth - 100) / C));
      const g = h('div', { class: 'cells', style: { gridTemplateColumns: `repeat(${C}, ${S}px)`, gridAutoRows: `${S}px`, gap: '6px', background: '#1d3fa8', padding: '10px', borderRadius: '16px' } });
      const cells = [...Array(R * C).keys()].map(i => { const c = h('div', { class: 'cell', style: { borderRadius: '50%', background: '#0b0c1a' }, onclick: () => click(i % C) }); g.append(c); return c; });
      el.append(info, g);
      const drop = (bb, c) => { for (let r = R - 1; r >= 0; r--) if (bb[r * C + c] === null) return r * C + c; return -1; };
      const win = bb => {
        for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
          const v = bb[r * C + c]; if (v === null) continue;
          for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
            const l = [0, 1, 2, 3].map(k => [r + dr * k, c + dc * k]);
            if (l.every(([rr, cc]) => rr >= 0 && rr < R && cc >= 0 && cc < C && bb[rr * C + cc] === v)) return l.map(([rr, cc]) => rr * C + cc);
          }
        }
        return null;
      };
      function render(line) {
        b.forEach((v, i) => { cells[i].style.background = v === null ? '#0b0c1a' : COL[v]; cells[i].style.boxShadow = line && line.includes(i) ? '0 0 0 4px #fff' : ''; });
        if (!over) info.innerHTML = turn === ctx.me ? `Sıra sende <span style="color:${COL[ctx.me]}">●</span>` : `${oppName(ctx)} düşünüyor...`;
        ctx.hud({ 'Sen': ctx.me ? '🟡' : '🔴', 'Sıra': turn === ctx.me ? 'Sende' : oppName(ctx) });
      }
      function play(c, who) {
        const i = drop(b, c); if (i < 0) return;
        b[i] = who; turn = 1 - who; U.beep(who === ctx.me ? 500 : 350, .06);
        const l = win(b);
        if (l) { over = true; render(l); const s = b[l[0]] === ctx.me ? 1 : 0; info.textContent = s ? '🎉 Kazandın!' : '😞 Kaybettin'; return endWith(ctx, s, 1600); }
        if (b.every(v => v !== null)) { over = true; render(); info.textContent = '🤝 Berabere'; return endWith(ctx, 0.5); }
        render();
        if (!ctx.multi && turn !== ctx.me) ctx.timeout(bot, 500);
      }
      function click(c) {
        if (over || turn !== ctx.me || drop(b, c) < 0) return;
        if (ctx.multi) ctx.send({ c });
        play(c, ctx.me);
      }
      function bot() {
        const me = 1 - ctx.me, cols = [...Array(C).keys()].filter(c => drop(b, c) >= 0);
        const wins = who => cols.find(c => { const t = b.slice(); t[drop(t, c)] = who; return win(t); });
        let m = wins(me); if (m === undefined) m = wins(ctx.me);
        if (m === undefined) {
          const safe = cols.filter(c => { const t = b.slice(); t[drop(t, c)] = me; const above = drop(t, c); if (above < 0) return true; t[above] = ctx.me; return !win(t); });
          const pool = safe.length ? safe : cols;
          m = pool.map(c => [c, -Math.abs(c - 3) + ctx.rng() * 2.5]).sort((a, z) => z[1] - a[1])[0][0];
        }
        play(m, me);
      }
      ctx.onMove(d => { if (!over && turn !== ctx.me) play(d.c, 1 - ctx.me); });
      render();
    },
  });

  /* ---------- Taş Kağıt Makas */
  reg({
    id: 'rps', name: 'Taş Kağıt Makas', icon: '✌️', cat: 'Düello', better: 'high', duel: true,
    desc: '3 galibiyete ilk ulaşan kazanır. İki taraf aynı anda seçer, sonra açılır!',
    start(el, ctx) {
      const E = ['✊', '✋', '✌️'], N = ['Taş', 'Kağıt', 'Makas'];
      let round = 0, mine = null, opp = {}, sc = [0, 0], over = false;
      const arena = h('div', { style: { display: 'flex', gap: '40px', alignItems: 'center', fontSize: '5rem', minHeight: '110px' } });
      const info = h('div', { class: 'q' });
      const btns = h('div', { class: 'row-btns' }, E.map((e, i) => h('button', { class: 'btn ghost', style: { fontSize: '2.6rem', padding: '14px 22px' }, onclick: () => choose(i) }, e)));
      el.append(info, arena, btns, h('div', { class: 'hint' }, 'Taş makası, makas kağıdı, kağıt taşı yener.'));
      const hud = () => ctx.hud({ 'Sen': sc[0], [oppName(ctx)]: sc[1], 'Tur': round + 1 });
      function choose(i) {
        if (over || mine !== null) return;
        mine = i; U.beep(500, .05);
        [...btns.children].forEach((b, k) => b.style.outline = k === i ? '2px solid var(--acc)' : '');
        if (ctx.multi) ctx.send({ r: round, c: i }); else opp[round] = U.ri(ctx.rng, 0, 2);
        arena.innerHTML = `<span>${E[i]}</span><small style="font-size:1.5rem;color:var(--muted)">vs</small><span>❔</span>`;
        info.textContent = `${oppName(ctx)} bekleniyor...`;
        tryReveal();
      }
      function tryReveal() {
        if (mine === null || opp[round] === undefined) return;
        const o = opp[round], d = (mine - o + 3) % 3;
        arena.innerHTML = `<span>${E[mine]}</span><small style="font-size:1.5rem;color:var(--muted)">vs</small><span>${E[o]}</span>`;
        if (d === 1) { sc[0]++; info.textContent = `✔ Bu tur senin! (${N[mine]} > ${N[o]})`; U.beep(880, .1); }
        else if (d === 2) { sc[1]++; info.textContent = `✖ Bu turu kaybettin (${N[o]} > ${N[mine]})`; U.beep(200, .15, 'square'); }
        else info.textContent = '🤝 Aynı! Tekrar.';
        round++; mine = null; hud();
        [...btns.children].forEach(b => b.style.outline = '');
        if (sc[0] >= 3 || sc[1] >= 3) { over = true; const s = sc[0] >= 3 ? 1 : 0; info.textContent = s ? `🎉 Kazandın! (${sc[0]}-${sc[1]})` : `😞 Kaybettin (${sc[0]}-${sc[1]})`; return endWith(ctx, s, 1500); }
        ctx.timeout(() => { if (mine === null) info.textContent = 'Seçimini yap!'; }, 1100);
      }
      ctx.onMove(d => { opp[d.r] = d.c; tryReveal(); });
      info.textContent = 'Seçimini yap!'; hud();
    },
  });
})();
