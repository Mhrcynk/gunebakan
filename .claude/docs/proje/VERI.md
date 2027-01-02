# Veri

Anahtar `zincir/v1`, tek JSON. `days` içinde işaretli gün 1'dir (eski kayıttaki 2, açılışta 1 olur). Tarihler `YYYY-MM-DD`.

- `chains[]`: id, name, quit (bırakma), time, why, titles (yıl → ad), goal (4 ya da 7), start, weeks (null: yıllık), days, next (yarına bir satır: yazıldığı gün → metin, tek satır), lines (haftanın cümlesi: pazartesi → metin), waves (bırakma zincirinde geçen dalgalar: gün → sayı, arkadaşa gitmez), notes (eski günlük satırlar, artık yazılmaz, defterde okunur), donus (uzun aradan sonra küçülen halka: pazartesi → parça sayısı, ilk işaretle birlikte yazılır, `ortak/donus.js`; arkadaşa ayrı alan olarak değil `gecmis` içinde o haftanın hedefi olarak gider), oturdu (oturan zincir: kabul edildiği gün, yoksa her gün sorulur), archived
- `seen`: hangi yılın, ayın, pazarın ve dönüşün gösterildiği. `seen.easier`: zincir -> "halkan sana uysun" sorusunun yanıtlandığı gün. Yeni hedef `past` içine gelecek pazartesi anahtarıyla yazılır (`withGoal`); o gün gelmeden Düzenle'den sayı değişirse bu anahtar geri alınır
- `cumleler`: haftanın cümlesi, pazartesi → metin (2 Ocak 2027). Bütün zincirlerindir; zincirin kendi `lines` alanına artık yazılmaz, eskiler okunur ve Defter'de düzeltilir
- `seen.sunday`: Haftan'ın kapatıldığı son hafta. `seen.oturdu`: zincir → "oturdu" sorusunun yanıtlandığı gün
- `sound`, `reminders`

Kayıt okunamazsa üstüne yazılmaz. Çözülemezse kopyası `zincir/v1/yedek` altına alınır.
Dil seçimi `dil/v1` anahtarında, yalnızca cihazda durur (DIL.md).

## Google'daki kayıt
`kullanicilar/{uid}` tek belge: `chains` (kimliğe göre), `cumleler`, `seen`, `sound`. `reminders` cihaza özeldir, gitmez.
Aynı belgede göndericinin alanları da durur: `cihazlar` (abonelik, saat dilimi, dil), `gonderilen`, `anahtar`. Eşitleme bunlara dokunmaz (`ownPart`). İmza anahtarı `sistem/push` belgesindedir, uygulama okuyamaz.
Cihaz bulutun bildiği son hâlini `zincir/v1/bulut` altında tutar. Aradaki fark gönderilir, buluttan gelen değişikliğin üstüne yeniden uygulanır. Böylece iki cihazın aynı anda yaptığı işaretler birbirini silmez.
Çıkış yapınca cihazdaki kopya temizlenir, Google'daki kalır.

Biçim değişirse `restore` eskisini de açmalı, testi yazılmalı.

## Başkalarının kullanması
- Her hesap yalnızca kendi belgesini görür (`firestore.rules`). Aynı cihazda başka hesap girerse eski kayıt temizlenir, girişsiz kayıt ise ilk giren hesaba taşınır.
- Hesabı silme (`cloud.erase`, `clearDevice`): önce sunucuya ulaşılır mı bakılır, 4 dakikadan eski girişte Google ile yeniden girilir, belge ve giriş kaydı silinir, dört uygulamanın cihazdaki kopyası ve ses kayıtları gider. Silinirken eşitleme durur.
- Yan uygulamadan çıkılırsa Günebakan açılınca bu cihazın bildirim aboneliği iptal edilir.
- `public/gizlilik/index.html` saklanan her alanı anlatır. Yeni bir alan saklanıyorsa, yeni bir hizmete bilgi gidiyorsa sayfa da değişir.
- Gönderici her turda bütün belgeleri okur (günde 288 tur). Firestore'un ücretsiz günlük 50.000 okuma sınırı 170 kişi dolayında dolar; o noktadan önce yalnızca bildirimi açık olanlar okunmalı.

## Arkadaşlar ve birlikte zincir
Mantık `src/lib/together.ts`, eşitleme `src/state/together.ts`, bulut `src/lib/cloud.web.ts`, kurallar `firestore.rules`. Kodlar 24 harf, rastgele.

`arkadaslik/{kod}`: iki kişinin arkadaşlığı, zincirden bağımsızdır. Liste `kisiler` alanında kendini arayan sorguyla gelir, kullanıcının kaydında ayrıca liste tutulmaz.
- `kisiler` (bir ya da iki uid), `acan`, `bitis` (bağlantının son anı, 7 gün), `ilk` (arkadaş olunan gün), `k.{uid}`: `ad`, `resim`, `gordu` (geldiği haberini okudu)
- Bağlantı bir zincire de çağırıyorsa `grup` (zincirin kodu) ve `zincir` (`ad`, `hedef`, `birakma`). Günler burada durmaz
- Açıkken bağlantıyı bilen okur, kabul edilince yalnızca ikisi. Arkadaşlıktan çıkaran belgeyi siler

`birlikte/{kod}`: en çok dört kişinin yürüttüğü zincir (`MOST`).
- `kisiler`, `acan` (başlatan, yalnızca o çağırır), `bitis` (bağlantıyla katılmanın son anı), `ilk`, `cagrilan` (çağrılmış, yanıtlamamış uid'ler)
- `k.{uid}`: `ad`, `resim`, `zincir`, `birakma`, `hedef`, `gecmis`, `bas`, `gunler`, `gir` (katıldığı haftanın pazartesisi). Herkes yalnızca kendininkini yazar. Not, neden, saat, e-posta ve `gir` öncesi günler hiç yazılmaz
- `k.{uid}.isin` (31 Aralık 2026): gönderdiği ışınlar, arkadaşın uid'si -> kapattığı haftanın pazartesisi. Kişi başına yalnızca sonuncusu durur, ayrılan ve iki haftadan eski olan sonraki gönderişte silinir (`withRay`). Günlerden ayrı yazılır (`groups.ray`): kural yenilenmemişse yalnızca ışın gitmez, günler etkilenmez. `mySide` bu alanı ortak kayıttaki hâliyle korur
- `uc` (zincirin ucundaki: `id`, `ad`, `n`, `bas`, `on`, `gun`) ve `yapilan` (kimlik -> `ad`, `n`, `gun`): içindekilerin hepsi yazar. `uc` hiç yoksa daha yazılmamıştır, `null` ise kaldırılmış ya da yapılmıştır; başlatanın kendi hedefi yalnızca ilkinde taşınır. `yapilan` içinden silinmez
- Çağrı, `cagrilan` alanında kendini arayan sorguyla gelir ve yalnızca arkadaştan geliyorsa gösterilir
- Üç ve daha çok kişiyken ayrılan yalnızca kendini çıkarır, başlatan ayrılırsa yeri dolar. İki kişiyken belge silinir. Başlatan birini çıkarabilir
- Eski iki kişilik kayıtlarda `gir` ve `cagrilan` yoktur, `ilk` geçerlidir. Kendi tarafı yazılırken eklenmez

Zincirde `uc`, `yapilan` ve `ucGordu` (görülen an, `seenKey`). Birlikte yürürken `uc` değil ortak kayıttaki geçerlidir (`aimOf`). `ortak.uc`: ortak hedefin kişide kalacak hâli (`kept`: kazanılmışsa olduğu gibi, sürüyorsa sayılan halkalarıyla), birliktelik nasıl biterse bitsin zincire geçer. Halka sayısını iki tarafın da aynı bulması için kendi tarafın da arkadaşın gördüğü gibi okunur (`walkers`).

Zincirde `ortak`: `kod`, `kisi` (geldiği görülenler, uid -> ad), `hafta` (kutlanan son ortak hafta), `gitti` (biten birlikteliğin adları, haber okununca silinir). `ad` yalnızca eski kayıtta vardır, ilk açılışta `kisi` olur.
- Grup halkası `partsOf`: o haftada zincirde olan herkesin payı, `işaretlenen gün / hedef`. Ara verenin payı yoktur (`isResting`, kayda yazılmaz, günlerden hesaplanır). Hepsi doluysa hafta ortak kapanmıştır (`sharedWeeks`)
- Yan uygulama günü zincirle birlikte ortak kayda da yazar (`ortak/bulut.mjs`). Olmazsa Günebakan açılınca kendi tarafını yeniden gönderir
- Bağlantı `/gunebakan/davet/#kod` (İngilizce kullananda `/gunebakan/davet/en/#kod`): kod adresin # sonrasındadır, sunucuya gitmez. Sayfa kodu `zincir/davet` anahtarına bırakır, `/join` açılır. Uygulama içindeki çağrı `/join?cagri=kod`
- Kurallar `src/lib/testing/rules.ts` ile denenir. Bu, Firebase'in kendi denetleyicisi değildir

`dock`: eski kayıtlarda durabilir, artık okunmaz ve yazılmaz (uygulama gizleme 30 Aralık 2026'da kaldırıldı).

`profil` (`ad`, `resim`): yalnızca Google'dakinden farklı seçilen alan yazılır. Resim ya Google adresi ya `cizim:<ad>` (`ortak/profil.js`).
- Arkadaş haberleri için gönderici, haber alacak biri varsa `arkadaslik` ve `birlikte` koleksiyonlarını da her turda okur. Yukarıdaki okuma sınırı bu belgelerle birlikte sayılır; yaklaşık 60 kişide yeniden bakılmalı.
- Gönderici değişince: `npm run build:bildirim`, Supabase'e yükleme, yüklenenin `islev.js` ile aynı olduğunun kontrolü. GitHub'daki yedek (`bildirim/gonder.ts`) aynı kodu çalıştırır; `deneme=evet` ile elle başlatılırsa kayıtlı her cihaza deneme bildirimi gider.

## Sıra (31 Aralık 2026)

`chains[].sira`: Sıralama ekranında verilen yer (1'den başlar). Hiç sıralanmadıysa ya da zincir sonradan açıldıysa yoktur, o zincir sona gelir; eşitlikte kimlik (açılış zamanı) belirler: `inOrder` (`chains.ts`). Liste her zaman bu sırayla durur, ekranlar ayrıca sıralamaz. Firestore kuralı değişmedi, bildirim gönderen kod sırayı kullanmaz.

Yıl sayfası kayıt tutmaz: `yearPage.ts` var olan kayıttan hesaplar, görsel cihazda çizilir (`paperFile.web.ts`), hiçbir yere gönderilmez.

## Yedek dosyası (30 Aralık 2026)
`src/lib/backup.ts`: `gunebakan-<gün>.json`, içinde `zincirler` ve `yan` (`gecer/v1`, `ingilizce/v1`, `kitap/v1`, `spor/v1`). `uid`, `ortak`, profil ve ses kayıtları girmez. Geri yüklenince zincirler `mergeChains` ile tamamlanır, şimdiki kayıt önde kalır. Yan uygulamanın kaydı `<anahtar>/yedek` olarak bırakılır, uygulama ilk açılışta kendi `birlestir` kuralıyla alır (`ortak/kayit.js`, `yedekAl`). `gonderilen` içindeki günlük hatırlatma anahtarı saatini de taşır: `2027-03-18-daily-0840`.
- `yan/v1` (yalnızca bu cihaz): girişsiz kullanımda yan uygulamalarla Günebakan arasındaki kutu, biçimi `ortak/yerel.js` başında. Hesap silinince temizlenir, yedeğe girmez.

## İş günü ve izin (31 Aralık 2026)
- `chains[].is`: hangi haftadan beri yalnızca iş günü: pazartesi -> 1 (iş günleri) ya da 0 (her gün). Baştan iş günüyse anahtar `2000-01-03` (`ALWAYS`). Yoksa zincir her günlüdür ve hiçbir hesabı değişmez.
- `izin` (belgenin kökünde, `AppState.izin`): gün -> 1 izinli, 0 resmi tatil ama çalışıyor. Yalnızca hafta içi günler yazılır. Zincirde görünen `izin` kayda gitmez, her işlemden sonra kökteki alandan takılır (`withLeave`). Gönderici ve yan uygulamalar da kendileri takar (`dispatch.chainsOf`, `bag.izinle`).
- `birlikte/{kod}.k.{uid}`: `is` (aynı alan) ve `kisa` (hafta -> kendi izniyle kısalan haftada kalan iş günü, 0 izinli). İzin tarihi yazılmaz. `firestore.rules` ikisini de sınırlar.
- Açık kalmış eski sürüm `izin` alanına dokunmaz, `is` alanını olduğu gibi geri yazar. Ortak kayda yazarken `is` ve `kisa`yı siler; yeni sürüm bunu bir kez düzeltir, karşılıklı yazışma olmaz (`onlyWork`).
- Yan uygulamadaki zincir bilgisi (`zincirBilgisi`): iş günü zincirinde `kapali`, istenmeyen günler: 1, zincirde yine de işaretliyse 2. Sekiz hafta ilerisine kadar.
- Yedek dosyasında `izin` bir kez durur.

`bag/v1` (yalnızca cihazda): hesaptan en son gelen yan uygulama bağları, hesabın kimliğiyle. Hesap açılana kadar gösterilir, çıkınca ve hesap silinince silinir.

## Denetim düzeltmeleri (2 Ocak 2027)
Testleri `denetim.test.ts`.
- Yedek dosyasına yalnızca açık hesabın (girişsizde sahipsiz) yan uygulama kaydı girer. Geri yüklenen kayıt `<uygulama>/v1/yedek` içinde sıraya girer: `[{ kime, kayit }]`. Art arda yüklenen dosyalar birbirini silmez, başka hesap için bırakılan o hesabı bekler.
- Sunucunun reddettiği yazma kaybolmaz: `flying` onay gelene kadar durur, `rejected` değişikliği yeniden bekleyene çevirir, bir dakika sonra yeniden denenir.
- Yan uygulamadan çıkışta `cikis/v1` izi kalır, Günebakan onu görünce kendi kaydını da bu cihazdan kaldırır. Gönderilmemiş değişiklik varsa kayıt durur.
- Hesap silinirken arkadaş kayıtlarından biri bile silinemezse hesap silinmez (`eraseTies.ts`), kişi yeniden dener.
- Dosyadan gelen zincirin her alanı türüne göre süzülür (`model.ts`, `whole`).

