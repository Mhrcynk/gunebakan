# Günebakan

Haftada kaç gün seçtiysen o kadar parça, bir halka. Alışkanlık edinme ve bırakma uygulaması. Tarayıcıda ve iPhone'da çalışır.

Uygulama, Barış Özcan'ın "Zinciri Kırma" yönteminden esinlenir. Onunla resmi bir bağı yoktur.

## Tarayıcıda yayınlama

`main` dalına gönderilen her değişiklik kendiliğinden yayınlanır. Bir kez: depoda Settings, Pages, Source: **GitHub Actions**.
Depo adı `gunebakan` değilse `app.json` içindeki `baseUrl` ile `public` klasöründeki `/gunebakan/` adresleri değişmeli.

## Google'a kaydetme

1. console.firebase.google.com: yeni proje aç, Google Analytics gerekmez.
2. Authentication, Sign-in method: Google'ı aç. Settings, Authorized domains: `mhrcynk.github.io` ekle.
3. Firestore Database: Avrupa'da, production mode ile oluştur. Rules sekmesine `firestore.rules` içeriğini yapıştırıp yayımla. Dosya değişirse yeniden yapıştırılır, yayımlanmadan arkadaş listesi ve birlikte zincir çalışmaz.
4. Project settings, Your apps: web uygulaması ekle. Verdiği `firebaseConfig` değerlerini `src/lib/cloudConfig.ts` içine yaz.

5. Başkaları da girecekse: console.cloud.google.com, aynı proje, Google Auth Platform, **Audience**. "Testing" yazıyorsa **Publish app**. Yoksa yalnızca listeye eklenen kişiler girebilir.

Ayar boşken uygulama yalnızca o tarayıcıya kaydeder.

## iPhone'a kurma

Gerekenler: Mac, Xcode (App Store, güncel sürüm), Node.js 22 ya da yenisi, kablo. Ücretsiz Apple hesabı yeter, bu durumda uygulama 7 günde bir yeniden kurulmalıdır.

1. Zip'i aç, Terminal'de klasöre gir: `cd zincir`
2. `npm install`
3. `npx expo prebuild --platform ios`
4. `open ios/*.xcworkspace`
5. Xcode'da solda en üstteki projeye tıkla. Signing & Capabilities bölümünde hem uygulamanın kendisi hem **ExpoWidgetsTarget** için Team olarak kendi Apple hesabını seç.
6. iPhone'u bağla. Telefonda Ayarlar, Gizlilik ve Güvenlik, Geliştirici Modu açık olmalı.
7. `npx expo run:ios --device --configuration Release`

"Bundle identifier" başkasında kayıtlı derse `app.json` içindeki `com.mhrcynk.zincir` geçen her yeri kendine özgü bir adla değiştirip 3. adımdan devam et.

Bilgisayarda hızlı bakmak için: `npm run web`. Tarayıcıda titreşim ve widget yoktur, bildirim aşağıdaki kurulumla gelir.

## Telefonda denenecekler

- Gün ekle: yanan parça, ses ve titreşim aynı anda mı?
- Bildirimdeki "Yaptım" ya da "Direndim" uygulamayı açmadan işaretliyor mu?
- Widget'a dokununca gün işaretleniyor, uygulama açılınca orada da görünüyor mu?
- Zincir ekranında telefonu yatırınca sonsuzluk oluyor mu?

## Tarayıcı bildirimleri

Gönderen: Supabase'deki `gunebakan-bildirim` işlevi (`bildirim/supabase`). 5 dakikada bir çalışır. Bir kez kurulur:

1. `npm run build:bildirim`, çıkan dosya işleve yüklenir. `zamanlayici.sql` bir kez çalıştırılır.
2. Firebase, Project settings, Service accounts: **Generate new private key**. İnen dosya şifre gibidir, kimseyle paylaşılmaz.
3. Supabase, Edge Functions, Secrets. Ad: `GUNEBAKAN_FIREBASE`, değer: dosyanın içeriğinin tamamı. Sonra dosyayı bilgisayardan sil.
4. Uygulamada Ben, Bildirimler'den aç.

iPhone'da sayfanın önce ana ekrana eklenmesi gerekir. Saati 90 dakikadan çok geçmiş hatırlatma gönderilmez.

Yedek: `mhrcynk/zincir` deposundaki `bildirim.yml` (`FIREBASE_SERVICE_ACCOUNT` gizli değeri orada). Kodu bu depodan alır. GitHub görevi saatlerce geciktirebilir.

## Kaynaklar

- Yay değerleri: [beUI Native](https://github.com/starc007/beui-native), MIT, © 2026 beUI and Saurabh
- Geçiş süreleri ve yumuşatmalar: [transitions.dev](https://transitions.dev), © 2026 Jakub Antalik
- Yazı tipi: Outfit, SIL Open Font License
