/* ===================== BİLGİ OYUNLARI ===================== */
(() => {
  const { h } = U;

  // Çoktan seçmeli tur motoru (Bilgi Yarışması ve Başkentler kullanır)
  function mcRounds(el, ctx, questions, perQ = 10) {
    let i = 0, score = 0, correct = 0, locked = true, tStart = 0, cur = null;
    const info = h('div', { class: 'hint' }), qEl = h('div', { class: 'q' });
    const fill = h('i'), bar = h('div', { class: 'bar' }, fill), opts = h('div', { class: 'opts' });
    el.append(info, qEl, bar, opts, h('div', { class: 'hint' }, 'İpucu: 1-4 tuşlarıyla da cevap verebilirsin. Hızlı cevap = bonus puan!'));

    function next() {
      if (i >= questions.length) return ctx.finish(score, `${score} puan (${correct}/${questions.length} doğru)`);
      cur = questions[i]; locked = false;
      info.textContent = `Soru ${i + 1} / ${questions.length}`;
      qEl.textContent = cur.q;
      opts.innerHTML = '';
      cur.opts.forEach((o, k) => opts.append(h('button', { class: 'opt', onclick: () => answer(k) }, `${k + 1}. ${o}`)));
      tStart = Date.now();
    }
    function answer(k) {
      if (locked) return;
      locked = true;
      const left = Math.max(0, perQ - (Date.now() - tStart) / 1000);
      const btns = [...opts.children];
      const okIdx = cur.opts.indexOf(cur.a);
      btns[okIdx].classList.add('ok');
      if (k === okIdx) { correct++; score += 100 + Math.round(left * 10); U.beep(880); }
      else { if (k != null) btns[k].classList.add('no'); U.beep(200, .2, 'square'); }
      i++;
      ctx.timeout(next, 1000);
    }
    ctx.interval(() => {
      const left = locked ? 0 : Math.max(0, perQ - (Date.now() - tStart) / 1000);
      fill.style.width = (left / perQ * 100) + '%';
      ctx.hud({ 'Puan': score, 'Doğru': `${correct}/${questions.length}` });
      if (!locked && left <= 0) answer(null);
    }, 100);
    ctx.key(e => { const n = +e.key; if (n >= 1 && n <= 4) answer(n - 1); });
    next();
  }

  // [soru, doğru, yanlış1, yanlış2, yanlış3]
  const QUIZ = [
    ['Türkiye\'nin başkenti neresidir?', 'Ankara', 'İstanbul', 'İzmir', 'Bursa'],
    ['Dünyanın en büyük okyanusu hangisidir?', 'Büyük Okyanus (Pasifik)', 'Atlas Okyanusu', 'Hint Okyanusu', 'Arktik Okyanusu'],
    ['Suyun kimyasal formülü nedir?', 'H₂O', 'CO₂', 'O₂', 'NaCl'],
    ['Güneş Sistemi\'ndeki en büyük gezegen hangisidir?', 'Jüpiter', 'Satürn', 'Dünya', 'Neptün'],
    ['Mona Lisa tablosunu kim yapmıştır?', 'Leonardo da Vinci', 'Michelangelo', 'Rafael', 'Van Gogh'],
    ['İstanbul hangi yıl fethedilmiştir?', '1453', '1071', '1299', '1517'],
    ['Cumhuriyet hangi tarihte ilan edilmiştir?', '29 Ekim 1923', '23 Nisan 1920', '19 Mayıs 1919', '30 Ağustos 1922'],
    ['TBMM hangi tarihte açılmıştır?', '23 Nisan 1920', '29 Ekim 1923', '19 Mayıs 1919', '9 Eylül 1922'],
    ['Karada yaşayan en hızlı hayvan hangisidir?', 'Çita', 'Aslan', 'At', 'Ceylan'],
    ['"Kızıl Gezegen" olarak bilinen gezegen hangisidir?', 'Mars', 'Venüs', 'Merkür', 'Jüpiter'],
    ['İnsan vücudunun en büyük organı hangisidir?', 'Deri', 'Karaciğer', 'Akciğer', 'Beyin'],
    ['Dünyanın en yüksek dağı hangisidir?', 'Everest', 'K2', 'Ağrı Dağı', 'Kilimanjaro'],
    ['Türkiye\'nin en yüksek dağı hangisidir?', 'Ağrı Dağı', 'Erciyes', 'Uludağ', 'Kaçkar Dağı'],
    ['Türkiye\'nin en büyük gölü hangisidir?', 'Van Gölü', 'Tuz Gölü', 'Beyşehir Gölü', 'Eğirdir Gölü'],
    ['Dünyada kaç kıta vardır?', '7', '5', '6', '8'],
    ['Pi sayısının yaklaşık değeri nedir?', '3,14', '2,71', '1,61', '3,41'],
    ['Işığın boşluktaki hızı yaklaşık kaçtır?', '300.000 km/s', '150.000 km/s', '30.000 km/s', '1.000.000 km/s'],
    ['"Romeo ve Juliet" kimin eseridir?', 'William Shakespeare', 'Charles Dickens', 'Lev Tolstoy', 'Goethe'],
    ['"Suç ve Ceza" romanının yazarı kimdir?', 'Dostoyevski', 'Tolstoy', 'Çehov', 'Gogol'],
    ['İstiklal Marşı\'nın şairi kimdir?', 'Mehmet Akif Ersoy', 'Namık Kemal', 'Tevfik Fikret', 'Ziya Gökalp'],
    ['Yaz Olimpiyatları kaç yılda bir düzenlenir?', '4', '2', '3', '5'],
    ['Bir futbol takımı sahada kaç oyuncuyla oynar?', '11', '10', '9', '12'],
    ['Bir basketbol takımı sahada kaç oyuncuyla oynar?', '5', '6', '7', '4'],
    ['Altın elementinin simgesi nedir?', 'Au', 'Ag', 'Al', 'Fe'],
    ['Demir elementinin simgesi nedir?', 'Fe', 'De', 'Ir', 'Pb'],
    ['En küçük asal sayı kaçtır?', '2', '1', '3', '0'],
    ['Bir üçgenin iç açıları toplamı kaç derecedir?', '180', '360', '90', '270'],
    ['Japonya\'nın başkenti neresidir?', 'Tokyo', 'Kyoto', 'Osaka', 'Seul'],
    ['Bitkilerin güneş ışığıyla besin üretmesine ne denir?', 'Fotosentez', 'Solunum', 'Terleme', 'Sindirim'],
    ['Penisilini kim keşfetmiştir?', 'Alexander Fleming', 'Louis Pasteur', 'Marie Curie', 'Isaac Newton'],
    ['Güneş Sistemi\'nde kaç gezegen vardır?', '8', '9', '7', '10'],
    ['Hangisi bir memelidir?', 'Yunus', 'Köpekbalığı', 'Ahtapot', 'Penguen'],
    ['Bir saatte kaç saniye vardır?', '3600', '600', '1000', '6000'],
    ['Satranç tahtasında kaç kare vardır?', '64', '32', '81', '100'],
    ['Türkiye\'de kaç il vardır?', '81', '80', '79', '82'],
    ['Eyfel Kulesi hangi şehirdedir?', 'Paris', 'Londra', 'Roma', 'Berlin'],
    ['Kolezyum hangi şehirdedir?', 'Roma', 'Atina', 'Madrid', 'Venedik'],
    ['"Kaşağı" hikâyesinin yazarı kimdir?', 'Ömer Seyfettin', 'Sait Faik Abasıyanık', 'Sabahattin Ali', 'Orhan Kemal'],
    ['"Kuyucaklı Yusuf" romanının yazarı kimdir?', 'Sabahattin Ali', 'Yaşar Kemal', 'Reşat Nuri Güntekin', 'Halide Edib Adıvar'],
    ['Nobel Edebiyat Ödülü\'nü kazanan Türk yazar kimdir?', 'Orhan Pamuk', 'Yaşar Kemal', 'Nazım Hikmet', 'Elif Şafak'],
    ['Su, deniz seviyesinde kaç derecede kaynar?', '100 °C', '90 °C', '80 °C', '120 °C'],
    ['Halkaları en belirgin olan gezegen hangisidir?', 'Satürn', 'Mars', 'Venüs', 'Merkür'],
    ['Dünyanın en büyük sıcak çölü hangisidir?', 'Sahra', 'Gobi', 'Kalahari', 'Atacama'],
    ['İnsan kalbi kaç odacıktan oluşur?', '4', '2', '3', '6'],
    ['Malazgirt Savaşı hangi yıl yapılmıştır?', '1071', '1176', '1453', '1299'],
    ['Çanakkale Savaşları hangi yıl başlamıştır?', '1915', '1919', '1912', '1923'],
    ['1 bayt kaç bittir?', '8', '4', '16', '10'],
    ['Atatürk\'ün manevi kızı olan ilk Türk kadın pilot kimdir?', 'Sabiha Gökçen', 'Afet İnan', 'Halide Edib', 'Ülkü Adatepe'],
    ['Dünya\'nın tek doğal uydusu hangisidir?', 'Ay', 'Phobos', 'Europa', 'Titan'],
    ['Gökkuşağında kaç renk vardır?', '7', '5', '6', '8'],
    ['Hangisi bir ana renk değildir (boya)?', 'Yeşil', 'Kırmızı', 'Sarı', 'Mavi'],
    ['Vücuttaki kanı pompalayan organ hangisidir?', 'Kalp', 'Akciğer', 'Böbrek', 'Mide'],
    ['Bir yüzyıl kaç yıldır?', '100', '10', '1000', '50'],
    ['Van Gogh hangi ülkedendir?', 'Hollanda', 'Fransa', 'İspanya', 'Belçika'],
    ['Osmanlı Devleti\'nin kurucusu kimdir?', 'Osman Bey', 'Orhan Bey', 'Ertuğrul Gazi', 'I. Murad'],
    ['Hangisi bir yazılım/programlama dili değildir?', 'HTTP', 'Python', 'JavaScript', 'Java'],
    ['Ses hangi ortamda yayılamaz?', 'Boşluk', 'Su', 'Hava', 'Demir'],
    ['Arıların ürettiği besin nedir?', 'Bal', 'Süt', 'Pekmez', 'Reçel'],
    ['Bir hafta kaç saattir?', '168', '144', '120', '196'],
    ['Karadeniz\'i Marmara\'ya bağlayan boğaz hangisidir?', 'İstanbul Boğazı', 'Çanakkale Boğazı', 'Cebelitarık Boğazı', 'Hürmüz Boğazı'],
  ];

  reg({
    id: 'quiz', name: 'Bilgi Yarışması', icon: '🧠', cat: 'Bilgi', better: 'high',
    desc: 'Genel kültür soruları. 10 soru, her biri 10 saniye. Hızlı olan bonus alır!',
    start(el, ctx) {
      const qs = U.shuffle(ctx.rng, QUIZ).slice(0, 10).map(([q, a, ...w]) => ({ q, a, opts: U.shuffle(ctx.rng, [a, ...w]) }));
      mcRounds(el, ctx, qs, 10);
    },
  });

  const CAPS = [
    ['Fransa', 'Paris'], ['Almanya', 'Berlin'], ['İtalya', 'Roma'], ['İspanya', 'Madrid'], ['Portekiz', 'Lizbon'],
    ['Birleşik Krallık', 'Londra'], ['Rusya', 'Moskova'], ['Japonya', 'Tokyo'], ['Çin', 'Pekin'], ['Hindistan', 'Yeni Delhi'],
    ['Mısır', 'Kahire'], ['Kanada', 'Ottava'], ['Avustralya', 'Kanberra'], ['Brezilya', 'Brasilia'], ['Arjantin', 'Buenos Aires'],
    ['Meksika', 'Meksiko'], ['ABD', 'Washington'], ['Yunanistan', 'Atina'], ['Bulgaristan', 'Sofya'], ['Azerbaycan', 'Bakü'],
    ['Gürcistan', 'Tiflis'], ['İran', 'Tahran'], ['Irak', 'Bağdat'], ['Suriye', 'Şam'], ['Ukrayna', 'Kiev'],
    ['Polonya', 'Varşova'], ['Macaristan', 'Budapeşte'], ['Avusturya', 'Viyana'], ['İsviçre', 'Bern'], ['Hollanda', 'Amsterdam'],
    ['Belçika', 'Brüksel'], ['İsveç', 'Stockholm'], ['Norveç', 'Oslo'], ['Finlandiya', 'Helsinki'], ['Danimarka', 'Kopenhag'],
    ['Kazakistan', 'Astana'], ['Özbekistan', 'Taşkent'], ['Güney Kore', 'Seul'], ['Suudi Arabistan', 'Riyad'], ['Fas', 'Rabat'],
    ['Nijerya', 'Abuja'], ['Kenya', 'Nairobi'], ['Peru', 'Lima'], ['Şili', 'Santiago'], ['Kolombiya', 'Bogota'],
    ['Pakistan', 'İslamabad'], ['Tayland', 'Bangkok'], ['Vietnam', 'Hanoi'], ['Çekya', 'Prag'], ['Romanya', 'Bükreş'],
    ['Sırbistan', 'Belgrad'], ['İrlanda', 'Dublin'], ['Küba', 'Havana'], ['Türkmenistan', 'Aşkabat'], ['Kırgızistan', 'Bişkek'],
  ];

  reg({
    id: 'capitals', name: 'Başkentler', icon: '🌍', cat: 'Bilgi', better: 'high',
    desc: 'Ülkenin başkentini bul. 10 soru, 8 saniye. Coğrafyan ne kadar iyi?',
    start(el, ctx) {
      const all = CAPS.map(c => c[1]);
      const qs = U.shuffle(ctx.rng, CAPS).slice(0, 10).map(([c, a]) => {
        const wrong = U.shuffle(ctx.rng, all.filter(x => x !== a)).slice(0, 3);
        return { q: `${c} ülkesinin başkenti neresidir?`, a, opts: U.shuffle(ctx.rng, [a, ...wrong]) };
      });
      mcRounds(el, ctx, qs, 8);
    },
  });

  // Süreli "iki seçenek" motoru: gen() => {html, ans: 0|1}, etiketler
  function binaryRush(el, ctx, sec, gen, labels) {
    let score = 0, cur;
    const box = h('div', { class: 'bigtxt', style: { padding: '24px 30px', borderRadius: '16px', minWidth: '300px' } });
    const b0 = h('button', { class: 'btn big', onclick: () => ans(0) }, labels[0]);
    const b1 = h('button', { class: 'btn big alt', onclick: () => ans(1) }, labels[1]);
    el.append(box, h('div', { class: 'row-btns' }, b0, b1), h('div', { class: 'hint' }, 'Klavye: ← / → ok tuşları. Doğru +1, yanlış −1.'));
    const next = () => { cur = gen(); box.innerHTML = cur.html; };
    function ans(k) {
      const ok = k === cur.ans; score += ok ? 1 : -1;
      U.flash(box, ok); U.beep(ok ? 760 : 200, .08, ok ? 'sine' : 'square'); next();
    }
    ctx.key(e => { if (e.key === 'ArrowLeft') { e.preventDefault(); ans(0); } if (e.key === 'ArrowRight') { e.preventDefault(); ans(1); } });
    ctx.timer(sec, () => ctx.finish(score, `${score} puan`), () => ({ 'Puan': score }));
    next();
  }

  reg({
    id: 'mathtf', name: 'Doğru mu Yanlış mı?', icon: '✅', cat: 'Bilgi', better: 'high',
    desc: 'İşlem doğru mu yanlış mı? 30 saniyede olabildiğince çok bil.',
    start(el, ctx) {
      const r = ctx.rng;
      binaryRush(el, ctx, 30, () => {
        const op = U.pick(r, ['+', '−', '×']);
        let a = U.ri(r, 2, op === '×' ? 12 : 60), b = U.ri(r, 2, op === '×' ? 12 : 40);
        if (op === '−' && b > a) [a, b] = [b, a];
        const real = op === '+' ? a + b : op === '−' ? a - b : a * b;
        const truth = r() < 0.5;
        const shown = truth ? real : real + U.pick(r, [-10, -2, -1, 1, 2, 10]);
        return { html: `${a} ${op} ${b} = ${shown}`, ans: truth ? 0 : 1 };
      }, ['✔ Doğru', '✖ Yanlış']);
    },
  });

  reg({
    id: 'compare', name: 'Hangisi Büyük?', icon: '⚖️', cat: 'Bilgi', better: 'high',
    desc: 'İki işlemden sonucu büyük olanı seç. 30 saniye, hızlı düşün!',
    start(el, ctx) {
      const r = ctx.rng;
      const ex = () => {
        const op = U.pick(r, ['+', '×', '−']);
        const a = U.ri(r, 2, op === '×' ? 12 : 50), b = U.ri(r, 2, op === '×' ? 12 : 30);
        return op === '+' ? [`${a} + ${b}`, a + b] : op === '×' ? [`${a} × ${b}`, a * b] : [`${a + b} − ${b}`, a];
      };
      binaryRush(el, ctx, 30, () => {
        let L, R;
        do { L = ex(); R = ex(); } while (L[1] === R[1]);
        return { html: `<span style="color:#b9a8ff">${L[0]}</span>&nbsp;&nbsp;<small style="color:#9aa0c8">vs</small>&nbsp;&nbsp;<span style="color:#7fffe6">${R[0]}</span>`, ans: L[1] > R[1] ? 0 : 1 };
      }, ['⬅ Sol', 'Sağ ➡']);
    },
  });

  reg({
    id: 'math', name: 'Matematik Hızı', icon: '➗', cat: 'Bilgi', better: 'high',
    desc: '45 saniyede kaç işlem çözebilirsin? Doğru cevabı yazınca otomatik geçer.',
    start(el, ctx) {
      const r = ctx.rng; let score = 0, ans = 0;
      const q = h('div', { class: 'bigtxt' });
      const inp = h('input', { class: 'gin', inputmode: 'numeric', autocomplete: 'off' });
      const skip = h('button', { class: 'btn ghost', onclick: () => { U.flash(q, false); next(); inp.focus(); } }, 'Geç ⏭');
      el.append(q, inp, skip);
      function next() {
        const lvl = Math.min(3, Math.floor(score / 5));
        const op = U.pick(r, ['+', '−', '×', lvl > 1 ? '÷' : '+']);
        let a, b;
        if (op === '×') { a = U.ri(r, 2, 6 + lvl * 2); b = U.ri(r, 2, 9 + lvl); ans = a * b; }
        else if (op === '÷') { b = U.ri(r, 2, 9); ans = U.ri(r, 2, 10); a = b * ans; }
        else { a = U.ri(r, 5, 20 + lvl * 30); b = U.ri(r, 2, 15 + lvl * 25); if (op === '−' && b > a) [a, b] = [b, a]; ans = op === '+' ? a + b : a - b; }
        q.textContent = `${a} ${op} ${b} = ?`; inp.value = '';
      }
      ctx.on(inp, 'input', () => {
        if (inp.value.trim() === String(ans)) { score++; U.flash(q, true); U.beep(800, .07); next(); }
      });
      ctx.timer(45, () => ctx.finish(score, `${score} işlem`), () => ({ 'Çözülen': score }));
      next(); setTimeout(() => inp.focus(), 50);
    },
  });
  // Diğer bilgi dosyaları da kullansın
  U.mcRounds = mcRounds; U.binaryRush = binaryRush;
})();
