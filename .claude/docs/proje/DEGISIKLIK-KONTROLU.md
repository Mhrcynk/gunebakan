# Değişiklik kontrolü

Kullanıcı kuralı (29 Aralık 2026): her güncelleme uygulamanın her yerine uygulanır. Bir metin, renk, çizim ya da davranış değişince bu liste geçilir.

## İlk görülenler
- Karşılama (`Welcome`): cümle ve çizilen halka
- Boş ana ekran (`index.tsx`, "İlk halkana başla")
- Nasıl çalışır (`how.tsx`)
- Yeni zincir ve Düzenle (`new.tsx`, `edit`), gün seçici (`GoalPicker`)

## Her gün görülenler
- Ana ekran: hafta şeridi (`WeekChain`), güneşler (`Sun`)
- Gün sayfası (`day`), halka kapanışı (`closing`)
- Zincir ekranı (`ChainPanel`, `Figure`, `WeekStrip`)

## Ara sıra çıkanlar
- Dönüş (`comeback`), pazar (`sunday`), bitiş (`finish`), yeni yıl (`new-year`), dördüncü zincir (`brake`)
- Defter (`book`)
- Ayarlar, Bildirimler, Biten zincirler

## Uygulamanın dışı
- Bildirim metinleri ve düğmeleri: `reminders.ts`, `dispatch.ts`, `notifications.ts`, `public/sw.js`
- iPhone widget'ı: `widgets/ZincirWidget.tsx`, `widgetData.ts`
- Ad ve logo: `Brand.tsx`, `app.json`
- Simge, açılış resmi, `manifest.json`, `index.html`
- `README.md`, `CLAUDE.md`, `.claude/docs`

## Dile Gel (`public/ingilizce`)
- Karşılama, ana ekran, yeni kelimeler, üç alıştırma, beş konuşma adımı
- Gün ve hafta sonu, solan kelimeler, Kelimelerim, kelime sayfası, kelime testi, ayarlar
- `manifest.json`, `index.html` (`?v=` sayıları), simgeler, `INGILIZCE.md`

## Geçer (`public/gecer`)
- Karşılama, üç adımlı kurulum, hazırlık haftası, ana ekran, dalga, Geçti, Sigara içtim, Kumbara, Bedenim, Zor anların, Destek al, ayarlar
- Sağlık metni değişiyorsa `GECER.md` içindeki kaynak tablosu
- `manifest.json`, `index.html` (`?v=` sayıları), simgeler

## Sayfa Arası (`public/kitap`)
- Karşılama, kitap arama, kitabın bilgileri, ana ekran, okurken, nerede kaldın, bugünün parçası, kitap, bitiş günü, alıntı, kitap bitti, raf, ayarlar
- `manifest.json`, `index.html` (`?v=` sayıları), simgeler, `KITAP.md`

## Arkadaşla yap
- Arkadaş nerede görünür: ana ekran (bugün ve geçmiş gün), zincir ekranı, gün sayfası, kapanış, halkalar geçti, bitiş, yeni yıl, düzenle, ayarlar, arkadaş listesi, Nasıl çalışır, gizlilik sayfası
- Zincir biten, silinen ya da arşivlenen her yerde önce `together.end` çağrılır
- Ortak kayda alan eklenirse: `together.ts`, `firestore.rules` (Firebase'de yeniden yayımlanır), `WhatTheySee` listesi, `public/gizlilik/`
- Ad ve resim: dört uygulamanın hesap bölümü (`ortak/profil.js`)

## Gizlilik ve hesap
- `public/gizlilik/`: yeni saklanan alan ya da hizmet buraya da yazılır. Bağlantısı dört karşılama ekranında ve ayarlarda durur
- Hesabı silme: yeni yan uygulamanın anahtarı `clearDevice` içine eklenir

## Yan uygulamaların bağı (`YAN-UYGULAMALAR.md`)
- Zincir ekranında halkanın haftası ve uygulamaya geçiş, ayarlardaki "Yan uygulamalar", hatırlatmanın açtığı sayfa
- Ortak pencereler (Önce giriş yap, Hangi zincir işaretlensin, Çıkış yap) üç yan uygulamada aynı metin ve düğmelerle durur: biri değişince öbürleri de
- Yan uygulamada Günebakan simgesi, "Oturumun kapandı" şeridi, zincir ayarı
- Yeni yan uygulamada: `sisters.ts`, `public/sw.js`, `public/giris/index.html`

## Sorular
0. Arkadaşla yürüyen, davet bekleyen ve arkadaşı ayrılmış zincirde doğru mu?
1. Hem yapma hem bırakma zincirinde doğru mu?
2. Haftada 1, 4 ve 7 günde doğru mu? Hafta ortasında başlayanda?
3. Tek zincirde ve dört zincirde, küçük telefonda (320), tarayıcı çubukları açıkken (375x553), bilgisayarda düzgün mü?
4. Logo ile aynı dilde mi?
5. Yeni ekransa `ARAYUZ-KAYNAKLARI.md` içindeki sitelere bakıldı mı? Sonuç oraya ekran adıyla yazıldı mı?
6. Bir şey siliniyorsa ya sorulur ya da yerinde "Geri al" durur mu?
7. Yazı ile zemin farkı 4,5'in, dokunma yeri 44 px'in altında kalan var mı?
