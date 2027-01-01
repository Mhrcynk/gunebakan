# Kitap Oku (yan uygulama)

Basılı kitap takibi. `public/kitap/`, yayında `/gunebakan/kitap/`. Çatı kullanmaz. Adı 1 Ocak 2027'de Sayfa Arası'ndan değişti (İngilizcede Read Books). Logoyu (halkanın içinde satırlar, turuncu nokta kaldığın yer) ve 12 ekranı kullanıcı onayladı (29 Aralık 2026). E-kitap ve sesli kitap yok.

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
Kod `arama.js`, testi `kitap-arama.test.ts`. İki açık kaynağa aynı anda sorulur, ikisi de anahtar istemez ve tarayıcıdan okunur. Yalnızca aranan yazı gönderilir; hizmet değişirse ayarlardaki "Kitap araması" ile gizlilik sayfası da değişir.
- **Open Library** (`openlibrary.org/search.json`): sayfa sayısı, baskının adı ve dili (`editions`, bunun için `key` da istenir), ISBN. Eski kitapların çoğu var, yeni çevirilerin Türkçe baskısı eksik olabilir. Kimliksiz istemciye saniyede bir istek sınırı koyar. `~` çalışmaz, `(… OR *:*)` hata verir, sondaki `*` çalışır. Tek kelimelik aramada `language:tur` ile bir kez daha sorulur: "aşk" 20.000 sonuç getirir.
- **Inventaire** (`inventaire.io`): bilinen kitapların Türkçe adı, yazarı ve asıl adı. Yanlış yazmayı hoş görür. Kelimelerden birinin tutması yeter saydığı için ilgisizleri biz eleriz; yazarı olmayan kayıt (opera, film) alınmaz. Sayfa sayısı yoktur.
- **Birleşme:** aynı Open Library eseri ya da aynı ad ve yazar tek satırdır. Doğru yazılmış ad kalır, sayfa ve dil hangisinde varsa oradan gelir. Sıra: aranan kelimelerin hepsini tutan, adı tam tutan, Türkçe olan, iki kaynaktaki yerinin toplamı (`onde`).
- **Biri yavaş ya da kapalıysa** öbürü yeter: ilk cevaptan sonra en çok 2,5 saniye beklenir, geç gelen satırlar sona eklenir, duranların yeri değişmez. "Bulunamadı" yalnızca iki kaynak da cevap verdiyse yazılır.
- **Dil etiketi** baskının dilidir ve uydurulmaz. Kaynakta dil yoksa etiket çıkmaz. İki istisna: Inventaire'de tek baskıdan açılmış kayıt (`inv:`) adının dilini alır, Türkiye'de basılmış (ISBN 975, 605, 625, 9944) ve adı Türkçe olan kitap Türkçe sayılır. Kod (`tr`) ile ad (`dilAdi`) ayrı durur.
- **İki kaynakta da olmayanlar** (31 Aralık 2026): Paranın Psikolojisi, Dördüncü Kanat, Freida McFadden'ın Hizmetçi'si. Elle eklenir. Depoya kitap listesi gömülmez. Google Books artık anahtarsız cevap vermiyor.
- Yazar adı başka alfabeyleyse Latin harflisi seçilir. Sayfa sayısı baskılar arasında değiştiği için kullanıcı onaylar. Kapak resmi kullanılmaz, kitap çizilir.

## Arayüz
Vurgu mürdüm (`#A24B5C`, koyu `#7D3042`). Yazdıkça gelen arama sonuçları ve hazır günlerle tarih seçimi uiarc.dev'den, alttan açılan sayfa kobra.systems'ten, ekran geçişi transitions.dev'den esinlendi, elle yazıldı. horizonx.so 29 Aralık 2026'da açılmadı.

Silinen okuma kaydı ve alıntının yerinde "Geri al" durur, ekrandan çıkınca kaybolur. Kitabı silmek sorar.
- **Son onda bir** (31 Aralık 2026): kitabın son onda birinde ana ekrandaki halka kaldığı yeri değil kalan sayfayı söyler ("24 sayfa kaldı"), kaldığı yer kitabın altına iner (`azKaldi`). On gün okunmayan kitapta olmaz, orada okuduğu yer yazar.
- **Alıntılar Günebakan'a da gider** (`Kayit.sozler`): son 40'ı, 160 harfe kadar, silinen gitmez.
