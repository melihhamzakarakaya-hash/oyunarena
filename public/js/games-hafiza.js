/* ===================== HAFIZA OYUNLARI ===================== */
(() => {
  const { h } = U;

  reg({
    id: 'memory', name: 'Hafıza Kartları', icon: '🃏', cat: 'Hafıza', better: 'low',
    desc: 'Kartları çevir, eşlerini bul. 8 çifti en kısa sürede eşleştir.',
    start(el, ctx) {
      const EM = ['🦊', '🐸', '🦄', '🐙', '🍕', '🚀', '🎸', '🌵', '🐼', '🍩', '⚡', '🎈'];
      const pairs = U.shuffle(ctx.rng, EM).slice(0, 8);
      const deck = U.shuffle(ctx.rng, [...pairs, ...pairs]);
      let open = [], found = 0, moves = 0, lock = false;
      const sw = ctx.stopwatch(() => ({ 'Hamle': moves, 'Bulunan': `${found}/8` }));
      const grid = h('div', { class: 'cells', style: { gridTemplateColumns: 'repeat(4, min(20vw,92px))', gridAutoRows: 'min(20vw,92px)', gap: '10px' } });
      deck.forEach(em => {
        const c = h('div', { class: 'cell', style: { fontSize: '2.6rem', background: 'linear-gradient(135deg,#3b2f8f,#1d6f7a)' } }, '');
        c.onclick = () => {
          if (lock || c.dataset.open || open.length >= 2) return;
          c.dataset.open = 1; c.textContent = em; c.style.background = '#2b2f5c'; open.push([c, em]); U.beep(520, .04);
          if (open.length === 2) {
            moves++;
            const [[c1, e1], [c2, e2]] = open;
            if (e1 === e2) {
              found++; open = []; U.beep(900, .1);
              c1.style.background = c2.style.background = 'rgba(46,229,157,.25)';
              if (found === 8) { const s = +sw.sec().toFixed(1); ctx.timeout(() => ctx.finish(s, `${s} sn (${moves} hamle)`), 300); }
            } else {
              lock = true;
              ctx.timeout(() => {
                for (const [cc] of open) { delete cc.dataset.open; cc.textContent = ''; cc.style.background = 'linear-gradient(135deg,#3b2f8f,#1d6f7a)'; }
                open = []; lock = false;
              }, 700);
            }
          }
        };
        grid.append(c);
      });
      el.append(grid);
    },
  });

  reg({
    id: 'simon', name: 'Renk Dizisi', icon: '🔴', cat: 'Hafıza', better: 'high',
    desc: 'Yanan renklerin sırasını hatırla ve tekrarla. Her turda dizi bir uzar.',
    start(el, ctx) {
      const COLS = [['#ff3b4e', '#7a1621', 262], ['#25c964', '#0f5a2c', 330], ['#3d8bff', '#13366b', 392], ['#ffd400', '#6b5900', 523]];
      const seq = []; let step = 0, lock = true;
      const info = h('div', { class: 'q' }, 'İzle...');
      const pads = COLS.map(([on, off], i) => {
        const p = h('div', { class: 'cell', style: { background: off, borderRadius: '22px', transition: 'background .1s, box-shadow .1s' } });
        p.onpointerdown = () => press(i);
        return p;
      });
      const grid = h('div', { class: 'cells', style: { gridTemplateColumns: 'repeat(2, min(36vw,160px))', gridAutoRows: 'min(36vw,160px)', gap: '14px' } }, pads);
      el.append(info, grid);
      const light = (i, ms) => {
        const [on, off, f] = COLS[i];
        pads[i].style.background = on; pads[i].style.boxShadow = `0 0 30px ${on}`; U.beep(f, ms / 1000 * 0.9, 'triangle');
        ctx.timeout(() => { pads[i].style.background = off; pads[i].style.boxShadow = ''; }, ms);
      };
      function round() {
        seq.push(U.ri(ctx.rng, 0, 3)); step = 0; lock = true; info.textContent = 'İzle...';
        ctx.hud({ 'Uzunluk': seq.length });
        const sp = Math.max(260, 560 - seq.length * 25);
        seq.forEach((c, k) => ctx.timeout(() => light(c, sp * 0.75), 600 + k * sp));
        ctx.timeout(() => { lock = false; info.textContent = 'Senin sıran!'; }, 600 + seq.length * sp);
      }
      function press(i) {
        if (lock) return;
        light(i, 200);
        if (i !== seq[step]) {
          lock = true; info.textContent = '❌ Yanlış!'; U.beep(130, .4, 'sawtooth');
          const s = seq.length - 1; return ctx.timeout(() => ctx.finish(s, `${s} adımlık dizi`), 900);
        }
        if (++step === seq.length) { lock = true; info.textContent = '✔ Harika!'; ctx.timeout(round, 700); }
      }
      round();
    },
  });

  reg({
    id: 'digits', name: 'Sayı Hafızası', icon: '🔟', cat: 'Hafıza', better: 'high',
    desc: 'Kısa süre gösterilen sayıyı aklında tut ve yaz. Her doğruda bir basamak artar.',
    start(el, ctx) {
      let len = 3;
      const disp = h('div', { class: 'bigtxt', style: { letterSpacing: '6px', minHeight: '80px' } });
      const fill = h('i'), bar = h('div', { class: 'bar' }, fill);
      const inp = h('input', { class: 'gin', inputmode: 'numeric', autocomplete: 'off' });
      const ok = h('button', { class: 'btn' }, 'Onayla ✔');
      const form = h('form', { class: 'row', style: { width: 'min(420px,100%)' } }, inp, ok);
      el.append(disp, bar, form);
      let num = '';
      function round() {
        num = Array.from({ length: len }, (_, i) => U.ri(ctx.rng, i ? 0 : 1, 9)).join('');
        disp.textContent = num; form.hidden = true; ctx.hud({ 'Basamak': len });
        const ms = 1000 + len * 450, st = Date.now();
        const iv = ctx.interval(() => { fill.style.width = Math.max(0, 100 - (Date.now() - st) / ms * 100) + '%'; }, 30);
        ctx.timeout(() => { ctx.clear(iv); fill.style.width = '0%'; disp.textContent = '?'.repeat(len); form.hidden = false; inp.value = ''; inp.focus(); }, ms);
      }
      ctx.on(form, 'submit', e => {
        e.preventDefault();
        if (form.hidden) return;
        if (inp.value.trim() === num) { U.beep(880, .1); U.flash(disp, true); len++; form.hidden = true; disp.textContent = '✔'; ctx.timeout(round, 600); }
        else {
          U.beep(150, .3, 'square'); form.hidden = true;
          disp.innerHTML = `<span style="font-size:1.4rem;color:var(--muted)">Doğrusu:</span> ${num}`;
          ctx.timeout(() => ctx.finish(len - 1, `${len - 1} basamak`), 1500);
        }
      });
      round();
    },
  });

  reg({
    id: 'pattern', name: 'Desen Hafızası', icon: '🟦', cat: 'Hafıza', better: 'high',
    desc: 'Yanan kareleri ezberle, sonra aynılarına tıkla. 3 can hakkın var.',
    start(el, ctx) {
      let level = 1, lives = 3;
      const wrap = h('div');
      el.append(wrap);
      const hud = () => ctx.hud({ 'Seviye': level, 'Can': '❤️'.repeat(lives) || '—' });
      function round() {
        hud();
        const n = level < 3 ? 3 : level < 6 ? 4 : level < 10 ? 5 : 6;
        const k = Math.min(n * n - 2, 2 + level);
        const target = new Set(U.shuffle(ctx.rng, [...Array(n * n).keys()]).slice(0, k));
        const size = Math.min(360, window.innerWidth - 80) / n - 6;
        const g = h('div', { class: 'cells', style: { gridTemplateColumns: `repeat(${n}, ${size}px)`, gridAutoRows: `${size}px` } });
        let lock = true, got = 0;
        const cells = [...Array(n * n).keys()].map(i => {
          const c = h('div', { class: 'cell' });
          c.onclick = () => {
            if (lock || c.dataset.done) return;
            c.dataset.done = 1;
            if (target.has(i)) {
              c.style.background = '#3d8bff'; U.beep(600 + got * 40, .05);
              if (++got === k) { lock = true; level++; ctx.timeout(round, 600); }
            } else {
              c.style.background = '#ff3b4e'; U.beep(170, .2, 'square');
              lock = true; lives--; hud();
              cells.forEach((cc, j) => { if (target.has(j) && !cc.dataset.done) cc.style.background = '#3d8bff66'; });
              if (lives <= 0) return ctx.timeout(() => ctx.finish(level - 1, `Seviye ${level - 1}`), 1100);
              ctx.timeout(round, 1100);
            }
          };
          return c;
        });
        g.append(...cells); wrap.innerHTML = ''; wrap.append(g);
        cells.forEach((c, i) => { if (target.has(i)) c.style.background = '#3d8bff'; });
        ctx.timeout(() => { cells.forEach(c => c.style.background = ''); lock = false; }, 900 + k * 120);
      }
      round();
    },
  });
})();
