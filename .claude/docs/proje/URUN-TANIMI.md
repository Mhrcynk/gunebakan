# Ürün tanımı

Bir alışkanlığı edinmeyi ya da bırakmayı kolaylaştırır; haftada kaç gün olacağını kişi seçer. Birden çok zincir ayrı ayrı izlenir.

## Zincir
- Süre: 1 hafta, 1 ay (4 halka), seçilen hafta sayısı (2-51) ya da bütün yıl. Başlangıç günü seçilir: bugün, gelecek pazartesi ya da takvimden bir gün. Süreli zincir, başladığı haftayı ilk halka sayar ve pazar biter.
- Tür: yapma ya da bırakma (`quit`). Bırakmada düğme "Uzak durdum" der, her gün ve 21.30 seçili gelir, ölçü toplanmaz. Bütün yazı ve bildirimler türe göre değişir (`doneLabel`, `doneToday`).
- Sıklık: haftada 1-7 gün.
- 12 haftaya kadar çember, daha uzunu sekiz (PDF'teki sayfa). Halkaya dokununca o hafta altta açılır. Telefon yatırılınca sonsuzluk olur.
- Ana ekran: üstte tek satırda küçük logo ve "Günebakan" (`Brand`), altında haftanın tarihi ve yıl ("15 – 21 Mart 2027"), hemen altında bu haftanın günleri tek bir zincir gibi (`WeekChain`): günün işinin bir kısmı yapıldıysa yarım, hepsi tamamsa dolu halka (`daySoFar`), altında her zincir büyük bir güneş (`Sun`). Güneşin içi düğmedir: basınca parça olduğu yerde karalanır, yapılmış günde ayrıntı açılır. Ada basınca zincire girilir. Tek zincirin güneşi büyük durur. Yeni zincir düğmesi (artı) sağ üstte, ayarların yanındadır; aşağı konmaz.
- Logoyla bağ: büyük halkanın parçaları logodaki gibi kalın ve yuvarlaktır, bugünün parçası turuncudur (`hot`). Halka kapanınca parçalar koyulaşır, turuncu güneşin içine geçer.
- Hafta ortasında başlayan zincirin ilk haftasında kalan gün kadar işaret yeter.

## Kutlama
- Işık patlaması: gün işaretlenince güneşten 12, halka kapanınca 26 ışık fırlar; ana ekranda kısa süre "Oldu! 1 gün kaldı" yazar.
- Yılın güneşi: kapanan her halka bir ışın. Kapanış ekranında haftanın halkasını sarar, son ışın turuncu çizilir. Yıl dönümünde her zincirin güneşi görünür. Süreli zincirde ışın sayısı hafta sayısıdır.
- Kazanılan geri alınmaz: boş hafta ışın eklemez, silmez de. Yapma ve bırakma zincirinde aynıdır.

## Destekler
- Yalnızca hatırlatma saati sorulur.
- Kendi cümlesi, ara verince gösterilir.
- Dönüş ekranı 5 günden uzun arada, günde en çok bir kez; aynı zincir için bir hafta geçmeden yeniden çıkmaz.
- Pazar 17.00'den sonra, artık kapanamayacak halka için haftanın özeti: yarım kalan öyle kalır, yarın yenisi başlar.
- Üç zincirden sonra yenisi eklenirken bir kez sorulur, engellenmez.

## Ekranlar
- Karşılama: ne olduğu ve giriş. Zincirler görünmez. "Girişsiz dene" kaydı cihazda tutar.
- Bugün: başlık, hafta, güneşler. Kart, satır ve ayrı düğme yok.
- Zincir: yılın şekli, haftanın günleri, "Bugün yaptım", "Düzenle".
- Yeni zincir: iki ekran. İlkinde tür (Yapacağım, Bırakacağım), ad ve neden; ikincisinde gün sayısı, süre, başlangıç, saat ve yılın adı.
- Ayarlar: hesap, bildirimler, ses, biten zincirler, nasıl çalışır.

## Bildirimler
Günde en çok bir hatırlatma, özel günlerde bir de özet (20.00). Türler ayrı ayrı kapatılır: günlük (tehlikedeki halka öncelikli), ara verince, haftalık (pazar), aylık (ayın son günü), yıllık (yılın son ve ilk günü), zincir biterken. Aynı güne denk gelen özetlerden en önemlisi gider. Bir haftadır işaret yoksa yalnızca pazartesi hatırlatılır.

## Karar verilmedi
- Uygulamanın adı "Günebakan" (29 Aralık 2026, kullanıcı seçti): ayçiçeği, ışınlı halkaya benzer. Önceki adlar "Zinciri Kırma" (mağazalarda aynı adla başka uygulama var) ve "Güneşi Kaçırma". Mağaza ve TÜRKPATENT araması yapılmadı. Tasarım Barış Özcan'ın yönteminden geldiği için mağazaya çıkmadan önce izin alınması gerekir.
- iPhone uygulamasında Google ile giriş.
- Ücret.

## Öneri yok
Uygulama konu, örnek ya da ipucu önermez (Aralık 2026'da kullanıcı isteğiyle kaldırıldı). Yıl sonu hesabı (`aheadOf`) zincirin içinde, alt gözde yazar: kullanıcının kendi hedefinden, her halka kapanırsa birikecek emek.
- Not iki türlüdür ve hep işe yarayacağı anda geri gelir (29 Aralık 2026, kullanıcı seçti). Aynı anda iki soru çıkmaz (`closesOn`), ikisi de boş geçilebilir. Serbest not alanı eklenmez.
  - Yarına bir satır (`next`, `lineFor`): gün işaretlenince bırakılır, bir sonraki işarete kadar güneşin altında, hatırlatmada, dönüş ekranında ve widget'ta durur.
  - Haftanın cümlesi (`lines`): yalnızca halkayı kapatan gün sorulur. Defterde (`book.tsx`) birikir; defter zincir ekranından, bitişte ve yeni yılda açılır.
- Söz ver (29 Aralık 2026, kullanıcı seçti): ana ekranda günlerin altında, söz verilene ya da yapılacak iş kalmayana kadar görünür. Birden çok zincirde hangileri olduğu seçilir. Sıradaki parça noktalı turuncu durur (`vow`, `vowDots`), hatırlatmada söz verilen zincir öne geçer. Tutulmayan söz ertesi gün sessizce düşer, kayıt ya da uyarı kalmaz.
- Üstteki günler düğmedir: bugün ve bu haftanın geçmiş günleri. Dokunulan günde güneşler o günkü hâlini gösterir (`asOf`), işaret oradan konur ve kaldırılır. Gelecek günler basılmaz.
