# Sigarayı Bırak (yan uygulama)

Sigara bırakma uygulaması. Günebakan'dan ayrı, aynı adresin altında duran bir sayfa: `public/gecer/`, yayında `/gunebakan/gecer/`. Çatı kullanmaz. Adı 1 Ocak 2027'de Geçer'den değişti (İngilizcede Quit Smoking). Logoyu (halkanın içinde küçülen dalga) ve 12 ekranın tasarımını kullanıcı onayladı (29 Aralık 2026). Yalnızca sigara; sarma, ısıtılan tütün ve e-sigara yok.

## Mantık
- **Tek bırakma günü, öncesinde hazırlık.** Azaltma programı yok. Hazırlık beş iş: nedenler, zor anlar ve plan, kendi sesi, destek, evdeki sigarayı atmak.
- **Canım çekti:** Üç dakikalık dalga (`DALGA`). İstek bastırılmaz, izlenir. "Hâlâ sürüyor" yeni ve daha alçak bir dalga açar, üçüncüde 171 öne çıkar. Sayfa kapanıp 15 dakika içinde açılırsa dalga sürer. Uygulama isteğin gerçekten azaldığını bilemez, kesin söz söylemez. Dalganın ortasında kendi yazdığı nedenlerden biri yazar, her dalgada sıradaki; neden yazmadıysa nefes cümlesi durur. Günebakan'daki "Canım çekti" buraya `?dalga=1` ile gelir. Çizim ve süre `ortak/dalga.js` içindedir, Günebakan'ın dalgası da odur.
- **Kumbara:** Yalnızca "Direndim" denen günler sayılır. Fiyat ve miktar tarihle saklanır (`sigara`), zam eski günleri değiştirmez. Alınan hedef düşülür (`harcama`). Hedefin son onda birinde halkada kalan para yazar, biriken altta durur (31 Aralık 2026).
- **Bedenim:** Süreler son sigaradan sayılır. "Ciğerin yüzde şu kadar iyileşti" ve "kazandığın ömür" yazılmaz.
- **Kayma:** Bir sigara sıfırlamaz, o günün parçası açık kalır. Üç gün üst üste içilirse yeni bir bırakma günü önerilir.
- **Zor anların:** Son yedi gün, üçer saatlik altı dilim. Gece yarısından sonrası önceki gecedir. Beş istekten önce yorum yapılmaz. Üstte haftaların dalgaları durur (`haftaDalgasi`, "Geçti" ekranında da): ilk sayılan dalgadan bu haftaya, en çok sekiz hafta, tek hafta çizilmez. "Dalgaların seyrekleşiyor" ancak biten dört hafta varsa, son ikisi ilk ikisinin üçte ikisinden azsa ve bu sürede günler de işaretlendiyse yazar (`seyreldi`).
- **Önceden haber ver** (31 Aralık 2026): Zor anların'da, kapalı gelir. Bildirimi açık ve girişliyse anahtardır (`tek.haber`): en zor dilimden 15 dakika önce günde bir kez "Zor saatin yaklaşıyor" ve o saate yazdığı plan gelir. Saati Günebakan'ın göndericisi son yedi günün haritasından bulur (`hardHour.ts`, `haberSaati`, `haberSozu`), hafta sakinse gelmez. Bildirimi kapalı olana takvim dosyası durur (`hatirlat/<saat>.ics`)
- **Sade ana ekran** (29 Aralık 2026): Bırakınca "Hazırlık" kutusu kalkar, hazırlananlar ayarlardadır. "Zor anların" beş istekten sonra çıkar, Bedenim ile yan yana durur ki "Sigara içtim" açıkta kalsın (30 Aralık 2026).
- Puan, rozet, sohbet yok.

## Sağlık metinleri ve kaynakları
Metin değişmeden önce kaynağa yeniden bakılır. Kaynaklar ayrılırsa aralık yazılır.

| Metin | Kaynak |
| --- | --- |
| Bedenim süreleri | DSÖ (who.int, health-benefits-of-smoking-cessation), CDC (cdc.gov/tobacco/about/benefits-of-quitting.html). Karbonmonoksit: DSÖ 12 saat, CDC birkaç gün. Kalp riski yarıya: DSÖ 1 yıl, CDC 3-6 yıl. Akciğer kanseri: DSÖ 10 yıl, CDC 10-15 yıl |
| "Çoğu istek birkaç dakikada diner" | 60plus.smokefree.gov/quit/withdrawal |
| Kısa hareket isteği azaltır | PubMed 22861822, 17286639 |
| İsteği bastırmak yerine izlemek | iCanQuit denemesi, JMIR mHealth 2021;9(11):e32847 |
| Bir sigara geri dönüş değildir | NHS, get-back-on-track-after-a-smoking-relapse |
| İlaçların dozu değişebilir | MHRA (gov.uk/drug-safety-update), NHS Specialist Pharmacy Service |
| İlaç bırakma şansını artırır | Cochrane 2023, PubMed 37696529 |
| 171 her gün 24 saat, 182 randevu | Hacettepe Halk Sağlığı 2026 bülteni ve haberler. Bakanlık sayfası doğrudan açılmadı |

İlaç sorusunun cevabı hiçbir yere yazılmaz. Uygulama ilaç önermez, hekime yönlendirir.

## Kayıt ve hesap
- Cihazda `gecer/v1`. Hesaplar ve birleştirme `kayit.js`, testi `src/lib/__tests__/gecer.test.ts`. Her kayıtta `z` (son değişme anı) vardır, birleştirmede son yazılan kazanır.
- Google girişi aynı Firebase projesidir: `kullanicilar/{uid}.gecer`. Oturum Günebakan ile ortaktır (`YAN-UYGULAMALAR.md`). Kendi sesi yalnızca cihazda (IndexedDB `gecer`), çıkışta silinir.
- **Ana ekran simgesinden giriş:** iPhone'da ana ekrana eklenen uygulamada açılan pencere sonucu geri veremez, `signInWithPopup` hiç bitmez. `navigator.standalone` ise aynı sayfa Google'a gider ve `public/giris/` üzerinden döner (`ortak/giris.mjs`). Google Cloud'daki web istemcisinde `https://mhrcynk.github.io/gunebakan/giris/` yönlendirme adresi kayıtlı olmalı. Sunucu olmadığı için Google'ın eski `response_type=token` yolu kullanılır; Google bunu yeni uygulamalara önermez, kaldırırsa giriş sunucuya ya da Firebase Hosting'e taşınır.
- **Günebakan'a işaret:** İki yönlüdür. Zinciri kişi seçer, "Yeni Sigara zinciri aç" bırakma gününden başlatır. Sonradan "içtim" denirse gün silinir, Günebakan'dan gelen işaret "içtim" gününü ezmez. Halka Günebakan'ın haftasıdır: pazartesi başlar, hafta ortasında bırakılırsa ilk halka kalan gün kadar parçadır.
- `../ortak/bulut.js` derlenmiş dosyadır: `ortak/bulut*.mjs` değişince `npm run build:bulut`.
- Dosya değişince `index.html` içindeki `?v=` sayısı artırılır. Kendi `sw.js` dosyası var, Günebakan'ınki bu klasörü atlar.

## Arayüz
Günebakan'ın "Işık" görünümü yeşil tonda. Ana ekranın başında gün sayısı ve son yedi günde direndiğin anların dalgası durur. Alttan sayfa ve sayı hareketi transitions.dev'den, saat haritası ve hedef halkası evilcharts.com'dan, hazırlık listesi affectui.com'dan esinlendi, elle yazıldı. Kriz ekranı en küçük telefonda da kaydırma istemez.

Henüz yok: gerçek bildirim, ruh hâli ya da kilo takibi (istenmedi).

Silinen neden ve ses kaydı, o ekrandan çıkana kadar geri alınabilir.
