# Değişiklik kontrolü

Kullanıcı kuralı (29 Aralık 2026): her güncelleme uygulamanın her yerine uygulanır. Bir metin, renk, çizim ya da davranış değişince bu liste geçilir. Kullanıcının hatırlatması beklenmez.

## Biçim değişince (31 Aralık 2026)
Yeni düğme biçimi yan uygulamaların bir kısmında eski kalmıştı, kullanıcı fark etti. Artık:
- Beş uygulamada dokunulan her parçanın listesi çıkarılır (sınıf, köşe, kenar, halka), eski kalan tek tek düzeltilir. `bicim.test.ts` geçmeden yayınlanmaz.
- Beş uygulamanın bütün ekranlarına gözle bakılır: açık, koyu, 320 büyük yazı, bilgisayar. Davet, giriş ve gizlilik sayfaları da buna girer.
- `dock.js`, `dugme.css`, `stil.css`, `uygulama.js` için `?v=` artırılır, yayından sonra dördü de canlıda açılıp bakılır.
- Bugün ekranının düzeni değişecekse önce çizimlerle seçenek sunulur, onay gelmeden değiştirilmez.

## Dolu ve uzun veriyle bakma (31 Aralık 2026)
Uygulamalar'da İngilizce Öğren'in açıklaması iki satır, ötekilerinki tek satırdı; kullanıcı "bu tarz arayüz kusurları olmasın" dedi. Boş ve kısa örnekle bakınca görünmüyordu. Her değişiklikten sonra:
- Ekran dolu ve uzun veriyle açılır: "Her sabah işe başlamadan on dakika yürü" uzunluğunda zincir adı, uzun ad soyad, uzun kitap adı ve yazar, dört haneli sayı, biten kitap ve ders, bağlı ve bağlı olmayan yan uygulama, dört arkadaş.
- Yan yana ya da alt alta duran aynı türden öğelere (kutu, satır, düğme, etiket) birlikte bakılır: satır sayısı, yükseklik, hiza, boşluk ve noktalama aynı mı? 320, 375, 393 ve 440 genişlik.
- Sabit açıklama 375 genişlikte tek satıra sığacak kadar kısa yazılır (`satir.test.ts`). Kullanıcının yazdığı ad listede tek satırdır, sığmazsa üç noktayla biter (`oneLine`, yan uygulamada `kisa`), bütünü kendi ekranında okunur.
- Yan uygulamaya yeni sınıf adı eklenirken üç `stil.css` içinde aynı ad var mı diye aranır.

## İlk görülenler
- Karşılama (`Welcome`, `Slides`): iki sayfa, noktalar, çizilen halka; 320, 390 ve bilgisayar genişliği. Yan uygulamalarda karşılama yoktur
- İlk zincir sayfası (`new.tsx`, kendiliğinden bir kez açılır), boş ana ekran (`(tabs)/index.tsx`, "İlk halkana başla"), ilk günün açıklaması (`ChainCard`)
- Nasıl çalışır (`how.tsx`)
- Yeni zincir ve Düzenle (`new.tsx`, `edit`), gün seçici (`GoalPicker`)

## Her gün görülenler
- Bugün: büyük kutu, satırlar (kapalı ve açık), geçen hafta (`ChainCard`); tek zincir, hepsi yapılmış, iki şart, izinli, başlamamış, oturmuş, arkadaşlı ve ilk gün
- Gün sayfası (`day`), halka kapanışı (`closing`)
- Zincir ekranı (`ChainPanel`, `Figure`, `WeekStrip`) ve altındaki satırlar (`ChainLinks`)

## Ara sıra çıkanlar
- Haftanın sözü ya da halkanın parçası değişirse: Bugün, zincir ekranı, gün sayfası, dönüş kartı, hatırlatma, widget, Kitap Oku ve İngilizce Öğren birlikte (`bosgun.test.ts`, `donus.test.ts`)
- Kapanışta çıkan eski söz: kısa ve 120 harflik söz, alıntı, beş uygulamanın kapanış ekranı (`soz.test.ts`)
- Son düzlük: uca 4, 3, 2, 1 halka ve son hafta, uzun zincir adı, uzun uç, iz ve arkadaşla kapanan hafta
- Dönüş ve pazar kartı (`Moment`; pazar kartının hedef soran hâli de: 2 gün, 2 ya da 3 gün, 1 ile 4 gün arası, iş günü zinciri, yanıttan sonra Bugün, zincir ekranı ve bağlı yan uygulama), bitiş (`finish`), yeni yıl (`new-year`)
- Defter (`book`) ve ayın sayfası (`month`): kendiliğinden açılan ve Defter'den açılan hâli, bir ve dört zincirle, boş ayla, geçen yılın ayıyla, yan uygulaması olan ve olmayan zincirle
- Ben (`(tabs)/settings`), Bildirimler, Biten zincirler

## Uygulamanın dışı
- Bildirim metinleri ve düğmeleri: `reminders.ts`, `hardHour.ts` (Sigarayı Bırak'ın zor saati), `friendNews.ts` (uygulamadaki kartı `News.tsx`), `dispatch.ts`, `notifications.ts`, `public/sw.js`
- iPhone widget'ı: `widgets/ZincirWidget.tsx`, `widgetData.ts`
- Ad ve logo: `Brand.tsx`, `app.json`
- Simge, açılış resmi, `manifest.json`, `index.html`
- `README.md`, `CLAUDE.md`, `.claude/docs`

## İngilizce Öğren (`public/ingilizce`)
- İlk açılışta "Nereden başlayalım", seviye testi, sonuç, Seviyen, ana ekran, yeni kelimeler, üç alıştırma, beş konuşma adımı
- Altı seviyenin her biri ayrı denenir (cümle uzunluğu ve soru dili değişir). Eski kayıtla, yeni hesapla, mikrofonsuz ve internetsiz de açılır
- Gün ve hafta sonu, solan kelimeler, Kelimelerim, kelime sayfası, kelime testi, ayarlar
- `index.html` (`?v=` sayıları), sekme simgesi, `INGILIZCE.md`

## Sigarayı Bırak (`public/gecer`)
- İlk açılışta üç adımlı kurulum, hazırlık haftası, ana ekran, dalga (`?dalga=1` ile de), Geçti, Sigara içtim, Kumbara, Bedenim, Zor anların, Destek al, ayarlar
- Sağlık metni değişiyorsa `GECER.md` içindeki kaynak tablosu
- `index.html` (`?v=` sayıları), sekme simgesi

## Spor Yap (`public/spor`)
- İlk açılış, hareket ekleme (listeden ve elle), antrenman (kutu açık, set düzeltme, dinlenme, süreli hareket, yarıda çıkma), bitiş (artanlı, artansız, zincirli), başka spor, gelişim, hareketin geçmişi ve ayarı, eski günü düzeltme, antrenmanı düzenleme (tutup sıralama), ayarlar
- Kilogram ve libre; 320 büyük yazıda uzun hareket adı; yapılmamış, yarım ve eski antrenmanla açılış

## Kitap Oku (`public/kitap`)
- Boş ana ekran (ilk açılış), kitap arama, kitabın bilgileri, ana ekran, okurken, nerede kaldın, bugünün parçası, kitap, bitiş günü, alıntı, kitap bitti, raf, ayarlar
- Kitap arama: uzun ad ve yazar, dili bilinmeyen kitap, sayfası bilinmeyen kitap, kaynaklardan biri kapalı, sonuç yok
- `index.html` (`?v=` sayıları), sekme simgesi, `KITAP.md`

## Alttaki çubuk
- Dört ana yer, iç ekranlar (`YAN-UYGULAMALAR.md` listesi) ve dört yan uygulama; 320, 390, bilgisayar ve yan tutulan telefon
- İç ekrandan her yere geçiş, tarayıcının geri tuşu, adresi doğrudan açma, klavye ile geçiş
- Yeni ekran hangi yere bağlı (`tabOf`), çubuk duracak mı karar verilir. Son satır çubuğun altında kalmıyor mu?
- Bildirimden ve davetten gelen adresler (`?ac=`, `?isaret=`, `?birlikte=`, `?uc=`, `?cagri=`, `?kisi=`): ekran açılınca adres temizlenir, geri gelince yeniden açılmaz

## Zincirin hâli
- Her ekran üç hâlde denenir: daha başlamamış, süren, bitmiş zincir. Arkadaş ekranları ayrıca ikisi de başlamamışken

- Gün, hafta ya da halka çizen her yer ayrıca iş günü zinciriyle denenir: hafta sonu, tatilli hafta, bir günü izin, bütün haftası izin, izinliyken işaretli gün. Arkadaş izinliyken ortak ekranlar da

## Tanıtım
- `Slides` hem açılış ekranında hem davet bağlantısında görünür (`/join`); ikisine de bakılır, `public/davet` içindeki cümleye de

## Halka çizimi
- Zincirin sekizi iki yerdedir: ekranda sade (`Figure`), kâğıtta parçalı (`YearPaper`). Ayrıca karşılamada, boş geniş ekranda ve bitişte görünür
- Sıradaki parça (`nextIn`, yan uygulamada `Dock.siradaki`): Bugün, zincir ekranı, gün sayfası, kapanış, son düzlük, zincirin ucu, Birlikte ve grup halkası, sıralama, defter, ay, gün seçici, karşılama, Nasıl çalışır, widget, dört yan uygulama. Hâlleri: başlamamış (iş günü zinciri de), hiç yapılmamış, yarım, son parça, kapanmış, günü kalmamış hafta
- `src/lib/arcs.ts` değişirse `npm run build:dock` da çalışır: yan uygulamaların halkası aynı dosyadan gelir (`ortak/halka.js`)

## Ayarlar ve simgeler
- Ayar satırı, başlık ya da kart değişince Günebakan'daki `Row` ile `ortak/ayar.js` birlikte değişir, dört ayar ekranına bakılır
- Yeni satır ya da şeridin simgesi `araclar/simgeler.mjs` içine çizilir, sonra `npm run build:dock` ve üç `index.html` içinde `?v=`

## Arkadaşlar ve birlikte zincir
- Nerede görünür: ana ekran (bugün ve geçmiş gün, gelen çağrı ve haberler), zincir ekranı, gün sayfası, kapanış, halkanız kapandı, bitiş, yeni yıl, düzenle, Birlikte (`(tabs)/friends`), arkadaşının sayfası, birlikte (`together`, geçen haftalar `PastWeeks`), birlikte ayarları (`group`), çağırma (`call`), karşılamadaki slogan, Nasıl çalışır, gizlilik sayfası, davet sayfası
- Tek arkadaş, kalabalık grup (4), çağrı bekleyen, eski iki kişilik kayıt ve başkasının başlattığı zincir ayrı ayrı denenir
- Zincir biten, silinen ya da arşivlenen her yerde önce `together.end` çağrılır
- Ortak kayda alan eklenirse: `together.ts`, `firestore.rules` (Firebase'de yeniden yayımlanır), `WhatTheySee` listesi, `public/gizlilik/`
- Ad ve resim: beş uygulamanın hesap bölümü (`ortak/profil.js`)

- Işın (`rayWeek`, `rayLine`, `Rays.tsx`): Birlikte ekranı, zincir kutusu (bu hafta ve geçen hafta), zincir ekranı, Nasıl çalışır, `WhatTheySee`, gizlilik. Hâlleri: gönderilmedi, gönderildi, geldi, iki kişiden geldi, geçen haftaya, kural eskiyken, dört kişiyle
- Ortak gün (`metLine`, `denk.test.ts`): yalnızca Birlikte ekranı. Hâlleri: bir gün, iki gün, üç ve fazlası, bugün, ortak gün yok, halka kapandı, dört kişiden üçü, bırakma zinciri, 320 genişlik

## Zincirin ucunda (`aim.ts`)
- Nerede görünür: zincir ekranı (alt göz, yatık şekil, süreli zincirin ortası, ışınlı halka, alttaki satır), birlikte, `aim`, `aim-write`, `aim-day`, `aim-ready`, bitiş, biten zincirler, gün seçildi haberi (`News`), karşılamadaki slogan, Nasıl çalışır, gizlilik sayfası, bildirimler
- Hâlleri: yazılmadı, sayılıyor, zamanı geldi, gün seçildi, bugün, günü geçti. Tek başına, yalnızca çağrı bekleyen ve dört kişiyle

## Işıklar ve kendi sözü
- Günün ışığı: Bugün'ün aydınlığı ve dört yan uygulamanın bitiş kutusu (`Aura.tsx`, `ortak/gunes.js`, `Dock.web.tsx` kaydı). İş yokken, bir, iki ve dokuz işle; izinli, tatilli, oturmuş ve halkası kapanmış zincirle (`gunes.test.ts`, `haftan.test.ts`)
- Yılın ışıkları: Yıl, yıl sayfası, yeni yıl, kapanış, paylaşılan görsel, Nasıl çalışır
- Kendi sözü (`ownWord.ts`): zincir kutusu, dönüş kartı, dalga, hatırlatma; Sigarayı Bırak dalgası, Kitap Oku ana ekranı, İngilizce Öğren ana ekranı

## Haftan ve oturan zincir (`week.tsx`)
- Nerede görünür: Bugün kartı, pazar bildirimi, Yıl, Defter, ayın sayfası, kapanıştaki eski söz, yedek, Nasıl çalışır
- Hâlleri: pazar akşamı, pazartesi ve salı; boş hafta, üç haftadır yarım, iş günü zinciri, biten zincir, oturan zincir, oturup iki hafta yarım kalan; 320 ve büyük yazı

## Bağlı zincirin kutusu
- Nerede görünür: Bugün, zincir ekranı, Yeni zincir ve Düzenle (`Keeper`), Uygulamalar, hatırlatma
- Hâlleri: üç uygulama ve sigara, bağ yeni seçildi ve uygulama daha açılmadı, iş bugün bitti, girişli ve girişsiz

## Zincirde iz (`marks.ts`)
- Nerede görünür: zincir ekranı (dik, yatık, süreli zincirin çemberi), haftanın kutusu, bitiş, yıl sayfası, Defter, Nasıl çalışır
- Hâlleri: ilk hafta (ortadaki halka), seçili halka, arkadaşın küçük halkası ve zincirin ucu aynı haftada, uzun kitap adı, iki kitap, cümlesi olan hafta, bu hafta

## Dalgalar (`ortak/dalga.js`)
- Nerede görünür: zincir kutusu ve zincir ekranındaki "Canım çekti", `urge`, Sigarayı Bırak dalgası, Sigarayı Bırak "Geçti" ve "Zor anların", Nasıl çalışır, gizlilik sayfası
- Hâlleri: ilk dalga, tek hafta, azalan, artan, boş hafta; kendi sözü olan ve olmayan; Sigarayı Bırak'a bağlı olan ve olmayan zincir; işaretlenmiş, izinli ve bitmiş gün

## İpuçları ve yıl geçişi
- Yeni ipucu `tips.ts` sırasına girer, aynı anda iki ipucu çıkmaz. Girişli, girişsiz, iPhone'da Safari ve ana ekran simgesinde denenir
- Yıl hesabı değişirse: 28 Aralık ile 4 Ocak arasında başlayan zincir, yeni zincir metni, zincir ekranı, kapanış, defter, yeni yıl
- Bildirimin açık olup olmadığı `usePush` ile gerçek durumdan yazılır (Ben, Düzenle, Yeni zincir)

## Bulunamayan, bozuk, geç gelen
- Tek zincirin ekranı `withChain` ile açılır (`Gone.tsx`): zincir yoksa çıkış yolu, hesaptan geliyorsa bekleme yazısı durur. Formu olan ekran (profil, düzenle) kayıt gelmeden kurulmaz
- Yanlış adres `+not-found.tsx`, beklenmedik hata `Oops.tsx`. Bozuk kayıt `model.ts` içindeki `whole` ile tamamlanır
- Durumu olan her düğme (işaretli, açık, seçili) `Press` ile yapılır ya da `aria(...)` alır: tarayıcıda `accessibilityState` tek başına okunmaz
- Yan tutulan telefon: ana ekran ikiye bölünür (`lying`), 844x390 ve 667x375

## Boş ekranlar, sorular, dil
- Boş liste `Empty` (Gone.tsx) ile çizilir: boş halka, ne olduğu, ne zaman dolacağı
- Geri dönüşü zor her düğme (bitir, sil, bırak, çıkar, çıkış) önce sorar, "Vazgeç" yanında durur
- Metin "ben" ya da "biz" diye konuşmaz (gösteririm, sorarız), ne olacağını söyler
- Simge tek anlam taşır: bayrak biten zincir, `uc` zincirin ucunda, `cikis` ayrılmak, `seviye` İngilizce seviyesi, `test` sınav, `basa` sıfırdan başlamak, `takvim` hafta ve yarın, `kitap` yalnızca Kitap Oku, `defter` cümlelerin yeri

## Gizlilik ve hesap
- `public/gizlilik/`: yeni saklanan alan ya da hizmet buraya da yazılır. Bağlantısı Günebakan'ın karşılamasında, Sigarayı Bırak'ın ve İngilizce Öğren'in ilk sorusunda ve beş uygulamanın ayarlarında durur
- Hesabı silme: yeni yan uygulamanın anahtarı `clearDevice` içine eklenir

## Yan uygulamaların bağı (`YAN-UYGULAMALAR.md`)
- Zincir ekranında halkanın haftası ve uygulamaya geçiş, "Uygulamalar", hatırlatmanın açtığı sayfa
- Ortak pencereler (Önce giriş yap, Hangi zincir işaretlensin, Çıkış yap) dört yan uygulamada aynı metin ve düğmelerle durur: biri değişince öbürleri de
- Yan uygulamada alttaki çubuk, ilk açılış (girişsiz, girişli ve kaydı gelmemiş, internetsiz, oturumu kapanmış), "Oturumun kapandı" şeridi, zincir ayarı
- Yeni yan uygulamada: `sisters.ts`, `public/sw.js`, `public/giris/index.html`

## Sorular
0. Bir arkadaşla, grupla yürüyen, çağrı bekleyen ve arkadaşı ayrılmış zincirde doğru mu?
1. Hem yapma hem bırakma zincirinde doğru mu?
2. Haftada 1, 4 ve 7 günde doğru mu? Hafta ortasında başlayanda?
3. Tek zincirde ve dört zincirde, küçük telefonda (320), tarayıcı çubukları açıkken (375x553), bilgisayarda düzgün mü?
4. Renkler anlamında mı: krem dokunulacak, yanan yapılmış, kor sıradaki? Ekranın kendi baş öğesi var mı?
5. Yeni ekransa `ARAYUZ-KAYNAKLARI.md` içindeki sitelere bakıldı mı? Sonuç oraya ekran adıyla yazıldı mı?
6. Bir şey siliniyorsa ya sorulur ya da yerinde "Geri al" durur mu?
7. Yazı ile zemin farkı 4,5'in, dokunma yeri 44 px'in altında kalan var mı?
- Her ekrana büyük yazıyla da bakılır (320 ve 390 genişlik)
- Tarihin değiştiği ekranda (yıl oku, hafta seçme, defter, geçen hafta) her yıl ve hafta tek tek gezilir: zincir başlamadan önce, arkadaş gelmeden önce, bittikten sonra, gelecek yıl. Dört ayrı bugün ile denenir: yıl sonu, yılın ilk haftası, yıl ortası, sonraki yıl. Her yazı için sorulur: bu cümle o tarihte doğru muydu? Kurallar `zaman.test.ts` içinde
- Hiza ölçülür, gözle bakılmaz: başlığın, geri okunun, artının ve satır sonundaki okların yeri bütün ekranlarda aynı mı (TASARIM.md, Hiza)
- Ekran açık dururken gece yarısı geçerse yazılanlar açıldığı güne ve haftaya yazılır
- Mantık değişince rastgele hayatlar uzun çalıştırılır: `HAYAT=25 npx jest hayat` (tek başına `hayat.test.ts`, birlikte `birlikte-hayat.test.ts`). Aynı bilginin her ekranda aynı çıktığını sınarlar
- Uygulama günlerce açılmamış, bütün zincirler bitmiş, arkadaş ayrılmış ve yanlış sayı düzeltilmiş hâlleriyle de gezilir

## Yazı değiştiyse

- İki dili de yazıldı mı? Ekrana Türkçe ve İngilizce bakılır: 320, 390, büyük yazı. Bildirim, davet, gizlilik ve yan uygulama özeti de (DIL.md)
- Cümle ekranda, 320, 390 ve büyük yazıda okunur: tek başına kalan kelime, kesilen yazı, sayısından ayrılan kelime var mı?
- Aynı iş her ekranda aynı sözle mi anlatılıyor (Bugün, zincir, Birlikte, bildirim, nasıl çalışır, gizlilik, yan uygulamalar)?
- Uygulamayı bilmeyen biri cümleyi ilk okuyuşta anlar mı?
