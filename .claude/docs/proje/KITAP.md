# Sayfa Arası (yan uygulama)

Basılı kitap takibi. `public/kitap/`, yayında `/gunebakan/kitap/`. Çatı kullanmaz. Adı, logoyu (halkanın içinde satırlar, turuncu nokta kaldığın yer) ve 12 ekranı kullanıcı onayladı (29 Aralık 2026). "Ayraç" ve "Okudukça" adları Google Play'de dolu. E-kitap ve sesli kitap yok.

## Mantık
- **Yalnızca sayfa numarası girilir.** Okunan sayfa bir önceki kayıttan hesaplanır, geriye dönülürse sıfır sayılır. Kitabın ortasından başlanabilir (`ilk`).
- **Süre isteğe bağlıdır.** Sayaç ekran kapansa da işler (`sure`, yalnızca bu cihazda), elle de yazılır. Parça çizmek için sayfa ya da süreden biri yeter.
- **Bitiş günü** (`bitis`): iki ayrı gün okunmadan söylenmez, son üç haftanın hızına bakar. "Şu gün bitsin" (`gunluk`) zincirin haftalık hedefine göre günde kaç sayfa düştüğünü söyler.
- **Yarına bir satır:** Günebakan'daki satırın kendisidir, ayrı bir not yeri yoktur. Zincirin `next` alanına yazılır, orada değiştirilirse buraya gelir.
- **Uzun ara** (`ARA`, on gün): ana ekran kalan sayfayı değil okunan sayfayı söyler, altı çizilen son cümleyi gösterir. Kitap gitmiyorsa rafını değiştirmeyi önerir; bırakmak kötü bir şey gibi anlatılmaz.
- **Raflar:** Okuyorum, Sırada, Bitti, Yarım. Biten kitabın sırtı o yılın rafında durur, eni sayfa sayısından gelir.
- **Alıntılar** kitap bittikten 7 ve 30 gün sonra bir kez daha çıkar, günde en çok bir tane. "Bu kitaptan kalan cümle" de sayfasız bir alıntıdır.
- Puan, yıldız, rozet, seri, sosyal akış yok.

## Kayıt ve hesap
- Cihazda `kitap/v1`, hesapta `kullanicilar/{uid}.kitap`. Hesaplar `kayit.js`, testi `src/lib/__tests__/kitap.test.ts`.
- Zinciri kişi seçer, "Yeni Kitap zinciri aç" haftada 5 günlük, 21.00 hatırlatmalı zincir açar. Halkanın hedefi zincirden gelir (`haftaHedefi`).
- Günebakan'da elle işaretlenen gün burada da parça olur (`gun`: 1). Oradan kaldırılan işaret parçayı siler, okuma kaydı durur (`gun`: 0).
- Kitap silinince okumaları gider, Günebakan'daki işaretler kalır.
- `../ortak/bulut.js` derlenmiş dosyadır: `npm run build:bulut`. Dosya değişince `index.html` içindeki `?v=` artırılır.

## Kitap araması
Open Library (`openlibrary.org/search.json`), anahtar istemez. Türkçe baskının adı `editions` alanından gelir, bunun için `key` alanı da istenmelidir. Yazar adı başka alfabeyleyse Latin harflisi seçilir. Sayfa sayısı baskılar arasında değiştiği için kullanıcı onaylar. Yalnızca aranan yazı gönderilir. Kapak resmi kullanılmaz, kitap çizilir.

## Arayüz
Vurgu mürdüm (`#A24B5C`, koyu `#7D3042`). Yazdıkça gelen arama sonuçları ve hazır günlerle tarih seçimi uiarc.dev'den, alttan açılan sayfa kobra.systems'ten, ekran geçişi transitions.dev'den esinlendi, elle yazıldı. horizonx.so 29 Aralık 2026'da açılmadı.

Silinen okuma kaydı ve alıntının yerinde "Geri al" durur, ekrandan çıkınca kaybolur. Kitabı silmek sorar.
