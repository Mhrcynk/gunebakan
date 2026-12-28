# Ürün tanımı

Bir alışkanlığı haftada dört gün sürdürmeyi kolaylaştırır. Birden çok zincir ayrı ayrı izlenir.

## Zincir
- Süre: 1 hafta, 1 ay (4 halka), seçilen hafta sayısı (2-51) ya da bütün yıl. Başlangıç günü seçilir: bugün, gelecek pazartesi ya da takvimden bir gün. Süreli zincir, başladığı haftayı ilk halka sayar ve pazar biter.
- Sıklık: haftada 4 gün ya da her gün.
- 12 haftaya kadar çember. Daha uzunu iki görünümlü: Aylar (her ay bir satır, büyük halkalar, açılış görünümü) ve Bütün yıl (sekiz). Sekizde halkaya dokununca o ay açılır. Telefon yatırılınca sonsuzluk olur.
- Ana ekranın başında bu haftanın günleri tek bir zincir gibi dizilir (`WeekChain`); bir şey yapılan gün karalanır. Yeni zincir düğmesi listenin hemen altındadır, ekranın dibinde değil. Her zincir bir satırdır: halka ve ad zincire girer, sağdaki düğme bugünü işaretler.
- Hafta ortasında başlayan zincirin ilk haftasında kalan gün kadar işaret yeter.

## Destekler
- Küçük hali de günden sayılır.
- "Neyin ardından" ve saat: hatırlatma buradan kurulur.
- Kendi cümlesi, ara verince gösterilir.
- Dönüş ekranı 5 günden uzun arada, günde en çok bir kez; aynı zincir için bir hafta geçmeden yeniden çıkmaz.
- Pazar 17.00'den sonra, artık kapanamayacak halka için "Ne zorladı?".
- Üç zincirden sonra yenisi eklenirken bir kez sorulur, engellenmez.

## Ekranlar
- Karşılama: ne olduğu ve giriş. Zincirler görünmez. "Girişsiz dene" kaydı cihazda tutar.
- Bugün: her zincir bir kart, kartta tek iş ("Bugün yaptım") ve "Zincire gir".
- Zincir: yılın şekli, haftanın günleri, "Bugün yaptım", "Düzenle".
- Yeni zincir: dört adım, her adımda tek soru. Sağ üstteki halka her adımda bir yay kazanır.
- Ayarlar: hesap, bildirimler, ses, biten zincirler, nasıl çalışır.

## Bildirimler
Günde en çok bir hatırlatma, özel günlerde bir de özet (20.00). Türler ayrı ayrı kapatılır: günlük (tehlikedeki halka öncelikli), ara verince, haftalık (pazar), aylık (ayın son günü), yıllık (yılın son ve ilk günü), zincir biterken. Aynı güne denk gelen özetlerden en önemlisi gider. Bir haftadır işaret yoksa yalnızca pazartesi hatırlatılır.

## Karar verilmedi
- Mağazadaki ad. "Zincir" çalışma adı.
- Yöntemin adı ve tasarımı için Barış Özcan'dan izin.
- iPhone uygulamasında Google ile giriş.
- Ücret.

## Öneriler
- İçerik `src/data/oneriler.json`: konular, anahtar kelimeler, örnekler, ipuçları, kaynaklar ve güncelleme tarihi (`updated`). Kurallar `src/lib/advice.ts`.
- `featured`: yeni zincir ekranında ilk görünen 6-10 konu. Güncel ilgi verilerine göre haftalık taramada yenilenir, gerisi "Diğer konular"dadır.
- Konu, yazılan addan bulunur. Bulunamazsa alakasız örnek gösterilmez, yalnızca kullanıcının sözüne ölçü eklenir.
- Kaynağı olan her ipucu yayının adını ve adresini taşır. Kaynağı açılıp okunmamış bilgi eklenmez; emin olunmayan ipucu kaynaksız ve iddiasız yazılır.
- Sağlık konularında kilo, kalori, oruç ve ilaç dozu önerilmez. Bırakma konularında (`quit`) küçük hal ve gün azaltma önerilmez.
- Gidişe göre öneri: son üç dört tam haftada en çok bir halka kapandıysa gün azaltmayı, dördü de fazlasıyla kapandıysa artırmayı önerir.
