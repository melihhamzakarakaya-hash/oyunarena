/* ===================== HIZ & REFLEKS OYUNLARI ===================== */
const WORDS = ('elma armut kitap kalem deniz güneş bulut yıldız orman kedi köpek araba okul masa pencere kapı telefon müzik ' +
  'oyun futbol çiçek ağaç nehir şehir köprü saat zaman renk mavi yeşil kırmızı sarı beyaz siyah turuncu ekmek peynir ' +
  'zeytin kahve şeker limon karpuz kavun çilek kiraz üzüm portakal domates biber patates soğan havuç balık tavuk aslan ' +
  'kaplan zürafa maymun tavşan kartal bahçe mutfak salon yatak yastık gömlek pantolon ayakkabı şapka eldiven defter ' +
  'silgi cetvel tahta doktor pilot şoför ressam şarkı sinema tiyatro hastane market fırın istasyon gemi uçak tren ' +
  'bisiklet motor sokak cadde mahalle ülke dünya gezegen uzay roket robot ekran klavye mesaj arkadaş aile kardeş ' +
  'bayram tatil bahar yağmur rüzgar fırtına şimşek deprem volkan şelale mağara altın gümüş elmas hazine korsan ' +
  'şövalye kale kral kraliçe prens ejderha büyücü masal hikaye macera bilmece bulmaca yarışma şampiyon kupa madalya').split(' ');

(() => {
  const { h } = U;

  reg({
    id: 'reaction', name: 'Reaksiyon Testi', icon: '⚡', cat: 'Hız', better: 'low',
    desc: 'Ekran yeşile dönünce tıkla! 5 tur, ortalama süren hesaplanır. Erken tıklamak ceza.',
    start(el, ctx) {
      const pad = h('div', { style: { width: 'min(600px,100%)', height: '320px', borderRadius: '18px', display: 'flex', alignItems: 'center',
        justifyContent: 'center', fontSize: '2rem', fontWeight: 800, cursor: 'pointer', textAlign: 'center', transition: 'background .1s' } });
      el.append(pad, h('div', { class: 'hint' }, 'Tıkla, dokun ya da boşluk tuşuna bas.'));
      const times = []; let state = 'pause', goAt = 0, penalty = 0, tid;
      const set = (bg, txt) => { pad.style.background = bg; pad.innerHTML = txt; };
      const avg = () => times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
      const hud = () => ctx.hud({ 'Tur': `${Math.min(times.length + 1, 5)}/5`, 'Ortalama': avg() + ' ms', 'Ceza': penalty + ' ms' });
      function arm() {
        state = 'wait'; set('#9b1c2e', 'Bekle...<br><small>yeşili bekle</small>');
        tid = ctx.timeout(() => { state = 'go'; goAt = performance.now(); set('#14a35a', 'TIKLA!'); }, 1200 + ctx.rng() * 2500);
      }
      function hit() {
        if (state === 'wait') {
          ctx.clear(tid); penalty += 300; state = 'pause'; U.beep(180, .2, 'square');
          set('#7a4b00', 'Erken! 😬<br><small>+300 ms ceza</small>'); hud(); ctx.timeout(arm, 1300);
        } else if (state === 'go') {
          const t = Math.round(performance.now() - goAt); times.push(t); state = 'pause'; U.beep(900, .08); hud();
          set('#2b2f5c', `${t} ms`);
          if (times.length >= 5) { const s = avg() + Math.round(penalty / 5); ctx.timeout(() => ctx.finish(s, `${s} ms ortalama`), 700); }
          else ctx.timeout(arm, 1100);
        }
      }
      ctx.on(pad, 'pointerdown', hit);
      ctx.key(e => { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) hit(); } });
      hud(); arm();
    },
  });

  const COLORS = [['KIRMIZI', '#ff3b4e'], ['MAVİ', '#3d8bff'], ['YEŞİL', '#25c964'], ['SARI', '#ffd400'], ['MOR', '#b14dff'], ['TURUNCU', '#ff8a00']];
  reg({
    id: 'stroop', name: 'Renk Tuzağı', icon: '🎨', cat: 'Hız', better: 'high',
    desc: 'Yazının ne yazdığına değil, hangi RENKTE yazıldığına bak! Beynini kandırma, 30 saniye.',
    start(el, ctx) {
      let score = 0, ink = 0; const r = ctx.rng;
      const word = h('div', { class: 'bigtxt', style: { fontSize: '4rem', padding: '16px 30px', borderRadius: '16px' } });
      const btns = h('div', { class: 'opts', style: { gridTemplateColumns: 'repeat(3,1fr)' } });
      COLORS.forEach(([n], i) => btns.append(h('button', { class: 'opt', onclick: () => pick(i) }, n)));
      el.append(h('div', { class: 'hint' }, 'Yazının RENGİNİ seç'), word, btns);
      function next() {
        const w = U.ri(r, 0, 5); ink = U.ri(r, 0, 5);
        if (r() < 0.75) while (ink === w) ink = U.ri(r, 0, 5);
        word.textContent = COLORS[w][0]; word.style.color = COLORS[ink][1];
      }
      function pick(i) { const ok = i === ink; score += ok ? 1 : -1; U.flash(word, ok); U.beep(ok ? 760 : 200, .08); next(); }
      ctx.timer(30, () => ctx.finish(score, `${score} puan`), () => ({ 'Puan': score }));
      next();
    },
  });

  reg({
    id: 'typing', name: 'Hızlı Yazma', icon: '⌨️', cat: 'Hız', better: 'high',
    desc: 'Ekrandaki kelimeleri olabildiğince hızlı yaz. 40 saniye. Parmaklar ısınsın!',
    start(el, ctx) {
      const list = U.shuffle(ctx.rng, WORDS); let i = 0, score = 0, chars = 0;
      const cur = h('div', { class: 'bigtxt' }), nxt = h('div', { class: 'hint', style: { fontSize: '1.1rem' } });
      const inp = h('input', { class: 'gin', autocomplete: 'off', autocapitalize: 'off', spellcheck: false });
      el.append(cur, nxt, inp, h('div', { class: 'hint' }, 'Kelime doğru yazılınca otomatik geçer.'));
      const show = () => { cur.textContent = list[i % list.length]; nxt.textContent = [1, 2, 3].map(k => list[(i + k) % list.length]).join('  ·  '); inp.value = ''; };
      ctx.on(inp, 'input', () => {
        const target = list[i % list.length];
        if (U.lower(inp.value) === target) { score++; chars += target.length; i++; U.beep(820, .05); U.flash(cur, true); show(); }
        else inp.style.borderColor = target.startsWith(U.lower(inp.value)) ? '' : 'var(--bad)';
      });
      ctx.timer(40, () => ctx.finish(score, `${score} kelime (${Math.round(chars / 5 * 1.5)} WPM)`), () => ({ 'Kelime': score }));
      show(); setTimeout(() => inp.focus(), 50);
    },
  });

  reg({
    id: 'anagram', name: 'Kelime Karıştırma', icon: '🔤', cat: 'Hız', better: 'high',
    desc: 'Harfleri karışmış kelimeyi bul. 60 saniyede kaç tane çözebilirsin?',
    start(el, ctx) {
      const r = ctx.rng;
      const list = U.shuffle(r, WORDS.filter(w => w.length >= 4 && w.length <= 7)); let i = 0, score = 0;
      const sc = h('div', { class: 'bigtxt', style: { letterSpacing: '10px' } });
      const inp = h('input', { class: 'gin', autocomplete: 'off', autocapitalize: 'off', spellcheck: false });
      const skip = h('button', { class: 'btn ghost', onclick: () => { U.flash(sc, false); sc.title = ''; i++; show(); inp.focus(); } }, 'Pas geç ⏭');
      const prev = h('div', { class: 'hint' });
      el.append(sc, inp, skip, prev);
      function show() {
        const w = list[i % list.length]; let s;
        do { s = U.shuffle(r, [...w]).join(''); } while (s === w && new Set(w).size > 1);
        sc.textContent = s.toLocaleUpperCase('tr'); inp.value = '';
        prev.textContent = i > 0 ? `Önceki: ${list[(i - 1) % list.length]}` : '';
      }
      ctx.on(inp, 'input', () => { if (U.lower(inp.value) === list[i % list.length]) { score++; i++; U.beep(880, .08); U.flash(sc, true); show(); } });
      ctx.timer(60, () => ctx.finish(score, `${score} kelime`), () => ({ 'Çözülen': score }));
      show(); setTimeout(() => inp.focus(), 50);
    },
  });

  reg({
    id: 'schulte', name: 'Sayı Avı', icon: '🔢', cat: 'Hız', better: 'low',
    desc: '1\'den 25\'e kadar sayılara sırayla tıkla. Yanlış tıklama +1 saniye ceza.',
    start(el, ctx) {
      let next = 1;
      const nums = U.shuffle(ctx.rng, Array.from({ length: 25 }, (_, i) => i + 1));
      const grid = h('div', { class: 'cells', style: { gridTemplateColumns: 'repeat(5, min(17vw, 72px))', gridAutoRows: 'min(17vw, 72px)' } });
      const sw = ctx.stopwatch(() => ({ 'Sıradaki': next }));
      nums.forEach(n => {
        const c = h('div', { class: 'cell', style: { fontSize: '1.6rem' } }, n);
        c.onclick = () => {
          if (n === next) {
            c.style.background = 'rgba(46,229,157,.25)'; c.style.color = '#5d6392'; U.beep(500 + n * 20, .05);
            if (++next > 25) { const s = +sw.sec().toFixed(2); ctx.finish(s, `${s} saniye`); }
          } else if (n > next) { sw.penalty += 1; U.flash(c, false); U.beep(180, .15, 'square'); }
        };
        grid.append(c);
      });
      el.append(grid);
    },
  });

  reg({
    id: 'whack', name: 'Köstebek Avı', icon: '🔨', cat: 'Hız', better: 'high',
    desc: 'Çıkan köstebeklere vur (+1), bombalara dokunma (−2)! 30 saniye.',
    start(el, ctx) {
      let score = 0; const r = ctx.rng, T0 = Date.now();
      const holes = [];
      const grid = h('div', { class: 'cells', style: { gridTemplateColumns: 'repeat(3, min(26vw,120px))', gridAutoRows: 'min(26vw,120px)', gap: '12px' } });
      for (let i = 0; i < 9; i++) {
        const c = h('div', { class: 'cell', style: { fontSize: '3.2rem', borderRadius: '50%', background: '#2a1d14', boxShadow: 'inset 0 -10px 0 #1a120c' } });
        const st = { el: c, what: null, tid: null };
        c.onpointerdown = () => {
          if (!st.what) return;
          if (st.what === 'm') { score++; U.beep(700, .06); c.textContent = '💥'; } else { score -= 2; U.beep(150, .25, 'sawtooth'); c.textContent = '🔥'; }
          st.what = null; ctx.clear(st.tid); ctx.timeout(() => { if (!st.what) c.textContent = ''; }, 250);
        };
        holes.push(st); grid.append(c);
      }
      el.append(grid);
      function spawn() {
        const p = Math.min(1, (Date.now() - T0) / 30000);
        const free = holes.filter(x => !x.what);
        if (free.length) {
          const st = U.pick(r, free); st.what = r() < 0.18 ? 'b' : 'm';
          st.el.textContent = st.what === 'm' ? '🐹' : '💣';
          st.tid = ctx.timeout(() => { st.what = null; st.el.textContent = ''; }, 1100 - p * 450);
        }
        ctx.timeout(spawn, 750 - p * 380);
      }
      ctx.timer(30, () => ctx.finish(score, `${score} puan`), () => ({ 'Puan': score }));
      spawn();
    },
  });

  reg({
    id: 'aim', name: 'Hedef Vur', icon: '🎯', cat: 'Hız', better: 'high',
    desc: 'Beliren hedeflere tıkla. Vurdukça hedefler küçülür. 30 saniye.',
    start(el, ctx) {
      let hits = 0, miss = 0; const r = ctx.rng;
      const area = h('div', { style: { position: 'relative', width: '100%', height: '400px', background: '#0b0c1a', borderRadius: '14px', cursor: 'crosshair', overflow: 'hidden' } });
      const tg = h('div', { style: { position: 'absolute', borderRadius: '50%', background: 'radial-gradient(circle, #fff 0 18%, #ff3b4e 19% 40%, #fff 41% 58%, #ff3b4e 59%)', boxShadow: '0 0 18px #ff3b4e88' } });
      area.append(tg); el.append(area);
      function place() {
        const s = Math.max(26, 72 - hits * 1.6);
        const W = area.clientWidth || 600, H = area.clientHeight || 400;
        Object.assign(tg.style, { width: s + 'px', height: s + 'px', left: (r() * (W - s)) + 'px', top: (r() * (H - s)) + 'px' });
      }
      ctx.on(area, 'pointerdown', e => {
        if (e.target === tg) { hits++; U.beep(950, .05); place(); } else { miss++; U.beep(200, .05, 'square'); }
      });
      ctx.timer(30, () => {
        const acc = hits + miss ? Math.round(hits / (hits + miss) * 100) : 0;
        ctx.finish(hits, `${hits} isabet (%${acc} doğruluk)`);
      }, () => ({ 'İsabet': hits, 'Iska': miss }));
      requestAnimationFrame(place);
    },
  });

  reg({
    id: 'oddcolor', name: 'Farklı Rengi Bul', icon: '👁️', cat: 'Hız', better: 'high',
    desc: 'Karelerden birinin tonu farklı. Bul ve tıkla! Gittikçe zorlaşır. Yanlış = −3 sn.',
    start(el, ctx) {
      let level = 0; const r = ctx.rng; let t;
      const wrap = h('div');
      el.append(wrap);
      function draw() {
        const n = Math.min(8, 2 + Math.floor(level / 2)), size = Math.min(380, window.innerWidth - 80);
        const hue = U.ri(r, 0, 359), sat = U.ri(r, 50, 80), lig = U.ri(r, 35, 55);
        const diff = Math.max(4, 22 - level * 0.9);
        const odd = U.ri(r, 0, n * n - 1);
        const g = h('div', { class: 'cells', style: { gridTemplateColumns: `repeat(${n}, ${size / n - 5}px)`, gridAutoRows: `${size / n - 5}px`, gap: '5px' } });
        for (let i = 0; i < n * n; i++) {
          const c = h('div', { class: 'cell', style: { background: `hsl(${hue},${sat}%,${i === odd ? lig + diff : lig}%)` } });
          c.onclick = () => {
            if (i === odd) { level++; U.beep(600 + level * 15, .06); draw(); }
            else { t.add(-3); U.flash(g, false); U.beep(180, .15, 'square'); }
          };
          g.append(c);
        }
        wrap.innerHTML = ''; wrap.append(g);
      }
      t = ctx.timer(45, () => ctx.finish(level, `Seviye ${level}`), () => ({ 'Seviye': level }));
      draw();
    },
  });

  reg({
    id: 'arrows', name: 'Ok Yönü', icon: '🧭', cat: 'Hız', better: 'high',
    desc: 'MAVİ oka aynı yönde, KIRMIZI oka TERS yönde bas. 30 saniye, kafan karışmasın!',
    start(el, ctx) {
      const r = ctx.rng; let score = 0, dir, red;
      const D = ['up', 'right', 'down', 'left'], SYM = { up: '⬆', right: '➡', down: '⬇', left: '⬅' }, OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
      const box = h('div', { style: { fontSize: '7rem', lineHeight: 1, padding: '10px 30px', borderRadius: '20px', fontWeight: 900 } });
      const pad = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3,64px)', gap: '6px' } });
      [null, 'up', null, 'left', 'down', 'right'].forEach(d => pad.append(d ? h('button', { class: 'btn ghost', style: { fontSize: '1.6rem' }, onclick: () => ans(d) }, SYM[d]) : h('span')));
      el.append(box, pad, h('div', { class: 'hint' }, 'Ok tuşları / WASD ya da butonlar'));
      function next() { dir = U.pick(r, D); red = r() < 0.45; box.textContent = SYM[dir]; box.style.color = red ? '#ff3b4e' : '#3d8bff'; }
      function ans(d) { const ok = d === (red ? OPP[dir] : dir); score += ok ? 1 : -1; U.flash(box, ok); U.beep(ok ? 760 : 200, .06); next(); }
      ctx.key(e => { const d = U.dirFromKey(e); if (d) { e.preventDefault(); ans(d); } });
      ctx.timer(30, () => ctx.finish(score, `${score} puan`), () => ({ 'Puan': score }));
      next();
    },
  });

  reg({
    id: 'clicker', name: 'Tıklama Çılgınlığı', icon: '👆', cat: 'Hız', better: 'high',
    desc: '10 saniyede kaç kez tıklayabilirsin? İlk tıklamayla süre başlar.',
    start(el, ctx) {
      let n = 0, started = false;
      const b = h('button', { class: 'btn big glow', style: { width: '240px', height: '240px', borderRadius: '50%', fontSize: '2.2rem' } }, 'TIKLA!');
      el.append(b, h('div', { class: 'hint' }, 'Fare, dokunmatik ya da boşluk tuşu'));
      ctx.hud({ 'Tıklama': 0, 'Süre': '10.0s' });
      const hit = () => {
        if (!started) { started = true; ctx.timer(10, () => ctx.finish(n, `${n} tıklama (${(n / 10).toFixed(1)}/sn)`), () => ({ 'Tıklama': n })); }
        n++; b.textContent = n; b.style.transform = `scale(${0.94 + Math.random() * 0.08})`;
      };
      ctx.on(b, 'pointerdown', hit);
      ctx.key(e => { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) hit(); } });
    },
  });

  reg({
    id: 'timesense', name: 'Zaman Hissi', icon: '⏱️', cat: 'Hız', better: 'low',
    desc: 'Hedef süreyi tahmin et! Sayaç 1 saniye sonra gizlenir, tam zamanında durdur. 3 tur.',
    start(el, ctx) {
      const r = ctx.rng; const devs = []; let target, st = 0, running = false;
      const tgt = h('div', { class: 'q' }), disp = h('div', { class: 'bigtxt', style: { fontVariantNumeric: 'tabular-nums' } }, '0.000');
      const b = h('button', { class: 'btn big glow' }, 'Başlat'), log = h('div', { class: 'hint' });
      el.append(tgt, disp, b, log);
      const newRound = () => { target = U.ri(r, 3, 9); tgt.innerHTML = `Tur ${devs.length + 1}/3 — Hedef: <b style="color:var(--acc2)">${target}.000 sn</b>`; disp.textContent = '0.000'; b.textContent = 'Başlat'; };
      const press = () => {
        if (!running) { running = true; st = performance.now(); b.textContent = 'DURDUR!'; return; }
        running = false;
        const t = (performance.now() - st) / 1000, dev = Math.round(Math.abs(t - target) * 1000);
        devs.push(dev); disp.textContent = t.toFixed(3); U.beep(dev < 100 ? 900 : 400, .1);
        log.innerHTML += `Tur ${devs.length}: ${t.toFixed(3)} sn (sapma ${dev} ms)<br>`;
        ctx.hud({ 'Tur': `${Math.min(devs.length + 1, 3)}/3` });
        if (devs.length >= 3) { const s = Math.round(devs.reduce((a, c) => a + c, 0) / 3); b.disabled = true; ctx.timeout(() => ctx.finish(s, `${s} ms ortalama sapma`), 1200); }
        else { b.disabled = true; ctx.timeout(() => { b.disabled = false; newRound(); }, 1200); }
      };
      b.onclick = press;
      ctx.key(e => { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat && !b.disabled) press(); } });
      ctx.loop(() => { if (running) { const t = (performance.now() - st) / 1000; disp.textContent = t < 1 ? t.toFixed(3) : '?.???'; } });
      ctx.hud({ 'Tur': '1/3' }); newRound();
    },
  });

  reg({
    id: 'emojicount', name: 'Emoji Say', icon: '🍎', cat: 'Hız', better: 'high',
    desc: 'Tablodaki istenen emojiden kaç tane var? Hızlıca say. 40 saniye.',
    start(el, ctx) {
      const r = ctx.rng; let score = 0, ans;
      const SETS = [['🍎', '🍓', '🍒', '🌶️'], ['🐶', '🐱', '🐭', '🐹'], ['⚽', '🏀', '🏐', '🎾'], ['🚗', '🚕', '🚙', '🚓'], ['😀', '😃', '😄', '😁']];
      const ask = h('div', { class: 'q' });
      const field = h('div', { class: 'cells', style: { gridTemplateColumns: 'repeat(8, min(9vw,42px))', gridAutoRows: 'min(9vw,42px)', gap: '3px' } });
      const opts = h('div', { class: 'opts', style: { gridTemplateColumns: 'repeat(4,1fr)' } });
      el.append(ask, field, opts);
      function next() {
        const set = U.pick(r, SETS), tgt = U.pick(r, set);
        const cells = Array.from({ length: 48 }, () => r() < 0.6 ? U.pick(r, set) : '');
        ans = cells.filter(c => c === tgt).length;
        ask.innerHTML = `Kaç tane <span style="font-size:2rem">${tgt}</span> var?`;
        field.innerHTML = '';
        cells.forEach(c => field.append(h('div', { class: 'cell', style: { fontSize: '1.4rem', cursor: 'default' } }, c)));
        const choices = new Set([ans]);
        while (choices.size < 4) { const v = ans + U.pick(r, [-3, -2, -1, 1, 2, 3]); if (v >= 0) choices.add(v); }
        opts.innerHTML = '';
        [...choices].sort((a, b) => a - b).forEach(v => opts.append(h('button', { class: 'opt', onclick: () => pick(v) }, v)));
      }
      function pick(v) { const ok = v === ans; score += ok ? 1 : -1; U.flash(ask, ok); U.beep(ok ? 800 : 200, .08); next(); }
      ctx.timer(40, () => ctx.finish(score, `${score} puan`), () => ({ 'Puan': score }));
      next();
    },
  });
})();
