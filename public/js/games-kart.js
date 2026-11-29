/* ===================== KART OYUNLARI (sıra tabanlı düello) =====================
 * Pişti, Renk Kapışması (Uno tarzı) ve Emlak Kapışması (Monopoly Deal tarzı).
 * İki oyuncu da aynı tohumla aynı desteyi karar; yalnızca hamleler gönderilir.
 * Oyun durumundaki her rastgelelik ctx.rng ile yapılır (iki tarafta aynı kalsın diye),
 * bilgisayarın kararları ise Math.random ile.
 */
(() => {
  const { h } = U;
  const RES = { 1: 'Kazandı 🏆', 0.5: 'Berabere 🤝', 0: 'Kaybetti' };
  const endWith = (ctx, s, delay = 1800) => ctx.timeout(() => ctx.finish(s, RES[s]), delay);
  const oppName = ctx => ctx.multi ? 'Rakip' : 'Bilgisayar';
  const backs = n => h('div', { class: 'opp-hand' }, [...Array(Math.min(n, 14))].map(() => h('div', { class: 'pc back sm' })), n > 14 ? h('span', { class: 'muted' }, '+' + (n - 14)) : null);
  const logBox = () => {
    const box = h('div', { class: 'clog' }), lines = [];
    box.add = t => { lines.unshift(t); lines.length = Math.min(lines.length, 4); box.replaceChildren(...lines.map((l, i) => h('div', { style: { opacity: 1 - i * .22 } }, l))); };
    return box;
  };

  /* ---------- PİŞTİ */
  reg({
    id: 'pisti', name: 'Pişti', icon: '🃏', cat: 'Kart', better: 'high', duel: true,
    desc: 'Yerdeki kartla aynı kartı atarsan ya da Vale (J) atarsan yığını alırsın. Tek kartı aynısıyla alırsan PİŞTİ: 10 puan!',
    start(el, ctx) {
      const SU = ['♠', '♥', '♦', '♣'], RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
      const rank = c => c % 13, suit = c => c / 13 | 0;
      const pts = c => (rank(c) === 0 || rank(c) === 10 ? 1 : 0) + (c === 3 * 13 + 1 ? 2 : 0) + (c === 2 * 13 + 9 ? 3 : 0);
      const deck = U.shuffle(ctx.rng, [...Array(52).keys()]);
      const hands = [[], []], taken = [[], []], pisti = [0, 0], pcount = [0, 0];
      let table = deck.splice(0, 4), turn = 0, last = -1, over = false;
      while (rank(table[3]) === 10) { deck.push(table.pop()); table.push(deck.shift()); } // açık kart vale olamaz
      const deal = () => { for (let k = 0; k < 4; k++) { hands[0].push(deck.shift()); hands[1].push(deck.shift()); } };
      deal();
      const firstCards = table.slice(); // ilk eldeki 4 kart (3 kapalı + 1 açık)
      let firstOwner = -1, reveal = false;

      const card = (c, opts = {}) => h('div', { class: 'pc' + (suit(c) === 1 || suit(c) === 2 ? ' red' : '') + (opts.cls ? ' ' + opts.cls : ''), onclick: opts.onclick },
        h('span', {}, RK[rank(c)] + SU[suit(c)]), h('span', { class: 'c' }, SU[suit(c)]), h('span', { class: 'br' }, RK[rank(c)] + SU[suit(c)]));
      const info = h('div', { class: 'q' }), oppArea = h('div', { class: 'seat' }), felt = h('div', { class: 'felt' }), myArea = h('div', { class: 'seat' });
      const log = logBox();
      el.append(oppArea, felt, info, myArea, log, h('div', { class: 'hint' }, 'Puanlar: As ve Vale 1 · ♣2: 2 · ♦10: 3 · En çok kart: 3 · Pişti: 10 · Vale ile pişti: 20'));

      const score = p => pisti[p] + taken[p].reduce((s, c) => s + pts(c), 0) + (taken[p].length > taken[1 - p].length ? 3 : 0);
      const who = p => p === ctx.me ? 'Sen' : oppName(ctx);
      const toWho = p => p === ctx.me ? 'sana' : ctx.multi ? 'rakibe' : 'bilgisayara';
      // İlk eldeki kartlar alındığında kimin aldığını ve kapalı kartları göster
      function takeFirst(p, pile) {
        if (firstOwner >= 0 || !pile.includes(firstCards[0])) return;
        firstOwner = p; reveal = true;
        log.add(`🂠 İlk eldeki 4 kart ${toWho(p)} gitti`);
        ctx.timeout(() => { reveal = false; render(); }, 4000);
      }

      function play(p, c) {
        if (over || turn !== p || !hands[p].includes(c)) return;
        hands[p].splice(hands[p].indexOf(c), 1);
        const top = table[table.length - 1];
        if (table.length && (rank(c) === rank(top) || rank(c) === 10)) {
          if (table.length === 1 && rank(c) === rank(top)) {
            const v = rank(c) === 10 ? 20 : 10;
            pisti[p] += v; pcount[p]++;
            log.add(`🎉 ${who(p)}: PİŞTİ! (+${v})`);
            U.beep(880, .12); setTimeout(() => U.beep(1320, .18), 120);
          } else { log.add(`${who(p)} ${table.length + 1} kartı aldı`); U.beep(p === ctx.me ? 660 : 420, .08); }
          takeFirst(p, table);
          taken[p].push(...table, c); table = []; last = p;
        } else { table.push(c); U.beep(p === ctx.me ? 500 : 350, .04); }
        turn = 1 - p;
        if (!hands[0].length && !hands[1].length) {
          if (deck.length) { deal(); log.add(`Yeni el dağıtıldı (destede ${deck.length} kart)`); }
          else return finishGame();
        }
        render();
        if (!ctx.multi && turn !== ctx.me) ctx.timeout(bot, 900);
      }
      function finishGame() {
        if (table.length && last >= 0) { takeFirst(last, table); taken[last].push(...table); log.add(`Yerde kalan ${table.length} kart ${who(last)} gitti`); table = []; }
        over = true; render();
        const a = score(ctx.me), b = score(1 - ctx.me), s = a > b ? 1 : a < b ? 0 : 0.5;
        info.textContent = `${s === 1 ? '🎉 Kazandın!' : s ? '🤝 Berabere' : '😞 Kaybettin'}  ${a} – ${b}`;
        endWith(ctx, s, 3200);
      }
      function bot() {
        const b = 1 - ctx.me, hand = hands[b], top = table[table.length - 1];
        const seen = Array(13).fill(0);
        [...taken[0], ...taken[1], ...table, ...hand].forEach(c => seen[rank(c)]++);
        let pick;
        if (table.length) {
          pick = hand.find(c => rank(c) === rank(top) && rank(c) !== 10);
          if (pick === undefined) {
            const val = table.reduce((s, c) => s + pts(c), 0) + table.length * .4;
            const j = hand.find(c => rank(c) === 10);
            if (j !== undefined && (val >= 2 || table.length >= 4 || (table.length === 1 && rank(top) === 10))) pick = j;
          }
        }
        if (pick === undefined) {
          const cand = hand.filter(c => rank(c) !== 10).length ? hand.filter(c => rank(c) !== 10) : hand;
          pick = cand.map(c => [c, pts(c) * 3 - seen[rank(c)] * (table.length ? .5 : 1.2) + Math.random() * .6]).sort((x, y) => x[1] - y[1])[0][0];
        }
        play(b, pick);
      }
      function click(c) {
        if (over || turn !== ctx.me) return;
        if (ctx.multi) ctx.send({ c });
        play(ctx.me, c);
      }
      function render() {
        const firstTag = p => firstOwner === p ? h('span', { class: 'first-tag', title: 'İlk eldeki 4 kartı aldı' }, '🂠 İlk el') : null;
        oppArea.replaceChildren(h('div', { class: 'seat-name' }, `${oppName(ctx)} · topladığı ${taken[1 - ctx.me].length} kart · ${pcount[1 - ctx.me]} pişti`, firstTag(1 - ctx.me)), backs(hands[1 - ctx.me].length));
        const pile = table.length ? h('div', { class: 'pile' },
          table.length > 1 ? h('div', { class: 'pc back under' }) : null, card(table[table.length - 1]), h('span', { class: 'cnt' }, table.length)) : h('div', { class: 'pc empty' }, 'boş');
        felt.replaceChildren(h('div', { class: 'deck' }, deck.length ? h('div', { class: 'pc back' }) : h('div', { class: 'pc empty' }), h('small', {}, `Deste: ${deck.length}`)), pile);
        if (reveal) felt.append(h('div', { class: 'first-reveal' + (firstOwner === ctx.me ? ' mine' : '') },
          h('b', {}, `İlk eldeki kartlar ${toWho(firstOwner)} gitti!`),
          h('div', { class: 'row' }, firstCards.map(c => card(c, { cls: 'sm' })))));
        const mine = turn === ctx.me && !over;
        myArea.replaceChildren(h('div', { class: 'hand' }, hands[ctx.me].map(c => card(c, { cls: mine ? 'play' : 'dim', onclick: () => click(c) }))),
          h('div', { class: 'seat-name' }, `Sen · topladığın ${taken[ctx.me].length} kart · ${pcount[ctx.me]} pişti`, firstTag(ctx.me)));
        if (!over) info.textContent = mine ? 'Sıra sende — bir kart at' : `${oppName(ctx)} düşünüyor...`;
        ctx.hud({ 'Puanın': score(ctx.me), [oppName(ctx)]: score(1 - ctx.me), 'Sıra': turn === ctx.me ? 'Sende' : oppName(ctx) });
      }
      ctx.onMove(d => play(1 - ctx.me, d.c));
      log.add('Oyun başladı. Yerde 4 kart var, üstteki açık.');
      render();
      if (!ctx.multi && turn !== ctx.me) ctx.timeout(bot, 900);
    },
  });

  /* ---------- RENK KAPIŞMASI (Uno tarzı) */
  reg({
    id: 'renk', name: 'Renk Kapışması', icon: '🌈', cat: 'Kart', better: 'high', duel: true,
    desc: 'Renk ya da sayıyı eşleştir, elindeki kartları ilk bitiren kazanır. Atla, Yön, +2, Joker ve +4 kartlarıyla rakibini zorla! (Uno tarzı)',
    start(el, ctx) {
      const CC = ['#e53935', '#f5c400', '#36a852', '#1e7fe0'], CN = ['Kırmızı', 'Sarı', 'Yeşil', 'Mavi'];
      const LB = v => v < 10 ? String(v) : ['⊘', '⇄', '+2', '★', '+4'][v - 10];
      const cards = [];
      for (let col = 0; col < 4; col++) {
        cards.push({ col, v: 0 });
        for (let v = 1; v <= 12; v++) { cards.push({ col, v }); cards.push({ col, v }); }
      }
      for (let k = 0; k < 4; k++) { cards.push({ col: 4, v: 13 }); cards.push({ col: 4, v: 14 }); }
      cards.forEach((c, i) => c.id = i);
      let deck = U.shuffle(ctx.rng, cards.map(c => c.id));
      const hands = [[], []], disc = [];
      for (let k = 0; k < 7; k++) { hands[0].push(deck.shift()); hands[1].push(deck.shift()); }
      while (cards[deck[0]].v >= 10) deck.push(deck.shift());
      disc.push(deck.shift());
      let col = cards[disc[0]].col, turn = 0, drawn = null, over = false, sayLast = false, pickWild = null;

      const top = () => cards[disc[disc.length - 1]];
      const playable = id => { const c = cards[id]; return c.col === 4 || c.col === col || (top().col !== 4 && c.v === top().v); };
      const who = p => p === ctx.me ? 'Sen' : oppName(ctx);
      function draw(p, n) {
        for (let k = 0; k < n; k++) {
          if (!deck.length) {
            if (disc.length <= 1) return;
            const t = disc.pop(); deck = U.shuffle(ctx.rng, disc.splice(0)); disc.push(t);
            log.add('🔄 Atılan kartlar karılıp deste yapıldı');
          }
          hands[p].push(deck.shift());
        }
      }

      const ccard = (id, opts = {}) => {
        const c = cards[id];
        return h('div', { class: 'uc' + (opts.cls ? ' ' + opts.cls : ''), style: `--uc:${c.col === 4 ? '#222' : CC[c.col]}`, onclick: opts.onclick },
          h('span', { class: 'tl' }, LB(c.v)), h('span', { class: 'mid' + (c.col === 4 ? ' wild' : '') }, LB(c.v)), h('span', { class: 'br' }, LB(c.v)));
      };
      const info = h('div', { class: 'q' }), oppArea = h('div', { class: 'seat' }), felt = h('div', { class: 'felt' }), ctrl = h('div', { class: 'row-btns' }), myArea = h('div', { class: 'seat' });
      const log = logBox();
      el.append(oppArea, felt, info, ctrl, myArea, log, h('div', { class: 'hint' }, '⊘ Atla · ⇄ Yön (iki kişide atla gibi) · +2 / +4 rakip kart çeker ve sıra yine sende · Son kartına inerken “SON KART!” demeyi unutma, yoksa +2 ceza!'));

      function apply(p, m) {
        if (over || turn !== p) return;
        if (m.a === 'play') {
          const c = cards[m.c];
          if (!c || !hands[p].includes(m.c) || !playable(m.c) || (drawn !== null && m.c !== drawn)) return;
          hands[p].splice(hands[p].indexOf(m.c), 1);
          disc.push(m.c);
          col = c.col === 4 ? (m.col | 0) % 4 : c.col;
          drawn = null;
          U.beep(p === ctx.me ? 560 : 400, .05);
          let msg = `${who(p)}: ${c.col === 4 ? (c.v === 14 ? '+4 Joker' : 'Joker') + ' → ' + CN[col] : CN[c.col] + ' ' + LB(c.v)}`;
          if (hands[p].length === 1) {
            if (m.last) msg += ' · 📢 SON KART!';
            else { draw(p, 2); msg += ' · Son kart demeyi unuttu, +2 ceza!'; }
          }
          log.add(msg);
          if (!hands[p].length) {
            over = true; render();
            const s = p === ctx.me ? 1 : 0;
            info.textContent = s ? '🎉 Kartlarını bitirdin, kazandın!' : '😞 Rakip kartlarını bitirdi';
            return endWith(ctx, s);
          }
          let again = false;
          if (c.v === 10 || c.v === 11) again = true;
          else if (c.v === 12) { draw(1 - p, 2); again = true; }
          else if (c.v === 14) { draw(1 - p, 4); again = true; }
          if (!again) turn = 1 - p;
        } else if (m.a === 'draw') {
          if (drawn !== null) return;
          const before = hands[p].length;
          draw(p, 1);
          const id = hands[p][hands[p].length - 1];
          if (hands[p].length > before && playable(id)) { drawn = id; log.add(`${who(p)} kart çekti`); }
          else { log.add(`${who(p)} kart çekti, pas`); turn = 1 - p; }
          U.beep(330, .04);
        } else if (m.a === 'pass') {
          if (drawn === null) return;
          drawn = null; turn = 1 - p; log.add(`${who(p)} pas geçti`);
        } else return;
        sayLast = false;
        render();
        if (!ctx.multi && turn !== ctx.me) ctx.timeout(bot, 850);
      }
      function act(m) { if (ctx.multi) ctx.send(m); apply(ctx.me, m); }
      function clickCard(id) {
        if (over || turn !== ctx.me || !playable(id) || (drawn !== null && id !== drawn)) return;
        if (cards[id].col === 4) { pickWild = id; return render(); }
        act({ a: 'play', c: id, last: sayLast });
      }
      function bot() {
        const b = 1 - ctx.me, hand = hands[b], oppN = hands[ctx.me].length;
        const opts = hand.filter(id => playable(id) && (drawn === null || id === drawn));
        if (!opts.length) return apply(b, { a: drawn === null ? 'draw' : 'pass' });
        const sc = id => {
          const c = cards[id];
          let s = c.col === 4 ? (c.v === 14 ? 1 : 2) : c.v >= 10 ? 6 : 8 + c.v / 10;
          if (oppN <= 2 && (c.v >= 10)) s += 10;
          if (c.col === col && c.col !== 4) s += 1;
          return s + Math.random();
        };
        const id = opts.sort((x, y) => sc(y) - sc(x))[0];
        const cnt = [0, 0, 0, 0]; hand.forEach(x => { if (cards[x].col < 4 && x !== id) cnt[cards[x].col]++; });
        apply(b, { a: 'play', c: id, col: cnt.indexOf(Math.max(...cnt)), last: Math.random() < .9 });
      }
      function render() {
        oppArea.replaceChildren(h('div', { class: 'seat-name' }, `${oppName(ctx)} · ${hands[1 - ctx.me].length} kart`), backs(hands[1 - ctx.me].length));
        felt.replaceChildren(
          h('div', { class: 'deck', onclick: () => { if (!over && turn === ctx.me && drawn === null) act({ a: 'draw' }); } },
            h('div', { class: 'uc back' + (!over && turn === ctx.me && drawn === null ? ' play' : '') }, h('span', { class: 'mid' }, '🌈')), h('small', {}, `Deste: ${deck.length}`)),
          h('div', { class: 'deck' }, ccard(disc[disc.length - 1]), h('small', { class: 'curcol', style: { background: CC[col] } }, CN[col])));
        const mine = turn === ctx.me && !over;
        ctrl.innerHTML = '';
        if (pickWild !== null && mine) {
          ctrl.append(h('span', { class: 'muted' }, 'Renk seç:'), ...CC.map((cc, i) => h('button', { class: 'btn', style: { background: cc, color: i === 1 ? '#222' : '#fff' }, onclick: () => { const id = pickWild; pickWild = null; act({ a: 'play', c: id, col: i, last: sayLast }); } }, CN[i])),
            h('button', { class: 'btn ghost', onclick: () => { pickWild = null; render(); } }, 'Vazgeç'));
        } else if (mine) {
          ctrl.append(...[
            drawn === null ? h('button', { class: 'btn ghost', onclick: () => act({ a: 'draw' }) }, '🂠 Kart Çek') : h('button', { class: 'btn ghost', onclick: () => act({ a: 'pass' }) }, '⏭ Pas Geç'),
            hands[ctx.me].length === 2 ? h('button', { class: 'btn ' + (sayLast ? 'alt' : 'bad'), onclick: () => { sayLast = !sayLast; U.beep(sayLast ? 900 : 300, .08); render(); } }, sayLast ? '✅ SON KART dendi' : '📢 SON KART!') : null].filter(Boolean));
        }
        myArea.replaceChildren(h('div', { class: 'hand' }, hands[ctx.me].map(id => {
          const ok = mine && playable(id) && (drawn === null || id === drawn);
          return ccard(id, { cls: (ok ? 'play' : 'dim') + (pickWild === id ? ' picked' : ''), onclick: () => clickCard(id) });
        })), h('div', { class: 'seat-name' }, `Sen · ${hands[ctx.me].length} kart`));
        if (!over) info.innerHTML = mine
          ? (drawn !== null ? 'Çektiğin kart oynanabilir: oyna ya da pas geç' : `Sıra sende — <b style="color:${CC[col]}">${CN[col]}</b> ya da aynı sayı/simge`)
          : `${oppName(ctx)} düşünüyor...`;
        ctx.hud({ 'Kartın': hands[ctx.me].length, [oppName(ctx)]: hands[1 - ctx.me].length, 'Sıra': turn === ctx.me ? 'Sende' : oppName(ctx) });
      }
      ctx.onMove(d => apply(1 - ctx.me, d));
      log.add(`Oyun başladı: ${CN[col]} ${LB(top().v)}`);
      render();
    },
  });

  /* ---------- EMLAK KAPIŞMASI (Monopoly Deal tarzı) */
  reg({
    id: 'emlak', name: 'Emlak Kapışması', icon: '🏘️', cat: 'Kart', better: 'high', duel: true,
    desc: 'İstanbul semtlerinden 3 farklı renkte tam takım ilk sen topla! Kira iste, tapu kap, takas zorla, “Hayır!” ile savun. (Monopoly Deal tarzı)',
    start(el, ctx) {
      const COLS = [
        { n: 'Kahve', c: '#8d5a3b', size: 2, rent: [1, 2], v: 1, names: ['Balat', 'Fener'] },
        { n: 'Açık Mavi', c: '#6ccbf2', size: 3, rent: [1, 2, 3], v: 1, names: ['Kadıköy', 'Moda', 'Yeldeğirmeni'] },
        { n: 'Pembe', c: '#e85fb0', size: 3, rent: [1, 2, 4], v: 2, names: ['Cihangir', 'Galata', 'Karaköy'] },
        { n: 'Turuncu', c: '#ff9a3c', size: 3, rent: [1, 3, 5], v: 2, names: ['Beşiktaş', 'Ortaköy', 'Arnavutköy'] },
        { n: 'Kırmızı', c: '#e53935', size: 3, rent: [2, 3, 6], v: 3, names: ['Nişantaşı', 'Teşvikiye', 'Maçka'] },
        { n: 'Sarı', c: '#f2c900', size: 3, rent: [2, 4, 6], v: 3, names: ['Bebek', 'Etiler', 'Levent'] },
        { n: 'Yeşil', c: '#2e9e4f', size: 3, rent: [2, 4, 7], v: 4, names: ['Emirgan', 'Sarıyer', 'Tarabya'] },
        { n: 'Lacivert', c: '#2f4fbf', size: 2, rent: [3, 8], v: 4, names: ['Yeniköy', 'Çengelköy'] },
        { n: 'İskele', c: '#3a3a3a', size: 4, rent: [1, 2, 3, 4], v: 2, names: ['Eminönü İsk.', 'Üsküdar İsk.', 'Kabataş İsk.', 'Bostancı İsk.'] },
        { n: 'Hizmet', c: '#8fb87c', size: 2, rent: [1, 2], v: 2, names: ['Elektrik', 'Su'] },
      ];
      const ALL = COLS.map((_, i) => i);
      const ACT = {
        maas: { n: 'Maaş Günü', d: '2 kart çek', ic: '💰' },
        gasp: { n: 'Tapu Gaspı', d: 'Rakibin tam takımını al', ic: '🏴‍☠️' },
        kapis: { n: 'Sinsi Kapış', d: 'Tam takımda olmayan 1 mülk al', ic: '🦊' },
        takas: { n: 'Zorla Takas', d: 'Bir mülkünü rakibin bir mülküyle değiş', ic: '🔁' },
        tahsil: { n: 'Alacak Tahsili', d: 'Rakip sana 5M öder', ic: '📜' },
        harclik: { n: 'Bayram Harçlığı', d: 'Rakip sana 2M öder', ic: '🧧' },
        hayir: { n: 'Hayır!', d: 'Sana karşı oynanan kartı iptal et', ic: '✋' },
        ikikat: { n: 'Kirayı İkiye Katla', d: 'Kira kartıyla birlikte oyna', ic: '✖️2' },
        ev: { n: 'Ev', d: 'Tam takımın kirası +3M', ic: '🏠' },
        otel: { n: 'Otel', d: 'Evli tam takımın kirası +4M', ic: '🏨' },
      };
      // ---- deste
      const C = [];
      const add = (n, o) => { for (let k = 0; k < n; k++) C.push({ ...o }); };
      COLS.forEach((cl, i) => cl.names.forEach(name => C.push({ t: 'prop', col: i, name, v: cl.v })));
      [[[1, 0], 1, 1], [[2, 3], 2, 2], [[4, 5], 3, 2], [[6, 7], 4, 1], [[8, 9], 2, 1], [[6, 8], 4, 1], [ALL, 0, 2]].forEach(([cols, v, n]) => add(n, { t: 'wild', cols, v }));
      [[0, 1], [2, 3], [4, 5], [6, 7], [8, 9]].forEach(cols => add(2, { t: 'rent', cols, v: 1 }));
      add(3, { t: 'rent', cols: ALL, v: 3 });
      [['maas', 10, 1], ['gasp', 2, 5], ['kapis', 3, 3], ['takas', 3, 3], ['tahsil', 3, 3], ['harclik', 3, 2], ['hayir', 3, 4], ['ikikat', 2, 1], ['ev', 3, 3], ['otel', 2, 4]]
        .forEach(([k, n, v]) => add(n, { t: 'act', k, v }));
      [[1, 6], [2, 5], [3, 3], [4, 3], [5, 2], [10, 1]].forEach(([v, n]) => add(n, { t: 'money', v }));
      C.forEach((c, i) => c.id = i);

      let deck = U.shuffle(ctx.rng, C.map(c => c.id));
      const disc = [];
      const P = [0, 1].map(() => ({ hand: [], bank: [], props: COLS.map(() => []), ev: COLS.map(() => null), otel: COLS.map(() => null) }));
      let turn = 0, plays = 0, phase = 'play', pend = null, over = false;
      // UI durumu (yalnızca bu tarayıcıda)
      let selCard = null, ui = null, paySel = new Set(), discSel = new Set();

      const who = p => p === ctx.me ? 'Sen' : oppName(ctx);
      const isAny = id => C[id].t === 'wild' && C[id].cols.length > 2;
      const cardName = id => { const c = C[id]; return c.t === 'prop' ? c.name : c.t === 'money' ? `${c.v}M` : c.t === 'wild' ? (isAny(id) ? 'Joker Tapu' : `${COLS[c.cols[0]].n}/${COLS[c.cols[1]].n} Joker`) : c.t === 'rent' ? (c.cols.length > 2 ? 'Her Renk Kira' : `Kira ${COLS[c.cols[0]].n}/${COLS[c.cols[1]].n}`) : ACT[c.k].n; };
      const complete = (p, col) => { const a = P[p].props[col]; return a.length >= COLS[col].size && a.some(id => !isAny(id)); };
      const sets = p => ALL.filter(col => complete(p, col)).length;
      const colOf = (p, id) => P[p].props.findIndex(a => a.includes(id));
      const stealable = p => P[p].props.flatMap((a, col) => complete(p, col) ? [] : a);
      const payable = p => [...P[p].bank, ...P[p].props.flat().filter(id => !isAny(id))];
      const worth = ids => ids.reduce((s, id) => s + C[id].v, 0);
      const rentOf = (p, col) => {
        const n = Math.min(P[p].props[col].length, COLS[col].size);
        if (!n) return 0;
        return COLS[col].rent[n - 1] + (complete(p, col) ? (P[p].ev[col] !== null ? 3 : 0) + (P[p].otel[col] !== null ? 4 : 0) : 0);
      };
      const canBuild = (p, k, col) => col < 8 && complete(p, col) && (k === 'ev' ? P[p].ev[col] === null : P[p].ev[col] !== null && P[p].otel[col] === null);

      function draw(p, n) {
        for (let k = 0; k < n; k++) {
          if (!deck.length) {
            if (!disc.length) return;
            deck = U.shuffle(ctx.rng, disc.splice(0)); log.add('🔄 Atılan kartlar karılıp deste yapıldı');
          }
          P[p].hand.push(deck.shift());
        }
      }
      function fixBuildings(p) {
        for (const col of ALL) if (!complete(p, col)) {
          if (P[p].otel[col] !== null) { P[p].bank.push(P[p].otel[col]); P[p].otel[col] = null; }
          if (P[p].ev[col] !== null) { P[p].bank.push(P[p].ev[col]); P[p].ev[col] = null; }
        }
      }
      function moveProp(from, to, id) {
        const col = colOf(from, id); if (col < 0) return;
        P[from].props[col].splice(P[from].props[col].indexOf(id), 1);
        P[to].props[col].push(id);
      }
      function checkWin() {
        for (const p of [turn, 1 - turn]) if (sets(p) >= 3) {
          over = true; phase = 'over'; render();
          const s = p === ctx.me ? 1 : 0;
          info.textContent = s ? '🎉 3 tam takım topladın, kazandın!' : '😞 Rakip 3 tam takım topladı';
          endWith(ctx, s, 2200);
          return true;
        }
        return false;
      }
      function startTurn() {
        plays = 0; phase = 'play'; pend = null;
        const n = P[turn].hand.length ? 2 : 5;
        draw(turn, n);
        log.add(`— ${turn === ctx.me ? 'Senin sıran' : oppName(ctx) + ' sırası'} (${n} kart çekildi)`);
      }
      const waitFor = () => phase === 'respond' ? pend.ask : phase === 'pay' ? 1 - pend.actor : turn;
      const hasNo = p => P[p].hand.some(id => C[id].t === 'act' && C[id].k === 'hayir');

      // ---- hamleler (iki tarafta aynı sırayla uygulanır)
      function apply(p, m) {
        if (over || p !== waitFor()) return;
        const me = P[p], o = 1 - p, inHand = id => me.hand.includes(id);
        const use = id => { me.hand.splice(me.hand.indexOf(id), 1); };
        if (phase === 'play') {
          if (m.a === 'end') {
            const disc7 = (m.disc || []).filter(inHand);
            if (me.hand.length - disc7.length > 7) return;
            disc7.forEach(id => { use(id); disc.push(id); });
            if (disc7.length) log.add(`${who(p)} ${disc7.length} kart attı`);
            turn = o; startTurn();
          } else {
            const id = m.c, c = C[id];
            if (plays >= 3 || !inHand(id)) return;
            if (m.a === 'bank') {
              if (c.t === 'prop' || c.t === 'wild') return;
              use(id); me.bank.push(id); plays++; log.add(`${who(p)} bankaya ${c.v}M koydu`); U.beep(500, .05);
            } else if (m.a === 'prop') {
              const col = c.t === 'prop' ? c.col : c.t === 'wild' && c.cols.includes(m.col) ? m.col : -1;
              if (col < 0) return;
              use(id); me.props[col].push(id); plays++; log.add(`${who(p)}: ${c.t === 'prop' ? c.name : 'Joker'} → ${COLS[col].n}`); U.beep(620, .05);
              if (checkWin()) return;
            } else if (m.a === 'act') {
              if (!playAction(p, m)) return;
            } else return;
          }
        } else if (phase === 'respond') {
          if (m.a !== 'no') return;
          if (m.use) {
            const nid = me.hand.find(id => C[id].t === 'act' && C[id].k === 'hayir');
            if (nid === undefined) return;
            use(nid); disc.push(nid); pend.blocked = !pend.blocked;
            log.add(`✋ ${who(p)}: HAYIR!`); U.beep(250, .15, 'square');
          }
          if (m.use && hasNo(o)) pend.ask = o;
          else if (resolve()) return;
        } else if (phase === 'pay') {
          if (m.a !== 'pay') return;
          const avail = payable(p), ids = [...new Set(m.cards || [])];
          if (!ids.every(id => avail.includes(id))) return;
          const sum = worth(ids);
          if (sum < pend.amount && ids.length < avail.length) return;
          const a = pend.actor;
          ids.forEach(id => {
            if (me.bank.includes(id)) { me.bank.splice(me.bank.indexOf(id), 1); P[a].bank.push(id); } else moveProp(p, a, id);
          });
          fixBuildings(p);
          log.add(`${who(p)} ${sum}M ödedi${ids.length ? ' (' + ids.map(cardName).join(', ') + ')' : ''}`);
          U.beep(700, .06);
          phase = 'play'; pend = null;
          if (checkWin()) return;
        }
        render();
        botMaybe();
      }
      function playAction(p, m) {
        const me = P[p], o = 1 - p, id = m.c, c = C[id];
        const consume = () => { me.hand.splice(me.hand.indexOf(id), 1); disc.push(id); plays++; };
        if (c.t === 'rent') {
          const col = m.col;
          if (!c.cols.includes(col) || !me.props[col].length) return false;
          let amount = rentOf(p, col), dbl = m.dbl;
          if (dbl !== undefined) {
            if (!me.hand.includes(dbl) || C[dbl].k !== 'ikikat' || plays + 2 > 3) return false;
            me.hand.splice(me.hand.indexOf(dbl), 1); disc.push(dbl); plays++; amount *= 2;
          }
          consume();
          log.add(`${who(p)}: ${COLS[col].n} kirası ${amount}M${dbl !== undefined ? ' (ikiye katlandı)' : ''}`);
          return target(p, { k: 'rent', amount, desc: `${COLS[col].n} kirası olarak ${amount}M istiyor` });
        }
        if (c.t !== 'act') return false;
        const k = c.k;
        if (k === 'maas') { consume(); draw(p, 2); log.add(`${who(p)}: Maaş Günü, 2 kart çekti`); U.beep(800, .06); return true; }
        if (k === 'ev' || k === 'otel') {
          if (!canBuild(p, k, m.col)) return false;
          consume(); disc.pop(); me[k][m.col] = id;
          log.add(`${who(p)}: ${COLS[m.col].n} takımına ${ACT[k].n}`); return true;
        }
        if (k === 'gasp') {
          if (!complete(o, m.col)) return false;
          consume(); log.add(`${who(p)}: Tapu Gaspı → ${COLS[m.col].n} takımı`);
          return target(p, { k, col: m.col, desc: `${COLS[m.col].n} tam takımını almak istiyor` });
        }
        if (k === 'kapis') {
          if (!stealable(o).includes(m.tc)) return false;
          consume(); log.add(`${who(p)}: Sinsi Kapış → ${cardName(m.tc)}`);
          return target(p, { k, tc: m.tc, desc: `${cardName(m.tc)} mülkünü almak istiyor` });
        }
        if (k === 'takas') {
          if (!stealable(o).includes(m.tc) || !stealable(p).includes(m.mc)) return false;
          consume(); log.add(`${who(p)}: Zorla Takas → ${cardName(m.mc)} ⇄ ${cardName(m.tc)}`);
          return target(p, { k, tc: m.tc, mc: m.mc, desc: `${cardName(m.tc)} ile ${cardName(m.mc)} takası istiyor` });
        }
        if (k === 'tahsil' || k === 'harclik') {
          consume(); const amount = k === 'tahsil' ? 5 : 2;
          log.add(`${who(p)}: ${ACT[k].n} (${amount}M)`);
          return target(p, { k, amount, desc: `${ACT[k].n}: ${amount}M istiyor` });
        }
        return false;
      }
      function target(p, a) {
        pend = { ...a, actor: p, blocked: false, ask: 1 - p };
        U.beep(440, .08);
        if (hasNo(1 - p)) phase = 'respond';
        else resolve();
        return true;
      }
      // Bekleyen aksiyonu uygular; oyun bittiyse true döner.
      function resolve() {
        const a = pend, p = a.actor, o = 1 - p;
        phase = 'play';
        if (a.blocked) { log.add(`❌ ${ACT[a.k] ? ACT[a.k].n : 'Kira'} iptal edildi`); pend = null; return false; }
        if (a.k === 'gasp') {
          [...P[o].props[a.col]].forEach(id => moveProp(o, p, id));
          for (const b of ['ev', 'otel']) if (P[o][b][a.col] !== null) { P[p][b][a.col] = P[o][b][a.col]; P[o][b][a.col] = null; }
          fixBuildings(p);
        } else if (a.k === 'kapis') { moveProp(o, p, a.tc); fixBuildings(o); }
        else if (a.k === 'takas') { moveProp(o, p, a.tc); moveProp(p, o, a.mc); fixBuildings(o); fixBuildings(p); }
        else if (a.amount) {
          if (!payable(o).length) { log.add(`${who(o)} ödeyecek bir şeyi yok`); pend = null; }
          else { phase = 'pay'; paySel.clear(); }
        }
        if (phase === 'play') pend = null;
        return checkWin();
      }

      // ---- bilgisayar
      let botTimer = null;
      function botMaybe() {
        if (ctx.multi || over || botTimer !== null || waitFor() === ctx.me) return;
        botTimer = ctx.timeout(() => { botTimer = null; botStep(); }, 900);
      }
      function botStep() {
        const b = 1 - ctx.me;
        if (over || waitFor() !== b) return;
        const sig = () => [turn, plays, phase, P[b].hand.length, pend && pend.ask].join();
        const s0 = sig();
        apply(b, botMove(b));
        if (over || sig() !== s0 || waitFor() !== b) return;
        // karar geçersiz çıktıysa takılmasın
        if (phase === 'respond') apply(b, { a: 'no', use: false });
        else if (phase === 'pay') apply(b, { a: 'pay', cards: payable(b) });
        else apply(b, { a: 'end', disc: P[b].hand.slice(0, Math.max(0, P[b].hand.length - 7)) });
      }
      function botPayment(p, amount) {
        const bank = [...P[p].bank].sort((x, y) => C[y].v - C[x].v), pick = [];
        let need = amount;
        for (const id of bank) if (C[id].v <= need) { pick.push(id); need -= C[id].v; }
        if (need > 0) { const rest = bank.filter(id => !pick.includes(id)).sort((x, y) => C[x].v - C[y].v); const big = rest.find(id => C[id].v >= need); if (big !== undefined) { pick.push(big); need = 0; } else rest.forEach(id => { pick.push(id); need -= C[id].v; }); }
        if (need > 0) {
          const props = P[p].props.flatMap((a, col) => a.filter(id => !isAny(id)).map(id => [id, (complete(p, col) ? 20 : P[p].props[col].length * 2) + C[id].v]));
          props.sort((x, y) => x[1] - y[1]);
          for (const [id] of props) { if (need <= 0) break; pick.push(id); need -= C[id].v; }
        }
        return pick;
      }
      function botMove(b) {
        const o = 1 - b, me = P[b];
        if (phase === 'respond') {
          const a = pend;
          let imp = a.k === 'gasp' || (a.amount || 0) >= 4;
          if (a.k === 'kapis' || a.k === 'takas') {
            const col = colOf(a.actor === b ? o : b, a.tc);
            imp = imp || C[a.tc].v >= 3 || (col >= 0 && me.props[col].length + (a.actor === b ? 1 : 0) >= COLS[col].size - 1);
          }
          return { a: 'no', use: imp || Math.random() < .25 };
        }
        if (phase === 'pay') return { a: 'pay', cards: botPayment(b, pend.amount) };
        // kendi sırası
        const hand = me.hand, of = (t, k) => hand.filter(id => C[id].t === t && (!k || C[id].k === k));
        const end = () => {
          const extra = hand.length - 7, discs = [];
          if (extra > 0) discs.push(...[...hand].sort((x, y) => (C[x].k === 'hayir' ? 9 : C[x].v) - (C[y].k === 'hayir' ? 9 : C[y].v)).slice(0, extra));
          return { a: 'end', disc: discs };
        };
        if (plays >= 3) return end();
        const need = col => COLS[col].size - me.props[col].length;
        const prio = col => need(col) <= 0 ? 99 : need(col);
        if (of('act', 'maas').length) return ({ a: 'act', c: of('act', 'maas')[0] });
        if (of('prop').length) { const id = of('prop').sort((x, y) => prio(C[x].col) - prio(C[y].col))[0]; return ({ a: 'prop', c: id }); }
        const wild = of('wild').find(id => !isAny(id) || ALL.some(col => me.props[col].length && !complete(b, col)));
        if (wild !== undefined) {
          const cols = C[wild].cols.filter(col => !complete(b, col) && (!isAny(wild) || me.props[col].length));
          const col = (cols.length ? cols : C[wild].cols).sort((x, y) => need(x) - need(y) || COLS[y].v - COLS[x].v)[0];
          return ({ a: 'prop', c: wild, col });
        }
        if (of('act', 'gasp').length) { const cs = ALL.filter(col => complete(o, col)); if (cs.length) return ({ a: 'act', c: of('act', 'gasp')[0], col: cs.sort((x, y) => rentOf(o, y) - rentOf(o, x))[0] }); }
        const st = stealable(o);
        const gain = id => { const col = colOf(o, id); return (need(col) === 1 ? 20 : 0) + me.props[col].length * 3 + C[id].v; };
        if (of('act', 'kapis').length && st.length) return ({ a: 'act', c: of('act', 'kapis')[0], tc: st.sort((x, y) => gain(y) - gain(x))[0] });
        if (of('act', 'takas').length && st.length) {
          const tc = st.sort((x, y) => gain(y) - gain(x))[0], tcol = colOf(o, tc);
          const mine = stealable(b).filter(id => colOf(b, id) !== tcol).sort((x, y) => (me.props[colOf(b, x)].length * 3 + C[x].v) - (me.props[colOf(b, y)].length * 3 + C[y].v));
          if (mine.length && need(tcol) === 1 && me.props[colOf(b, mine[0])].length <= 1) return ({ a: 'act', c: of('act', 'takas')[0], tc, mc: mine[0] });
        }
        const oppPay = worth(payable(o));
        if (oppPay > 0) {
          let best = null;
          for (const id of of('rent')) for (const col of C[id].cols) { const r = rentOf(b, col); if (r && (!best || r > best.r)) best = { id, col, r }; }
          if (best && best.r >= 2) {
            const dbl = of('act', 'ikikat')[0];
            return ({ a: 'act', c: best.id, col: best.col, dbl: dbl !== undefined && plays === 0 && best.r >= 3 ? dbl : undefined });
          }
          const debt = of('act', 'tahsil')[0] ?? of('act', 'harclik')[0];
          if (debt !== undefined) return ({ a: 'act', c: debt });
        }
        for (const k of ['otel', 'ev']) for (const id of of('act', k)) { const col = ALL.find(cl => canBuild(b, k, cl)); if (col !== undefined) return ({ a: 'act', c: id, col }); }
        if (of('money').length) return ({ a: 'bank', c: of('money').sort((x, y) => C[y].v - C[x].v)[0] });
        const spare = hand.filter(id => C[id].t !== 'prop' && C[id].t !== 'wild' && !(C[id].t === 'act' && ['hayir', 'gasp', 'kapis'].includes(C[id].k)));
        if (spare.length && (worth(me.bank) < 6 || hand.length > 7)) return ({ a: 'bank', c: spare.sort((x, y) => C[y].v - C[x].v)[0] });
        return end();
      }

      // ---- arayüz
      const info = h('div', { class: 'q em-q' });
      const oppArea = h('div', { class: 'em-seat' }), mid = h('div', { class: 'em-mid' }), myArea = h('div', { class: 'em-seat' });
      const panel = h('div', { class: 'em-panel' }), handEl = h('div', { class: 'hand em-hand' });
      const log = logBox();
      el.classList.add('em-root');
      el.append(oppArea, mid, myArea, info, panel, handEl, log, h('div', { class: 'hint' }, 'Her tur 2 kart çekersin (elin boşsa 5) ve en fazla 3 kart oynarsın. Mülkler bankaya konmaz; para ve aksiyon kartları bankaya konabilir. Tur sonunda elinde en fazla 7 kart kalabilir. Ödemede para üstü verilmez.'));

      const ecard = (id, opts = {}) => {
        const c = C[id];
        const stripe = c.t === 'prop' ? COLS[c.col].c : c.t === 'wild' || c.t === 'rent' ? (c.cols.length > 2 ? 'linear-gradient(90deg,#e53935,#f2c900,#2e9e4f,#2f4fbf,#e85fb0)' : `linear-gradient(90deg,${COLS[c.cols[0]].c} 50%,${COLS[c.cols[1]].c} 50%)`) : c.t === 'money' ? '#2e7d4f' : '#6a4cff';
        const title = c.t === 'prop' ? c.name : c.t === 'money' ? `💵 ${c.v}M` : c.t === 'wild' ? '🃏 Joker Tapu' : c.t === 'rent' ? '🧾 Kira' : `${ACT[c.k].ic} ${ACT[c.k].n}`;
        const sub = c.t === 'prop' ? COLS[c.col].n + ` (${COLS[c.col].rent.join('/')})` : c.t === 'wild' || c.t === 'rent' ? (c.cols.length > 2 ? 'Her renk' : COLS[c.cols[0]].n + ' / ' + COLS[c.cols[1]].n) : c.t === 'money' ? 'Para' : ACT[c.k].d;
        return h('div', { class: 'ec' + (opts.cls ? ' ' + opts.cls : ''), onclick: opts.onclick },
          h('div', { class: 'ec-top', style: { background: stripe } }), h('div', { class: 'ec-t' }, title), h('div', { class: 'ec-s' }, sub), c.v ? h('div', { class: 'ec-v' }, c.v + 'M') : null);
      };
      function seat(p) {
        const pl = P[p], selPay = phase === 'pay' && waitFor() === ctx.me && p === ctx.me;
        const chip = id => {
          const sel = paySel.has(id), can = selPay && !isAny(id);
          return h('div', { class: 'em-prop' + (sel ? ' sel' : '') + (can ? ' can' : ''), onclick: can ? () => togglePay(id) : null }, cardName(id), isAny(id) ? '' : h('small', {}, ` ${C[id].v}M`));
        };
        const groups = ALL.filter(col => pl.props[col].length).map(col => h('div', { class: 'em-set' + (complete(p, col) ? ' full' : ''), style: `--sc:${COLS[col].c}` },
          h('div', { class: 'em-sh' }, `${COLS[col].n} ${Math.min(pl.props[col].length, COLS[col].size)}/${COLS[col].size}`, h('span', {}, `kira ${rentOf(p, col)}M`)),
          ...pl.props[col].map(chip),
          pl.ev[col] !== null ? h('div', { class: 'em-prop bld' }, '🏠 Ev +3') : null, pl.otel[col] !== null ? h('div', { class: 'em-prop bld' }, '🏨 Otel +4') : null));
        const bank = h('div', { class: 'em-bank' }, h('b', {}, `🏦 ${worth(pl.bank)}M`),
          ...(selPay ? pl.bank.map(id => h('span', { class: 'em-coin can' + (paySel.has(id) ? ' sel' : ''), onclick: () => togglePay(id) }, C[id].v + 'M')) : [h('span', { class: 'muted' }, `${pl.bank.length} kart`)]));
        return [h('div', { class: 'seat-name' }, `${p === ctx.me ? 'Sen' : oppName(ctx)} · ${sets(p)}/3 tam takım` + (p !== ctx.me ? ` · elinde ${pl.hand.length} kart` : ''), bank),
          h('div', { class: 'em-sets' }, groups.length ? groups : h('span', { class: 'muted' }, 'Henüz mülk yok'))];
      }
      function togglePay(id) { paySel.has(id) ? paySel.delete(id) : paySel.add(id); render(); }
      function act(m) { selCard = null; ui = null; if (ctx.multi) ctx.send(m); apply(ctx.me, m); }
      const B = (label, fn, cls = '') => h('button', { class: 'btn small ' + cls, onclick: fn }, label);

      function buildPanel() {
        panel.innerHTML = '';
        const me = ctx.me, o = 1 - me, mine = waitFor() === me && !over;
        if (!mine) return;
        if (phase === 'respond') {
          panel.append(h('div', {}, `${who(pend.actor)} ${pend.desc}${pend.blocked ? ' — ama sen HAYIR! dedin, o da karşılık verdi' : ''}.`),
            h('div', { class: 'row-btns' }, B(pend.actor === me ? '✋ Hayır!’a Hayır!' : '✋ Hayır! Kartını Kullan', () => act({ a: 'no', use: true }), 'bad'), B('Kabul Et', () => act({ a: 'no', use: false }), 'ghost')));
          return;
        }
        if (phase === 'pay') {
          const avail = payable(me), sum = worth([...paySel]), tot = worth(avail);
          const ok = sum >= pend.amount || paySel.size === avail.length;
          panel.append(h('div', {}, `💸 ${pend.amount}M ödemen gerekiyor (${tot < pend.amount ? 'yeterli varlığın yok, hepsini ver' : 'para üstü verilmez'}). Bankandan para ya da mülklerinden seç: `, h('b', {}, `${sum}M seçili`)),
            h('div', { class: 'row-btns' }, h('button', { class: 'btn small', disabled: !ok, onclick: () => act({ a: 'pay', cards: [...paySel] }) }, '💸 Öde'),
              B('Otomatik Seç', () => { paySel = new Set(botPayment(me, pend.amount)); render(); }, 'ghost')));
          return;
        }
        // kendi turum
        if (ui && ui.discard) {
          const need = P[me].hand.length - 7;
          panel.append(h('div', {}, `Elinde en fazla 7 kart kalabilir: ${need} kart seçip at (${discSel.size}/${need}).`),
            h('div', { class: 'row-btns' }, h('button', { class: 'btn small bad', disabled: discSel.size !== need, onclick: () => { const d = [...discSel]; discSel.clear(); act({ a: 'end', disc: d }); } }, '🗑 At ve Turu Bitir'), B('Vazgeç', () => { ui = null; discSel.clear(); render(); }, 'ghost')));
          return;
        }
        const endBtn = B(plays >= 3 ? '✅ Turu Bitir' : `Turu Bitir (${3 - plays} hamle hakkın kaldı)`, () => {
          if (P[me].hand.length > 7) { ui = { discard: true }; selCard = null; discSel.clear(); render(); } else act({ a: 'end' });
        }, plays >= 3 ? 'alt' : 'ghost');
        if (selCard === null || plays >= 3) {
          panel.append(h('div', {}, plays >= 3 ? '3 hamleni yaptın.' : 'Elinden bir kart seç.'), h('div', { class: 'row-btns' }, endBtn));
          return;
        }
        const id = selCard, c = C[id], row = h('div', { class: 'row-btns' });
        panel.append(h('div', {}, h('b', {}, cardName(id)), ' — ne yapmak istiyorsun?'), row);
        if (c.t === 'prop') row.append(B(`🏘️ Mülklerine koy`, () => act({ a: 'prop', c: id })));
        if (c.t === 'wild') {
          const cols = isAny(id) ? ALL.filter(col => P[me].props[col].length) : c.cols;
          if (!cols.length) row.append(h('span', { class: 'muted' }, 'Joker Tapu’yu koymak için önce bir mülkün olmalı.'));
          cols.forEach(col => row.append(h('button', { class: 'btn small', style: { background: COLS[col].c }, onclick: () => act({ a: 'prop', c: id, col }) }, `${COLS[col].n} olarak koy`)));
        }
        if (c.t !== 'prop' && c.t !== 'wild') row.append(B(`🏦 Bankaya koy (${c.v}M)`, () => act({ a: 'bank', c: id }), 'ghost'));
        if (c.t === 'rent') {
          const dbl = P[me].hand.find(x => C[x].t === 'act' && C[x].k === 'ikikat');
          c.cols.filter(col => P[me].props[col].length).forEach(col => {
            row.append(h('button', { class: 'btn small', style: { background: COLS[col].c }, onclick: () => act({ a: 'act', c: id, col }) }, `${COLS[col].n} kirası ${rentOf(me, col)}M`));
            if (dbl !== undefined && plays + 2 <= 3) row.append(h('button', { class: 'btn small bad', onclick: () => act({ a: 'act', c: id, col, dbl }) }, `✖️2 ${COLS[col].n}: ${rentOf(me, col) * 2}M`));
          });
        }
        if (c.t === 'act') {
          const k = c.k;
          if (k === 'maas' || k === 'tahsil' || k === 'harclik') row.append(B(`▶ ${ACT[k].n} oyna`, () => act({ a: 'act', c: id })));
          if (k === 'gasp') ALL.filter(col => complete(o, col)).forEach(col => row.append(h('button', { class: 'btn small', style: { background: COLS[col].c }, onclick: () => act({ a: 'act', c: id, col }) }, `🏴‍☠️ ${COLS[col].n} takımını al`)));
          if (k === 'kapis') stealable(o).forEach(tc => row.append(B(`🦊 ${cardName(tc)}`, () => act({ a: 'act', c: id, tc }))));
          if (k === 'takas') {
            if (!ui || ui.tc === undefined) stealable(o).length && stealable(me).length && stealable(o).forEach(tc => row.append(B(`Al: ${cardName(tc)}`, () => { ui = { tc }; render(); })));
            else { row.append(h('span', { class: 'muted' }, `${cardName(ui.tc)} karşılığında ver:`)); stealable(me).forEach(mc => row.append(B(`Ver: ${cardName(mc)}`, () => act({ a: 'act', c: id, tc: ui.tc, mc })))); }
          }
          if (k === 'ev' || k === 'otel') ALL.filter(col => canBuild(me, k, col)).forEach(col => row.append(h('button', { class: 'btn small', style: { background: COLS[col].c }, onclick: () => act({ a: 'act', c: id, col }) }, `${ACT[k].ic} ${COLS[col].n}`)));
        }
        row.append(B('Vazgeç', () => { selCard = null; ui = null; render(); }, 'ghost'));
        panel.append(h('div', { class: 'row-btns' }, endBtn));
      }
      function render() {
        oppArea.replaceChildren(...seat(1 - ctx.me));
        myArea.replaceChildren(...seat(ctx.me));
        mid.replaceChildren(h('div', { class: 'deck' }, h('div', { class: 'pc back' }), h('small', {}, `Deste: ${deck.length}`)),
          h('div', { class: 'deck' }, disc.length ? ecard(disc[disc.length - 1]) : h('div', { class: 'pc empty' }, 'boş'), h('small', {}, 'Atılan')));
        const w = waitFor(), mine = w === ctx.me && !over;
        const canPlay = mine && phase === 'play' && plays < 3 && !(ui && ui.discard);
        handEl.replaceChildren(...P[ctx.me].hand.map(id => {
          const disMode = ui && ui.discard && mine;
          return ecard(id, {
            cls: (disMode ? (discSel.has(id) ? 'picked play' : 'play') : canPlay ? (selCard === id ? 'picked play' : 'play') : 'dim'),
            onclick: () => {
              if (disMode) { discSel.has(id) ? discSel.delete(id) : discSel.add(id); return render(); }
              if (!canPlay) return;
              selCard = selCard === id ? null : id; ui = null; render();
            },
          });
        }));
        buildPanel();
        if (!over) info.textContent = !mine ? (phase === 'respond' ? `${oppName(ctx)} karar veriyor (Hayır! kartı var)...` : phase === 'pay' ? `${oppName(ctx)} ödeme yapıyor...` : `${oppName(ctx)} oynuyor...`)
          : phase === 'respond' ? '✋ Karar ver!' : phase === 'pay' ? '💸 Ödeme yap' : `Sıra sende — ${plays}/3 hamle`;
        ctx.hud({ 'Takımların': `${sets(ctx.me)}/3`, [oppName(ctx)]: `${sets(1 - ctx.me)}/3`, 'Hamle': turn === ctx.me ? `${plays}/3` : '—' });
      }
      ctx.onMove(d => apply(1 - ctx.me, d));
      for (let k = 0; k < 5; k++) { P[0].hand.push(deck.shift()); P[1].hand.push(deck.shift()); }
      startTurn();
      render();
      botMaybe();
    },
  });
})();
