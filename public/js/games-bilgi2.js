/* ===================== BİLGİ OYUNLARI 2 =====================
 * games-bilgi.js içindeki U.mcRounds ve U.binaryRush motorlarını kullanır.
 */
(() => {
  const { h } = U;

  // [soru, doğru, yanlış1, yanlış2, yanlış3] listesinden n soru
  const fromList = (ctx, list, n = 10) =>
    U.shuffle(ctx.rng, list).slice(0, n).map(([q, a, ...w]) => ({ q, a, opts: U.shuffle(ctx.rng, [a, ...w]) }));

  // [x, y] çiftlerinden: soru metni qf(x), cevap y, yanlışlar diğer y'lerden
  function fromPairs(ctx, pairs, qf, n = 10) {
    const all = [...new Set(pairs.map(p => p[1]))];
    return U.shuffle(ctx.rng, pairs).slice(0, n).map(([x, a]) => {
      const wrong = U.shuffle(ctx.rng, all.filter(v => v !== a)).slice(0, 3);
      return { q: qf(x), a, opts: U.shuffle(ctx.rng, [a, ...wrong]) };
    });
  }

  // Çift yönlü çiftler: her soru rastgele x→y ya da y→x sorulur
  function fromPairsBoth(ctx, pairs, qf1, qf2, n = 10) {
    const xs = [...new Set(pairs.map(p => p[0]))], ys = [...new Set(pairs.map(p => p[1]))];
    return U.shuffle(ctx.rng, pairs).slice(0, n).map(([x, y]) => {
      const rev = ctx.rng() < 0.5;
      const a = rev ? x : y, pool = rev ? xs : ys;
      const wrong = U.shuffle(ctx.rng, pool.filter(v => v !== a)).slice(0, 3);
      return { q: rev ? qf2(y) : qf1(x), a, opts: U.shuffle(ctx.rng, [a, ...wrong]) };
    });
  }

  const quiz = (id, name, icon, desc, build, perQ = 10) =>
    reg({ id, name, icon, cat: 'Bilgi', better: 'high', desc, start(el, ctx) { U.mcRounds(el, ctx, build(ctx), perQ); } });

  /* ---------- 1. Tarih ---------- */
  const TARIH = [
    ['Osmanlı Devleti hangi yıl kurulmuştur?', '1299', '1071', '1453', '1326'],
    ['Kanuni Sultan Süleyman\'ın babası kimdir?', 'Yavuz Sultan Selim', 'II. Bayezid', 'Fatih Sultan Mehmet', 'II. Selim'],
    ['Halifelik Osmanlı\'ya hangi padişah döneminde geçti?', 'Yavuz Sultan Selim', 'Kanuni Sultan Süleyman', 'Fatih Sultan Mehmet', 'I. Murad'],
    ['Mustafa Kemal Samsun\'a hangi tarihte çıktı?', '19 Mayıs 1919', '23 Nisan 1920', '30 Ağustos 1922', '29 Ekim 1923'],
    ['Lozan Antlaşması hangi yıl imzalandı?', '1923', '1920', '1918', '1922'],
    ['Sevr Antlaşması hangi yıl imzalandı?', '1920', '1923', '1918', '1919'],
    ['Mondros Ateşkes Antlaşması hangi yıl imzalandı?', '1918', '1914', '1920', '1922'],
    ['Saltanat hangi yıl kaldırıldı?', '1922', '1923', '1924', '1920'],
    ['Halifelik hangi yıl kaldırıldı?', '1924', '1922', '1923', '1928'],
    ['Harf Devrimi hangi yıl yapıldı?', '1928', '1923', '1934', '1925'],
    ['Soyadı Kanunu hangi yıl kabul edildi?', '1934', '1928', '1926', '1938'],
    ['Türk kadınına milletvekili seçme ve seçilme hakkı hangi yıl verildi?', '1934', '1930', '1923', '1946'],
    ['Malazgirt Savaşı\'nı kazanan Selçuklu sultanı kimdir?', 'Alparslan', 'Tuğrul Bey', 'Melikşah', 'Kılıçarslan'],
    ['Orhun Yazıtları hangi Türk devletine aittir?', 'Göktürkler', 'Uygurlar', 'Hunlar', 'Avarlar'],
    ['Kavimler Göçü hangi yıl başlamıştır?', '375', '476', '622', '1071'],
    ['Batı Roma İmparatorluğu hangi yıl yıkıldı?', '476', '375', '1453', '395'],
    ['Fransız İhtilali hangi yıl gerçekleşti?', '1789', '1776', '1815', '1848'],
    ['Kristof Kolomb Amerika\'ya hangi yıl ulaştı?', '1492', '1453', '1517', '1519'],
    ['I. Dünya Savaşı hangi yıllar arasında olmuştur?', '1914-1918', '1939-1945', '1912-1913', '1905-1910'],
    ['II. Dünya Savaşı hangi yıl sona erdi?', '1945', '1944', '1939', '1950'],
    ['Berlin Duvarı hangi yıl yıkıldı?', '1989', '1991', '1961', '1975'],
    ['Sakarya Meydan Muharebesi\'nden sonra Mustafa Kemal\'e hangi unvan verildi?', 'Gazi ve Mareşal', 'Başkomutan', 'Atatürk', 'Sadrazam'],
    ['Tanzimat Fermanı hangi padişah döneminde ilan edildi?', 'Abdülmecid', 'II. Mahmud', 'Abdülaziz', 'II. Abdülhamid'],
    ['Yeniçeri Ocağı\'nı kaldıran padişah kimdir?', 'II. Mahmud', 'III. Selim', 'Abdülmecid', 'IV. Murad'],
    ['Lale Devri hangi padişah döneminde yaşanmıştır?', 'III. Ahmed', 'IV. Mehmed', 'I. Mahmud', 'III. Selim'],
    ['"Ben size taarruzu değil, ölmeyi emrediyorum" sözü hangi cephede söylendi?', 'Çanakkale', 'Kafkas', 'Sakarya', 'Kanal'],
    ['Yazıyı ilk kullanan uygarlık hangisidir?', 'Sümerler', 'Mısırlılar', 'Hititler', 'Fenikeliler'],
    ['Bilinen ilk yazılı antlaşma olan Kadeş Antlaşması kimler arasında yapıldı?', 'Hititler ve Mısır', 'Hititler ve Asurlar', 'Persler ve Yunanlar', 'Roma ve Kartaca'],
    ['Türkiye Cumhuriyeti\'nin ikinci cumhurbaşkanı kimdir?', 'İsmet İnönü', 'Celal Bayar', 'Cemal Gürsel', 'Fevzi Çakmak'],
    ['Mohaç Meydan Muharebesi hangi yıl yapıldı?', '1526', '1453', '1571', '1683'],
    ['Preveze Deniz Savaşı\'nı kazanan Osmanlı kaptanı kimdir?', 'Barbaros Hayreddin Paşa', 'Piri Reis', 'Turgut Reis', 'Kılıç Ali Paşa'],
    ['Ankara Savaşı (1402) kimler arasında yapıldı?', 'Yıldırım Bayezid ve Timur', 'Fatih ve Uzun Hasan', 'Yavuz ve Şah İsmail', 'Orhan Bey ve Bizans'],
    ['Amerika Birleşik Devletleri bağımsızlığını hangi yıl ilan etti?', '1776', '1789', '1492', '1812'],
  ];
  quiz('tarih', 'Tarih Yarışması', '📜', 'Türk ve dünya tarihinden 10 soru. Tarihçi misin, değil misin?', ctx => fromList(ctx, TARIH));

  /* ---------- 2. Bilim ---------- */
  const BILIM = [
    ['Havanın yaklaşık %78\'ini oluşturan gaz hangisidir?', 'Azot', 'Oksijen', 'Karbondioksit', 'Argon'],
    ['Yetişkin bir insanda kaç kemik vardır?', '206', '186', '256', '300'],
    ['Kana kırmızı rengini veren protein hangisidir?', 'Hemoglobin', 'Melanin', 'Keratin', 'İnsülin'],
    ['İnsülin hormonunu salgılayan organ hangisidir?', 'Pankreas', 'Karaciğer', 'Böbrek', 'Dalak'],
    ['"Hücrenin enerji santrali" olarak bilinen organel hangisidir?', 'Mitokondri', 'Ribozom', 'Golgi cisimciği', 'Lizozom'],
    ['Bitkilere yeşil rengini veren pigment hangisidir?', 'Klorofil', 'Karoten', 'Melanin', 'Antosiyanin'],
    ['Kuvvetin birimi nedir?', 'Newton', 'Joule', 'Watt', 'Pascal'],
    ['Enerjinin birimi nedir?', 'Joule', 'Newton', 'Volt', 'Amper'],
    ['Elektrik akımının birimi nedir?', 'Amper', 'Volt', 'Ohm', 'Watt'],
    ['Elektriksel direncin birimi nedir?', 'Ohm', 'Amper', 'Volt', 'Coulomb'],
    ['Sesin havadaki hızı yaklaşık ne kadardır?', '340 m/s', '30 m/s', '3.000 m/s', '300.000 km/s'],
    ['pH değeri 7 olan bir çözelti nasıldır?', 'Nötr', 'Asidik', 'Bazik', 'Zehirli'],
    ['Saf su deniz seviyesinde kaç derecede donar?', '0 °C', '-10 °C', '4 °C', '32 °C'],
    ['Elmas hangi elementten oluşur?', 'Karbon', 'Silisyum', 'Kalsiyum', 'Kükürt'],
    ['Kalıtsal bilgiyi taşıyan molekül hangisidir?', 'DNA', 'ATP', 'Glikoz', 'Nişasta'],
    ['İnsan vücudundaki en büyük iç organ hangisidir?', 'Karaciğer', 'Akciğer', 'Kalp', 'Mide'],
    ['Sağlıklı bir insanın vücut sıcaklığı yaklaşık kaç derecedir?', '37 °C', '35 °C', '39 °C', '40 °C'],
    ['Ozon tabakası atmosferin hangi katmanındadır?', 'Stratosfer', 'Troposfer', 'Mezosfer', 'Termosfer'],
    ['Hangisi mıknatıs tarafından çekilir?', 'Demir', 'Bakır', 'Alüminyum', 'Altın'],
    ['Vücudumuz D vitaminini en çok nasıl üretir?', 'Güneş ışığıyla', 'Su içerek', 'Uyuyarak', 'Spor yaparak'],
    ['Dünya\'da yerçekimi ivmesi yaklaşık kaçtır?', '9,8 m/s²', '1,6 m/s²', '15 m/s²', '3,7 m/s²'],
    ['"Işık yılı" neyin birimidir?', 'Uzaklık', 'Zaman', 'Hız', 'Parlaklık'],
    ['Oksijenin atom numarası kaçtır?', '8', '6', '16', '12'],
    ['Sofra tuzunun kimyasal formülü nedir?', 'NaCl', 'KCl', 'CaCO₃', 'NaOH'],
    ['Kanı süzerek idrar oluşturan organ hangisidir?', 'Böbrek', 'Karaciğer', 'Dalak', 'Mide'],
    ['Bitkiler fotosentezde havadan hangi gazı alır?', 'Karbondioksit', 'Oksijen', 'Azot', 'Hidrojen'],
    ['Maddenin üç temel hâli hangisinde doğru verilmiştir?', 'Katı, sıvı, gaz', 'Katı, sıcak, soğuk', 'Ağır, hafif, gaz', 'Sıvı, buhar, su'],
  ];
  quiz('bilim', 'Bilim ve Doğa', '🔬', 'Fizik, kimya ve biyolojiden 10 soru. Fen dersini hatırla!', ctx => fromList(ctx, BILIM));

  /* ---------- 3. Eser – Yazar ---------- */
  const ESER = [
    ['Çalıkuşu', 'Reşat Nuri Güntekin'], ['Yaprak Dökümü', 'Reşat Nuri Güntekin'], ['Sinekli Bakkal', 'Halide Edib Adıvar'],
    ['Ateşten Gömlek', 'Halide Edib Adıvar'], ['İnce Memed', 'Yaşar Kemal'], ['Kürk Mantolu Madonna', 'Sabahattin Ali'],
    ['Kuyucaklı Yusuf', 'Sabahattin Ali'], ['Tutunamayanlar', 'Oğuz Atay'], ['Saatleri Ayarlama Enstitüsü', 'Ahmet Hamdi Tanpınar'],
    ['Huzur', 'Ahmet Hamdi Tanpınar'], ['Aşk-ı Memnu', 'Halit Ziya Uşaklıgil'], ['Mai ve Siyah', 'Halit Ziya Uşaklıgil'],
    ['Yaban', 'Yakup Kadri Karaosmanoğlu'], ['Benim Adım Kırmızı', 'Orhan Pamuk'], ['Masumiyet Müzesi', 'Orhan Pamuk'],
    ['Araba Sevdası', 'Recaizade Mahmut Ekrem'], ['İntibah', 'Namık Kemal'], ['Eylül', 'Mehmet Rauf'],
    ['Safahat', 'Mehmet Akif Ersoy'], ['Memleketimden İnsan Manzaraları', 'Nazım Hikmet'], ['Bereketli Topraklar Üzerinde', 'Orhan Kemal'],
    ['Semaver', 'Sait Faik Abasıyanık'], ['Dokuzuncu Hariciye Koğuşu', 'Peyami Safa'], ['Fatih-Harbiye', 'Peyami Safa'],
    ['Nutuk', 'Mustafa Kemal Atatürk'], ['Sefiller', 'Victor Hugo'], ['Savaş ve Barış', 'Lev Tolstoy'], ['Anna Karenina', 'Lev Tolstoy'],
    ['Suç ve Ceza', 'Fyodor Dostoyevski'], ['Karamazov Kardeşler', 'Fyodor Dostoyevski'], ['Dönüşüm', 'Franz Kafka'],
    ['Don Kişot', 'Miguel de Cervantes'], ['Hamlet', 'William Shakespeare'], ['Küçük Prens', 'Antoine de Saint-Exupéry'],
    ['1984', 'George Orwell'], ['Hayvan Çiftliği', 'George Orwell'], ['Simyacı', 'Paulo Coelho'], ['Faust', 'Goethe'],
    ['İlahi Komedya', 'Dante Alighieri'], ['Oliver Twist', 'Charles Dickens'], ['Yüzüklerin Efendisi', 'J. R. R. Tolkien'],
    ['Fareler ve İnsanlar', 'John Steinbeck'], ['Yaşlı Adam ve Deniz', 'Ernest Hemingway'], ['Madam Bovary', 'Gustave Flaubert'],
    ['Robinson Crusoe', 'Daniel Defoe'], ['Beyaz Diş', 'Jack London'],
  ];
  quiz('eser', 'Eser – Yazar', '📚', 'Kitabı gör, yazarını bul. Türk ve dünya edebiyatı.', ctx => fromPairs(ctx, ESER, x => `"${x}" kimin eseridir?`));

  /* ---------- 4. Plaka Kodları ---------- */
  const ILLER = ['Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Amasya', 'Ankara', 'Antalya', 'Artvin', 'Aydın', 'Balıkesir',
    'Bilecik', 'Bingöl', 'Bitlis', 'Bolu', 'Burdur', 'Bursa', 'Çanakkale', 'Çankırı', 'Çorum', 'Denizli', 'Diyarbakır', 'Edirne',
    'Elazığ', 'Erzincan', 'Erzurum', 'Eskişehir', 'Gaziantep', 'Giresun', 'Gümüşhane', 'Hakkari', 'Hatay', 'Isparta', 'Mersin',
    'İstanbul', 'İzmir', 'Kars', 'Kastamonu', 'Kayseri', 'Kırklareli', 'Kırşehir', 'Kocaeli', 'Konya', 'Kütahya', 'Malatya',
    'Manisa', 'Kahramanmaraş', 'Mardin', 'Muğla', 'Muş', 'Nevşehir', 'Niğde', 'Ordu', 'Rize', 'Sakarya', 'Samsun', 'Siirt',
    'Sinop', 'Sivas', 'Tekirdağ', 'Tokat', 'Trabzon', 'Tunceli', 'Şanlıurfa', 'Uşak', 'Van', 'Yozgat', 'Zonguldak', 'Aksaray',
    'Bayburt', 'Karaman', 'Kırıkkale', 'Batman', 'Şırnak', 'Bartın', 'Ardahan', 'Iğdır', 'Yalova', 'Karabük', 'Kilis',
    'Osmaniye', 'Düzce'];
  const PLAKA = ILLER.map((il, i) => [String(i + 1).padStart(2, '0'), il]);
  quiz('plaka', 'Plaka Kodları', '🚗', '81 ilin plaka kodları. Kod → il ya da il → kod, 8 saniye!',
    ctx => fromPairsBoth(ctx, PLAKA, k => `${k} plaka kodu hangi ile aittir?`, il => `${il} ilinin plaka kodu kaçtır?`), 8);

  /* ---------- 5. Element Sembolleri ---------- */
  const ELEM = [['H', 'Hidrojen'], ['He', 'Helyum'], ['Li', 'Lityum'], ['B', 'Bor'], ['C', 'Karbon'], ['N', 'Azot'], ['O', 'Oksijen'],
    ['F', 'Flor'], ['Ne', 'Neon'], ['Na', 'Sodyum'], ['Mg', 'Magnezyum'], ['Al', 'Alüminyum'], ['Si', 'Silisyum'], ['P', 'Fosfor'],
    ['S', 'Kükürt'], ['Cl', 'Klor'], ['Ar', 'Argon'], ['K', 'Potasyum'], ['Ca', 'Kalsiyum'], ['Cr', 'Krom'], ['Mn', 'Mangan'],
    ['Fe', 'Demir'], ['Co', 'Kobalt'], ['Ni', 'Nikel'], ['Cu', 'Bakır'], ['Zn', 'Çinko'], ['Br', 'Brom'], ['Ag', 'Gümüş'],
    ['Sn', 'Kalay'], ['I', 'İyot'], ['Ba', 'Baryum'], ['Pt', 'Platin'], ['Au', 'Altın'], ['Hg', 'Cıva'], ['Pb', 'Kurşun'], ['U', 'Uranyum']];
  quiz('element', 'Element Sembolleri', '⚗️', 'Periyodik tabloyu ne kadar biliyorsun? Sembol ↔ element.',
    ctx => fromPairsBoth(ctx, ELEM, s => `"${s}" hangi elementin simgesidir?`, n => `${n} elementinin simgesi nedir?`), 8);

  /* ---------- 6. Atasözü Tamamla ---------- */
  const ATA = [['Damlaya damlaya', 'göl olur'], ['Ağaç yaşken', 'eğilir'], ['Sakla samanı,', 'gelir zamanı'],
    ['İşleyen demir', 'ışıldar'], ['Bugünün işini', 'yarına bırakma'], ['Dost kara günde', 'belli olur'],
    ['Komşu komşunun', 'külüne muhtaçtır'], ['Ayağını yorganına göre', 'uzat'], ['Tatlı dil yılanı', 'deliğinden çıkarır'],
    ['Üzüm üzüme baka baka', 'kararır'], ['Gülme komşuna,', 'gelir başına'], ['Akıl akıldan', 'üstündür'],
    ['Söz gümüşse', 'sükût altındır'], ['Ak akçe', 'kara gün içindir'], ['Balık baştan', 'kokar'], ['Ne ekersen', 'onu biçersin'],
    ['Mum dibine', 'ışık vermez'], ['Ateş düştüğü yeri', 'yakar'], ['Can çıkmayınca', 'huy çıkmaz'],
    ['Bir elin nesi var,', 'iki elin sesi var'], ['Keskin sirke', 'küpüne zarardır'], ['Yalancının mumu', 'yatsıya kadar yanar'],
    ['Aç ayı', 'oynamaz'], ['Görünen köy', 'kılavuz istemez'], ['Lafla peynir gemisi', 'yürümez'], ['Acele işe', 'şeytan karışır'],
    ['Sütten ağzı yanan', 'yoğurdu üfleyerek yer'], ['Rüzgâr eken', 'fırtına biçer'], ['Bir musibet', 'bin nasihatten iyidir'],
    ['Kervan yolda', 'düzülür'], ['İt ürür,', 'kervan yürür'], ['Dereyi görmeden', 'paçaları sıvama'], ['Su testisi', 'su yolunda kırılır']];
  quiz('atasozu', 'Atasözü Tamamla', '🗣️', 'Atasözünün başı senden, sonu benden. Doğru devamı seç!',
    ctx => fromPairs(ctx, ATA, x => `"${x} ..."`));

  /* ---------- 7. Deyimlerin Anlamı ---------- */
  const DEYIM = [['Etekleri zil çalmak', 'Çok sevinmek'], ['Gözden düşmek', 'Değerini, itibarını yitirmek'],
    ['Kulak asmamak', 'Söylenene önem vermemek'], ['Pireyi deve yapmak', 'Küçük bir şeyi çok abartmak'],
    ['Göz yummak', 'Görmezden gelmek, hoş görmek'], ['Dili tutulmak', 'Şaşkınlıktan konuşamamak'],
    ['Burnu havada olmak', 'Kibirli olmak'], ['Eli açık olmak', 'Cömert olmak'], ['Ayağını denk almak', 'Dikkatli davranmak'],
    ['Kılı kırk yarmak', 'Çok titiz davranmak'], ['İğne ile kuyu kazmak', 'Zor bir işi sabırla yapmak'],
    ['Ateş pahası', 'Çok pahalı'], ['Ağzı sıkı olmak', 'Sır saklamak'], ['Dut yemiş bülbül gibi', 'Hiç konuşmamak'],
    ['Kulağına küpe olmak', 'Bir olaydan ders almak'], ['Yüzü kızarmak', 'Utanmak'], ['Ayvayı yemek', 'Başı belaya girmek'],
    ['Tepesi atmak', 'Çok sinirlenmek'], ['Taş kesilmek', 'Donup kalmak'], ['Abayı yakmak', 'Birine âşık olmak'],
    ['Kabak tadı vermek', 'Bıktırıcı olmak'], ['Ağzında bakla ıslanmamak', 'Söz tutamamak, sır saklayamamak'],
    ['Eli kulağında', 'Olmak üzere, yakında'], ['Atı alan Üsküdar\'ı geçti', 'İş işten geçti'], ['Gözü kara', 'Korkusuz'],
    ['Cin gibi', 'Çok zeki ve uyanık'], ['Sözünü sakınmamak', 'Düşündüğünü çekinmeden söylemek'], ['Nalları dikmek', 'Ölmek']];
  quiz('deyim', 'Deyimlerin Anlamı', '💬', 'Deyimin anlamını bul. Türkçe ne kadar sağlam?', ctx => fromPairs(ctx, DEYIM, x => `"${x}" ne demektir?`), 12);

  /* ---------- 8. İngilizce Kelime ---------- */
  const ENG = [['apple', 'elma'], ['window', 'pencere'], ['chair', 'sandalye'], ['bridge', 'köprü'], ['cloud', 'bulut'],
    ['knife', 'bıçak'], ['mirror', 'ayna'], ['honest', 'dürüst'], ['brave', 'cesur'], ['lazy', 'tembel'], ['angry', 'kızgın'],
    ['hungry', 'aç'], ['cheap', 'ucuz'], ['expensive', 'pahalı'], ['borrow', 'ödünç almak'], ['forget', 'unutmak'],
    ['remember', 'hatırlamak'], ['choose', 'seçmek'], ['build', 'inşa etmek'], ['carry', 'taşımak'], ['throw', 'fırlatmak'],
    ['whisper', 'fısıldamak'], ['journey', 'yolculuk'], ['village', 'köy'], ['kitchen', 'mutfak'], ['neighbour', 'komşu'],
    ['ceiling', 'tavan'], ['wheat', 'buğday'], ['sheep', 'koyun'], ['turtle', 'kaplumbağa'], ['owl', 'baykuş'],
    ['butterfly', 'kelebek'], ['spoon', 'kaşık'], ['pillow', 'yastık'], ['island', 'ada'], ['river', 'nehir'],
    ['thunder', 'gök gürültüsü'], ['health', 'sağlık'], ['knowledge', 'bilgi'], ['freedom', 'özgürlük'], ['success', 'başarı'],
    ['ugly', 'çirkin'], ['narrow', 'dar'], ['deep', 'derin'], ['empty', 'boş'], ['sour', 'ekşi'], ['lonely', 'yalnız'],
    ['early', 'erken'], ['always', 'her zaman'], ['never', 'asla'], ['weak', 'zayıf'], ['tired', 'yorgun'], ['dream', 'rüya']];
  quiz('ingilizce', 'İngilizce Kelime', '🔤', 'İngilizce ↔ Türkçe kelime bilgini test et. 10 soru, 8 saniye.',
    ctx => fromPairsBoth(ctx, ENG, e => `"${e}" ne demektir?`, t => `"${t}" İngilizcede nasıl söylenir?`), 8);

  /* ---------- 9. Spor ---------- */
  const SPOR = [
    ['Bir futbol maçının normal süresi kaç dakikadır?', '90', '80', '100', '60'],
    ['Voleybolda bir takım sahada kaç oyuncuyla oynar?', '6', '5', '7', '11'],
    ['Hentbolda bir takım sahada kaç oyuncuyla oynar (kaleci dahil)?', '7', '6', '11', '5'],
    ['Hangisi teniste bir Grand Slam turnuvası değildir?', 'Monte Carlo', 'Wimbledon', 'Roland Garros', 'US Open'],
    ['Wimbledon hangi zeminde oynanır?', 'Çim', 'Toprak', 'Sert kort', 'Halı'],
    ['Roland Garros hangi zeminde oynanır?', 'Toprak', 'Çim', 'Sert kort', 'Parke'],
    ['Olimpiyat bayrağında kaç halka vardır?', '5', '4', '6', '7'],
    ['Maraton koşusu kaç kilometredir?', '42,195', '21,1', '50', '10'],
    ['Türkiye 2002 FIFA Dünya Kupası\'nı kaçıncı sırada bitirdi?', 'Üçüncü', 'İkinci', 'Dördüncü', 'Çeyrek finalist'],
    ['Satrançta oyunu kazandıran hamleye ne denir?', 'Şah mat', 'Rok', 'Pat', 'Gambit'],
    ['"Cep Herkülü" lakaplı efsane Türk halterci kimdir?', 'Naim Süleymanoğlu', 'Halil Mutlu', 'Hamza Yerlikaya', 'Taner Sağır'],
    ['FIFA Dünya Kupası kaç yılda bir düzenlenir?', '4', '2', '3', '5'],
    ['2022 FIFA Dünya Kupası\'nı hangi ülke kazandı?', 'Arjantin', 'Fransa', 'Brezilya', 'Hırvatistan'],
    ['En çok Dünya Kupası kazanan ülke hangisidir?', 'Brezilya', 'Almanya', 'İtalya', 'Arjantin'],
    ['NBA hangi sporun ligidir?', 'Basketbol', 'Beyzbol', 'Buz hokeyi', 'Amerikan futbolu'],
    ['Formula 1\'de damalı bayrak neyi gösterir?', 'Yarışın bittiğini', 'Kaza olduğunu', 'Pite girmeyi', 'Yağmuru'],
    ['Sumo güreşi hangi ülkenin geleneksel sporudur?', 'Japonya', 'Çin', 'Kore', 'Moğolistan'],
    ['Kırkpınar Yağlı Güreşleri hangi ilde yapılır?', 'Edirne', 'Kırklareli', 'Bursa', 'Tekirdağ'],
    ['Masa tenisinde bir set kaç sayıda biter?', '11', '21', '15', '25'],
    ['Voleybolda bir set (tie-break hariç) kaç sayıda biter?', '25', '21', '15', '11'],
    ['Basketbolda üç sayı çizgisinin dışından atılan basket kaç sayıdır?', '3', '2', '4', '1'],
    ['Golfte bir deliği par\'ın bir vuruş altında bitirmeye ne denir?', 'Birdie', 'Bogey', 'Eagle', 'Albatros'],
    ['Boksta yere düşen sporcu için hakem kaça kadar sayar?', '10', '5', '3', '20'],
  ];
  quiz('spor', 'Spor Bilgisi', '⚽', 'Futboldan tenise, güreşten F1\'e spor bilgisi. 10 soru.', ctx => fromList(ctx, SPOR));

  /* ---------- 10. Hangi Kıtada? ---------- */
  const KITALAR = ['Afrika', 'Asya', 'Avrupa', 'Kuzey Amerika', 'Güney Amerika', 'Okyanusya'];
  const KITA = [['Mısır', 'Afrika'], ['Kenya', 'Afrika'], ['Nijerya', 'Afrika'], ['Fas', 'Afrika'], ['Etiyopya', 'Afrika'], ['Gana', 'Afrika'],
    ['Madagaskar', 'Afrika'], ['Peru', 'Güney Amerika'], ['Şili', 'Güney Amerika'], ['Kolombiya', 'Güney Amerika'],
    ['Venezuela', 'Güney Amerika'], ['Uruguay', 'Güney Amerika'], ['Bolivya', 'Güney Amerika'], ['Kanada', 'Kuzey Amerika'],
    ['Meksika', 'Kuzey Amerika'], ['Küba', 'Kuzey Amerika'], ['Guatemala', 'Kuzey Amerika'], ['Jamaika', 'Kuzey Amerika'],
    ['Moğolistan', 'Asya'], ['Nepal', 'Asya'], ['Vietnam', 'Asya'], ['Japonya', 'Asya'], ['Pakistan', 'Asya'], ['Sri Lanka', 'Asya'],
    ['Laos', 'Asya'], ['Portekiz', 'Avrupa'], ['Norveç', 'Avrupa'], ['Polonya', 'Avrupa'], ['Hırvatistan', 'Avrupa'],
    ['Estonya', 'Avrupa'], ['İzlanda', 'Avrupa'], ['Belçika', 'Avrupa'], ['Avustralya', 'Okyanusya'], ['Yeni Zelanda', 'Okyanusya'],
    ['Fiji', 'Okyanusya'], ['Papua Yeni Gine', 'Okyanusya'], ['Samoa', 'Okyanusya']];
  quiz('kita', 'Hangi Kıtada?', '🗺️', 'Ülke hangi kıtada? 10 soru, 6 saniye. Dünya haritası kafanda mı?', ctx =>
    U.shuffle(ctx.rng, KITA).slice(0, 10).map(([c, a]) => ({
      q: `${c} hangi kıtadadır?`, a,
      opts: U.shuffle(ctx.rng, [a, ...U.shuffle(ctx.rng, KITALAR.filter(k => k !== a)).slice(0, 3)]),
    })), 6);

  /* ---------- 11. Uzay ---------- */
  const UZAY = [
    ['Güneş\'e en yakın gezegen hangisidir?', 'Merkür', 'Venüs', 'Mars', 'Dünya'],
    ['Güneş Sistemi\'nin en sıcak gezegeni hangisidir?', 'Venüs', 'Merkür', 'Mars', 'Jüpiter'],
    ['Güneş\'e en uzak gezegen hangisidir?', 'Neptün', 'Uranüs', 'Plüton', 'Satürn'],
    ['Plüton 2006\'da hangi sınıfa alındı?', 'Cüce gezegen', 'Asteroit', 'Uydu', 'Kuyruklu yıldız'],
    ['Ay\'a ayak basan ilk insan kimdir?', 'Neil Armstrong', 'Yuri Gagarin', 'Buzz Aldrin', 'Michael Collins'],
    ['Uzaya çıkan ilk insan kimdir?', 'Yuri Gagarin', 'Neil Armstrong', 'John Glenn', 'Valentina Tereşkova'],
    ['Uzaya giden ilk Türk astronot kimdir?', 'Alper Gezeravcı', 'Tuva Cihangir Atasever', 'Cahit Arf', 'Aziz Sancar'],
    ['Güneş ışığı Dünya\'ya yaklaşık ne kadar sürede ulaşır?', '8 dakika', '8 saniye', '1 saat', '1 gün'],
    ['Ay, Dünya etrafındaki turunu yaklaşık ne kadar sürede tamamlar?', 'Yaklaşık 1 ay', '1 hafta', '1 yıl', '1 gün'],
    ['Samanyolu nedir?', 'Bir galaksi', 'Bir gezegen', 'Bir yıldız', 'Bir kuyruklu yıldız'],
    ['Büyük Kırmızı Leke hangi gezegendedir?', 'Jüpiter', 'Mars', 'Satürn', 'Neptün'],
    ['Güneş Sistemi\'nin en büyük volkanı Olympus Mons nerededir?', 'Mars', 'Venüs', 'Ay', 'Merkür'],
    ['Güneş\'ten sonra bize en yakın yıldız hangisidir?', 'Proxima Centauri', 'Sirius', 'Vega', 'Betelgeuse'],
    ['Gece gökyüzünün en parlak yıldızı hangisidir?', 'Sirius', 'Kutup Yıldızı', 'Vega', 'Antares'],
    ['Hubble nedir?', 'Uzay teleskobu', 'Uzay istasyonu', 'Roket', 'Mars aracı'],
    ['Güneş ne tür bir gök cismidir?', 'Yıldız', 'Gezegen', 'Galaksi', 'Uydu'],
    ['Mars\'ın uyduları hangileridir?', 'Phobos ve Deimos', 'Io ve Europa', 'Titan ve Rhea', 'Triton ve Nereid'],
    ['Satürn\'ün en büyük uydusu hangisidir?', 'Titan', 'Europa', 'Ganymede', 'Io'],
    ['Ekseni çok eğik olduğu için "yan yatmış" dönen gezegen hangisidir?', 'Uranüs', 'Neptün', 'Venüs', 'Merkür'],
    ['Gece ve gündüzü oluşturan hareket hangisidir?', 'Dünya\'nın kendi ekseni etrafında dönmesi', 'Dünya\'nın Güneş etrafında dönmesi', 'Ay\'ın dönmesi', 'Güneş\'in dönmesi'],
    ['Mevsimlerin oluşmasının temel nedeni nedir?', 'Dünya\'nın eksen eğikliği', 'Güneş\'e olan uzaklık', 'Ay\'ın çekimi', 'Rüzgârlar'],
  ];
  quiz('uzay', 'Uzay ve Gezegenler', '🪐', 'Gezegenler, yıldızlar ve astronotlar. Uzay bilgini test et!', ctx => fromList(ctx, UZAY));

  /* ---------- 12. Hangisi Önce? ---------- */
  const OLAY = [['Kavimler Göçü', 375], ['Batı Roma\'nın yıkılışı', 476], ['Hicret', 622], ['Malazgirt Savaşı', 1071],
    ['Magna Carta', 1215], ['Osmanlı\'nın kuruluşu', 1299], ['Kosova Savaşı', 1389], ['Ankara Savaşı', 1402],
    ['İstanbul\'un Fethi', 1453], ['Amerika\'nın keşfi', 1492], ['Çaldıran Savaşı', 1514], ['Mohaç Savaşı', 1526],
    ['Preveze Deniz Savaşı', 1538], ['II. Viyana Kuşatması', 1683], ['Lale Devri\'nin başlangıcı', 1718],
    ['ABD Bağımsızlık Bildirgesi', 1776], ['Fransız İhtilali', 1789], ['Waterloo Savaşı', 1815], ['Tanzimat Fermanı', 1839],
    ['I. Meşrutiyet', 1876], ['Wright Kardeşler\'in ilk uçuşu', 1903], ['II. Meşrutiyet', 1908], ['Titanik\'in batışı', 1912],
    ['I. Dünya Savaşı\'nın başlaması', 1914], ['Mustafa Kemal\'in Samsun\'a çıkışı', 1919], ['Cumhuriyet\'in ilanı', 1923],
    ['Harf Devrimi', 1928], ['II. Dünya Savaşı\'nın başlaması', 1939], ['Türkiye\'nin NATO\'ya girişi', 1952],
    ['Ay\'a ilk insanın ayak basması', 1969], ['Çernobil faciası', 1986], ['Berlin Duvarı\'nın yıkılışı', 1989],
    ['Sovyetler Birliği\'nin dağılması', 1991], ['İlk iPhone\'un tanıtılması', 2007]];
  reg({
    id: 'once', name: 'Hangisi Önce?', icon: '⏳', cat: 'Bilgi', better: 'high',
    desc: 'İki tarihî olay: hangisi daha önce oldu? 40 saniyede olabildiğince çok bil.',
    start(el, ctx) {
      const r = ctx.rng;
      U.binaryRush(el, ctx, 40, () => {
        let a, b;
        do { a = U.pick(r, OLAY); b = U.pick(r, OLAY); } while (Math.abs(a[1] - b[1]) < 3);
        return { html: `<div style="font-size:1.3rem;line-height:1.5"><span style="color:#b9a8ff">${a[0]}</span><br><small style="color:#9aa0c8">mı, yoksa</small><br><span style="color:#7fffe6">${b[0]}</span> mı?</div>`, ans: a[1] < b[1] ? 0 : 1 };
      }, ['⬅ Üstteki', 'Alttaki ➡']);
    },
  });

  /* ---------- 13. Bilgi: Doğru mu Yanlış mı? ---------- */
  const DY = [
    ['Ay\'ın kendi ışığı yoktur.', 1], ['Yunuslar memelidir.', 1], ['Penguenler uçamaz.', 1], ['Güneş bir yıldızdır.', 1],
    ['Sahra Çölü Afrika\'dadır.', 1], ['Venüs, Güneş Sistemi\'nin en sıcak gezegenidir.', 1], ['İstanbul iki kıta üzerindedir.', 1],
    ['Örümcekler böcek değildir.', 1], ['Elmas karbondan oluşur.', 1], ['İnsan kalbi 4 odacıklıdır.', 1],
    ['Domates botanik olarak bir meyvedir.', 1], ['Jüpiter, Güneş Sistemi\'nin en büyük gezegenidir.', 1],
    ['Mona Lisa, Louvre Müzesi\'ndedir.', 1], ['Işık sesten hızlıdır.', 1], ['Van Gölü sodalı bir göldür.', 1],
    ['Kutup ayılarının derisi siyahtır.', 1], ['Ahtapotların üç kalbi vardır.', 1], ['Atatürk Selanik\'te doğmuştur.', 1],
    ['Fatih Sultan Mehmet İstanbul\'u 21 yaşında fethetti.', 1], ['Bal, doğru saklanırsa çok uzun süre bozulmaz.', 1],
    ['Nil Nehri Afrika\'dadır.', 1], ['Türkiye 8 ülkeyle kara sınırına sahiptir.', 1],
    ['Çin Seddi uzaydan çıplak gözle görülebilir.', 0], ['Yarasalar kördür.', 0], ['Japonya\'nın başkenti Kyoto\'dur.', 0],
    ['Mars, Güneş\'e en yakın gezegendir.', 0], ['İnsanlar beyinlerinin yalnızca %10\'unu kullanır.', 0],
    ['Köpekbalıkları memelidir.', 0], ['Avustralya\'nın başkenti Sidney\'dir.', 0], ['Ses boşlukta yayılabilir.', 0],
    ['Altının simgesi Ag\'dir.', 0], ['Kanada\'nın başkenti Toronto\'dur.', 0], ['Develer hörgüçlerinde su depolar.', 0],
    ['Amazon Nehri Afrika\'dadır.', 0], ['İstiklal Marşı\'nı Namık Kemal yazmıştır.', 0], ['Pi sayısı tam olarak 3\'tür.', 0],
    ['Saf su 4 °C\'de donar.', 0], ['Yetişkin bir insanda 300 kemik vardır.', 0], ['Kelebeklerin 8 bacağı vardır.', 0],
    ['"Yıldızlı Gece"yi Leonardo da Vinci yapmıştır.', 0], ['Osmanlı Devleti 1453\'te kurulmuştur.', 0],
    ['Ay, Dünya\'dan büyüktür.', 0], ['Brezilya\'nın resmî dili İspanyolcadır.', 0], ['Satürn\'ün halkaları yoktur.', 0],
    ['Türkiye\'nin en kalabalık ili Ankara\'dır.', 0], ['Penisilini Marie Curie keşfetmiştir.', 0],
  ];
  reg({
    id: 'bilgidy', name: 'Bilgi: Doğru / Yanlış', icon: '🤔', cat: 'Bilgi', better: 'high',
    desc: 'Bilgi cümlesi doğru mu yanlış mı? 40 saniye. Bazıları şaşırtabilir!',
    start(el, ctx) {
      const order = U.shuffle(ctx.rng, DY); let k = 0;
      U.binaryRush(el, ctx, 40, () => {
        const [s, t] = order[k++ % order.length];
        return { html: `<div style="font-size:1.35rem;line-height:1.4;max-width:560px">${s}</div>`, ans: t ? 0 : 1 };
      }, ['✔ Doğru', '✖ Yanlış']);
    },
  });

  /* ---------- 14. Hayvanlar ---------- */
  const HAYVAN = [
    ['Dünyanın en büyük hayvanı hangisidir?', 'Mavi balina', 'Afrika fili', 'Balina köpekbalığı', 'Zürafa'],
    ['En uzun boylu kara hayvanı hangisidir?', 'Zürafa', 'Fil', 'Deve', 'Gergedan'],
    ['Kanguru doğal olarak hangi kıtada yaşar?', 'Avustralya', 'Afrika', 'Güney Amerika', 'Asya'],
    ['Gerçekten uçabilen tek memeli hangisidir?', 'Yarasa', 'Uçan sincap', 'Baykuş', 'Kolugo'],
    ['Örümceğin kaç bacağı vardır?', '8', '6', '10', '4'],
    ['Böceklerin kaç bacağı vardır?', '6', '8', '4', '10'],
    ['Ahtapotun kaç kolu vardır?', '8', '6', '10', '12'],
    ['Kurbağa yavrusuna ne denir?', 'İribaş', 'Tırtıl', 'Civciv', 'Buzağı'],
    ['Kelebeğin larvasına ne denir?', 'Tırtıl', 'İribaş', 'Kuzu', 'Yavru'],
    ['Hangisi bir sürüngendir?', 'Timsah', 'Kurbağa', 'Yunus', 'Semender'],
    ['Hangisi balık değildir?', 'Yunus', 'Hamsi', 'Levrek', 'Palamut'],
    ['Pandanın temel besini nedir?', 'Bambu', 'Balık', 'Bal', 'Okaliptüs'],
    ['Koalanın temel besini nedir?', 'Okaliptüs yaprağı', 'Bambu', 'Böcek', 'Meyve'],
    ['Bukalemunun en bilinen özelliği nedir?', 'Renk değiştirebilmesi', 'Uçabilmesi', 'Su altında nefes alması', 'Kış uykusu'],
    ['Devenin hörgücünde ne depolanır?', 'Yağ', 'Su', 'Kan', 'Süt'],
    ['Ankara keçisinin diğer adı nedir?', 'Tiftik keçisi', 'Kıl keçisi', 'Saanen keçisi', 'Dağ keçisi'],
    ['Kangal köpeği adını hangi ilimizin ilçesinden alır?', 'Sivas', 'Kars', 'Erzurum', 'Van'],
    ['Van kedisinin bilinen özelliği nedir?', 'Gözlerinin farklı renkte olabilmesi', 'Kuyruksuz olması', 'Tüysüz olması', 'Çok küçük olması'],
    ['Dalış sırasında dünyanın en hızlı hayvanı olan kuş hangisidir?', 'Gökdoğan', 'Kartal', 'Serçe', 'Albatros'],
    ['Hangisi kış uykusuna yatar?', 'Ayı', 'Kurt', 'Tilki', 'Geyik'],
    ['Balinalar nasıl nefes alır?', 'Akciğerleriyle', 'Solungaçlarıyla', 'Derileriyle', 'Nefes almazlar'],
    ['Hangisi otçuldur?', 'Zebra', 'Aslan', 'Kurt', 'Timsah'],
  ];
  quiz('hayvan', 'Hayvanlar Âlemi', '🦁', 'Hayvanlar hakkında ne kadar bilgilisin? 10 soru.', ctx => fromList(ctx, HAYVAN));

  /* ---------- 15. Buluşlar ve Mucitler ---------- */
  const MUCIT = [['Telefonu icat eden', 'Alexander Graham Bell'], ['Ampulü geliştirip yaygınlaştıran', 'Thomas Edison'],
    ['Hareketli harflerle matbaayı geliştiren', 'Johannes Gutenberg'], ['Evrensel çekim yasasını bulan', 'Isaac Newton'],
    ['Görelilik kuramını geliştiren', 'Albert Einstein'], ['Radyum ve polonyumu keşfeden', 'Marie Curie'],
    ['Dinamiti icat eden', 'Alfred Nobel'], ['Penisilini keşfeden', 'Alexander Fleming'], ['Kuduz aşısını geliştiren', 'Louis Pasteur'],
    ['Telsiz/radyo iletişiminin öncüsü', 'Guglielmo Marconi'], ['İlk motorlu uçağı uçuran', 'Wright Kardeşler'],
    ['World Wide Web\'i (WWW) icat eden', 'Tim Berners-Lee'], ['Evrim kuramını ortaya koyan', 'Charles Darwin'],
    ['Teleskopla Jüpiter\'in uydularını keşfeden', 'Galileo Galilei'], ['Güneş merkezli evren modelini savunan', 'Nikolaus Kopernik'],
    ['Buhar makinesini geliştiren', 'James Watt'], ['Alternatif akım sistemlerinin öncüsü', 'Nikola Tesla'],
    ['Kalıtım yasalarını bulan', 'Gregor Mendel'], ['"Cebir"in kurucusu sayılan', 'Harezmi'], ['"El-Kanun fi\'t-Tıb"ın yazarı', 'İbn-i Sina'],
    ['Otomatik makinelerin (sibernetik) öncüsü', 'El-Cezeri'], ['Galata Kulesi\'nden kanatlarla uçtuğu anlatılan', 'Hezarfen Ahmed Çelebi'],
    ['Mors alfabesini geliştiren', 'Samuel Morse'], ['Kan gruplarını keşfeden', 'Karl Landsteiner'], ['Dizel motorunu icat eden', 'Rudolf Diesel'],
    ['Behçet hastalığını tanımlayan', 'Hulusi Behçet'], ['Periyodik tabloyu düzenleyen', 'Dmitri Mendeleyev']];
  quiz('mucit', 'Buluşlar ve Mucitler', '💡', 'Kim neyi buldu? Bilim tarihinin büyük isimleri.', ctx => fromPairs(ctx, MUCIT, x => `${x} kimdir?`));

  /* ---------- 16. Para Birimleri ---------- */
  const PARA = [['Türkiye', 'Lira'], ['ABD', 'Dolar'], ['Japonya', 'Yen'], ['Birleşik Krallık', 'Sterlin'], ['Almanya', 'Euro'],
    ['Rusya', 'Ruble'], ['Çin', 'Yuan'], ['Hindistan', 'Rupi'], ['İsviçre', 'Frank'], ['Brezilya', 'Real'], ['Güney Kore', 'Won'],
    ['Suudi Arabistan', 'Riyal'], ['Meksika', 'Peso'], ['Polonya', 'Zloti'], ['İsveç', 'Kron'], ['Güney Afrika', 'Rand'],
    ['Azerbaycan', 'Manat'], ['Ukrayna', 'Grivna'], ['Macaristan', 'Forint'], ['Kuveyt', 'Dinar'], ['Gürcistan', 'Lari'],
    ['Kazakistan', 'Tenge'], ['Endonezya', 'Rupiah'], ['Tayland', 'Baht'], ['Vietnam', 'Dong'], ['İsrail', 'Şekel'], ['Çekya', 'Koruna']];
  quiz('para', 'Para Birimleri', '💰', 'Hangi ülke hangi parayı kullanıyor? 10 soru, 8 saniye.', ctx => fromPairs(ctx, PARA, x => `${x} ülkesinin para birimi nedir?`), 8);

  /* ---------- 17. Doğru Yazım ---------- */
  const YAZIM = [['herkes', 'herkez'], ['yalnız', 'yanlız'], ['yanlış', 'yalnış'], ['şoför', 'şöför'], ['makine', 'makina'],
    ['eşofman', 'eşortman'], ['orijinal', 'orjinal'], ['sürpriz', 'süpriz'], ['egzoz', 'egsoz'], ['tıraş', 'traş'],
    ['antrenman', 'antreman'], ['hiçbir', 'hiç bir'], ['birçok', 'bir çok'], ['pek çok', 'pekçok'], ['her şey', 'herşey'],
    ['bir şey', 'birşey'], ['doküman', 'döküman'], ['laboratuvar', 'labaratuvar'], ['aksesuar', 'aksesuvar'], ['sezaryen', 'sezeryan'],
    ['pantolon', 'pantalon'], ['fermuar', 'fermuvar'], ['rötar', 'rotar'], ['unvan', 'ünvan'], ['metot', 'metod'],
    ['kılavuz', 'klavuz'], ['şarj', 'şarz'], ['puan', 'puvan'], ['bilumum', 'bilimum'], ['ya da', 'yada'], ['maalesef', 'malesef'],
    ['inşallah', 'inşaallah'], ['pardösü', 'pardesü'], ['eşarp', 'eşarb'], ['kuaför', 'kuafför'], ['hiyerarşi', 'hiyerarşı'],
    ['yapıyor musun', 'yapıyormusun'], ['sandviç', 'sandaviç'], ['çikolata', 'çukulata'], ['entelektüel', 'entellektüel']];
  reg({
    id: 'yazim', name: 'Doğru Yazım', icon: '✍️', cat: 'Bilgi', better: 'high',
    desc: 'İki yazımdan doğru olanı seç (TDK). 40 saniye, hızlı ol!',
    start(el, ctx) {
      const r = ctx.rng, order = U.shuffle(r, YAZIM); let k = 0;
      U.binaryRush(el, ctx, 40, () => {
        const [ok, bad] = order[k++ % order.length], left = r() < 0.5;
        const [L, R] = left ? [ok, bad] : [bad, ok];
        return { html: `<span style="color:#b9a8ff">${L}</span>&nbsp;&nbsp;<small style="color:#9aa0c8">/</small>&nbsp;&nbsp;<span style="color:#7fffe6">${R}</span>`, ans: left ? 0 : 1 };
      }, ['⬅ Sol doğru', 'Sağ doğru ➡']);
    },
  });

  /* ---------- 18. Sanat ve Müzik ---------- */
  const SANAT = [
    ['"Yıldızlı Gece" tablosunun ressamı kimdir?', 'Van Gogh', 'Claude Monet', 'Pablo Picasso', 'Salvador Dali'],
    ['"Guernica" tablosunun ressamı kimdir?', 'Pablo Picasso', 'Salvador Dali', 'Francisco Goya', 'Henri Matisse'],
    ['"Son Akşam Yemeği" freskini kim yapmıştır?', 'Leonardo da Vinci', 'Michelangelo', 'Rafael', 'Botticelli'],
    ['Sistina Şapeli\'nin tavan fresklerini kim yapmıştır?', 'Michelangelo', 'Leonardo da Vinci', 'Rembrandt', 'Caravaggio'],
    ['"Kaplumbağa Terbiyecisi" tablosunun ressamı kimdir?', 'Osman Hamdi Bey', 'Şeker Ahmet Paşa', 'İbrahim Çallı', 'Fikret Mualla'],
    ['Eriyen saatlerle ünlü "Belleğin Azmi" tablosu kimindir?', 'Salvador Dali', 'René Magritte', 'Pablo Picasso', 'Joan Miró'],
    ['"Çığlık" tablosunun ressamı kimdir?', 'Edvard Munch', 'Van Gogh', 'Gustav Klimt', 'Paul Cézanne'],
    ['"İnci Küpeli Kız" tablosunun ressamı kimdir?', 'Johannes Vermeer', 'Rembrandt', 'Rubens', 'Jan van Eyck'],
    ['"Venüs\'ün Doğuşu" tablosunun ressamı kimdir?', 'Sandro Botticelli', 'Rafael', 'Tiziano', 'Leonardo da Vinci'],
    ['"Düşünen Adam" heykeli kimin eseridir?', 'Auguste Rodin', 'Michelangelo', 'Bernini', 'Antonio Canova'],
    ['"Neşeye Övgü" bölümüyle ünlü 9. Senfoni\'nin bestecisi kimdir?', 'Beethoven', 'Mozart', 'Bach', 'Chopin'],
    ['"Sihirli Flüt" operasının bestecisi kimdir?', 'Mozart', 'Verdi', 'Wagner', 'Puccini'],
    ['"Dört Mevsim" adlı eserin bestecisi kimdir?', 'Antonio Vivaldi', 'Bach', 'Haydn', 'Handel'],
    ['"Yunus Emre Oratoryosu"nu besteleyen Türk Beşleri üyesi kimdir?', 'Ahmet Adnan Saygun', 'Cemal Reşit Rey', 'Ulvi Cemal Erkin', 'Hasan Ferit Alnar'],
    ['Mimar Sinan\'ın "ustalık eserim" dediği cami hangisidir?', 'Selimiye Camii', 'Süleymaniye Camii', 'Şehzade Camii', 'Sultanahmet Camii'],
    ['Sultanahmet Camii\'nin mimarı kimdir?', 'Sedefkâr Mehmed Ağa', 'Mimar Sinan', 'Mimar Kemaleddin', 'Davud Ağa'],
    ['Bağlama hangi tür çalgıdır?', 'Telli', 'Üflemeli', 'Vurmalı', 'Tuşlu'],
    ['Ney hangi tür çalgıdır?', 'Üflemeli', 'Telli', 'Vurmalı', 'Yaylı'],
    ['Standart bir piyanoda kaç tuş vardır?', '88', '76', '64', '100'],
    ['Mona Lisa hangi müzede sergilenir?', 'Louvre', 'British Museum', 'Prado', 'Uffizi'],
    ['"Kış Uykusu" filmiyle Altın Palmiye kazanan yönetmen kimdir?', 'Nuri Bilge Ceylan', 'Fatih Akın', 'Zeki Demirkubuz', 'Ferzan Özpetek'],
    ['Temel müzik notaları (do, re, mi...) kaç tanedir?', '7', '8', '5', '12'],
  ];
  quiz('sanat', 'Sanat ve Müzik', '🎨', 'Ressamlar, besteciler, mimarlar. Kültür sanat sorusu!', ctx => fromList(ctx, SANAT));

  /* ---------- 19. Eş ve Zıt Anlam ---------- */
  const ES = [['siyah', 'kara'], ['beyaz', 'ak'], ['cevap', 'yanıt'], ['okul', 'mektep'], ['sözlük', 'lügat'], ['doktor', 'hekim'],
    ['misafir', 'konuk'], ['hediye', 'armağan'], ['imkân', 'olanak'], ['yüzyıl', 'asır'], ['kelime', 'sözcük'], ['neden', 'sebep'],
    ['millet', 'ulus'], ['örnek', 'misal'], ['ilim', 'bilim'], ['yıl', 'sene'], ['ırmak', 'nehir'], ['kuvvet', 'güç'],
    ['hayat', 'yaşam'], ['fakir', 'yoksul'], ['sınav', 'imtihan'], ['istek', 'arzu'], ['zafer', 'utku'], ['ihtiyar', 'yaşlı']];
  const ZIT = [['uzun', 'kısa'], ['sıcak', 'soğuk'], ['ağır', 'hafif'], ['erken', 'geç'], ['gece', 'gündüz'], ['eski', 'yeni'],
    ['dost', 'düşman'], ['ileri', 'geri'], ['açık', 'kapalı'], ['kolay', 'zor'], ['cesur', 'korkak'], ['alçak', 'yüksek'],
    ['ince', 'kalın'], ['savaş', 'barış'], ['dar', 'geniş'], ['ıslak', 'kuru'], ['iç', 'dış'], ['cimri', 'cömert'],
    ['hızlı', 'yavaş'], ['tembel', 'çalışkan'], ['zengin', 'fakir'], ['acı', 'tatlı']];
  quiz('esanlam', 'Eş ve Zıt Anlam', '🔁', 'Kelimenin eş ya da zıt anlamlısını bul. Dikkat, soru tipi değişiyor!', ctx => {
    const es = fromPairs(ctx, ES, x => `"${x}" kelimesinin EŞ anlamlısı hangisidir?`, 5);
    const zit = fromPairs(ctx, ZIT, x => `"${x}" kelimesinin ZIT anlamlısı hangisidir?`, 5);
    return U.shuffle(ctx.rng, [...es, ...zit]);
  }, 8);

  /* ---------- 20. Türkiye'yi Tanı ---------- */
  const TR = [
    ['Tamamı Türkiye sınırları içinde kalan en uzun nehir hangisidir?', 'Kızılırmak', 'Fırat', 'Sakarya', 'Yeşilırmak'],
    ['Yüzölçümü en büyük ilimiz hangisidir?', 'Konya', 'Sivas', 'Ankara', 'Erzurum'],
    ['Nüfusu en kalabalık ilimiz hangisidir?', 'İstanbul', 'Ankara', 'İzmir', 'Bursa'],
    ['Türkiye kaç coğrafi bölgeye ayrılır?', '7', '6', '8', '5'],
    ['Pamukkale travertenleri hangi ildedir?', 'Denizli', 'Aydın', 'Muğla', 'Afyonkarahisar'],
    ['Nemrut Dağı\'ndaki dev heykeller hangi ildedir?', 'Adıyaman', 'Malatya', 'Şanlıurfa', 'Van'],
    ['Göbeklitepe hangi ildedir?', 'Şanlıurfa', 'Mardin', 'Gaziantep', 'Diyarbakır'],
    ['Sümela Manastırı hangi ildedir?', 'Trabzon', 'Rize', 'Artvin', 'Giresun'],
    ['Efes Antik Kenti hangi ildedir?', 'İzmir', 'Aydın', 'Manisa', 'Denizli'],
    ['Truva Antik Kenti hangi ildedir?', 'Çanakkale', 'Balıkesir', 'İzmir', 'Edirne'],
    ['Peri bacalarıyla ünlü bölge hangisidir?', 'Kapadokya', 'Trakya', 'Çukurova', 'Likya'],
    ['Çay tarımının en yoğun yapıldığı il hangisidir?', 'Rize', 'Trabzon', 'Ordu', 'Bolu'],
    ['Tuz Gölü hangi bölgededir?', 'İç Anadolu', 'Ege', 'Akdeniz', 'Doğu Anadolu'],
    ['Ankara hangi yıl başkent oldu?', '1923', '1920', '1919', '1924'],
    ['Türkiye\'nin en uzun kara sınırı hangi ülkeyledir?', 'Suriye', 'İran', 'Irak', 'Yunanistan'],
    ['Türkiye kaç ülkeyle kara sınırına sahiptir?', '8', '6', '7', '9'],
    ['Hangisi Türkiye\'yi çevreleyen denizlerden değildir?', 'Kızıldeniz', 'Marmara Denizi', 'Ege Denizi', 'Karadeniz'],
    ['Mevlana Müzesi hangi ildedir?', 'Konya', 'Karaman', 'Kayseri', 'Bursa'],
    ['Ani Harabeleri hangi ildedir?', 'Kars', 'Ardahan', 'Iğdır', 'Ağrı'],
    ['Uludağ hangi ildedir?', 'Bursa', 'Bolu', 'Kocaeli', 'Balıkesir'],
    ['Fındık üretimiyle en çok bilinen bölge hangisidir?', 'Karadeniz', 'Akdeniz', 'Ege', 'İç Anadolu'],
    ['Erciyes Dağı hangi ildedir?', 'Kayseri', 'Niğde', 'Sivas', 'Nevşehir'],
  ];
  quiz('turkiye', 'Türkiye\'yi Tanı', '🏔️', 'İller, dağlar, göller, tarihî yerler. Memleketini ne kadar tanıyorsun?', ctx => fromList(ctx, TR));

  /* ---------- 21. Ünlü Kim? ---------- */
  const UNLU = [
    ['2015 Nobel Kimya Ödülü\'nü kazanan Türk bilim insanı', 'Aziz Sancar', 'Cahit Arf', 'Gazi Yaşargil', 'Oktay Sinanoğlu'],
    ['"Arf invaryantı" ile tanınan, 10 TL banknotunda yer alan matematikçi', 'Cahit Arf', 'Ali Kuşçu', 'Aziz Sancar', 'Kerim Erim'],
    ['Mikrocerrahinin babası sayılan Türk beyin cerrahı', 'Gazi Yaşargil', 'Aziz Sancar', 'Hulusi Behçet', 'Cemil Topuzlu'],
    ['"Uzun ince bir yoldayım" türküsüyle bilinen halk ozanı', 'Âşık Veysel', 'Neşet Ertaş', 'Karacaoğlan', 'Pir Sultan Abdal'],
    ['"Bozkırın Tezenesi" olarak anılan halk müziği ustası', 'Neşet Ertaş', 'Âşık Veysel', 'Barış Manço', 'Cem Karaca'],
    ['"Adam Olacak Çocuk" programıyla da sevilen rock müzisyeni', 'Barış Manço', 'Cem Karaca', 'Erkin Koray', 'Zeki Müren'],
    ['Apple\'ın kurucularından', 'Steve Jobs', 'Bill Gates', 'Elon Musk', 'Jeff Bezos'],
    ['Microsoft\'un kurucularından', 'Bill Gates', 'Steve Jobs', 'Larry Page', 'Jeff Bezos'],
    ['Hindistan bağımsızlığının şiddetsiz direniş lideri', 'Mahatma Gandhi', 'Jawaharlal Nehru', 'Nelson Mandela', 'Martin Luther King'],
    ['Güney Afrika\'nın ilk siyahi devlet başkanı', 'Nelson Mandela', 'Desmond Tutu', 'Kofi Annan', 'Mahatma Gandhi'],
    ['"Bir hayalim var" konuşmasıyla tanınan sivil haklar lideri', 'Martin Luther King', 'Malcolm X', 'Barack Obama', 'Nelson Mandela'],
    ['Fizik ve Kimya alanlarında Nobel kazanan bilim insanı', 'Marie Curie', 'Albert Einstein', 'Niels Bohr', 'Max Planck'],
    ['Moğol İmparatorluğu\'nun kurucusu', 'Cengiz Han', 'Timur', 'Attila', 'Kubilay Han'],
    ['"Tanrının Kırbacı" olarak anılan Avrupa Hun hükümdarı', 'Attila', 'Cengiz Han', 'Mete Han', 'Bumin Kağan'],
    ['Göktürk Devleti\'nin kurucusu', 'Bumin Kağan', 'Bilge Kağan', 'Mete Han', 'Kutluk Kağan'],
    ['"Divânu Lugâti\'t-Türk"ün yazarı', 'Kaşgarlı Mahmud', 'Yusuf Has Hacib', 'Edip Ahmet', 'Ahmet Yesevi'],
    ['"Kutadgu Bilig"in yazarı', 'Yusuf Has Hacib', 'Kaşgarlı Mahmud', 'Ahmet Yesevi', 'Yunus Emre'],
    ['Süleymaniye ve Selimiye camilerinin mimarı', 'Mimar Sinan', 'Sedefkâr Mehmed Ağa', 'Mimar Kemaleddin', 'Davud Ağa'],
    ['Ünlü dünya haritası ve "Kitab-ı Bahriye" ile bilinen Osmanlı denizcisi', 'Piri Reis', 'Barbaros Hayreddin', 'Turgut Reis', 'Seydi Ali Reis'],
    ['Kara delik çalışmalarıyla bilinen, "Zamanın Kısa Tarihi" kitabının yazarı', 'Stephen Hawking', 'Carl Sagan', 'Richard Feynman', 'Albert Einstein'],
    ['Türkiye\'nin ilk kadın savaş pilotu', 'Sabiha Gökçen', 'Halide Edib', 'Afet İnan', 'Bedriye Tahir'],
  ];
  quiz('unlu', 'Ünlü Kim?', '🕵️', 'İpucunu oku, kim olduğunu bul. Bilim, sanat ve tarihten ünlüler.',
    ctx => fromList(ctx, UNLU).map(o => ({ ...o, q: `Kim? ${o.q}` })), 12);

  /* ---------- 22. Hangi Ülke Büyük? ---------- */
  const ALAN = [['Rusya', 17098], ['Kanada', 9985], ['ABD', 9834], ['Çin', 9597], ['Brezilya', 8516], ['Avustralya', 7692],
    ['Hindistan', 3287], ['Arjantin', 2780], ['Kazakistan', 2725], ['Cezayir', 2382], ['Suudi Arabistan', 2150], ['Meksika', 1964],
    ['Endonezya', 1905], ['İran', 1648], ['Moğolistan', 1564], ['Peru', 1285], ['Mısır', 1002], ['Nijerya', 924], ['Pakistan', 882],
    ['Türkiye', 784], ['Şili', 756], ['Ukrayna', 604], ['İspanya', 506], ['İsveç', 450], ['Japonya', 378], ['Almanya', 357],
    ['Finlandiya', 338], ['Polonya', 313], ['İtalya', 301], ['Birleşik Krallık', 243], ['Romanya', 238], ['Yunanistan', 132],
    ['Bulgaristan', 111], ['Portekiz', 92], ['Azerbaycan', 87], ['Avusturya', 84], ['İrlanda', 70], ['Gürcistan', 70],
    ['Hollanda', 42], ['Belçika', 31], ['Kıbrıs', 9.3], ['Lüksemburg', 2.6], ['Malta', 0.3], ['Monako', 0.002]];
  reg({
    id: 'ulkealan', name: 'Hangi Ülke Büyük?', icon: '📐', cat: 'Bilgi', better: 'high',
    desc: 'Yüzölçümü daha büyük olan ülkeyi seç. 40 saniye. Haritalar yanıltabilir!',
    start(el, ctx) {
      const r = ctx.rng;
      U.binaryRush(el, ctx, 40, () => {
        let a, b;
        do { a = U.pick(r, ALAN); b = U.pick(r, ALAN); } while (a === b || Math.max(a[1], b[1]) / Math.min(a[1], b[1]) < 1.2);
        return { html: `<span style="color:#b9a8ff">${a[0]}</span>&nbsp;&nbsp;<small style="color:#9aa0c8">vs</small>&nbsp;&nbsp;<span style="color:#7fffe6">${b[0]}</span>`, ans: a[1] > b[1] ? 0 : 1 };
      }, ['⬅ Sol', 'Sağ ➡']);
    },
  });

  /* ---------- 23. Sayı Dizisi ---------- */
  reg({
    id: 'sayidizi', name: 'Sayı Dizisi', icon: '🔢', cat: 'Bilgi', better: 'high',
    desc: 'Dizideki kuralı bul, sıradaki sayıyı seç. 10 soru, 15 saniye.',
    start(el, ctx) {
      const r = ctx.rng;
      const gens = [
        () => { const a = U.ri(r, 1, 20), d = U.ri(r, 2, 9); return Array.from({ length: 6 }, (_, i) => a + d * i); },
        () => { const a = U.ri(r, 1, 5), m = U.ri(r, 2, 3); return Array.from({ length: 6 }, (_, i) => a * m ** i); },
        () => { const s = U.ri(r, 1, 6); return Array.from({ length: 6 }, (_, i) => (s + i) ** 2); },
        () => { let x = U.ri(r, 1, 4), y = U.ri(r, 1, 5); const o = [x, y]; while (o.length < 6) o.push(o.at(-1) + o.at(-2)); return o; },
        () => { const a = U.ri(r, 1, 10), d = U.ri(r, 1, 4); const o = [a]; for (let i = 1; i < 6; i++) o.push(o.at(-1) + d * i); return o; },
        () => { const a = U.ri(r, 10, 30), p = U.ri(r, 3, 9), q = U.ri(r, 1, p - 1); const o = [a]; for (let i = 1; i < 6; i++) o.push(o.at(-1) + (i % 2 ? p : -q)); return o; },
        () => { const a = U.ri(r, 60, 120), d = U.ri(r, 3, 11); return Array.from({ length: 6 }, (_, i) => a - d * i); },
      ];
      const qs = Array.from({ length: 10 }, (_, i) => {
        const s = gens[i < 7 ? i : U.ri(r, 0, gens.length - 1)]();
        const ans = s[5], diff = Math.max(1, Math.abs(s[5] - s[4]));
        const cand = U.shuffle(r, [ans + 1, ans - 1, ans + diff, ans - diff, ans + 2, ans * 2, ans + diff + 1]).filter(v => v !== ans && v >= 0);
        const wrong = [...new Set(cand)].slice(0, 3).map(String);
        return { q: s.slice(0, 5).join(',  ') + ',  ?', a: String(ans), opts: U.shuffle(r, [String(ans), ...wrong]) };
      });
      U.mcRounds(el, ctx, U.shuffle(r, qs), 15);
    },
  });

  /* ---------- 24. Bilgi Merdiveni (tek hata = elenme) ---------- */
  reg({
    id: 'merdiven', name: 'Bilgi Merdiveni', icon: '🪜', cat: 'Bilgi', better: 'high',
    desc: 'Her konudan karışık sorular. Tek yanlış ya da süre biterse oyun biter. Kaç basamak çıkabilirsin?',
    start(el, ctx) {
      const r = ctx.rng, perQ = 12;
      const pool = U.shuffle(r, [...TARIH, ...BILIM, ...UZAY, ...SPOR, ...HAYVAN, ...SANAT, ...TR, ...UNLU])
        .map(([q, a, ...w]) => ({ q, a, opts: U.shuffle(r, [a, ...w]) }));
      let step = 0, locked = true, tStart = 0, cur;
      const info = h('div', { class: 'hint' }), qEl = h('div', { class: 'q' });
      const fill = h('i'), bar = h('div', { class: 'bar' }, fill), opts = h('div', { class: 'opts' });
      el.append(info, qEl, bar, opts, h('div', { class: 'hint' }, 'Tek yanlışta elenirsin! 1-4 tuşlarıyla da cevap verebilirsin.'));
      const end = () => ctx.finish(step, `${step} basamak`);
      function next() {
        if (step >= pool.length) return end();
        cur = pool[step]; locked = false;
        info.textContent = `🪜 ${step + 1}. basamak`;
        qEl.textContent = cur.q; opts.innerHTML = '';
        cur.opts.forEach((o, k) => opts.append(h('button', { class: 'opt', onclick: () => answer(k) }, `${k + 1}. ${o}`)));
        tStart = Date.now();
      }
      function answer(k) {
        if (locked) return; locked = true;
        const btns = [...opts.children], ok = cur.opts.indexOf(cur.a);
        btns[ok].classList.add('ok');
        if (k === ok) { step++; U.beep(660 + Math.min(step, 20) * 20); ctx.timeout(next, 800); }
        else { if (k != null) btns[k].classList.add('no'); U.beep(160, .35, 'square'); ctx.timeout(end, 1400); }
      }
      ctx.interval(() => {
        const left = locked ? 0 : Math.max(0, perQ - (Date.now() - tStart) / 1000);
        fill.style.width = (left / perQ * 100) + '%';
        ctx.hud({ 'Basamak': step });
        if (!locked && left <= 0) answer(null);
      }, 100);
      ctx.key(e => { const n = +e.key; if (n >= 1 && n <= 4) answer(n - 1); });
      next();
    },
  });
})();
