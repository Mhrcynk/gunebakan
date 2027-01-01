# Günebakan

Barış Özcan'ın "Zinciri Kırma" yönteminden yola çıkan alışkanlık takip uygulaması. Önce tarayıcı (GitHub Pages) ve iPhone, sonra aynı koddan Android.

## Çalışma anlaşması

- Yanıtlar Türkçe ve sade. Kod adları İngilizce, yorumlar Türkçe. Uygulama metinleri iki dilde (10. kural).
- Büyük değişiklikten önce kısa plan. Emin olunmayan yerde uydurma yok, "karar verilmedi" yazılır.
- Çalıştırılmayan şey için "çalışıyor" denmez.
- Davranış değişirse `.claude/docs` altındaki ilgili belge de aynı değişiklikte güncellenir.
- Expo sık değişir. Bir Expo parçasına dokunmadan önce package.json'daki sürümün belgesine bakılır (AGENTS.md).

## Veri ve gizlilik

Kayıt cihazda durur. Tarayıcıda Google ile giriş yapılırsa kullanıcının kendi belgesine (Firestore) de yazılır, kuralı `firestore.rules`. İzleme yok. Depoya anahtar ya da kişisel kayıt konmaz; `cloudConfig.ts` gizli değildir. Test verisinde gerçek kişi bilgisi kullanılmaz.

## Teknoloji

| Konu | Seçim |
| --- | --- |
| Çatı | Expo SDK 58, React Native 0.88, TypeScript |
| Gezinme | expo-router, ekranlar `src/app` |
| Çizim ve hareket | react-native-svg, react-native-reanimated |
| Kayıt | AsyncStorage, `zincir/v1`; tarayıcıda Firebase Auth ve Firestore |
| Ses, titreşim, bildirim, widget | expo-audio, expo-haptics, expo-notifications, expo-widgets |

## Komutlar

- `npm test`: mantık testleri
- `npm run typecheck`: tür kontrolü
- `npm run web`: tarayıcıda açar
- `npm run build:web`: yayın dosyalarını üretir (`main` dalına gönderince GitHub kendisi yayınlar)
- `npx expo run:ios --device`: bağlı iPhone'a kurar

## Değişmez kurallar

1. Zincir PDF ile aynıdır: ilk halka ortada, 2027'de 4 Ocak'tan başlayan 52 halka. Pazartesinin tarihi yalnızca zincir çiziminde halkanın içine yazılır; ana ekranda ve diğer tek halkalarda sayı olmaz, parça sayısıyla karışıyor. Uygulama simgesi dört parçalı halkadır (`assets/logo.svg`), halkaların içine konmaz. Uygulamanın adı her yerde "Günebakan"dır, logosu adın yanında durur (`Brand`).
2. Halka seçilen gün sayısında kapanır (1-7, varsayılan 4). Halka hedef gün sayısı kadar parçaya bölünür (4 gün 4, 3 gün 3, her gün 7 parça); haftanın kalan günleri güneş ışınıdır, parçalar ve ışınlar hep 7 gün eder (`arcsOf`, `src/lib/pencil.ts`). Gün sayısı değişince `past` alanı eski haftaları korur (`withGoal`, `goalOf`). Uzun aradan haftanın ortasında dönenin o haftaki halkası kalan gün kadar parçadır (`donus`, `ortak/donus.js`).
3. Yarım hafta yarım kalır. Silinmez, kızarmaz, ceza yoktur.
4. Tarihten hesaplanabilen hiçbir şey elle yazılmaz. Yıl ve hafta her zaman `src/lib/calendar.ts` üzerinden gelir.
5. Çizimde kalem ve gülen yüz yok, çizgiler kendi kendine çizilir. Puan, rozet ve seri sayacı yok; kutlama yalnızca ışık patlaması (`Burst`), günün güneşi (`DaySun`) ve yılın güneşidir (`YearRays`, `WholeSun`, `raysOf`), kazanılan ışın geri alınmaz. Günde en çok bir bildirim.
6. Kum saati ve sonsuzluk çiziminin koordinatları yalnızca `src/lib/layout.ts` içindedir. Zincir ekranı PDF'teki sayfadır: yılın bütün halkaları, üst gözde ne yaptığı, alt gözde yılın adı, kapanan halkalar ve kalan haftalar (ad yoksa yıl sonu hesabı, `aheadOf`). Yaşanmamış hafta ince bir daire, kazanılmayan ışın çizilmez, seçili hafta büyür. Halkaya dokununca o hafta altta açılır. Zincirin ucuna dört ya da daha az halka kalınca yerini son halkalar alır (`LastStretch`), "Bütün yıl" sekizi geri açar. Yeni özellik eklemeden önce bu sadeliği bozup bozmadığına bakılır.

7. Bir değişiklik uygulamanın her yerine uygulanır. Metin, renk, çizim ya da davranış değişince `.claude/docs/proje/DEGISIKLIK-KONTROLU.md` baştan sona geçilir, geride kalan yer aynı değişiklikte düzeltilir. Kaldırılan söz `eski-sozler.test.ts` listesine eklenir. Buna yan uygulamalar da girer, dokunulan parçaların biçimini `bicim.test.ts` denetler. Bugün ekranının düzeni kullanıcıya çizimle sorulmadan değiştirilmez.
8. Yeni bir ekran yapılırken ya da ekran baştan düzenlenirken `.claude/docs/proje/ARAYUZ-KAYNAKLARI.md` içindeki on site kontrol edilir. İşe yarayan kalıp uygulamanın diliyle yazılır, ne alındığı kullanıcıya söylenir. İngilizce Öğren (`public/ingilizce`), Sigarayı Bırak (`public/gecer`), Kitap Oku (`public/kitap`) ve Spor Yap (`public/spor`) için de geçerlidir.
9. iPhone'da ve Android'de aynı görünür (31 Aralık 2026). Telefonun kendi saat, tarih, renk ya da liste penceresi açılmaz: saat `TimeField.tsx`, gün `Calendar.tsx`, yan uygulamalarda `ortak/takvim.js`. Testi `ayni-gorunum.test.ts`.
10. Görünen her yazı Türkçe ve İngilizce yazılır: `iki('Bugün', 'Today')` (31 Aralık 2026). Biri değişince öteki de değişir, ekranlara iki dilde bakılır. Kurallar `.claude/docs/proje/DIL.md`, testi `iki-dil.test.ts`.

## Belgeler

Dizin: `.claude/docs/README.md`
