# Değişiklik kontrolü

Kullanıcı kuralı (29 Aralık 2026): her güncelleme uygulamanın her yerine uygulanır. Bir metin, renk, çizim ya da davranış değişince bu liste geçilir.

## İlk görülenler
- Karşılama (`Welcome`, `Slides`): dört slogan, noktalar, çizilen halka; 320, 390 ve bilgisayar genişliği. Yan uygulamalarda slogan ve üç satır (`Dock.vaatler`)
- Boş ana ekran (`index.tsx`, "İlk halkana başla")
- Nasıl çalışır (`how.tsx`)
- Yeni zincir ve Düzenle (`new.tsx`, `edit`), gün seçici (`GoalPicker`)

## Her gün görülenler
- Ana ekran: hafta şeridi (`WeekChain`), güneşler (`Sun`)
- Gün sayfası (`day`), halka kapanışı (`closing`)
- Zincir ekranı (`ChainPanel`, `Figure`, `WeekStrip`)

## Ara sıra çıkanlar
- Dönüş (`comeback`), pazar (`sunday`), bitiş (`finish`), yeni yıl (`new-year`)
- Defter (`book`)
- Ayarlar, Bildirimler, Biten zincirler

## Uygulamanın dışı
- Bildirim metinleri ve düğmeleri: `reminders.ts`, `friendNews.ts` (uygulamadaki kartı `News.tsx`), `dispatch.ts`, `notifications.ts`, `public/sw.js`
- iPhone widget'ı: `widgets/ZincirWidget.tsx`, `widgetData.ts`
- Ad ve logo: `Brand.tsx`, `app.json`
- Simge, açılış resmi, `manifest.json`, `index.html`
- `README.md`, `CLAUDE.md`, `.claude/docs`

## Dile Gel (`public/ingilizce`)
- Karşılama, "Nereden başlayalım", seviye testi, sonuç, Seviyen, ana ekran, yeni kelimeler, üç alıştırma, beş konuşma adımı
- Altı seviyenin her biri ayrı denenir (cümle uzunluğu ve soru dili değişir). Eski kayıtla, yeni hesapla, mikrofonsuz ve internetsiz de açılır
- Gün ve hafta sonu, solan kelimeler, Kelimelerim, kelime sayfası, kelime testi, ayarlar
- `index.html` (`?v=` sayıları), sekme simgesi, `INGILIZCE.md`

## Geçer (`public/gecer`)
- Karşılama, üç adımlı kurulum, hazırlık haftası, ana ekran, dalga, Geçti, Sigara içtim, Kumbara, Bedenim, Zor anların, Destek al, ayarlar
- Sağlık metni değişiyorsa `GECER.md` içindeki kaynak tablosu
- `index.html` (`?v=` sayıları), sekme simgesi

## Sayfa Arası (`public/kitap`)
- Karşılama, kitap arama, kitabın bilgileri, ana ekran, okurken, nerede kaldın, bugünün parçası, kitap, bitiş günü, alıntı, kitap bitti, raf, ayarlar
- `index.html` (`?v=` sayıları), sekme simgesi, `KITAP.md`

## Dock
- Turuncu ışın: yan uygulamada kendi yönü, öbürüne dokununca o yön, Günebakan'da hiçbiri. Hızlı çift dokunuş, açılırken dışına dokunma, hareketi azalt ayarı
- Yan uygulamadan Günebakan'a dönünce güneş yerinden oynamaz
- Dört ana ekran ve iç ekranlar (`YAN-UYGULAMALAR.md` listesi), 320 ve 390 genişlik, kapalı ve açık hâli, bir ve iki uygulama gizliyken, karşılamadaki son slogan (aynı kapsül), "Uygulamalar" ayarı. Yeni bir iç ekranda dock olacak mı karar verilir. Dışına dokununca ve Esc ile kapanıyor mu? Yeni bir şerit ya da düğme eklenince son satır dockun altında kalmıyor mu?

## Zincirin hâli
- Her ekran üç hâlde denenir: daha başlamamış, süren, bitmiş zincir. Arkadaş ekranları ayrıca ikisi de başlamamışken

## Tanıtım
- `Slides` hem açılış ekranında hem davet bağlantısında görünür (`/join`); ikisine de bakılır, `public/davet` içindeki cümleye de

## Halka çizimi
- `src/lib/pencil.ts` değişirse `npm run build:dock` da çalışır: Geçer ve Sayfa Arası halkası aynı dosyadan gelir (`ortak/halka.js`)

## Ayarlar ve simgeler
- Ayar satırı, başlık ya da kart değişince Günebakan'daki `Row` ile `ortak/ayar.js` birlikte değişir, dört ayar ekranına bakılır
- Yeni satır ya da şeridin simgesi `ortak/simge.js` içinden gelir, sonra `npm run build:dock` ve üç `index.html` içinde `?v=`

## Arkadaşlar ve birlikte zincir
- Nerede görünür: ana ekran (bugün ve geçmiş gün, gelen çağrı ve haberler), zincir ekranı, gün sayfası, kapanış, halkanız kapandı, bitiş, yeni yıl, düzenle, ayarlar, arkadaş listesi, arkadaşının sayfası, birlikte, birlikte ayarları (`group`), birlikte zinciriniz, karşılamadaki slogan, Nasıl çalışır, gizlilik sayfası, davet sayfası
- Tek arkadaş, kalabalık grup (4), çağrı bekleyen, eski iki kişilik kayıt ve başkasının başlattığı zincir ayrı ayrı denenir
- Zincir biten, silinen ya da arşivlenen her yerde önce `together.end` çağrılır
- Ortak kayda alan eklenirse: `together.ts`, `firestore.rules` (Firebase'de yeniden yayımlanır), `WhatTheySee` listesi, `public/gizlilik/`
- Ad ve resim: dört uygulamanın hesap bölümü (`ortak/profil.js`)

## Zincirin ucunda (`aim.ts`)
- Nerede görünür: zincir ekranı (alt göz, yatık şekil, süreli zincirin ortası, ışınlı halka), Birlikte, birlikte zinciriniz, `aim`, `aim-write`, `aim-day`, `aim-ready`, düzenle, bitiş, biten zincirler, gün seçildi haberi (`News`), karşılamadaki slogan, Nasıl çalışır, gizlilik sayfası, bildirimler
- Hâlleri: yazılmadı, sayılıyor, zamanı geldi, gün seçildi, bugün, günü geçti. Tek başına, yalnızca çağrı bekleyen ve dört kişiyle

## İpuçları ve yıl geçişi
- Yeni ipucu `tips.ts` sırasına girer, aynı anda iki ipucu çıkmaz. Girişli, girişsiz, iPhone'da Safari ve ana ekran simgesinde denenir
- Yıl hesabı değişirse: 28 Aralık ile 4 Ocak arasında başlayan zincir, yeni zincir metni, zincir ekranı, kapanış, defter, yeni yıl
- Bildirimin açık olup olmadığı `usePush` ile gerçek durumdan yazılır (Ayarlar, Düzenle, Yeni zincir)

## Bulunamayan, bozuk, geç gelen
- Tek zincirin ekranı `withChain` ile açılır (`Gone.tsx`): zincir yoksa çıkış yolu, hesaptan geliyorsa bekleme yazısı durur. Formu olan ekran (profil, düzenle) kayıt gelmeden kurulmaz
- Yanlış adres `+not-found.tsx`, beklenmedik hata `Oops.tsx`. Bozuk kayıt `model.ts` içindeki `whole` ile tamamlanır
- Durumu olan her düğme (işaretli, açık, seçili) `Press` ile yapılır ya da `aria(...)` alır: tarayıcıda `accessibilityState` tek başına okunmaz
- Yan tutulan telefon: ana ekran ikiye bölünür (`lying`), 844x390 ve 667x375

## Gizlilik ve hesap
- `public/gizlilik/`: yeni saklanan alan ya da hizmet buraya da yazılır. Bağlantısı dört karşılama ekranında ve ayarlarda durur
- Hesabı silme: yeni yan uygulamanın anahtarı `clearDevice` içine eklenir

## Yan uygulamaların bağı (`YAN-UYGULAMALAR.md`)
- Zincir ekranında halkanın haftası ve uygulamaya geçiş, ayarlardaki "Uygulamalar", hatırlatmanın açtığı sayfa
- Ortak pencereler (Önce giriş yap, Hangi zincir işaretlensin, Çıkış yap) üç yan uygulamada aynı metin ve düğmelerle durur: biri değişince öbürleri de
- Yan uygulamada dock, "Oturumun kapandı" şeridi, zincir ayarı
- Yeni yan uygulamada: `sisters.ts`, `public/sw.js`, `public/giris/index.html`

## Sorular
0. Bir arkadaşla, grupla yürüyen, çağrı bekleyen ve arkadaşı ayrılmış zincirde doğru mu?
1. Hem yapma hem bırakma zincirinde doğru mu?
2. Haftada 1, 4 ve 7 günde doğru mu? Hafta ortasında başlayanda?
3. Tek zincirde ve dört zincirde, küçük telefonda (320), tarayıcı çubukları açıkken (375x553), bilgisayarda düzgün mü?
4. Logo ile aynı dilde mi?
5. Yeni ekransa `ARAYUZ-KAYNAKLARI.md` içindeki sitelere bakıldı mı? Sonuç oraya ekran adıyla yazıldı mı?
6. Bir şey siliniyorsa ya sorulur ya da yerinde "Geri al" durur mu?
7. Yazı ile zemin farkı 4,5'in, dokunma yeri 44 px'in altında kalan var mı?
