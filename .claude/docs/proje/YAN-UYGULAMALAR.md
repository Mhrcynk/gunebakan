# Yan uygulamalar

Günebakan ana uygulamadır, zincir yalnızca orada yaşar. Sigarayı Bırak, İngilizce Öğren, Kitap Oku ve Spor Yap bir zincirin konuya özel ayrıntısıdır.

## Adres
Tek adres vardır: `mhrcynk.github.io/gunebakan` (30 Aralık 2026'da `/zincir`den taşındı, kullanıcı kararı). Yan uygulamalar onun içindeki sayfalardır (`/gunebakan/gecer/` gibi):
- Kendi `manifest.json` dosyaları ve ana ekran simgeleri yoktur. Hangi sayfadan "Ana Ekrana Ekle" denirse denilsin Günebakan kurulur.
- Bağlantıları paylaşılmaz. Bu cihazda ne Günebakan ne o uygulama kullanıldıysa sayfa Günebakan'a döner (`index.html` başındaki satır).
- Eski adres `mhrcynk/zincir` deposunda yaşar: adresin devamını koruyup yenisine yönlendirir, eski bildirim aboneliklerini taşır. Silinmez.

## Kurallar
1. Günde bir iş bir parçadır. Yan uygulamada iş bitince o günün parçası çizilir.
2. Halka her yerde aynı haftadır, pazartesi başlar.
3. Yan uygulama kendi serisini, puanını ya da rozetini tutmaz.
4. Hatırlatma Günebakan'dan gelir. Zincir bağlıysa bildirim yan uygulamanın işini açar (`?is=1`), düğmesi yine Günebakan'da işaretler.
5. Bağlı zincir iş günü zinciriyse hafta sonu, tatil ve izin günü yapılan iş zincire gitmez (`istenir`, `Kayit.islenir`). Halka o günleri istemez, bütün hafta izinse dolu yumuşak dairedir. Halka hesabı `isgunu.test.ts` ile Günebakan'ınkiyle karşılaştırılır.
6. Haftanın sözü (`Dock.haftaSozu`), dönüş halkası (`Dock` ve `bag.js` içinden `ortak/donus.js`) ve kapanışta çıkan eski söz (`Dock.eskiSoz`) ortaktır, yan uygulama kendi hesabını yazmaz.

7. Ana ekrandaki halkanın ortasında haftanın değil bütün günlerin sayısı yazar (2 Ocak 2027): pazartesi sıfıra dönmez. Daha hiç yapılmadıysa "İlk antrenmanın", "İlk dersin", "İlk kitabın".

## İşe doğrudan giriş (`?is=1`, 2 Ocak 2027)
Bugün'deki düğme ve hatırlatma ana ekrana uğramadan işi açar: Spor Yap sıradaki antrenmanı, İngilizce Öğren sıradaki adımı, Kitap Oku "Nerede kaldın?" sorusunu. İş yoksa (plan boş, bugünün dersi bitmiş, seçili kitap yok) ana ekran açılır. Adres `Dock.istek` ile okunur ve temizlenir. Böyle gelindiyse bitiş ekranının düğmesi "Bugün'e dön"dür, işaret yazılana kadar en çok üç saniye bekler (`Dock.bitince`). Sigarayı Bırak'ta yoktur.

## Kayıt
Tek belge: `kullanicilar/{uid}`.
- `chains`: zincirler. Yan uygulama yalnızca bağlı zincirin `days` alanını, kendi açtığı ve daha işaretlenmemiş zincirin başlangıç gününü, Kitap Oku ayrıca yarına bırakılan satırı (`next`) yazar. Zinciri kendiliğinden seçmez ve açmaz (31 Aralık 2026, kullanıcı kararı): kişi seçer ya da "Yeni ... zinciri aç" der, o zaman `yan-<uygulama>` kimliğiyle açılır.
- `gecer`, `ingilizce`, `kitap`: yan uygulamanın kendi kaydı. Günebakan dokunmaz.
- `yan.<uygulama>`: `{ zincir, haftalar: { pazartesi: metin }, aylar: { '2027-03': metin }, izler: { pazartesi: 'Çalıkuşu bitti' }, en: { haftalar, aylar, izler }, sozler, z, istek }`. `sozler` Kitap Oku'nun son 40 alıntısıdır (`[{ g, m, ad }]`, dizi olduğu için silinen alıntı buradan da silinir), halka kapanınca arada bir dört uygulamada geri gelir (`ortak/soz.js`). `en` aynı özetlerin İngilizcesidir. Yan uygulama yazar. Günebakan yalnızca `istek` alanını yazar: Uygulamalar'daki anahtarla seçilen zincir `{ zincir, z }`, boşsa bağ kalkar. `istek.z`, `z`'den yeniyse yan uygulama açılınca uygular (`bagKarari`), o zamana kadar Günebakan da isteği gösterir (`settled`). Halkaya dokununca o haftanın metni zincir ekranının alt satırında, ayın metni ayın sayfasında görünür (`Kayit.haftalar`, `Kayit.aylar`). `izler` halkaya takılan işarettir (`Kayit.izler`, `marks.ts`), Sigarayı Bırak yazmaz.

İki yönlü işaretin kararı `ortak/bag.js` içindedir (`gelenler`, `sonrasi`), testi `src/lib/__tests__/yan.test.ts`. Buradaki, daha gönderilmemiş değişiklik öndedir.

## Oturum
Hepsi aynı Firebase oturumunu kullanır: birinde giriş yapınca hepsinde açılır, birinden çıkınca hepsinden çıkılır. Bağlantı `ortak/bulut.mjs`, giriş `ortak/giris.mjs`. `ortak` değişince `npm run build:bulut` ve `build:dock`, ardından `?v=` sayıları.

Girişsizde de zincire işlenir (31 Aralık 2026): `ortak/yerel.js`, `BulutKur` ile aynı işlevleri bu cihazdaki kayıtla yapar. Yan uygulama `zincir/v1`i yalnızca okur, işaretlerini `yan/v1` kutusuna bırakır; Günebakan öne gelince kutuyu alır (`src/lib/sisterBox.web.ts`, `sister` işlemi). Günebakan hesapla kullanılıyorsa bu yol kapalıdır. Yan uygulamada kaynağı `kaynak()` seçer, bağ seçilmediyse ana ekranda "Zincirine de işlensin mi?" satırı durur (`bagSor`).

## Yeni sürüm (`ortak/surum.js`)
Saklanan sayfa hemen açılır, hizmet çalışanı yenisini arkada alıp sayfaya haber verir. Kimse dokunmadıysa ve ana ekran duruyorsa sayfa bir kez tazelenir; kullanılıyorsa uygulamaya dönüşü bekler. Kaldırılan bir şey telefonda görünmeye devam etmesin diye eklendi (29 Aralık 2026).
- 31 Aralık 2026: bir uygulama açılınca ötekilerin hizmet çalışanına da yenisi sorulur, sırası gelince yeni hâliyle açılırlar. Dokunulduktan sonra da ana ekranda 3 saniye durulursa bekleyen sürüm yüklenir; bir işin ortasında tazelenmez.

## Alttaki çubuk (`ortak/dock.js`)
Dört yer: Bugün, Yıl, Birlikte, Ben (2 Ocak 2027). Dört uygulamada aynı çubuktur; yan uygulamada "Bugün" seçilidir, ötekiler Günebakan'ın o ekranına götürür. Önceden altta yalnızca güneş duruyor, yan uygulamalar dokununca açılıyordu; menü gizli kaldığı için kaldırıldı (30 Aralık 2026, kullanıcı onayladı).
- Simgeler uygulamanın halkasındandır (kullanıcı seçti, 30 Aralık 2026, "Halkalar"): Bugün logo, Birlikte iç içe iki halka, Yıl ışınlı güneş, Ben halkanın içinde kişi. Seçili yer boyanır, ötekiler çizgi kalır; ayrıca çizgi ya da zemin konmaz. `node araclar/cubuk.mjs` çizer ve `ortak/cubuk.js` içine yazar, elle değiştirilmez. Birlikte'nin küçük satır simgesi de aynı iki halkadır (`birlikte`, `ortak/simge.js`). Gelen çağrı varsa Birlikte'nin üstünde turuncu nokta durur, ekran okuyucu sayıyı söyler.
- Hangi ekran hangi yere bağlı: `src/lib/tabs.ts` (`tabOf`). İç ekrandan seçili yere dokununca o yerin başına dönülür (`goTab`).
- Nerede durur: dört ana yer ve bakılan bütün iç ekranlar. Günebakan'da altta düğmesi olmayan her `Screen` ile zincir ekranı; yan uygulamalarda başlığı `docklu(...)` olan ekranlar, İngilizce Öğren'in ilk seviye sorusu.
- Nerede durmaz: bir işin ortasında. Zincir ekleme ve düzenleme, profil, davet, çağırma, kapanış ve kutlama ekranları, giriş ekranı; canım çekti, ses kaydı, ders, alıştırma, kelime testi, kitap ekleme, okuma süresi, "Nerede kaldın?", alıntı yazma.
- Çizim tek yerdedir: tarayıcıda dört uygulama da `dockKoy` ile çizer (Günebakan `src/components/Dock.web.tsx`, yan uygulamalar `public/<ad>/dock.js` kopyası: `npm run build:dock`). Telefon uygulamasındaki karşılığı `src/components/Dock.tsx`. Ölçüler `OLCU` içindedir.
- Günebakan'da dört yer `src/app/(tabs)` altındadır. Yeni yer `_layout.tsx` içinde ayrıca yazılmazsa boş görünür.
- Uygulamadan uygulamaya geçerken çubuk yerinde durur (`view-transition-name: cubuk`), açılış işareti de (`public/index.html`, `#acilis.donus`) çubuğun yerini boş tutar.
- `localStorage` içindeki `dock/v1` yalnızca Günebakan'ın kullanıldığını, hesabı, bekleyen çağrı sayısını ve günün güneşini (`gunes`: gün, bugün bir şey isteyen zincirlerin kimlikleri, kalanlar) taşır. Yan uygulama işaretleyince kendi zincirini düşer (`gunesKoy`), geri alınınca o günün güneşi silinir (`gunesSil`). İzinli ya da oturmuş zincirde ve Günebakan o gün açılmadıysa güneş çizilmez, sayı uydurulmaz. Çıkışta silinir.
- Yan uygulamanın giriş ekranı yoktur (1 Ocak 2027, kullanıcı kararı): oturum Günebakan'ındır, uygulama doğrudan açılır. Aşağıda "İlk açılış".
- Logolar `araclar/logolar.mjs` ile `ortak/logolar.js` içine yazılır, `dock.test.ts` karşılaştırır.

## Ayarlar ve simgeler
Dört uygulamanın ayarları aynı düzendedir (Günebakan'da "Ben", geri oku yok): geri oku, büyük başlık, uygulamanın renginde hesap kartı, sonra simgeli satırlar. Ölçü Günebakan'daki `Row` ve `Card`. Yan uygulamalar `ortak/ayar.js` ile kurar (`Dock.ayarBasi`, `ayarKarti`, `ayarSatiri`), metin uygulamanın kendisindedir. "Günebakan zinciri" hep ilk, "Gizlilik" hep son satırdır. "Arkadaş ekle" ve "Uygulamayı paylaş" yalnızca Günebakan'dadır, yan uygulamalara konmaz (kullanıcı kararı, 29 Aralık 2026). Paylaşılan bağlantı `src/lib/share.ts` içindedir, kişisel bilgi taşımaz; önizlemesi `public/index.html` içindeki `og:` satırlarından gelir.
Boyalı simgeler tek yerdedir: `araclar/simgeler.mjs` çizer, `ortak/boyali.js` içine yazar. Günebakan `Simge`, yan uygulamalar `Dock.im` ve `Dock.simge` ile kullanır (`TASARIM.md`, Simgeler). Yan uygulamanın kendi `IKON` listesinde yalnızca yalın işaretler durur. Uygulamanın kendine ait yeri (Kumbara, Raf, Kelimeler) ana ekranın başında, ayarların solunda durur.

Geri oku olan ekranların başlığı alt satırda ve büyüktür (37 px, küçük telefonda 30), Günebakan'daki `display` ile aynı. Sayaç ("1 / 4", "9. gün") geri okunun sağında kalır. Dalga ve okuma sayacı gibi tam ekran işlerde küçük başlık durur.

Karşılama ekranı yoktur, karar `ortak/kapi.js` içinde verilir (`Dock.kapi`, testi `kapi.test.ts`):

- Girişsiz kullanan: uygulama hemen açılır. Sigarayı Bırak üç adımlı kurulumla, İngilizce Öğren seviye sorusuyla, Kitap Oku ve Spor Yap boş ana ekranla başlar.
- Girişli kullanan: bu cihazda kaydı yoksa önce hesaptaki kayıt beklenir (logo, uzarsa "Kaydın geliyor"). Gelmeden ilk sorular sorulmaz, cevabı eski kaydın üstüne yazılırdı.
- Oturum kapanmışsa "Oturumun kapandı", internet yoksa "Kaydına ulaşılamadı" çıkar.
- Günebakan bu cihazda hiç kullanılmadıysa Günebakan'a dönülür, tek giriş oradadır. Yan uygulamadan çıkış da oraya götürür.

## Devamı Var (kaldırıldı)
Dizi ve film defteriydi, kullanıcı kaldırdı (29 Aralık 2026). Eski adresteki sayfası Günebakan'a yönlendirir. Hesaptaki `izle` alanı, `yan.izle` ve bağlı zincir durur, silinmedi. Geri getirmek için kod git geçmişindedir: `c14e51f` kaydındaki `public/izle`, `IZLE.md`, `izle.test.ts`.

## Yeni yan uygulama eklerken
Ayrıca `ortak/dock.js` (sıra, ad, renk, simge), `clearDevice`, `public/gizlilik/`, bildirim programının yeniden derlenip yüklenmesi (`build:bildirim`).
`src/lib/sisters.ts`, `public/sw.js` içindeki muafiyet, `public/giris/index.html` içindeki dönüş adresi. Üçünü `yan.test.ts` denetler.
Spor Yap eklenirken dokunulan öteki yerler (1 Ocak 2027): `ortak/adlar.js`, `renk.js`, `profil.js`, `surum.js`, `dil.js`; `araclar/logolar.mjs`, `cubuk.mjs`, `simgeler.mjs`; `package.json` içindeki `build:dock`; `src/lib/backup.ts`, `push.web.ts`; `how.tsx`, `apps.tsx`; adları tek tek sayan testler (`grep -rn "'kitap'" src/lib/__tests__`).
Hesaptaki özet birleştirilerek yazılır: silinen anahtar orada kalır, boşalan hafta boş yazıyla gönderilir.
