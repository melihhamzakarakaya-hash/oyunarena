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

## Rekorlar ve genel sıralama
- Kişisel rekorlar tarayıcıda (localStorage) tutulur, "🏆 Rekorlar" sayfasından görülür.
- Her oyunun ilk 10'luk genel sıralaması sunucuda `data/scores.json` dosyasında saklanır
  (`DATA_DIR` ortam değişkeniyle klasör değiştirilebilir).
- Oyuncular bağlandığında tarayıcılarındaki rekorları sunucuya bildirir; böylece sunucu
  sıfırlansa (ör. Render ücretsiz planda uyku/yeniden başlama) tablo kendiliğinden dolar.

## İnternette yayınlama (Render)
1. https://dashboard.render.com → **New → Blueprint** → bu GitHub deposunu seç.
2. `render.yaml` hazır; **Apply** de. Birkaç dakikada `https://oyunarena-xxxx.onrender.com` gibi bir adres verir.
3. Sonraki her `git push` otomatik yeniden yayınlar.

Not: Ücretsiz planda 15 dk kimse girmezse sunucu uyur, ilk açılış ~1 dk sürebilir.

## Yeni oyun eklemek
`public/js/games-*.js` içine:
```js
reg({ id, name, icon, cat, desc, better: 'high' | 'low',
      start(el, ctx) { /* ... */ ctx.finish(skor, 'metin'); } });
```
Rastgelelik için her zaman `ctx.rng()` kullan (iki oyuncuda aynı sonucu verir).
