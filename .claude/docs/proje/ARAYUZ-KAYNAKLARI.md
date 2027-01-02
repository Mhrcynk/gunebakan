# Arayüz kaynakları

Kullanıcı kuralı (29 Aralık 2026): yeni bir ekran yapılırken ya da bir ekran baştan düzenlenirken bu on site kontrol edilir. Günebakan, İngilizce Öğren ve Sigarayı Bırak için geçerlidir.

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
| [horizonx.so](https://horizonx.so) | Cam ve ışık görselleri, kaydırmalı geçişler |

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
| bencho.dev | Inline confirm: sil, sonra geri al | Alındı: Kitap Oku (okuma kaydı, alıntı), Sigarayı Bırak (neden, ses kaydı) |
| transitions.dev | Toast open/close: 350 ms, 16 px, 0,97 | Alındı: "Geri al" satırının gelişi |
| boardui.com | Ayarlar, bildirim sayfası | Satır düzeni zaten aynı. Biten zincirler de aynı satıra (`Row`) geçti |
| affectui.com | Ayarlar, bildirim ekranı (saat aynı sayfada) | Alınmadı: saat her zincirin kendi içinde |
| uiarc.dev | Toast stack | Alınmadı: üst üste binen bildirim düğmeleri kapatır, satır yerinde durur |
| kobra.systems | Empty: tek cümle, tek düğme | Boş ekranlar zaten böyle |
| beui.dev | Bookshelf | Alınmadı: üç boyutlu, renkli sırtlar çizim diline uymuyor |
| evilcharts.com | Grafik listesi | Yeni grafik gerekmedi |
| libraries.dev | Voice | Alınmadı: ışıma çizim diline uymuyor |
| horizonx.so | | Açılmadı (522) |

Yan uygulamalar: İngilizce Öğren 48, Sigarayı Bırak 47, Kitap Oku 27 görüntüyle iki boyda ölçüldü ve gözle bakıldı. Çıkan fark: İngilizce Öğren'in "Önce giriş yap" penceresinde giriş düğmesi yoktu, eklendi.

Ölçülenler: yazı ile zemin farkı en az 4,5, dokunma yeri 44 px, yatay taşma, kesilen yazı, ekran başlığı. Bilinen istisna: yılın 52 halkası küçük telefonda 18 px'e iner. Aynı güne alttaki hafta şeridinden de ulaşılır. 320 genişlikte yedi günlük şerit 39-42 px'tir.

## Arkadaşla yap ve Profilin (29 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| affectui.com | Team Invite: boş yer, kişi gelince dolar. Message Actions | Alındı: davet ekranındaki kesikli boş yer |
| uiarc.dev | Share access, Empty state | Alındı: kabul edilene kadar "bekliyor" durur, bağlantı aynı ekrandan yeniden verilir. Geçersiz davette ne olduğu ve ne yapılacağı iki cümlede |
| boardui.com | Settings / Account | Alındı: resim, ad soyad, altında kimin göreceği. Tehlikeli işlem en altta |
| kobra.systems | Avatar: resim yoksa yedek | Alındı: Google resmi açılmazsa güneş gelir |
| bencho.dev | Huddle: katılan yerine oturur, öteki yer açar | Alındı: davetlinin ekranında iki halka yandan yerine gelir |
| transitions.dev | Success check, Avatar group hover | Yumuşatma eğrisi zaten aynı (`EASE`). Üstüne gelince kalkma alınmadı, telefonda karşılığı yok |
| evilcharts.com | Radial chart | Alınmadı: kendi halkamız kullanılıyor |
| libraries.dev | Gooey | Alınmadı: iki halka eriyip birleşmez, iç içe geçer |
| beui.dev | Avatar group | Alınmadı: üst üste binen yüzler yerine kişinin halkası gösterilir |
| horizonx.so | | Açılmadı |

Ekranlar: Arkadaşla yap, davet bekliyor, süresi doldu, davetli, davet kapalı, hangi zincirinle, birlikte, arkadaş listesi, profilin, halkalar birbirine geçti. 320, 390 ve 1280 genişlikte iki hesapla baştan sona denendi, uzun adla da bakıldı.

## Dock ve Devamı Var (29 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| beui.dev | Arc Dock | Alındı: ortadaki öğenin çubuktan taşması |
| affectui.com | Project Card: parçalı ilerleme halkası | Alındı: simgenin çevresindeki hafta halkası |
| bencho.dev | Progress tracker | Alındı: bölüm kutularında "buraya kadar" dokunuşu |
| transitions.dev | Sekme ve sayfa geçişi | Alındı: uygulama değişirken yumuşak geçiş (`@view-transition`) |
| uiarc.dev | Radio cards | Alındı: halka türünün iki büyük seçenekle sorulması |
| kobra.systems | Toggle group | Alındı: Hepsi, Film, Dizi süzgeci |
| boardui.com | Task list | Alındı: İzleyeceklerim satırı, sağda tek düğme |
| evilcharts.com | Takvim haritası | Alınmadı: halka aynı işi görüyor |
| libraries.dev | | Uygun parça yok |
| horizonx.so | | Açılmadı |

## Dokununca açılan dock, ortak ayarlar, simgeler (29 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| transitions.dev | Düğmenin menüye dönüşmesi | Alındı: logo yerinde kalır, çubuk iki yanından açılır |
| kobra.systems | Item: simge, başlık, not, ok | Alındı: ayar satırı |
| affectui.com | Simgeli satır ve anahtar | Alındı: simgenin renkli kutusu |
| beui.dev, bencho.dev, uiarc.dev, boardui.com | Bakıldı | Yeni bir parça alınmadı |
| evilcharts.com, libraries.dev | | Uygun parça yok |
| horizonx.so | | Açılmadı |

## Sloganlı karşılama (29 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| transitions.dev | Carousel: etkin nokta uzar | Alındı: altı sloganın noktaları |
| kobra.systems, bencho.dev | Carousel | Alındı: parmakla kaydırma, kendi kendine ilerlemez |
| affectui.com | Onboarding adımları | Alınmadı: hesap kurulumu için, burada soru yok |
| boardui.com | Sign-in card | Alınmadı: şifreli giriş yok |
| horizonx.so | Carousel örnekleri | Alınmadı: gösterişli, sade kalmıyor |
| uiarc.dev, beui.dev, libraries.dev, evilcharts.com | | Uygun parça yok |

## Üç uygulamalı dock (29 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| bencho.dev | Radial menu, Radial pop-out | Alındı: öğelerin düğmenin çevresine yelpaze gibi açılması |
| transitions.dev | Gooey plus menu, düğmeden açılan menü | Alındı: her şey düğmenin ortasından çıkar. Eriyen damla alınmadı. Ayrı çizgi yok, logonun ışınları gösterir (kullanıcı kararı) |
| beui.dev | Arc Dock, Bloom Menu | Alındı: yay üzerinde diziliş |
| affectui.com, kobra.systems, uiarc.dev, boardui.com | Bakıldı | Uygun parça yok, menüleri liste biçiminde |
| libraries.dev, horizonx.so, evilcharts.com | Bakıldı | Uygun parça yok |

## Kapsül dock (29 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| transitions.dev | Dropdown menu morph, Menu dropdown | Alındı: kapsül açan düğmenin bulunduğu yerden büyür |
| bencho.dev | Radial menu, Icon bar, Dynamic island | Alındı: küçük kapsül içinde simge ve ad. Yelpaze diziliş denendi, seçilmedi |
| beui.dev | Arc Dock, Bloom Menu, Dynamic Island | Bakıldı, yay dizilişi seçilmedi |
| libraries.dev, horizonx.so | Bakıldı | Uygun parça yok |
| affectui.com, kobra.systems, uiarc.dev, boardui.com, evilcharts.com | Aynı gün dock için bakılmıştı | Uygun parça yok |

## Arkadaş listesi ve grup halkası (29 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| bencho.dev | Huddle | Alındı: kişi eklendikçe ötekiler yer açar. Kimlerle ekranında halka seçtikçe yeni paya bölünür |
| kobra.systems | Avatar, Item, Checkbox, Badge | Alındı: resim, ad ve tek satır bilgiden oluşan kişi satırı, sağda seçim |
| boardui.com | Profil ve liste satırları | Alındı: kişinin sayfasında büyük resim ve ad, altında birlikte zincirler |
| transitions.dev | Notification badge, Number pop-in | Alınmadı: sayaç rozeti dürtme gibi duruyor, çağrı kart olarak çıkar |
| uiarc.dev | Invite people | Bakıldı, ücretli bölümde olduğu için içi görülemedi |
| evilcharts.com | Radial chart | Alınmadı: pay oranı grafik gibi değil, kalem çizgisi gibi durmalı |
| affectui.com, beui.dev, libraries.dev, horizonx.so | Bakıldı | Uygun parça yok |

Ekranlar: arkadaşların, arkadaşının sayfası, bağlantı, kimlerle, çağrı, hangi zincirinle, birlikte, birlikte zinciriniz, halkanız kapandı. 320, 390 ve 1280 genişlikte dört hesapla baştan sona denendi; altı kişilik halka ve bir önceki sürümün kayıtlarıyla da bakıldı.

## Sadeleştirme: Birlikte ayarları, Nasıl çalışır, Sigarayı Bırak ana ekranı (30 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| transitions.dev | Accordion | Alındı: satır açılırken yükseklik büyür, ok döner (`Fold`) |
| bencho.dev | FAQ accordion | Alındı: Nasıl çalışır'da seyrek sorular kapalı durur |
| kobra.systems | Accordion, Collapsible, Item | Alındı: simge, ad, açıklama ve ok aynı satırda |
| affectui.com | Settings ekranları, Tips Panel | Alındı: Sigarayı Bırak'ta iki kısa kart yan yana |
| boardui.com | Settings şablonu | Bakıldı, bölüm bölüm ayar burada fazla |
| uiarc.dev, beui.dev, libraries.dev, horizonx.so, evilcharts.com | Bakıldı | Uygun parça yok |

## Davet bağlantısının açılışı (30 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| affectui.com | Team Invite | Alındı: çağıranın yanında boş yer |
| kobra.systems | Card, Carousel | Alındı: istek kartta, tanıtım altında yana kayar |
| bencho.dev | FAQ accordion, Step player | Alındı: "Neleri görecek?" dokununca açılır |
| boardui.com | Welcome back kartı | Bakıldı, giriş düzeni zaten böyle |
| transitions.dev, uiarc.dev, horizonx.so, evilcharts.com, libraries.dev, beui.dev | Bakıldı | Uygun parça yok |

Aynı gün arkadaş ekranları da bu kaynaklarla elden geçti: boş yer (affectui.com Team Invite), numaralı adımlar (bencho.dev Step player), açılan satır (bencho.dev FAQ accordion).

## Arkadaş bildirimleri (30 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| affectui.com | Settings / Notifications | Alındı: tür tür satır, en altta sessiz saatler |
| boardui.com | Notifications satırı | Alındı: başlık, tek satır açıklama, anahtar |
| kobra.systems | Item, Switch | Alındı: satır ve anahtar aynı kartta |
| transitions.dev | Toggle, Notification badge | Bakıldı, anahtarın hareketi zaten var |
| bencho.dev, uiarc.dev, beui.dev | Toast stack | Alınmadı, haberler ana ekranda kart olarak duruyor |
| horizonx.so, evilcharts.com, libraries.dev | Bakıldı | Uygun parça yok |

## İngilizce Öğren seviyeleri ve yeni hafta (30 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| uiarc.dev | Seçim kartları | Alındı: "Nereden başlayalım" ve Seviyen kartları |
| bencho.dev | Step player, Voice recording | Alındı: hikâyedeki üç tur, biten tur dolu daire olur |
| kobra.systems | Radio Group, Progress | Alındı: şık seçilir, sonra İleri'ye basılır; yanlış dokunuş geri alınabilir |
| transitions.dev | Yana kayan ekran, onay, sallanan yanlış | Zaten kullanılıyor, yeni ekranlarda da aynı |
| affectui.com | Stepper Form, Progress Tracker | Alınmadı: test uyarlandığı için adım sayısı baştan bilinmez, ince çizgi yeter |
| boardui.com, horizonx.so, evilcharts.com, libraries.dev, beui.dev | Test, seçim, ilerleme | Bu ekranlara uygun bir şey bulunmadı |

## Zincirin ucunda (30 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| affectui.com | Number Input, Date Picker, Project Card | Alındı: artı ve eksi düğmesi, tek aylık takvim, her adıma bir parça düşen ilerleme (halka dizisi) |
| bencho.dev | Drag stepper, Progress ticks, Roadmap | Bakıldı, aynı işi halkalar görüyor |
| transitions.dev | Number pop-in, Stepper progress, Confetti | Sayının değişmesi zaten var (`Swap`), konfeti alınmadı |
| boardui.com, uiarc.dev, kobra.systems | Date picker, Calendar | Bakıldı, uygulamanın takvimi yetiyor |
| beui.dev | Wheel Picker | Alınmadı, düğmeler daha açık |
| horizonx.so, evilcharts.com, libraries.dev | Bakıldı | Uygun parça yok |

## İpuçları (30 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| affectui.com | Popover, Tips Panel | Alındı: düğmenin üstünde küçük balon, her ipucunda tek iş |
| kobra.systems | Popover, Alert | Alındı: bağlı olduğu yere bakan küçük kart |
| transitions.dev | Toast, Tooltip | Hafifçe yükselerek gelme zaten var (`Enter`) |
| bencho.dev, uiarc.dev, beui.dev | Toast stack | Alınmadı, üst üste kart istemiyoruz |
| boardui.com, horizonx.so, evilcharts.com, libraries.dev | Bakıldı | Uygun parça yok |

## Bulunamayan sayfa ve hata ekranı (30 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| affectui.com | Empty State | Alındı: ortada tek çizim, başlık, tek cümle, tek düğme. Çizim yerine boş halka |
| kobra.systems | Empty | Bakıldı, aynı düzen |
| transitions.dev | Error state shake | Alınmadı, hata ekranı sakin durmalı |
| bencho.dev | Form error, Loading state | Bakıldı, formlar için |
| boardui.com, uiarc.dev, horizonx.so, evilcharts.com, libraries.dev, beui.dev | Bakıldı | Uygun parça yok |

## Alttaki çubuk, Birlikte, Uygulamalar, Ben (30 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| affectui.com | Profile Menu, App Directory, Segmented Control | Alındı: Ben'in başında hesap satırı, Uygulamalar'da her uygulamaya kendi renginde tek kart |
| bencho.dev | Tab bar | Alındı: simgenin altında her zaman görünen ad |
| transitions.dev | Tabs sliding, page side-by-side | Kayan çizgi alınmadı: ekran değişince çubuk yeniden çizilir, sakin durması seçildi |
| kobra.systems | Tabs, Item, Avatar | Satır düzeni zaten aynı (`Row`) |
| uiarc.dev, beui.dev | Tabs, Arc Dock, RN Tabs | Bakıldı, düz çubuk seçildi |
| boardui.com | Settings menu list | Alındı: satırların iki başlık altında toplanması |
| horizonx.so, evilcharts.com, libraries.dev | Bakıldı | Uygun parça yok |

## Alt çubuğun simgeleri (30 Aralık 2026)

Dört seçenek çizildi: Halkalar, Zincir, Kapsül, Kalem çizgisi. Kullanıcı Halkalar'ı seçti.

| Site | Bakılan | Sonuç |
|---|---|---|
| transitions.dev | Tabs sliding, Icon swap | Kayan zemin "Kapsül" seçeneğinde denendi, seçilmedi. Simge değişirken hafifçe büyüyerek belirme alındı |
| bencho.dev, beui.dev, uiarc.dev, affectui.com | Tab bar, Icon bar, Arc Dock, Tabs, Icon Button | Bakıldı, simgeler uygulamanın kendi çiziminden geldi |
| kobra.systems, boardui.com, horizonx.so | Morphing Icons, simge kitaplıkları | Alınmadı, hazır simge kullanılmaz |
| evilcharts.com, libraries.dev | Bakıldı | Uygun parça yok |

## Yedek sayfası ve "Hangi gün için?" (30 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| transitions.dev | File dropzone, Text states swap | Alındı: dosya işi bitince sakin bir tik ve tek cümle. Sürükle bırak alanı alınmadı |
| kobra.systems | Sheet, Question Card | Alındı: alttan açılan sayfada tek soru, iki düğme (var olan `Sheet`) |
| affectui.com | Message Actions | Alındı: sonuç düğmenin hemen altında yazar |
| boardui.com | File Upload | Alınmadı, tek düğme yeter |
| beui.dev, uiarc.dev, bencho.dev, horizonx.so, evilcharts.com, libraries.dev | Bakıldı | Uygun parça yok |

## Koyu görünüm, yazı boyu ve Görünüm sayfası (31 Aralık 2026)

İki seçenek çizildi: Gece, Akşam. Kullanıcı Gece'yi seçti.

| Site | Bakılan | Sonuç |
|---|---|---|
| transitions.dev | Appearance: Light, Dark, System | Alındı: üç seçenek, ilki cihazın ayarı |
| boardui.com | Dark mode tokens, Theme Toggle | Alındı: ekranda renk kodu yok, her rengin iki hâli tek dosyada (`ortak/renk.js`) |
| uiarc.dev | Semantic color tokens | Aynı düzen |
| beui.dev | Tabs | Bakıldı, seçim için var olan `Chips` kullanıldı |
| kobra.systems, affectui.com, bencho.dev, horizonx.so, evilcharts.com, libraries.dev | Bakıldı | Uygun parça yok |

## Yıl sayfası ve Sıralama (31 Aralık 2026)

Yıl sayfası için iki seçenek çizildi: Sekizler, Satırlar. Kullanıcı Sekizler'i seçti.

| Site | Bakılan | Sonuç |
|---|---|---|
| transitions.dev | To-do reorder, Table sort reorder | Alındı: tutulan satırın yeri açılır, ötekiler yeni yerine kayar |
| bencho.dev | Reorder list | Alındı: satırın sağında tutacak |
| affectui.com | Agent Task Queue, Invoice | Bakıldı, sıralama düzeni aynı. Üst üste kâğıt görünümü alınmadı, tek düz kâğıt yeter |
| evilcharts.com | Calendar heatmap | Alınmadı: yıl uygulamanın kendi sekiziyle çizilir |
| kobra.systems, uiarc.dev | Kanban | Alınmadı |
| beui.dev, boardui.com, horizonx.so, libraries.dev | Bakıldı | Uygun parça yok |

## Bugün ekranı, "Yedi gün" (31 Aralık 2026)

Dört düzen çizildi: Tek güneş, Kalanlar, Yedi gün, Sade güneşler. Kullanıcı Yedi gün'ü seçti.

| Site | Bakılan | Sonuç |
|---|---|---|
| affectui.com | Scheduled Runs, Calendar | Alındı: haftanın günleri tek başlıkta, altında satırlar |
| bencho.dev | Week planner, Checklist | Alındı: işaret olduğu yerde konur. Sürükleme alınmadı |
| transitions.dev | Success check | Alındı: bugünün işareti karalanır, üstünde tik durur |
| boardui.com, uiarc.dev | Activity rings, Date reel | Alınmadı: halkaların karışması kaldırılan şeydi |
| evilcharts.com | Heatmap | Alınmadı, çizelgeye benzerdi |
| beui.dev, kobra.systems, horizonx.so, libraries.dev | Bakıldı | Uygun parça yok |

## Bugün ekranı: haftanın halkası, hafta okları, bugün tamam (31 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| affectui.com | Parçalı halka, Calendar | Alındı: her işin bir parça olduğu halka. Uygulamanın kendi halkasıyla çizildi |
| kobra.systems | Progress, Calendar | Bakıldı, yeni bir şey yok |
| evilcharts.com | Radial chart | Alınmadı: yüzde halkası gün parçasını göstermez |
| transitions.dev, bencho.dev, boardui.com, uiarc.dev, beui.dev | Bakıldı | Alınan parça yok, oklar uygulamanın kendi düğmeleridir |
| horizonx.so, libraries.dev | Bakıldı | Uygun parça yok |

## Düğmeler: halka (31 Aralık 2026)

Beş biçim çizildi: şimdiki, Halka, Güneş, Basılan, Ucunda halka. Kullanıcı Halka'yı, simge tuşlarında "Yalnız iş yapan halka"yı seçti.

| Kaynak | Bakılan | Sonuç |
|---|---|---|
| affectui.com | Birincil, ikincil, yazı ve silme düğmeleri, kayan seçim | Alındı: dört derece ve seçilenin altına kayan dolgu. Çizgi uygulamanın kendi halkasıdır |
| transitions.dev | Basınca hafif küçülme, kayan sekme | Zaten vardı, korundu |
| bencho.dev, uiarc.dev, kobra.systems | Basılı tutarak silme, anahtar, sekme | Alınmadı: silme yerinde soruluyor |
| beui.dev | Mıknatıslı düğme | Alınmadı, telefonda karşılığı yok |
| boardui.com, horizonx.so, libraries.dev, evilcharts.com | Bakıldı | Uygun parça yok |
| Streaks (inceleme yazıları) | Yuvarlak yalnızca alışkanlıktır, basınca kenarı dolar | Halkanın her tuşa konmamasının gerekçesi |
| Apple arayüz kılavuzu | Geri ve kapat | Alışılmış simge, yazısız. Uyuluyor |
| Duolingo (inceleme yazıları) | Alt kenarı kalın düğme | "Basılan" seçeneği buna benzediği için önerilmedi |

## Bugün kutuları, Ben ve ayarlar (31 Aralık 2026)

| Site | Bakılan | Sonuç |
|---|---|---|
| affectui.com | Card (başlık, içerik, altta eylem), Switch satırı, Separator | Alındı: kutunun altında iki düğme, ayarlar tek kutuda ince çizgiyle ayrılır |
| transitions.dev | Success check, Text states swap | Alındı: "Bugün yaptım" "Bugün tamam"a döner, durum yazısı yerinde değişir |
| kobra.systems | Item, Accordion | Alındı: simge, ad, açıklama ve sağda ok ya da anahtar |
| boardui.com, uiarc.dev | Ayar ekranı, Danger zone | Hesabı silme en altta ve kırmızı. Basılı tutarak silme alınmadı |
| bencho.dev, beui.dev | Week planner, kart destesi | Alınmadı, sürükleme günü işaretlemeyi zorlaştırır |
| horizonx.so, evilcharts.com, libraries.dev | Bakıldı | Uygun parça yok |

## Zincir ekranı, simgeler ve Uygulamalar (31 Aralık 2026)

Zincir için dört, simgeler için üç, Uygulamalar için üç seçenek çizildi. Kullanıcı "Sade sekiz", "Boyalı çizim" ve "Bugün gibi kutular"ı seçti.

| Kaynak | Bakılan | Sonuç |
|---|---|---|
| affectui.com | Calendar (yıl ve seçilen günün bölmesi), App Directory | Alındı: yıl sakin durur, seçilen hafta altta kendi kutusunda açılır. Uygulamalar'da her biri tek kutu |
| kobra.systems | Item | Alındı: resim, ad, açıklama ve altında eylem |
| transitions.dev | Drawer | Alttan açılan hafta için düşünüldü (C seçeneği), seçilmedi |
| evilcharts.com | Örnekler açılmadı | Kaynak yetersiz |
| bencho.dev, uiarc.dev, beui.dev, boardui.com, libraries.dev, horizonx.so | Bakıldı | Uygun parça yok |

## Küçük Bugün kutuları ve Kömür (31 Aralık 2026)

Kutular için dört, koyu görünüm için üç seçenek çizildi. Kullanıcı "Düğme günlerin yanında" ve "Kömür"ü seçti.

| Kaynak | Bakılan | Sonuç |
|---|---|---|
| affectui.com | Agent Inbox, Agent Vitals | Alındı: bir satırda ad ve durum, altında küçük işaretler ve yanında tek eylem |
| transitions.dev | Card resize, List row | Açılan satır için düşünüldü (4 numara), seçilmedi |
| kobra.systems, boardui.com, uiarc.dev, horizonx.so, evilcharts.com, bencho.dev, libraries.dev, beui.dev | Bakıldı | Uygun parça yok |

## İlk açılış, zincir anahtarı ve İngilizce Öğren'in haftası (31 Aralık 2026)

Yeni kullanıcı gözüyle inceleme yapıldı, altı öneri çizildi. Kullanıcı altısını da seçti.

| Kaynak | Bakılan | Sonuç |
|---|---|---|
| affectui.com | Stepper Form, Progress Tracker, Switch satırı, Project Card (parçalı halka) | Alındı: iki satırlı anahtar satırı, her parçası bir iş olan halka. Adım adım kurulum alınmadı, tek sayfa daha kısa |
| kobra.systems | Carousel, Collapsible, Item ve Switch | Alındı: hazır gelen ayarlar kapalı satırda |
| transitions.dev | Page side-by-side, Accordion, Panel reveal | Alındı: açılan satır ve anahtarın altında açılan seçim |
| boardui.com, uiarc.dev | Activity Rings, Switch | Halka zaten kendi kalemimizle çiziliyor, alınmadı |
| evilcharts.com | Radial chart | Alınmadı, küçük halkada okunmuyor |
| bencho.dev | Step player, Pill accordion, Arc ring | Alınmadı, uygulamanın kendi parçaları yeterli |
| horizonx.so, libraries.dev, beui.dev | Bakıldı | Uygun parça yok |

## Güneşler ve kendi sözü (31 Aralık 2026)

Yeni ekran açılmadı, var olan ekranlara çizim ve tek satır eklendi. Sitelerin ana sayfasındaki parça listesine bakıldı, parçalar tek tek açılmadı.

| Kaynak | Bakılan | Sonuç |
|---|---|---|
| affectui.com | Away Summary, Progress Tracker | Alındı: ara verene önce durumu söyleyen tek kart. Kontrol listesi alınmadı |
| transitions.dev | Success check, Confetti burst, Progress bar | Alındı: iş bitince bir kez ve kısa hareket. Konfeti alınmadı, kutlama kendi ışınlarımız |
| boardui.com, uiarc.dev | Activity rings, Now playing | Fikir aynı: birden çok iş tek çizimde. Üst üste halka alınmadı, küçükte okunmuyor |
| bencho.dev | Progress tracker, Simple player | Alınmadı, İngilizce Öğren'in kendi çalma düğmesi yeterli |
| evilcharts.com | Radial chart | Alınmadı, küçükte okunmuyor |
| kobra.systems, horizonx.so, libraries.dev, beui.dev | Bakıldı | Uygun parça yok |

## Canım çekti, seyrekleşen dalgalar ve ayın sayfası (31 Aralık 2026)

Sitelerin ana sayfasındaki parça listesine bakıldı, parçalar tek tek açılmadı.

| Kaynak | Bakılan | Sonuç |
|---|---|---|
| affectui.com | Voice Orb, Trend Chart, Usage ekranı | Alındı: ekranda hareket eden tek şey, dönemi öncekiyle karşılaştıran tek çizim. Gösterge kartları alınmadı |
| evilcharts.com, boardui.com | Area chart, Earnings chart | Alındı: haftalar yan yana dolu alan, sayı tepenin üstünde. Eksen, ızgara ve açılır kutu alınmadı |
| evilcharts.com | Calendar heatmap | Ayın sayfasında alınmadı, zincirin kendi halkaları aynı şeyi söylüyor |
| bencho.dev | Segment timer, Stories | Alınmadı: geri sayım isteği uzatır, hikâye düzeni ay sayfasını birkaç ekrana böler |
| transitions.dev | Texts reveal, Page side-by-side | Uygulamanın kendi `Enter` hareketi aynı işi görüyor |
| kobra.systems, uiarc.dev, horizonx.so, libraries.dev, beui.dev | Bakıldı | Uygun parça yok |

Halkan sana uysun (aynı gün) yeni ekran açmadı: var olan pazar kartı ve iki düğmesi.

Işın gönder (aynı gün) yeni ekran açmadı: Birlikte satırında var olan küçük düğme, halkanın çevresinde günün güneşinin ışınları.

Zincirde iz (aynı gün) yeni ekran açmadı: kitap ve konuşma balonu uygulamanın kendi kalemiyle, yan uygulamanın kendi rengiyle çizildi.

## Son düzlük (31 Aralık 2026)

On sitenin ana sayfasına bakıldı, parçalar tek tek açılmadı.

| Kaynak | Bakılan | Sonuç |
|---|---|---|
| transitions.dev | Stepper progress | Alındı: adımların arasındaki çizgi, uca kadar tek yol |
| affectui.com | Progress Tracker, Stepper Form, Onboarding | Alınmadı: kontrol listesi, halkanın yerini tutmaz |
| boardui.com | "5 steps left" listesi, Activity rings | Alındı: yapılan değil kalan söylenir. Liste ve iç içe halka alınmadı |
| bencho.dev | Roadmap, Progress tracker, Segment timer | Alınmadı: geri sayım sıkıştırır, takvim şeridi halkaları küçültür |
| evilcharts.com | Radial chart | Alınmadı, küçükte okunmuyor |
| kobra.systems, uiarc.dev, horizonx.so, libraries.dev, beui.dev | Bakıldı | Uygun parça yok |

Boş günün, Dönüş halkası ve Defterden gelen (aynı gün) yeni ekran açmadı: var olan satır, halka ve kapanış ekranı.

## Spor Yap (1 Ocak 2027)

On sitenin ana sayfasına bakıldı.

| Kaynak | Bakılan | Sonuç |
|---|---|---|
| transitions.dev | Checkbox check, Number change, Success check | Alındı: set yapılınca karalama çizilir, sayı yerinde değişir. Kodu alınmadı |
| affectui.com | Number Input, Dialog | Alındı: eksi, yazılabilen sayı, artı. Pencere alttan açılan sayfadır |
| kobra.systems | Accordion, Drawer | Alındı: hareketin kutusu yerinde açılır |
| bencho.dev | Checklist | Alınmadı: setin sayısı görünmeli, tik yetmez |
| boardui.com, uiarc.dev, horizonx.so, evilcharts.com, libraries.dev, beui.dev | Bakıldı | Uygun parça yok |

## Gün ışığı, Yıl, Haftan, Nasıl tutulsun? (2 Ocak 2027)

Dört ekran önce çizildi, kullanıcı "Gün ışığı"nı ve öteki önerilerin hepsini onayladı. On sitenin ana sayfasına bakıldı, parçalar tek tek açılmadı.

| Kaynak | Bakılan | Sonuç |
|---|---|---|
| beui.dev | Volvelle, Wheel Picker | Alındı: sabit işaretin altında dönen çember, Yıl'ın güneşi. Bırakınca en yakın haftaya oturur |
| bencho.dev | Range dial, Picker wheel, Week planner | Aynı fikir. Haftalık çizelge alınmadı, halkalar aynı şeyi söylüyor |
| transitions.dev | Card resize, Accordion | Alındı: biten kutunun tek satıra inişi (`Tuck`). Kodu alınmadı |
| uiarc.dev, kobra.systems | Radio cards, Radio Group | Alındı: "Nasıl tutulsun?" seçimleri açıklamalı satırdır, seçili olan kendi renginde boyanır |
| affectui.com | Stepper Form, Progress Tracker | Alınmadı: Haftan adımlara bölünmez, tek sayfadır |
| boardui.com | Stat tiles, Activity rings | Alınmadı: gösterge kutusu ve iç içe halka sadeliği bozar |
| evilcharts.com, horizonx.so, libraries.dev | Bakıldı | Uygun parça yok |

## Spor Yap: Programın ve vücutta gelişim (2 Ocak 2027)

Ekranlar önce çizildi, kullanıcı onayladı. On sitenin ana sayfasına bakıldı, parçalar tek tek açılmadı.

| Kaynak | Bakılan | Sonuç |
|---|---|---|
| affectui.com | Segmented Control | Alındı: Gelişim'de "Baştan beri / Bu hafta" tek parça seçimdir |
| uiarc.dev | Radio cards | Alındı: ana ekrandaki günler seçilen karttır, sıradaki kalın çizgilidir |
| transitions.dev | Tabs sliding | Alınmadı: seçim değişince vücut da değişiyor, ikinci hareket dikkat dağıtır |
| bencho.dev | Week planner, Reorder list | Haftalık çizelge alınmadı, günler haftanın gününe bağlı değil. Sıra değiştirme zaten var |
| boardui.com, bencho.dev | Heatmap | Alınmadı: renk ısısı yerine uygulamanın karalaması sıklaşır |
| kobra.systems | Toggle Group, Region Map | Aynı fikir: bölgeye dokununca rakamı çıkar |
| evilcharts.com, horizonx.so, libraries.dev, beui.dev | Bakıldı | Uygun parça yok |

Vücut çizimi bu sitelerde yok, uygulamanın kalın çizgisiyle çizildi.

## Cila: düğme, kutu, gökyüzü, boş ekran (2 Ocak 2027)

Yeni ekran eklenmedi, var olanlar düzeltildi. On site bu turda yeniden gezilmedi.

## Bugün: öne çıkan zincir ve satırlar (2 Ocak 2027)

Kullanıcı gönderdiği öneride öne çıkan tek işi beğendi, çizimi onayladı. On sitenin ana sayfasına bakıldı, parçalar tek tek açılmadı.

| Kaynak | Bakılan | Sonuç |
|---|---|---|
| transitions.dev | Accordion, Text states swap | Alındı: satırın günlerinin açılması (`Tuck`), kalan günün yerinde "Yarına bir satır bırak" (`Swap`). Kodu alınmadı |
| kobra.systems | Item, Task List | Aynı fikir: liste satırı. Simge yerine haftanın halkası durur |
| affectui.com | Agent / Tasks | Aynı fikir: sakin satırlar ve ilerleme halkası |
| bencho.dev, beui.dev | Swipe row, Swipeable List | Alınmadı: kaydırma görünmez, düğme açıkta durur |
| boardui.com | Task List | Alınmadı: gösterge tablosu için |
| uiarc.dev, evilcharts.com, horizonx.so, libraries.dev | Bakıldı | Uygun parça yok |

## "Işık" görünümü: bütün ekranlar (2 Ocak 2027)

On sitenin ana sayfasına bakıldı, parçalar tek tek açılmadı. evilcharts.com açılmadı (site otomatik okumaya yanıt vermedi). Hiçbirinden kod alınmadı.

| Kaynak | Bakılan | Sonuç |
|---|---|---|
| uiarc.dev, transitions.dev | Tabs, Tabs sliding | Aynı fikir: çubukta seçim kayarak yer değiştirir |
| uiarc.dev | Activity rings | Alınmadı: iç içe halka yerine tek halka, kişi sayısı kadar pay |
| kobra.systems, affectui.com | Conversation, Message | Aynı fikir: İngilizce Öğren'in başında dersin konuşması |
| libraries.dev | Voice, Border beam | Alınmadı: ışık yalnızca yapılanı anlatır, düğme kenarında gezinmez |
| horizonx.so | HorizonX Glow | Alınmadı: süs ışığı |
| beui.dev | Bookshelf, Arc Dock | Alınmadı: kitapta açık sayfa kaldığın yeri anlatıyor, çubuk yazılı |
| bencho.dev, boardui.com | Progress tracker, Agent progress | Alınmadı: ilerleme halkanın parçalarıyla görünür |
| evilcharts.com | | Açılmadı |

## unslop (2 Ocak 2027)

github.com/heydamir/unslop, Damir Sokolovsky (@heydamir), CC BY 4.0. Hazır parça değil, gözden geçirme yöntemi. Kod alınmadı; ölçütleri uygulandı, sonuç TASARIM.md "Ölçüler" ve "Toparlama" bölümlerinde.

| Ölçüt | Sonuç |
|---|---|
| 4'lük ızgara | Uygulandı: 700'den fazla boşluk ve boy ölçeğe çekildi |
| Parıltı ve renk geçişi kalksın | Kısmen: ışık ürünün kendisi olduğu için baş öğede kaldı, düğme, etiket, nokta, logo ve iç sayfalardan kalktı |
| Tek yazı ölçeği, küçük yazıda eksi harf arası yok | Uygulandı |
| Başlıkta nokta, ünlem yok | Uygulandı |
| Köşe ölçeği, "her şey hap olmasın" | Ölçek uygulandı; düğmeler hap kaldı, ürünün dünyası yuvarlak |
| Tek eğri, en ve boy oynatılmaz | Uygulandı |
| Yüzeyler gri kalsın | Alınmadı: her yan uygulamanın kendi koyu tonu kullanıcı onaylı |
| Uygulama bilgisayarda dar sütun olmasın | Alınmadı: telefon uygulaması, bilgisayarda Bugün ikiye bölünür |

## Beş bağlantı (2 Ocak 2027)

| Kaynak | Ne | Sonuç |
|---|---|---|
| Hallmark (github.com/Nutlope/hallmark, Together AI) | Yeni site ve sayfa tasarlatan skill; var olan tasarıma yalnızca adıyla çağrılınca uygulanır | Taban kuralları denetim listesi olarak kullanıldı, kod ve tema alınmadı, betikleri çalıştırılmadı. Bulunup düzeltilenler TASARIM.md "Taban" bölümünde |
| Astryx (astryx.atmeta.com, Meta, MIT) | React 19 ve StyleX üstünde bileşen takımı | Alınmadı: Günebakan React Native (Expo), yan uygulamalar düz JavaScript; bileşenleri buraya takılmıyor |
| 21st MCP (21st.dev/mcp) | Kod yazan ajana React bileşeni arayan, tasarım hatası denetleyen bağlantı | Alınmadı: hesapla giriş ister, bileşenleri React (web) içindir |
| Hairline (hairline.lucasmarkes.com, MIT) | İmlece tepki veren 33 izometrik çizgi figür | Alınmadı: her ekranda tek parlak öğe kuralına ve "üç boyutlu nesne yok" kararına uymuyor |
| Node.js | Yukarıdaki araçların çalışması için gereken ortam | Çalışma alanında zaten kurulu |
