# Devamı Var (yan uygulama)

Dizi ve film defteri. `public/izle/`, yayında `/zincir/izle/`. Çatı kullanmaz. Adı, logoyu (halkanın içinde oynat işareti) ve sekiz ekranı kullanıcı onayladı (29 Aralık 2026). WatchVerse'ten ayrı, küçük bir defterdir. Afiş yok, puan yok, seri yok.

## Halkanın iki türü (`tek.tur`)
- **İzledikçe:** izlenen gün bir parçadır.
- **Sınırımda kaldıkça:** günde en çok N bölüm. Gün "Bugünü kapat" ya da "Bugün izlemedim" ile kapatılınca parça olur. Sınır geçilirse parça boşalır, başka bir şey olmaz: engel, uyarı ekranı ya da ceza yok. Kapatılmamış son iki gün sorulur.
- Tür değişince eski günler `sabitle` ile olduğu gibi kalır, yeni kural `tur.bas` gününden başlar.

## Bölümler
- `yer`: baştan bu yana kaç bölüm izlendi. Bir bölüme dokununca oraya kadar izledin sayılır, günün halkasına parça eklemez; son izlenene dokununca o geri alınır.
- `sez` sezonların bölüm sayısı, `gelen` gelecek bölümlerin yayın anı. Türk dizilerinde numara sezonla sıfırlanmaz (`adno`).
- Yeni bölümler dizi başına günde bir sorulur (`bolumleriSor`).
- Bitiş hesabı (`bitis`): iki ayrı gün izlenmeden söylenmez, son üç haftanın hızına bakar, son bölümün yayın gününden önce bitmez.
- "Nerede kaldı?" satırı Günebakan'daki yarına bırakılan satırın kendisidir.

## Kaynaklar
- Diziler: TVmaze (`api.tvmaze.com`), anahtar istemez, CC BY-SA. Dizinin sayfasında ve ayarlarda bağlantısı durur, kaldırılmaz.
- Filmler: Wikidata araması, süre `P2047`. Türkçe adıyla aranan dizinin TVmaze kimliği `P8600` alanından bulunur.
- Hiçbiri çalışmazsa elle eklenir.

## Birlikte izleme
Ayrı arkadaşlık yoktur: Devamı Var'a bağlı zincir Günebakan'da bir arkadaşla yürüyorsa kullanılır. Yalnızca seçilen dizi ya da film paylaşılır (`ortak`). Ortak kayıtta `k.{uid}.izle` (`firestore.rules`, en çok 30). Arkadaşın satırı, o bölümü izleyince ekranda açılır. Günebakan bu alanı yazmaz, korur.

## Kayıt
Cihazda `izle/v1`, hesapta `kullanicilar/{uid}.izle`. Hesaplar `kayit.js`, testi `src/lib/__tests__/izle.test.ts`. Derleme `npm run build:bulut`. Vurgu mor (`#6B4E8E`, koyu `#523A70`).
