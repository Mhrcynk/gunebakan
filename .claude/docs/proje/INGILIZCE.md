# İngilizce Öğren (yan uygulama)

İngilizce öğrenme uygulaması. Günebakan'dan ayrı, aynı adresin altında duran bir sayfa: `public/ingilizce/`, yayında `/gunebakan/ingilizce/`. Çatı kullanmaz. Adı 1 Ocak 2027'de Dile Gel'den değişti (İngilizcede Learn English). Logoyu kullanıcı seçti (29 Aralık 2026): konuşma balonu olan halka (`logo.svg`; simgeler ondan üretilir).

- **Seviyeler:** A1, A2, B1, B2, C1, C2 (`icerik.json` içinde `seviyeler`). Kullanıcı 30 Aralık 2026'da onayladı. Her seviyenin kendi haftaları ve halkası vardır; seviye değişince kelimeler ve bitmiş adımlar durur. Seçim `ayar.seviye` alanındadır.
- **Seviye testi:** `test`, her seviyede 3 kelime, 3 boşluklu cümle, 2 dinleme (48 soru). `Kayit.siradaki` her cevaptan sonra kişinin yerini yeniden tahmin eder ve o seviyeden sorar: A2'den başlar, bir cevapla en çok bir seviye ilerler, 12 ile 24 soru arasında biter. "Bilmiyorum" tahminden sayılmaz. `seviyeBul` emin olunmayan yerde alttaki seviyeyi verir. Sonuç `sinav[tarih]` olarak hesaba yazılır. Son sözü kullanıcı söyler. Konuşma ölçülmez, sınav belgesi yerine geçmez, ekranda da böyle yazar.
- **Plan:** Haftada bir konu, beş adım. Adları değişmedi, içleri dil öğretiminde dört eşit pay ölçütüne (anlayarak dinleme/okuma, anlatma, dile çalışma, akıcılık; Nation) göre yeniden kuruldu:
  1. Dinle: önce yazısız dinlenir, anlama sorusu bilinince yazı açılır. Türkçesi A1-B1'de açık, B2'den sonra istenince.
  2. Kur: haftanın tek kalıbı iki satır Türkçe açıklamayla, sonra beş cümle.
  3. Söyle: Türkçesinden İngilizcesi söylenir, sonra aslıyla karşılaştırılır.
  4. Değiştir: haftanın kelimeleri yeni bir metinde geçer, soru, sonra kendi cümlesi (A1'de parçalardan kurulur).
  5. Konuş: kendi hikâyesi üç kez anlatılır (süreler `konus.sure`), sonuncudan önce örnek dinlenir ki hata yerleşmesin. İlk ve son kayıt karşılaştırılır.
- **Kelimeler:** Günde 4. `Biliyorum` denen kelime 16 gün sonra bir kez sorulur, yerine önce geçmiş günden kalan, yoksa `yedek` listesinden yenisi gelir. Öğrenilen kelime 1, 3, 7, 16, 35, 80, 180 gün aralıklarla solar. Unutulan kelime başa döner. Bir oturumda en çok 15 kelime sorulur.
- **İçerik:** `icerik.json`, metinleri Claude yazdı. A1'de öğretilmemiş kelime kullanan cümleyi `ingilizce.test.ts` yakalar ve yayını durdurur. Üst seviyelerde kelime sıklığı wordfreq ile bakıldı, haftanın kelimelerinin en az 12'sinin o haftanın metinlerinde geçtiği denetlenir. Yazım Amerikan İngilizcesidir. Bir İngilizce öğretmeni henüz okumadı.
- **İngilizce arayüz:** `icerik-en.json` kelime ve cümlelerin Türkçesi yerine geçer (DIL.md). Yeni hafta iki dosyaya da yazılır.
- **Yeni hafta eklemek:** `seviyeler.<S>.haftalar` dizisine girer. Program şimdilik ilk haftayı açar (`haftayiKur`), ikinci hafta eklenince hangi haftanın açılacağı da yazılmalıdır. Kayıttaki ad `Kayit.haftaAdi`: A1'inki `1`, ötekiler `A2-1` gibi.
- **Boşluk sorusu:** Yeni kelimelerin elle seçilmiş üç yanlış şıkkı vardır (`yanlis`). A1'de eski yol sürer: `uyar` listesindekiler aynı boşluğa da uyar, şık olarak çıkmaz. Kelime cümlede ek almışsa görünen biçimi `b` alanındadır (ban, banned). Cümle kurmada doğru olan öbür sıralar `baska` içindedir.
- **Kelime testi:** `olcum`, 600'lük beş sıklık diliminden onar kelime (ilk 3.000). Bir dilimde en çok iki doğru çıkarsa biter. Üç yanlış bir doğruyu götürür (`Kayit.tahmin`). 90 gün sonra ana ekranda yeniden önerilir.
- **Ses:** `ses/` klasöründe ElevenLabs (eleven_v4) ile üretilmiş 482 kayıt. Kelimeler ve örnekler Bella. Konuşmada kullanıcının yerindeki ses A1-B1'de Eric, B2'den sonra Bella. Yeni kayıtlar yazıya döküldü, metinle aynı çıktı. `ses/liste.json` metni dosyaya bağlar, eksik ses varsa test yayını durdurur. Yalnızca seçili seviyenin sesleri önceden iner. Dosya inmezse cihazın kendi sesi konuşur. İçerik değişince sesi de yeniden üretilir.
- **Kullanıcının kayıtları:** Hikâyenin ilk kaydı (`A2-1-hikaye-ilk`) hiç silinmez, son denemenin ilki `-bir`, sonuncusu `-son` ekiyle durur. Yalnızca cihazda (IndexedDB `ingilizce`), hesaba gitmez.

## Kayıt ve hesap
- Cihazda `ingilizce/v1` (biçim 2). Eski biçimi `Kayit.onar` açar. Seviyelerden önce ders yapmış olan A1'de sayılır, seviyesini seçene kadar ana ekranda bunu öneren satır durur. Yarım kalan alıştırma (`gun`) cihazda kalır, gerisi hesaba gider.
- Google girişi Günebakan ile aynı Firebase projesidir: `kullanicilar/{uid}.ingilizce`. Oturum Günebakan ile ortaktır (`YAN-UYGULAMALAR.md`). Günebakan bu alana dokunmaz (`ownPart`).
- İki cihazın kaydı `Kayit.birlestir` ile birleşir, sıra sonucu değiştirmez: kelimede son yazılan, haftada ilerideki, baştan alınan haftada yeni tur kazanır.
- Çıkışta önce hesaba yazılır, yazılamazsa çıkılmaz. Sonra cihazdaki kopya silinir.
- **Ana ekran simgesinden giriş:** iPhone'da ana ekrana eklenen uygulamada açılan pencere sonucu geri veremez, `signInWithPopup` hiç bitmez. `navigator.standalone` ise aynı sayfa Google'a gider ve `public/giris/` üzerinden döner (`ortak/giris.mjs`). Google Cloud'daki web istemcisinde `https://mhrcynk.github.io/gunebakan/giris/` yönlendirme adresi kayıtlı olmalı. Sunucu olmadığı için Google'ın eski `response_type=token` yolu kullanılır; Google bunu yeni uygulamalara önermez, kaldırırsa giriş sunucuya ya da Firebase Hosting'e taşınır.
- **Günebakan'a işaret:** Hangi zincire işleneceğini kişi seçer, "Yeni İngilizce zinciri aç" haftada 5 günlük zincir açar. Halka haftanın günleridir (`Kayit.halka`, 31 Aralık 2026): çalışılan her gün bir parça, hedef bağlı zincirinki, zincir yoksa 5. Dersin beş adımı altındaki hapların işidir. Dersi baştan alan günlerini kaybetmez (`once`). Biten adımın günü zincire yazılır. Günebakan'da elle işaretlenen gün ders yapılmış saymaz. İnternet yoksa `bekleyen` listesinde durur.
- `../ortak/bulut.js` derlenmiş dosyadır: `ortak/bulut*.mjs` değişince `npm run build:bulut`.

## Arayüz
- Günebakan'ın "Işık" görünümü mavi tonda. Ana ekranın başında dersin konuşması durur; adımlar bittikçe senin cümlelerin yanar, ilk adım (dinleme) bitene kadar yazı görünmez. Puan, rozet, seri yok.
- Hareketler transitions.dev ve beUI'daki kalıplardan elle yazıldı: yana kayan ekran, çizilen onay, sallanan yanlış, kayan seçim, alttan açılan sayfa, çalarken oynayan çubuklar, kayıt süresini gösteren çizgi. Kod kopyalanmadı. Hareketi azalt açıksa hepsi durur.
- Ana ekranda tek öneri satırı durur: önce seviye, sonra kelime testi, hafta bitince bir üst seviye. Yedi gün ara verilmişse ve ilk hikâye kaydı bu cihazda duruyorsa onun yerine "İlk anlatışını dinle" çıkar (`sesimSatiri`).
- Ana ekrandaki sıradaki adım düğmesi günün dersini başlatır, sonraki adımlar kapalıdır.
- Ana ekranda kelime listesi durmaz (kullanıcı kaldırdı, 29 Aralık 2026). Bütün kelimeler ve boyama üstteki Kelimeler düğmesindedir; o günün solanları derse başlayınca da sorulur.
- Geri tuşu ve kaydırma ana ekrana, açık sayfa varsa önce onu kapatmaya gider.
- Dosya değişince `index.html` içindeki `?v=` sayısı artırılır.

- **Servis dosyası:** Kendi `sw.js` dosyası var. Günebakan'ın `public/sw.js` dosyası bu klasörü atlar; atlamazsa çevrimdışı ana sayfanın yerine bu sayfa geçer.

Henüz yok: ikinci hafta, hatırlatma bildirimi.
