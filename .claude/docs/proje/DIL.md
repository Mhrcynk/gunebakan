# Dil: Türkçe ve İngilizce

Kullanıcı kararı (31 Aralık 2026): Günebakan, Sigarayı Bırak, Kitap Oku, İngilizce Öğren, Spor Yap, bildirimler, davet, giriş ve gizlilik sayfaları iki dildedir. Günebakan adı iki dilde aynıdır, yan uygulamaların adı çevrilir (1 Ocak 2027: Quit Smoking, Learn English, Read Books, Work Out; `ortak/adlar.js`). Resmî tatiller, TL ve 171 iki dilde de Türkiye'ye göre kalır.

## Yazı nasıl yazılır
- Görünen her yazı yazıldığı yerde iki dilde durur: `iki('Bugün', 'Today')` (`ortak/dil.js`, yan uygulamalarda `Dock.iki`). Tek dilde kalan yazı `iki-dil.test.ts` içinde yakalanır ve yayını durdurur.
- `src`, `ortak` ve `public/gecer/kayit.js` içinde açılışta bir kez hesaplanan liste olmaz, işlev ya da `get` yazılır: gönderici aynı turda iki dilde konuşur (`dilIle`).
- Sayı ve tarih elle yazılmaz: `cogul(n, 'day')`, `sayi`, `kacinci`, `gunYaz`, `gundeYaz`, `uzunGun`, `aralik`, `kisaAralik`, `vele`. Türkçe ek alan sözcüğün eki iki dilde de cümlenin içinde kalır.
- İngilizcesi de kısa tutulur: yan yana satırların açıklaması 375 genişlikte tek satırdır (`satir.test.ts` iki dile de bakar).
- Amerikan İngilizcesi, "Wednesday, April 7", 24 saat, hafta pazartesi başlar, kesme işareti ’, cümlede tire yok.
- Bir işin tek adı vardır: zincir chain, halka ring, parça piece, ışın ray, Yaptım I did it, Direndim I resisted, izin day off, Birlikte Together, Ben Me, Defter notebook, dalga wave, Canım çekti I have a craving, Kumbara Savings, raf shelf.

## Seçim
- Ben, "Görünüm ve dil" ve karşılamanın altındaki düğme. Seçim bu cihazda durur: `dil/v1`, dört uygulama aynı anahtarı okur. Yedeğe ve hesaba girmez.
- Seçilmediyse: cihazda kaydı olan Türkçe kalır, yeni gelenin telefonunun diline bakılır (Türkçe değilse İngilizce). İlk açılışta yazılır, sonra kendiliğinden değişmez (`dilBul`).
- Tarayıcıda değişince sayfa bir kez yenilenir (`language.web.ts`), telefonda ekranlar yeniden çizilir (`language.ts`).

## Bildirim
- Dil `cihazlar.<kod>.dil` alanındadır, uygulama açılınca yazılır. Gönderici her bildirimi iki dilde kurar, her cihaz kendi dilinde alır; anahtar aynı olduğu için bir kişiye iki kez gitmez. Alan yoksa Türkçe.
- Sigarayı Bırak'ın takvim dosyaları: `public/gecer/hatirlat/en/`.

## Yan uygulamalardan gelen özet
- `yan.<uygulama>` içindeki `haftalar`, `aylar`, `izler` Türkçedir, İngilizceleri yanındaki `en` içinde aynı adlarla durur. İkisini de yan uygulama birlikte yazar, Günebakan `noteOf` ile okur (`sisters.ts`). İngilizcesi daha yazılmamışsa Türkçesi görünür.

## İngilizce Öğren
- `icerik-en.json`, `icerik.json` üstüne serilir (`Kayit.dildeki`): kelimenin Türkçesi yerine kısa İngilizce açıklaması, cümlenin Türkçesi yerine ne söyleneceği. Açıklamada kelimenin kendisi geçmez, iki kelimenin açıklaması aynı olmaz (test). Boşluk sorusunda açıklama ipucu olarak durur.
- Yeni hafta eklenince iki dosyaya da yazılır, sonra `veri.js` üretilir.

## Sayfalar
- Davet: `public/davet/` iki dilde konuşur. İngilizce kullananın gönderdiği bağlantı `/davet/en/` adresidir, mesajlaşma uygulamasındaki önizlemesi İngilizce olsun diye; `araclar/logolar.mjs` üretir, elle değiştirilmez.
- Gizlilik: iki bölüm aynı maddeleri taşır (test sayar). Biri değişince öteki de değişir.
