# Arayüz kaynakları

Kullanıcı kuralı (29 Aralık 2026): yeni bir ekran yapılırken ya da bir ekran baştan düzenlenirken bu on site kontrol edilir. Günebakan, Dile Gel ve Geçer için geçerlidir.

| Site | Ne için bakılır |
| --- | --- |
| [transitions.dev](https://transitions.dev) | Ekran geçişi, açılan sayfa, onay, hata, sekme ve sayı hareketleri |
| [beui.dev](https://beui.dev) | Düğme, sekme, liste, kaydırma; React Native parçaları |
| [bencho.dev](https://bencho.dev) | Dokunma, çekme, kaydırma, basılı tutma gibi küçük etkileşimler |
| [uiarc.dev](https://uiarc.dev) | Seçim, takvim, bildirim, onay isteyen silme |
| [kobra.systems](https://kobra.systems) | Sayfa, sekme, uyarı, ses geri bildirimi, erişilebilirlik |
| [evilcharts.com](https://evilcharts.com) | Grafik ve ilerleme gösterimi |
| [boardui.com](https://boardui.com) | Liste, takvim, hesap ve ayar ekranları |
| [affectui.com](https://affectui.com) | Ayar ekranı, boş durum, sayı ve yazı hareketi |
| [libraries.dev](https://libraries.dev) | Ses kaydı ve bekleme görselleri |
| [horizonx.so](https://horizonx.so) | 29 Aralık 2026'da açılamadı, her seferinde yeniden denenir |

## Nasıl kontrol edilir
1. Ekranın işi tek cümleyle yazılır. Hangi sitelerde o işe benzeyen parça var, ona bakılır.
2. Yalnızca ekranı daha anlaşılır yapan kalıp alınır. Süs olsun diye bir şey eklenmez; uygun bir şey yoksa alınmaz.
3. Alınan kalıp uygulamanın kendi çizgisi, rengi ve Nunito ile elle yazılır. Kod kopyalanmaz. Kopyalamak gerekirse önce o parçanın lisansına bakılır, ücretli parçaya dokunulmaz.
4. `CLAUDE.md` kuralları önce gelir: puan, rozet ve seri yok, sade kalır, hareketi azalt açıksa durur.
5. İş bitince kullanıcıya hangi siteden ne alındığı ve hangisinin açılmadığı kısaca söylenir. Açılmayan site için bakılmış gibi yazılmaz.

## Bütün uygulamaların taraması (29 Aralık 2026)

Yeni ekranlar yapılırken bakılan siteler yalnızca uygulama düzeyinde not edilmişti. Bu tarihte dört uygulamanın ekranları 320 ve 390 genişlikte ölçüldü, siteler yeniden açıldı. Bundan sonra yeni ekran eklenince aşağıya ekran adıyla bir satır yazılır.

| Site | Bakılan | Sonuç |
|---|---|---|
| bencho.dev | Inline confirm: sil, sonra geri al | Alındı: Sayfa Arası (okuma kaydı, alıntı), Geçer (neden, ses kaydı) |
| transitions.dev | Toast open/close: 350 ms, 16 px, 0,97 | Alındı: "Geri al" satırının gelişi |
| boardui.com | Ayarlar, bildirim sayfası | Satır düzeni zaten aynı. Biten zincirler de aynı satıra (`Row`) geçti |
| affectui.com | Ayarlar, bildirim ekranı (saat aynı sayfada) | Alınmadı: saat her zincirin kendi içinde |
| uiarc.dev | Toast stack | Alınmadı: üst üste binen bildirim düğmeleri kapatır, satır yerinde durur |
| kobra.systems | Empty: tek cümle, tek düğme | Boş ekranlar zaten böyle |
| beui.dev | Bookshelf | Alınmadı: üç boyutlu, renkli sırtlar çizim diline uymuyor |
| evilcharts.com | Grafik listesi | Yeni grafik gerekmedi |
| libraries.dev | Voice | Alınmadı: ışıma çizim diline uymuyor |
| horizonx.so | | Açılmadı (522) |

Yan uygulamalar: Dile Gel 48, Geçer 47, Sayfa Arası 27 görüntüyle iki boyda ölçüldü ve gözle bakıldı. Çıkan fark: Dile Gel'in "Önce giriş yap" penceresinde giriş düğmesi yoktu, eklendi.

Ölçülenler: yazı ile zemin farkı en az 4,5, dokunma yeri 44 px, yatay taşma, kesilen yazı, ekran başlığı. Bilinen istisna: yılın 52 halkası küçük telefonda 18 px'e iner. Aynı güne alttaki hafta şeridinden de ulaşılır. 320 genişlikte yedi günlük şerit 39-42 px'tir.

## Arkadaşla yap (çizim, 29 Aralık 2026, onay bekliyor)
- uiarc.dev Share access: davet edilen kişi kabul edene kadar "bekliyor" durur, bağlantı aynı ekrandan yeniden verilir. Alındı (Davet bekliyor ekranı).
- bencho.dev Share pill, beui.dev Avatar group, affectui.com Settings / Teams: yüz resimleri ve üst üste binen kişiler. Alınmadı, kişi yerine halkası gösterilir.
- Öteki siteler bu ekranlar için ayrıca açılmadı; kodlamadan önce bakılacak.
