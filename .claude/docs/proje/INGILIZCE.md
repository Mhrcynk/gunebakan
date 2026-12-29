# İngilizce (yan uygulama)

Günebakan'dan ayrı, aynı adresin altında duran küçük bir sayfa: `public/ingilizce/`, yayında `/zincir/ingilizce/`. Çatı kullanmaz, derlenmez, olduğu gibi yayınlanır.

- **Plan:** Haftada bir konuşma, beş adım: Dinle, Kur, Söyle, Değiştir, Konuş. Her gün 4 yeni kelime, ardından o günün adımı. Beşinci adımda halka kapanır.
- **Kelimeler:** `Biliyorum` denen kelime 16 gün sonra bir kez sorulur, yerine `yedek` listesinden yenisi gelir. Öğrenilen kelime 1, 3, 7, 16, 35, 80, 180 gün aralıklarla solar. Unutulan kelime başa döner. Bir oturumda en çok 15 kelime sorulur.
- **İçerik:** `icerik.json`. Kelimeler sıklığa (wordfreq, hepsi ilk 2.300 içinde) göre seçildi, anlamları FreeDict İngilizce-Türkçe ile karşılaştırıldı. `ingilizce.test.ts` öğretilmemiş kelime kullanan cümleyi yakalar ve yayını durdurur. Bir insan henüz okumadı.
- **Ses:** Cihazın kendi İngilizce sesi. Kullanıcının ilk kaydı (`h1-0`...) hiç silinmez, sonuncusu `-son` ekiyle durur.
- **Kayıt:** Yalnızca cihazda: `ingilizce/v1` ve IndexedDB `ingilizce`. Google hesabına yazılmaz, Günebakan'daki halkaya dokunmaz.
- **Servis dosyası:** Kendi `sw.js` dosyası var. Günebakan'ın `public/sw.js` dosyası bu klasörü atlar; atlamazsa çevrimdışı ana sayfanın yerine İngilizce sayfası geçer.

Henüz yok: ikinci hafta, üç aylık kelime testi, hesapla eşitleme, Günebakan halkasını kendiliğinden işaretleme, uygulama adı.
