/* ===================== ANA UYGULAMA ===================== */
(() => {
  const { h } = U;
  const $ = id => document.getElementById(id);
  const CATS = ['Tümü', 'Bilgi', 'Hız', 'Hafıza', 'Bulmaca', 'Arcade', 'Düello', 'Kart', 'Spor'];
  const game = id => Games.find(g => g.id === id);

  const S = {
    name: localStorage.getItem('oa_name') || 'Oyuncu' + Math.floor(100 + Math.random() * 900),
    online: false, myId: null, room: null, players: [], filter: 'Tümü',
    current: null, waiting: null, lastRandom: null, query: '', synced: false,
  };
  const LB = { top: {} };  // oyun_id -> [{name, text}] genel sıralama önbelleği
  const same = n => String(n).toLocaleLowerCase('tr') === S.name.toLocaleLowerCase('tr');
  const opponent = () => S.players.find(p => p.id !== S.myId);
  const canDuel = () => S.online && S.room && S.players.length === 2;

  /* ---------------- Ağ */
  const Net = {
    ws: null, retry: 0,
    connect() {
      if (location.protocol === 'file:') { setOnline(false); return; }
      const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
      ws.onopen = () => { this.retry = 0; S.synced = false; setOnline(true); this.send({ t: 'hello', name: S.name }); };
      ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } (H[m.t] || (() => {}))(m); };
      ws.onclose = () => {
        const was = S.online; setOnline(false);
        if (S.room) { S.room = null; S.players = []; sys('Bağlantı koptu. Yeniden bağlanılıyor...'); renderAll(); }
        if (S.current && S.current.mp) abortGame('Bağlantı koptu.');
        if (was || this.retry < 30) setTimeout(() => this.connect(), Math.min(8000, 800 * ++this.retry));
      };
    },
    send(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); },
  };
  function setOnline(v) { S.online = v; $('conn').classList.toggle('on', v); $('conn').title = v ? 'Sunucuya bağlı' : 'Sunucuya bağlı değil'; renderRoom(); }

  // Sunucudan gelen mesajlar
  const H = {
    hello(m) {
      S.myId = m.id;
      const code = new URLSearchParams(location.search).get('oda');
      if (code && !S.room) Net.send({ t: 'join', code });
      if (!S.synced) {
        // Tarayıcıdaki rekorları sunucuya bildir (sunucu yeniden başlasa da tablo dolu kalsın)
        S.synced = true;
        const items = Games.filter(g => !g.duel).map(g => { const b = best(g.id); return b && { game: g.id, score: b.score, text: b.text, better: g.better }; }).filter(Boolean);
        if (items.length) Net.send({ t: 'sync', items });
      }
      if (!$('records').hidden) Net.send({ t: 'tops' });
    },
    room(m) {
      const was = S.room, hadOpp = S.players.length === 2;
      S.room = m.code; S.players = m.players; S.myId = m.you;
      if (!was) {
        sys(m.players.length === 1 ? `Oda ${m.code} hazır. Kodu ya da linki arkadaşına gönder!` : `${m.code} odasına katıldın.`);
        history.replaceState(null, '', '?oda=' + m.code);
      }
      if (!hadOpp && S.players.length === 2) toast(`⚔️ ${opponent().name} ile aynı odadasın!`);
      renderAll();
    },
    left() { S.room = null; S.players = []; history.replaceState(null, '', location.pathname); renderAll(); },
    error(m) { toast('⚠️ ' + m.text); if (/oda yok|dolu/i.test(m.text)) history.replaceState(null, '', location.pathname); },
    sys(m) { sys(m.text); },
    chat(m) { addMsg(m); },
    invite(m) { showInvite(m); },
    invited(m) {
      S.waiting = m.game; const g = game(m.game);
      addInv(`⏳ ${g.icon} ${g.name} daveti gönderildi. Cevap bekleniyor...`, [['Geri çek', 'ghost', () => Net.send({ t: 'cancel' })]]);
    },
    invite_closed(m) { S.waiting = null; closeModal(); sys(m.text); clearInvButtons(); },
    start(m) {
      S.waiting = null; closeModal(); clearInvButtons();
      runGame(m.game, { seed: m.seed, me: m.order.indexOf(S.myId), order: m.order });
    },
    move(m) {
      const c = S.current; if (!c || !c.mp) return;
      if (c.ctx && c.started) c.ctx._move(m.data); else c.queue.push(m.data);
    },
    oppdone(m) { const o = opponent(); toast(`🏁 ${o ? o.name : 'Rakip'} bitirdi: ${m.text}`); },
    end(m) { showMultiResult(m); },
    abort(m) { abortGame(m.text); },
    scored(m) {
      LB.top[m.game] = m.top;
      const cur = S.current;
      if (cur && cur.g.id === m.game && cur.rankEl) {
        cur.rankEl.textContent = m.rank ? `🌍 Genel sıralamada ${m.rank}. sıradasın!` : '🌍 İlk 10\'a girmek için biraz daha!';
        if (m.rank === 1) cur.rankEl.textContent = '👑 Genel sıralamada 1. sıradasın!';
      }
      refreshLb(m.game);
    },
    top(m) { LB.top[m.game] = m.top; refreshLb(m.game); },
    tops(m) { Object.assign(LB.top, m.all); if (!$('records').hidden) renderRecords(); },
  };

  /* ---------------- Genel sıralama */
  function renderLb(el, top) {
    el.innerHTML = '';
    el.append(h('div', { class: 'lb-title' }, '🌍 Genel Sıralama'));
    if (!S.online) return el.append(h('div', { class: 'muted' }, 'Sıralamayı görmek için sunucuya bağlı olmalısın.'));
    if (!top) return el.append(h('div', { class: 'muted' }, 'Yükleniyor...'));
    if (!top.length) return el.append(h('div', { class: 'muted' }, 'Henüz kimse skor yapmadı. İlk sen ol! 🚀'));
    el.append(h('ol', { class: 'lb' }, top.map((e, i) => h('li', { class: same(e.name) ? 'me' : '' },
      h('span', { class: 'rk' }, ['🥇', '🥈', '🥉'][i] || i + 1), h('span', { class: 'who' }, e.name), h('b', {}, e.text)))));
  }
  function refreshLb(id) { document.querySelectorAll('[data-lb]').forEach(el => { if (el.dataset.lb === id) renderLb(el, LB.top[id]); }); }
  function lbBox(id) {
    const el = h('div', { class: 'lb-box', 'data-lb': id }); renderLb(el, LB.top[id]);
    Net.send({ t: 'top', game: id });
    return el;
  }

  /* ---------------- Rekorlar sayfası */
  function showRecords() {
    stopCurrent(); closeDrawer();
    lobby.hidden = true; stage.hidden = true; $('records').hidden = false; window.scrollTo({ top: 0 });
    renderRecords(); Net.send({ t: 'tops' });
  }
  function renderRecords() {
    const list = $('recList'); list.innerHTML = '';
    const solo = Games.filter(g => !g.duel), mine = solo.filter(g => best(g.id)).length;
    $('recInfo').textContent = `${mine}/${solo.length} oyunda rekorun var.` +
      (S.online ? ' Bir oyuna tıklayınca ilk 10 açılır.' : ' Genel sıralama için sunucuya bağlı olmalısın.');
    list.append(h('div', { class: 'rec-prog' }, h('i', { style: { width: (mine / solo.length * 100) + '%' } })));
    solo.forEach((g, i) => {
      const b = best(g.id), first = (LB.top[g.id] || [])[0];
      list.append(h('div', { class: 'rec-row' + (first && same(first.name) ? ' lead' : ''), style: { '--i': i }, onclick: () => showTopModal(g) },
        h('span', { class: 'ic' }, g.icon),
        h('div', { class: 'rec-nm' }, h('b', {}, g.name), h('span', { class: 'tag', 'data-cat': g.cat }, g.cat)),
        h('div', { class: 'rec-col' }, h('span', { class: 'muted' }, '🏅 Senin'), h('b', {}, b ? b.text : '—')),
        h('div', { class: 'rec-col' }, h('span', { class: 'muted' }, '👑 Lider'), h('b', {}, first ? first.text : '—'), first ? h('span', { class: 'muted small' }, first.name) : null),
        h('button', { class: 'btn small', title: 'Oyna', onclick: e => { e.stopPropagation(); runGame(g.id); } }, '▶')));
    });
  }
  function showTopModal(g) {
    const b = best(g.id);
    modal([h('div', { class: 'ic' }, g.icon), h('h2', {}, g.name),
      b ? h('p', {}, '🏅 Senin rekorun: ', h('b', {}, b.text)) : h('p', { class: 'muted' }, 'Bu oyunda henüz rekorun yok.'),
      lbBox(g.id),
      h('div', { class: 'acts' }, h('button', { class: 'btn glow', onclick: () => { closeModal(); runGame(g.id); } }, '▶ Oyna'),
        h('button', { class: 'btn ghost', onclick: closeModal }, 'Kapat'))]);
  }
  $('recBtn').onclick = showRecords;
  $('recBack').onclick = () => showLobby();

  /* ---------------- Ses */
  const soundBtn = $('soundBtn');
  const updSound = () => { soundBtn.textContent = U.muted ? '🔇' : '🔊'; soundBtn.title = U.muted ? 'Sesi aç' : 'Sesi kapat'; };
  soundBtn.onclick = () => { U.muted = !U.muted; localStorage.setItem('oa_mute', U.muted ? '1' : '0'); updSound(); U.beep(700, .08); };
  updSound();

  /* ---------------- Mobil çekmece (oda + sohbet) */
  const mobile = () => matchMedia('(max-width: 900px)').matches;
  let unread = 0;
  const updBadge = () => { $('badge').hidden = !unread; $('badge').textContent = unread > 9 ? '9+' : unread; };
  function openDrawer() { document.body.classList.add('drawer-open'); unread = 0; updBadge(); }
  function closeDrawer() { document.body.classList.remove('drawer-open'); }
  const drawerOpen = () => document.body.classList.contains('drawer-open');
  $('fab').onclick = openDrawer; $('scrim').onclick = closeDrawer; $('drawerClose').onclick = closeDrawer;

  /* ---------------- Konfeti (yeni rekor) */
  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = h('div', { class: 'confetti' });
    for (let i = 0; i < 36; i++) {
      box.append(h('i', { style: { left: Math.random() * 100 + '%', background: `hsl(${Math.random() * 360} 90% 60%)`,
        animationDelay: Math.random() * .4 + 's', animationDuration: 1.4 + Math.random() * 1.2 + 's', transform: `rotate(${Math.random() * 360}deg)` } }));
    }
    document.body.append(box); setTimeout(() => box.remove(), 3200);
  }

  /* ---------------- Sohbet */
  const msgs = $('msgs');
  const scrollChat = () => { msgs.scrollTop = msgs.scrollHeight; };
  function sys(text) { msgs.append(h('div', { class: 'msg sys' }, text)); scrollChat(); }
  function addMsg(m) {
    msgs.append(h('div', { class: 'msg' + (m.id === S.myId ? ' mine' : '') }, m.id === S.myId ? null : h('b', {}, m.name), m.text));
    scrollChat();
    if (m.id !== S.myId && mobile() && !drawerOpen()) { unread++; updBadge(); }
    if (m.id !== S.myId && document.hidden) document.title = '💬 ' + m.name + ' — OyunArena';
  }
  function addInv(text, buttons) {
    clearInvButtons();
    msgs.append(h('div', { class: 'msg inv' }, h('div', {}, text),
      buttons.length ? h('div', { class: 'row', style: { marginTop: '6px' } }, buttons.map(([t, cls, fn]) => h('button', { class: 'btn small ' + cls, onclick: fn }, t))) : null));
    scrollChat();
  }
  function clearInvButtons() { msgs.querySelectorAll('.msg.inv .row').forEach(r => r.remove()); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) document.title = 'OyunArena — Mini Oyunlar'; });
  $('chatForm').onsubmit = e => {
    e.preventDefault();
    const v = $('chatInput').value.trim();
    if (v) { Net.send({ t: 'chat', text: v }); $('chatInput').value = ''; }
  };

  /* ---------------- Modal & toast */
  function modal(content) { $('modalBox').innerHTML = ''; $('modalBox').append(...[].concat(content)); $('modal').hidden = false; }
  function closeModal() { $('modal').hidden = true; }
  function toast(text, ms = 2800) { const t = h('div', { class: 'toast' }, text); $('toasts').append(t); setTimeout(() => t.remove(), ms); }

  function showInvite(m) {
    const g = game(m.game); if (!g) return;
    const accept = () => { closeModal(); Net.send({ t: 'accept' }); };
    const decline = () => { closeModal(); Net.send({ t: 'decline' }); };
    addInv(`⚔️ ${m.name} seni ${g.icon} ${g.name} oyununa davet ediyor!`, [['Kabul', 'alt', accept], ['Reddet', 'ghost', decline]]);
    modal([h('div', { class: 'ic' }, g.icon), h('h2', {}, `${m.name} meydan okuyor!`),
      h('p', {}, h('b', {}, g.name), h('br'), h('span', { class: 'muted' }, g.desc)),
      h('div', { class: 'acts' }, h('button', { class: 'btn alt big', onclick: accept }, '✔ Kabul Et'), h('button', { class: 'btn ghost big', onclick: decline }, 'Reddet'))]);
    U.beep(660, .1); setTimeout(() => U.beep(880, .15), 120);
  }

  /* ---------------- Lobi */
  function renderFilters() {
    const f = $('filters'); f.innerHTML = '';
    CATS.forEach(c => f.append(h('span', { class: 'chip' + (S.filter === c ? ' on' : ''), onclick: () => { S.filter = c; renderFilters(); renderGrid(); } },
      c + (c === 'Tümü' ? ` (${Games.length})` : ''))));
  }
  function best(id) { try { return JSON.parse(localStorage.getItem('oa_best_' + id)); } catch { return null; } }
  function renderGrid() {
    const grid = $('grid'); grid.innerHTML = '';
    const duel = canDuel();
    const q = U.lower(S.query);
    const list = Games.filter(g => (S.filter === 'Tümü' || g.cat === S.filter) &&
      (!q || U.lower(g.name + ' ' + g.desc + ' ' + g.cat).includes(q)));
    if (!list.length) grid.append(h('div', { class: 'empty' }, '🤷 Bu aramaya uyan oyun yok.'));
    list.forEach((g, i) => {
      const b = best(g.id);
      const card = h('div', { class: 'gcard', style: { '--i': i }, onclick: () => { if (!duel) runGame(g.id); } },
        h('div', { class: 'ic' }, g.icon), h('div', { class: 'nm' }, g.name), h('div', { class: 'ds' }, g.desc),
        h('div', { class: 'meta' }, h('span', { class: 'tag', 'data-cat': g.cat }, g.cat + (g.duel && !duel ? ' · 🤖' : '')), b && !g.duel ? h('span', {}, '🏅 ' + b.text.split(' (')[0]) : null),
        duel ? h('div', { class: 'acts' },
          h('button', { class: 'btn small ghost', onclick: e => { e.stopPropagation(); runGame(g.id); } }, g.duel ? '🤖 Bot' : '▶ Oyna'),
          h('button', { class: 'btn small', onclick: e => { e.stopPropagation(); sendInvite(g.id); } }, '⚔️ Gönder')) : null);
      grid.append(card);
    });
    $('randomBtn').textContent = duel ? '🎲 Rastgele Meydan Oku' : '🎲 Rastgele Oyun';
    $('heroText').textContent = duel ? `${opponent().name} ile odadasın! Bir oyun seçip meydan oku ya da zar at.`
      : 'Tek başına rekor kır ya da oda kurup arkadaşına meydan oku.';
  }
  function renderRoom() {
    const card = $('roomCard'); card.innerHTML = '';
    const inRoom = S.online && S.room;
    $('chatInput').disabled = $('chatSend').disabled = !inRoom;
    $('chatInput').placeholder = inRoom ? (S.players.length < 2 ? 'Arkadaşın gelince sohbet edebilirsin...' : 'Mesaj yaz...') : 'Sohbet için odaya gir';
    if (!S.online) {
      card.append(h('h3', {}, '👥 Arkadaşınla Oyna'),
        h('p', { class: 'muted' }, location.protocol === 'file:'
          ? 'Çok oyunculu mod için siteyi sunucuyla aç: terminalde "python3 server.py" çalıştır ve http://localhost:8000 adresine git. Tek kişilik oyunlar şimdi de çalışır.'
          : 'Sunucuya bağlanılıyor...'));
      return;
    }
    if (!S.room) {
      const code = h('input', { placeholder: 'ODA KODU', maxlength: 4, style: { textTransform: 'uppercase', letterSpacing: '3px' } });
      const join = () => { if (code.value.trim()) Net.send({ t: 'join', code: code.value.trim() }); };
      code.onkeydown = e => { if (e.key === 'Enter') join(); };
      card.append(h('h3', {}, '👥 Arkadaşınla Oyna'),
        h('p', { class: 'muted', style: { marginTop: 0 } }, 'Bir oda kur, kodu arkadaşına gönder. Sohbet edip birbirinize oyun atın!'),
        h('button', { class: 'btn glow', style: { width: '100%', marginBottom: '10px' }, onclick: () => Net.send({ t: 'create' }) }, '➕ Oda Kur'),
        h('div', { class: 'row' }, code, h('button', { class: 'btn alt', onclick: join }, 'Katıl')));
      return;
    }
    const link = `${location.origin}${location.pathname}?oda=${S.room}`;
    card.append(h('div', { class: 'row', style: { justifyContent: 'space-between', alignItems: 'center' } },
      h('h3', { style: { margin: 0 } }, '🏠 Oda'), h('button', { class: 'btn small ghost', onclick: () => Net.send({ t: 'leave' }) }, 'Ayrıl')),
      h('div', { class: 'room-code', title: 'Kopyalamak için tıkla', onclick: () => copy(S.room, 'Oda kodu kopyalandı') }, S.room),
      h('button', { class: 'btn small ghost', style: { width: '100%' }, onclick: () => copy(link, 'Davet linki kopyalandı 🔗') }, '🔗 Davet linkini kopyala'),
      h('ul', { class: 'players' }, S.players.map(p => h('li', { class: p.id === S.myId ? 'me' : '' },
        h('span', {}, (p.id === S.myId ? '⭐ ' : '👤 ') + p.name), h('span', { class: 'w' }, `🏆 ${p.wins}`)))),
      S.players.length < 2 ? h('p', { class: 'muted', style: { marginBottom: 0 } }, '⏳ Arkadaşın bekleniyor... Kodu ya da linki ona gönder.') : '');
  }
  function copy(text, msg) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast(msg), () => { window.prompt('Kopyala:', text); });
  }
  function renderAll() { renderRoom(); renderGrid(); }

  function sendInvite(id) {
    if (!canDuel()) return toast('Önce odaya bir arkadaşını çağır!');
    if (S.current && S.current.mp && !S.current.over) return toast('Önce mevcut oyunu bitir.');
    const g = game(id);
    Net.send({ t: 'invite', game: id, better: g.better });
  }
  function randomId() {
    let g; do { g = Games[Math.floor(Math.random() * Games.length)]; } while (Games.length > 1 && g.id === S.lastRandom);
    S.lastRandom = g.id; return g.id;
  }
  $('search').addEventListener('input', e => { S.query = e.target.value; renderGrid(); });
  $('randomBtn').onclick = () => (canDuel() ? sendInvite(randomId()) : runGame(randomId()));

  /* ---------------- Oyun akışı */
  const stage = $('stage'), lobby = $('lobby'), body = $('stBody'), hudEl = $('hud');
  function showLobby() { stopCurrent(); stage.hidden = true; $('records').hidden = true; lobby.hidden = false; renderGrid(); }
  function stopCurrent() { if (S.current && S.current.ctx) S.current.ctx.cleanup(); S.current = null; }

  function runGame(id, mp) {
    const g = game(id); if (!g) return toast('Bu oyun bulunamadı: ' + id);
    stopCurrent();
    lobby.hidden = true; $('records').hidden = true; stage.hidden = false; window.scrollTo({ top: 0 });
    if (mp) closeDrawer();
    $('stTitle').textContent = `${g.icon} ${g.name}`; hudEl.innerHTML = ''; body.innerHTML = '';
    const cur = S.current = { g, mp, ctx: null, started: false, queue: [], over: false };
    if (mp) {
      const o = opponent();
      hudEl.append(h('span', { class: 'pill' }, '⚔️ Rakip', h('b', {}, o ? o.name : '?')));
      body.append(h('div', { class: 'intro' }, h('div', { class: 'ic' }, g.icon), h('h2', {}, g.name), h('p', {}, g.desc)));
      const cnt = h('div', { class: 'count' }, '3'); body.append(cnt);
      let n = 3;
      const iv = setInterval(() => {
        if (S.current !== cur) return clearInterval(iv);
        if (--n > 0) { cnt.textContent = n; cnt.style.animation = 'none'; void cnt.offsetWidth; cnt.style.animation = ''; U.beep(500, .08); }
        else { clearInterval(iv); U.beep(900, .15); play(cur); }
      }, 1000);
      U.beep(500, .08);
    } else {
      const b = best(id);
      const go = h('button', { class: 'btn big glow', onclick: () => play(cur) }, '▶ Başla');
      body.append(h('div', { class: 'intro' }, h('div', { class: 'ic' }, g.icon), h('h2', {}, g.name), h('p', {}, g.desc),
        g.duel ? h('p', { class: 'muted' }, '🤖 Bilgisayara karşı oynuyorsun. Arkadaşına karşı oynamak için oda kur!') : null,
        b && !g.duel ? h('p', {}, '🏅 En iyi skorun: ', h('b', {}, b.text)) : null), go,
        !g.duel && S.online ? lbBox(id) : null);
      go.focus({ preventScroll: true });
    }
  }

  function play(cur) {
    if (S.current !== cur) return;
    body.innerHTML = '';
    cur.ctx = makeCtx(body, {
      seed: cur.mp ? cur.mp.seed : (Math.random() * 2 ** 31) | 0,
      multi: !!cur.mp, me: cur.mp ? cur.mp.me : 0, hudEl,
      send: d => Net.send({ t: 'move', data: d }),
      onFinish: (s, t) => finished(cur, s, t),
    });
    try { cur.g.start(body, cur.ctx); } catch (e) { console.error(e); toast('Oyunda bir hata oluştu 😕'); }
    cur.started = true;
    cur.queue.splice(0).forEach(d => cur.ctx._move(d));
  }

  function finished(cur, score, text) {
    if (S.current !== cur) return;
    body.innerHTML = '';
    if (cur.mp) {
      Net.send({ t: 'result', score, text });
      body.append(h('div', { class: 'result' }, h('div', { class: 'muted' }, 'Senin sonucun'), h('div', { class: 'big' }, text),
        h('p', { class: 'muted' }, '⏳ Rakibin bitirmesi bekleniyor... Bu arada sohbet edebilirsin 💬')));
      return;
    }
    cur.over = true;
    const g = cur.g, prev = best(g.id);
    const isBest = !g.duel && (!prev || (g.better === 'low' ? score < prev.score : score > prev.score));
    if (isBest) localStorage.setItem('oa_best_' + g.id, JSON.stringify({ score, text }));
    if (isBest && prev) { confetti(); U.beep(660, .1); setTimeout(() => U.beep(990, .18), 120); }
    cur.rankEl = !g.duel && S.online ? h('p', { class: 'rank' }, '🌍 Sıralama kontrol ediliyor...') : null;
    if (!g.duel && S.online) Net.send({ t: 'score', game: g.id, score, text, better: g.better });
    body.append(h('div', { class: 'result' },
      h('div', { class: 'ic', style: { fontSize: '3.5rem' } }, g.duel ? (score === 1 ? '🏆' : score === 0.5 ? '🤝' : '😞') : isBest ? '🏅' : '🎮'),
      h('div', { class: 'muted' }, g.duel ? 'Sonuç' : 'Skorun'), h('div', { class: 'big' }, text),
      isBest && prev ? h('p', { style: { color: 'var(--good)' } }, `Yeni rekor! (önceki: ${prev.text})`) : isBest ? h('p', { style: { color: 'var(--good)' } }, 'İlk rekorun kaydedildi!') : prev && !g.duel ? h('p', { class: 'muted' }, `En iyi: ${prev.text}`) : null,
      cur.rankEl,
      h('div', { class: 'acts' },
        h('button', { class: 'btn big glow', onclick: () => runGame(g.id) }, '🔁 Tekrar'),
        h('button', { class: 'btn big alt', onclick: () => runGame(randomId()) }, '🎲 Rastgele'),
        canDuel() ? h('button', { class: 'btn big', onclick: () => sendInvite(g.id) }, '⚔️ Rakibe gönder') : null,
        h('button', { class: 'btn big ghost', onclick: showLobby }, '🏠 Oyunlar')),
      !g.duel && S.online ? h('div', { class: 'lb-box', 'data-lb': g.id }, 'Yükleniyor...') : null));
    refreshLb(g.id);
  }

  function showMultiResult(m) {
    const cur = S.current;
    const g = game(m.game);
    if (!cur || !cur.mp || cur.g.id !== m.game) { toast(`Oyun bitti: ${m.winner === S.myId ? 'Kazandın 🏆' : m.winner ? 'Kaybettin' : 'Berabere'}`); return; }
    if (cur.ctx && !cur.ctx.done) cur.ctx.cleanup();
    cur.over = true;
    lobby.hidden = true; stage.hidden = false;
    body.innerHTML = '';
    const won = m.winner === S.myId, tie = !m.winner;
    const head = m.forfeit ? (m.forfeit === S.myId ? '🏳️ Pes ettin' : '🏆 Rakip pes etti, kazandın!') : tie ? '🤝 Berabere!' : won ? '🏆 KAZANDIN!' : '😞 Kaybettin';
    if (won) { U.beep(660, .1); setTimeout(() => U.beep(880, .1), 120); setTimeout(() => U.beep(1100, .2), 240); }
    const ids = Object.keys(m.names).filter(id => m.results[id]);
    body.append(h('div', { class: 'result' }, h('div', { class: 'big' }, head),
      h('div', { class: 'vs' }, ids.map(id => h('div', { class: id === m.winner ? 'win' : '' },
        h('div', { class: 'muted' }, (id === S.myId ? '⭐ ' : '') + m.names[id]), h('div', { style: { fontSize: '1.4rem', fontWeight: 800 } }, m.results[id].text)))),
      h('p', { class: 'muted' }, 'Oda skoru: ' + S.players.map(p => `${p.name} ${p.wins}`).join(' — ')),
      h('div', { class: 'acts' },
        h('button', { class: 'btn big glow', onclick: () => sendInvite(g.id) }, '🔁 Rövanş'),
        h('button', { class: 'btn big alt', onclick: () => sendInvite(randomId()) }, '🎲 Rastgele meydan oku'),
        h('button', { class: 'btn big ghost', onclick: showLobby }, '🏠 Oyunlar'))));
    // Oda skoru bir sonraki "room" mesajıyla güncellenir
    setTimeout(() => { const p = body.querySelector('.result p.muted'); if (p && S.current === cur) p.textContent = 'Oda skoru: ' + S.players.map(x => `${x.name} ${x.wins}`).join(' — '); }, 300);
  }

  function abortGame(text) {
    const cur = S.current;
    if (!cur || !cur.mp) { if (text) sys(text); return; }
    if (cur.ctx) cur.ctx.cleanup();
    cur.over = true; body.innerHTML = '';
    body.append(h('div', { class: 'result' }, h('div', { class: 'big' }, '⛔'), h('p', {}, text || 'Oyun iptal edildi.'),
      h('div', { class: 'acts' }, h('button', { class: 'btn big', onclick: showLobby }, '🏠 Oyunlara dön'))));
  }

  $('quitBtn').onclick = () => {
    const cur = S.current;
    if (cur && cur.mp && !cur.over) {
      modal([h('div', { class: 'ic' }, '🏳️'), h('h2', {}, 'Pes mi ediyorsun?'), h('p', { class: 'muted' }, 'Çıkarsan rakibin bu turu kazanır.'),
        h('div', { class: 'acts' }, h('button', { class: 'btn bad', onclick: () => { closeModal(); Net.send({ t: 'forfeit' }); } }, 'Pes et'),
          h('button', { class: 'btn ghost', onclick: closeModal }, 'Devam et'))]);
    } else showLobby();
  };
  $('logo').onclick = () => $('quitBtn').onclick();
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('modal').hidden) closeModal(); else if (drawerOpen()) closeDrawer();
  });

  /* ---------------- İsim */
  const ni = $('nameInput'); ni.value = S.name;
  ni.addEventListener('change', () => {
    S.name = ni.value.trim().slice(0, 16) || S.name; ni.value = S.name;
    localStorage.setItem('oa_name', S.name); Net.send({ t: 'hello', name: S.name }); toast('İsmin güncellendi: ' + S.name);
  });
  ni.addEventListener('keydown', e => { if (e.key === 'Enter') ni.blur(); });
  localStorage.setItem('oa_name', S.name);

  renderFilters(); renderAll();
  sys('Hoş geldin! Oda kurarak arkadaşınla sohbet edebilir ve birbirinize oyun atabilirsiniz.');
  Net.connect();
})();
