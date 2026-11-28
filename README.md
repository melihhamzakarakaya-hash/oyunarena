# 🎮 OyunArena

33 mini oyunluk, sohbetli ve arkadaşınla karşılıklı oynanabilen oyun sitesi.

## Çalıştırma
```bash
python3 server.py          # http://localhost:8000
PORT=3000 python3 server.py
```
Kurulum gerekmez (yalnızca Python 3 standart kütüphanesi).

## Arkadaşınla oynama
1. "Oda Kur" → 4 harfli kod çıkar.
2. Kodu ya da "Davet linkini kopyala" ile linki arkadaşına gönder.
3. Sohbet edin, herhangi bir oyunda "⚔️ Gönder" ya da "🎲 Rastgele Meydan Oku".
   İkiniz de aynı tohumla (aynı sorular / aynı bulmaca) oynarsınız, skorlar karşılaştırılır.

- Aynı Wi-Fi'daki arkadaş: `http://<bilgisayarının-IP>:8000`
- İnternetten arkadaş: sunucuyu bir VPS'te çalıştır ya da
  `cloudflared tunnel --url http://localhost:8000` gibi bir tünel kullan.

## Yeni oyun eklemek
`public/js/games-*.js` içine:
```js
reg({ id, name, icon, cat, desc, better: 'high' | 'low',
      start(el, ctx) { /* ... */ ctx.finish(skor, 'metin'); } });
```
Rastgelelik için her zaman `ctx.rng()` kullan (iki oyuncuda aynı sonucu verir).
