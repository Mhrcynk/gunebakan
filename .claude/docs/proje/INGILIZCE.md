# Dile Gel (yan uygulama)

İngilizce öğrenme uygulaması. Günebakan'dan ayrı, aynı adresin altında duran bir sayfa: `public/ingilizce/`, yayında `/zincir/ingilizce/`. Çatı kullanmaz. Adı ve logoyu kullanıcı seçti (29 Aralık 2026): Dile Gel, konuşma balonu olan halka (`logo.svg`; simgeler ondan üretilir). "Çat Pat" ve "Dilbaz" adıyla İngilizce uygulamaları var, kullanılmaz.

- **Plan:** Haftada bir konuşma, beş adım: Dinle, Kur, Söyle, Değiştir, Konuş. Her gün 4 yeni kelime, ardından o günün adımı. Beşinci adımda halka kapanır.
- **Kelimeler:** `Biliyorum` denen kelime 16 gün sonra bir kez sorulur, yerine `yedek` listesinden yenisi gelir. Öğrenilen kelime 1, 3, 7, 16, 35, 80, 180 gün aralıklarla solar. Unutulan kelime başa döner. Bir oturumda en çok 15 kelime sorulur.
- **İçerik:** `icerik.json`. Kelimeler sıklığa (wordfreq, hepsi ilk 2.300 içinde) göre seçildi, anlamları FreeDict İngilizce-Türkçe ile karşılaştırıldı. `ingilizce.test.ts` öğretilmemiş kelime kullanan cümleyi yakalar ve yayını durdurur. Bir insan henüz okumadı.
- **Boşluk sorusu:** Kelimenin `uyar` listesindekiler aynı boşluğa da uyar ("I want / need a large one"), şık olarak çıkmaz. Yeni kelime eklenince liste elle yazılır; test her soruda üç geçerli yanlış şık kaldığına bakar. Cümle kurmada doğru olan öbür sıralar `baska` içindedir.
- **Kelime testi:** `olcum`, 600'lük beş sıklık diliminden onar kelime (ilk 3.000). Bir dilimde en çok iki doğru çıkarsa biter. Üç yanlış bir doğruyu götürür (`Kayit.tahmin`). 90 gün sonra ana ekranda yeniden önerilir.
- **Ses:** `ses/` klasöründe ElevenLabs (eleven_v4) ile üretilmiş 95 kayıt; kelimeler, örnekler ve barista Bella, kullanıcının cümleleri Eric. `ses/liste.json` metni dosyaya bağlar, eksik ses varsa test yayını durdurur. Dosya inmezse cihazın kendi sesi konuşur. İçerik değişince sesi de yeniden üretilir.
- **Kullanıcının kayıtları:** İlk kayıt (`h1-0`...) hiç silinmez, sonuncusu `-son` ekiyle durur. Yalnızca cihazda (IndexedDB `ingilizce`), hesaba gitmez.

## Kayıt ve hesap
- Cihazda `ingilizce/v1` (biçim 2). Eski biçimi `Kayit.onar` açar. Yarım kalan alıştırma (`gun`) cihazda kalır, gerisi hesaba gider.
- Google girişi Günebakan ile aynı Firebase projesidir: `kullanicilar/{uid}.ingilizce`. Oturum Günebakan ile ortaktır (`YAN-UYGULAMALAR.md`). Günebakan bu alana dokunmaz (`ownPart`).
- İki cihazın kaydı `Kayit.birlestir` ile birleşir, sıra sonucu değiştirmez: kelimede son yazılan, haftada ilerideki, baştan alınan haftada yeni tur kazanır.
- Çıkışta önce hesaba yazılır, yazılamazsa çıkılmaz. Sonra cihazdaki kopya silinir.
- **Ana ekran simgesinden giriş:** iPhone'da ana ekrana eklenen uygulamada açılan pencere sonucu geri veremez, `signInWithPopup` hiç bitmez. `navigator.standalone` ise aynı sayfa Google'a gider ve `public/giris/` üzerinden döner (`ortak/giris.mjs`). Google Cloud'daki web istemcisinde `https://mhrcynk.github.io/zincir/giris/` yönlendirme adresi kayıtlı olmalı. Sunucu olmadığı için Google'ın eski `response_type=token` yolu kullanılır; Google bunu yeni uygulamalara önermez, kaldırırsa giriş sunucuya ya da Firebase Hosting'e taşınır.
- **Günebakan'a işaret:** "İngilizce" zinciri yoksa kendisi açar (haftada 5 gün), ayarlardan başka zincir seçilebilir. Biten adımın günü zincire yazılır. Günebakan'da elle işaretlenen gün ders yapılmış saymaz. İnternet yoksa `bekleyen` listesinde durur.
- `../ortak/bulut.js` derlenmiş dosyadır: `ortak/bulut*.mjs` değişince `npm run build:bulut`.

## Arayüz
- Günebakan'ın çizgisi, mürekkebi ve Nunito; vurgu deniz mavisi. Puan, rozet, seri yok.
- Hareketler transitions.dev ve beUI'daki kalıplardan elle yazıldı: yana kayan ekran, çizilen onay, sallanan yanlış, kayan seçim, alttan açılan sayfa, çalarken oynayan çubuklar, kayıt süresini gösteren çizgi. Kod kopyalanmadı. Hareketi azalt açıksa hepsi durur.
- Ana ekrandaki sıradaki adım düğmesi günün dersini başlatır, sonraki adımlar kapalıdır.
- Ana ekranda kelime listesi durmaz (kullanıcı kaldırdı, 29 Aralık 2026). Bütün kelimeler ve boyama üstteki Kelimeler düğmesindedir; o günün solanları derse başlayınca da sorulur.
- Geri tuşu ve kaydırma ana ekrana, açık sayfa varsa önce onu kapatmaya gider.
- Dosya değişince `index.html` içindeki `?v=` sayısı artırılır.

- **Servis dosyası:** Kendi `sw.js` dosyası var. Günebakan'ın `public/sw.js` dosyası bu klasörü atlar; atlamazsa çevrimdışı ana sayfanın yerine bu sayfa geçer.

Henüz yok: ikinci hafta, hatırlatma bildirimi.
