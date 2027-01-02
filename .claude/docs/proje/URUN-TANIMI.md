# Ürün tanımı

Bir alışkanlığı edinmeyi ya da bırakmayı kolaylaştırır; haftada kaç gün olacağını kişi seçer. Birden çok zincir ayrı ayrı izlenir.

## Zincir
- Süre: 1 hafta, 1 ay (4 halka), seçilen hafta sayısı (2-51) ya da bütün yıl. Başlangıç günü seçilir: bugün, gelecek pazartesi ya da takvimden bir gün. Seçilmezse bütün yıl süren zincir kurulduğu gün başlar, cuma, cumartesi ve pazar da (31 Aralık 2026, önceden bu üç günde pazartesiye kalıyordu); ilk halkası pazara kadar kalan gün kadardır ve bunu yeni zincir ekranı söyler (`startFor`, `daysIn`). Süreli zincirin haftaları tam olsun diye o gelecek pazartesiyle gelir. Süreli zincir, başladığı haftayı ilk halka sayar ve pazar biter.
- Tür: yapma ya da bırakma (`quit`). Bırakmada düğme "Direndim" der, her gün ve 21.30 seçili gelir, ölçü toplanmaz. Bütün yazı ve bildirimler türe göre değişir (`doneLabel`, `doneToday`, `didLabel`, `didToday`).
- Sıklık: haftada 1-7 gün.
- 12 haftaya kadar çember, daha uzunu sekiz (PDF'teki sayfa). Halkaya dokununca o hafta altta açılır. Telefon yatırılınca sonsuzluk olur.
- Bugün ekranı (2 Ocak 2027, kullanıcı çizimi görüp onayladı; 31 Aralık'taki "Haftalı kutu"nun yerini aldı): tek zincir öne çıkar, ötekiler sade satırdır (`ChainCard`, `look`).
  - Büyük kutu (`big`): bugün şart olan, yoksa bekleyenlerin ilki; tek zinciri olanın zinciri hep buradadır. Başlığı nedenini söyler: "Bugün şart", "Bugün yaparsan halka kapanır", "Sıradaki". Altında halka, ad, kalan, ok, yedi gün, tam boy düğme ve bırakma zincirinde "Canım çekti".
  - Satırlar (`row`): "Bugün olabilir" başlığı altında tek kutuda halka, ad, kalan ve düğme. İçlerinde şart olan da varsa başlık "Ötekiler"dir. Satıra dokununca günleri ve "Zincire git" açılır, uzun adın bütünü de orada okunur. Bugün bir şey istemeyenler ve yapılanlar en altta ayrı kutudadır. Ada yer kalmazsa (320, büyük yazı) düğme alt satıra iner. Bilgisayarda satırda ok da durur.
  - İşaretleyince hiçbir şey kaymaz: düğmenin yerinde tik ile "Yaptın" ya da "Direndin" yazar (`DoneButton`), "Yarına bir satır bırak" kalan günün yerinde sorulur, yapılanın altındaki sözler ekrana bir sonraki gelişe kadar yerinde kalır (`tidy`).
  - Öneri ve ipucu kartları büyük kutunun altındadır, arkadaş haberi en üstte. Geçen haftalarda her zincir kendi kutusundadır (`card`).
  - Bu ekran kullanıcıya çizimle sorulmadan değiştirilmez.
- Halkanın renkleri (1 Ocak 2027, kullanıcı istedi): yapılan parça koyu, sıradaki parça turuncudur; yapılınca koyulaşır, turuncu bir sonrakine geçer (`nextIn`, `next`). Son parça da yapılınca hepsi koyudur ve halkanın içi boyanır. Başlamamış, dinlenen, geçen ve bu hafta günü kalmayan halkada turuncu yoktur. Başlamamış zincirin halkası boş parçalarıdır, iş günü zincirinde de (önceden dinlenen leke çıkıyordu). Büyük halkanın parçaları logodaki gibi kalın ve yuvarlaktır.
- Gün ışığı (2 Ocak 2027, kullanıcı çizimlerden seçti; başlığın yanındaki küçük halkanın yerini aldı): Bugün'ün başında gök durur (`Sky.tsx`, `sky.ts`). Rengi saate göre değişir: sabah 05, öğle 10, akşam 17, gece 21. Güneş bugün bir şey isteyen zincirler bittikçe ufuktan yükselir ve ışın açar (`dayParts`, `pairsOf`), hepsi bitince "Bugün tamam" yazar. Halkası kapanmış, başlamamış, izinli ve oturmuş zincir bekletmez. Geçen haftada ve hiç zinciri olmayanda gök yoktur. Yan uygulamada iş bitince aynı güneş "Günebakan'da işaretlendi" kutusunda durur (`ortak/gunes.js`)
- Şart olan üstte (2 Ocak 2027, `dayOrder`): bugün boş geçerse halkası kapanamayacak zincir (`mustParts`) en üsttedir ve "Bugün şart" yazar. Sonra bugün bekleyenler, sonra bugün bir şey istemeyenler, en altta yapılanlar; her birinin içinde kişinin sırası kalır. Sıra ekrana her gelişte kurulur, işaretlerken kutular yer değiştirmez
- Düğme işin kendisini açar (2 Ocak 2027): yan uygulamaya bağlı zincirin kutusu o uygulamanın renginde durur (`hue.ts`), düğmesi "Başla", "Ders" ya da "Okudum" yazar ve ana ekrana uğramadan işi açar (`?is=1`, `openWork`). İş bitince gün işaretlenir, "Bugün'e dön" geri getirir. Bugünün yuvarlağına dokunan kendisi de işaretler. Sigarayı Bırak'a bağlı zincirde düğme "Direndim"dir ve yerinde işaretler
- Hafta ortasında başlayan zincirin ilk haftasında kalan gün kadar işaret yeter.

## İş günü zinciri (31 Aralık 2026)
Kullanıcı istedi: iş hayatına uyan zincir, hafta sonu yok, resmi tatil yok, yıllık izinde izinli görünür. Çizimlerden Bugün kutusu için "Şerit", yeni zincir için "Anahtar" seçildi. Ayrı yan uygulama açılmadı.
- Yeni zincir ve Düzenle'de gün sayısının altında "Yalnızca iş günleri" anahtarı, kapalı gelir. Açıkken gün sayısı 1-5 arasıdır. Düzenle'de açılır ya da kapanırsa o haftadan geçerlidir, eski halkalar değişmez.
- Hafta sonu ve resmi tatil istenmez, hatırlatma gelmez, ara sayılmaz. Haftanın halkası kalan iş günü kadardır: iki iş günü varsa iki parça. Haftada üç gün seçiliyse ve üç iş günü kaldıysa yine üçtür.
- Resmi tatiller `ortak/isgunu.js` içinde, 2035 sonuna kadar (bayramlar Diyanet'in dini günler listesinden tek tek okundu). 2036'dan önce listeye eklenir. Arife ve 28 Ekim yarım gündür, iş günü sayılır.
- İzin bir kez girilir, bütün iş günü zincirlerine işlenir: Ben, İzin günlerin (`leave.tsx`, `leave-add.tsx`). Zincir ekranında da satırı vardır. Yeni zincir ve Düzenle'de anahtar açılınca hemen altında durur (`LeaveRow`): izin yoksa "İzin ekle" doğrudan eklemeyi, varsa "İzin günlerin" listeyi açar; yazılanlar kaybolmaz. İzin zincirden ayrı kaydedilir: zincirden vazgeçilse de kalır, Ben'deki satır da o yüzden izin varken durur (kullanıcı izin girişini bulamadı, 31 Aralık 2026). Hafta sonu ve tatil izinden sayılmaz.
- Bütün haftası izin ya da tatil olan halka dinlenir (`restsIn`): ne boş ne kapanmış sayılır, yılın güneşinde yeri yoktur, zincirin ucundakini bir hafta kaydırır. İzinliyken yapılan gün yine sayılır ve o halkayı kapatır.
- Tatil ve izin, zincir daha başlamadıysa da gününde ve düğmenin yerinde yazar (kullanıcı 1 Ocak 2027'de "bugün neden tatil yazmıyor" diye sordu; önceden yalnızca nokta vardı). Halkanın hesabı değişmez, yalnızca görünür.
- Tatilde çalışan, o güne dokunup "O gün çalışıyorum" der (`off/[day].tsx`). O gün süren iş günü zinciri yoksa bu düğme çıkmaz.
- Arkadaş izin tarihlerini görmez, o hafta "bu hafta izinli" yazar. İzinlinin grup halkasında o hafta payı yoktur, ötekileri bekletmez.
- Yan uygulamada izinli ya da tatil günü yapılan iş orada durur, zincire işlenmez.
- Hesap `src/lib/workdays.ts`, testi `isgunu.test.ts`.

## Kutlama
- Işık patlaması: gün işaretlenince güneşten 12, halka kapanınca 26 ışık fırlar; ana ekranda kısa süre "Oldu! 1 gün kaldı" yazar.
- Yılın güneşi: kapanan her halka bir ışın. Kapanış ekranında haftanın halkasını sarar, son ışın turuncu çizilir. Yıl dönümünde her zincirin güneşi görünür. Süreli zincirde ışın sayısı hafta sayısıdır.
- Kazanılan geri alınmaz: boş hafta ışın eklemez, silmez de. Yapma ve bırakma zincirinde aynıdır.

- Paylaş (2 Ocak 2027, kullanıcı onayladı, `ringCard.ts`): kapanış ekranında "Halkanı paylaş" (bilgisayarda "Görselini indir") 1080'e 1350 bir görsel verir: halka, yılın ışınları, zincirin adı, hafta ve toplam gün. Kişinin adı, arkadaşı ve yazdıkları yer almaz. Yalnızca tarayıcıda vardır.

## Destekler
- Yalnızca hatırlatma saati sorulur.
- Kendi cümlesi, ara verince gösterilir.
- Ara, hedefe göre ölçülür (`isAway`): halkasını her hafta kapatan birinin bırakabileceği en uzun boşluktan uzunu aradır. Haftada 4 ve üstünde 7 gün, 3'te 9, 2'de 11, 1'de 13 gün. Dönüş kartı günde en çok bir kez; aynı zincir için bir hafta geçmeden yeniden çıkmaz.
- Dönüş halkası (31 Aralık 2026, kullanıcı seçti, `ortak/donus.js`): uzun aradan sonra, haftanın ortasında dönene o haftanın halkası kalan gün kadar parçayla durur: "3 gün yap, kapansın". Pazartesi dönenin halkası değişmez. Yalnızca o hafta içindir, zincirin hedefi aynı kalır. Kalan gün 2'den azsa, bugün izinliyse, bu hafta işaret varsa ya da son dört haftada bir kez küçüldüyse olmaz. İlk işarette yazılır, sonra değişmez. Kapanınca başlık "Döndün ve kapattın"dır, ışını tamdır. Kitap Oku ve İngilizce Öğren aynı halkayı gösterir; Sigarayı Bırak'ın halkası haftanın günleridir, değişmez
- Boş günün (31 Aralık 2026, kullanıcı seçti, `ortak/bosgun.js`): halkanın kapanması için gereken günden bir fazlası kaldıysa "2 gün kaldı, 1 boş günün var", hiç fazlası kalmadıysa "Bugün şart, 2 gün kaldı" (bugün yapıldıysa "2 gün kaldı, ikisi de gerek"), son günde "Bugün yaparsan kapanır". Kalan sayısının yerinde durur, yeni satır eklemez; dar yerde kısası yazar (`sized`). Bütün günleri isteyen haftada söylenmez. Bugün, zincir ekranı, gün sayfası, hatırlatma, widget, Kitap Oku ve İngilizce Öğren aynı sözü kullanır
- Haftan (2 Ocak 2027, kullanıcı çizimini onayladı, `week.tsx`, `weekDue`): pazar 17.00'den salı gününün sonuna kadar Bugün'de tek kart durur, "Haftana bak" sayfayı açar; pazar bildirimi de oraya götürür (`?hafta=1`). Sayfada her zincirin sonucu, sıradaki haftanın gün sayısı, haftanın tek cümlesi ve izin satırı vardır. Yarım kalan haftanın kartı, "üç haftadır yarım" sorusu ve halka kapanınca sorulan cümle bu sayfada birleşti. "Bu kez geç" hiçbir şeyi değiştirmez
- Oturan zincir (2 Ocak 2027, `settleFor`): yapma zinciri son 13 haftanın 12 tanesinde kapandıysa "Artık her gün sormayayım, pazarları bakalım mı?" diye sorulur. Kabul edilince Bugün'de tek satır durur, hatırlatma gelmez, güneşi bekletmez; günleri Haftan'da işaretlenir. Arkadaşla yürüyen ve bırakma zincirinde sorulmaz, yanıttan sonra 12 hafta yeniden sorulmaz. İki hafta üst üste yarım kalırsa Haftan'da "Yine her gün sor" çıkar, Düzenle'de de anahtarı vardır. 12 ve 13 başlangıç değeridir, denenip ayarlanır
- Kalan gün yetmiyorsa halka söz vermez (`slips`): "2 gün oldu, bugün de sayılır", "yarım kalacak, yaptığın günler sayılır". Arkadaşın satırında ve hatırlatmada da öyledir.
- Gece payı: 00.00 ile 04.00 arasında dün boşsa "Bugün yaptım" hangi gün olduğunu sorar (`nightAsk`). Sigarayı Bırak, İngilizce Öğren ve Kitap Oku da sorar (`ortak/kayit.js`).
- Eski haftalar her zaman erişilir: Bugün ekranında sol ok bir önceki haftayı açar, unutulan gün orada işaretlenir. O hafta süren zincirler görünür (`shownIn`), bitirilen zincirin günü değişmez. Sağ ok ve alttaki Bugün geri getirir. Pazartesiye özel Dün düğmesi kalktı.
- Bugün bir şey isteyen bütün zincirler bitince tarihin altında "Bugün tamam" yazar. Başlamayı bekleyen zincir hesaba girmez.
- "Yarına bir satır bırak" yalnızca son işaretlenen zincirin altında durur. Yazılınca yerine soluk "Yarına: …" gelir, dokununca değiştirilir.
- Birlikte yürünen zincirin içinde "… ile birlikte" tek satırdır, zincirin ucundaki de onun içinde yazar.
- Işın yalnızca yılın kapanan halkasıdır. Küçük halkanın çevresinde kalan günler çizilmez, hedeften fazla yapılan gün koyu bir ışın olarak durur (31 Aralık 2026).
- Giriş yapmayana kaydın silinebileceği iki kez söylenir: ilk günden sonra ve ilk halka kapanınca. Ben, Yedek sayfası kayıtları dosyaya alır, dosyadan geri yüklemek hiçbir şeyi silmez.
- Yıl sayfası (Ben): bütün zincirlerin yılı A4 kâğıtta, her zincir kendi sekiziyle; süreli zincir kendi çizimiyle. Bir kâğıda en çok dört zincir, fazlası ikinci kâğıda. Not, cümle ve arkadaş yazmaz, zemin koyu görünümde de beyazdır. Görsel olarak paylaşılır ya da yazdırılır. Yeni yıl ekranından da açılır
- Yılın güneşi (31 Aralık 2026): Ben ekranında bütün zincirler tek güneştir (`WholeSun`, `wholeSun`). Her hafta bir ışın, o hafta kapanan halka kadar uzun. Yeni sayı ya da puan yazmaz. Dokununca Yıl sayfası açılır. Aynı güneş kâğıtta yılın yanında ve birden çok zincir varsa yeni yıl ekranında da durur
- Sıralama (Ben, en az iki süren zincir varsa): zincirler sürüklenerek ya da oklarla sıralanır, her bırakışta kaydedilir, bütün zincir listeleri bu sırayla durur
- Zincir sayısı sorgulanmaz: "Önce bunlar otursun mu?" ekranı kaldırıldı (30 Aralık 2026).

## Arkadaşlar ve birlikte zincir
İsteğe bağlı. Arkadaş bir kez bağlantıyla eklenir, zincir bitse de listede kalır. Sonra zincire uygulamanın içinden çağrılır. Bağlantı zincirin içinden gönderilirse açan hem arkadaş olur hem zincire katılır.
- Bir zinciri en çok dört kişi yürütür (30 Aralık 2026, kullanıcı istedi: kalabalık ekran olmasın; önce altıydı). Eskiden kalan daha kalabalık grup sürer, büyüyemez. Yeni kişiyi yalnızca zinciri başlatan çağırır
- Herkes kendi halkasını kapatır, hedefler farklı olabilir, birinin boş günü ötekilerinkini bozmaz
- Grup halkasında kişi sayısı kadar pay vardır. Pay kişinin kendi günleriyle dolar; turuncu kısım kişinin sıradaki parçasıdır. Zincir kutusundaki arkadaş resminin çevresinde çizgi varsa bugün işaretlemiştir. Herkes kapatınca grup halkası boyanır, her hafta için bir kez kutlanır. İki kişide de aynıdır (halkaların iç içe geçmesi 29 Aralık 2026'da kaldırıldı)
- İki haftadır hiç işareti olmayan ve bu hafta başlamayan "ara verdi" görünür, halka onsuz kapanır; işaretleyince payı geri gelir (30 Aralık 2026)
- Puan, sıralama, dürtme ve ek bildirim yok. Kapatmayan değil, kapatan sayılır
- Işın gönder (31 Aralık 2026, kullanıcı çizimini gördü): arkadaş haftanın halkasını kapatınca Birlikte ekranında onun satırında tek düğme çıkar, dokununca biter. Onun Bugün kutusunda halkasını turuncu ışınlar sarar, "Deniz sana ışın gönderdi" yazar; zincir ekranında haftanın kutusunda da yazar. Kapatmayana hiçbir şey çıkmaz, bildirimi ve sayısı yoktur. Halkası pazar gecesi kapanan için düğme pazartesi ve salı da durur, gelen ışın çarşambaya kadar bu haftanın kutusunda "geçen haftana" diye yazar (`rayWeek`, `rayLine`)
- Aynı güne denk geldik (31 Aralık 2026, kullanıcı seçti, `metLine`): Birlikte ekranında halkanın altında tek satır, "Salı ve perşembe ikiniz de yaptınız". Hedefi farklı olanlar halka kapanmadan da buluşur. Kalabalıkta en çok kişinin denk geldiği gün yazar: "Çarşamba 3 kişi denk geldiniz". Yalnızca kendisinin de yaptığı günler sayılır, kimin yapmadığı ve ad yazmaz. Ortak gün yoksa satır yoktur, halkanız kapanınca yerini "Halkanız kapandı" alır. Bildirimi ve yeni kaydı yok.
- Ekranlar: Birlikte (arkadaşların ve ortak zincirleriniz), arkadaşının sayfası, bağlantı, "Kitap, kiminle?" (tek ekranda seç ve çağır), "Kitap, birlikte" (bu hafta, kişiler, zincirin ucunda, geçen haftalarınız, birlikte ayarları), halkanız kapandı

## Zincirin ucunda
Halkalar kapanınca yapılacak bir şey (30 Aralık 2026, kullanıcı istedi). Tek başına da, 2-4 kişilik grupla da olur. Kod `src/lib/aim.ts`.
- Ne yapılacağı ve kaç halka sonra olacağı yazılır. Aynı anda tek hedef. Uygulama ne yapılacağını önermez, örnek göstermez
- Tek başına kendi halkaların, grupta herkesin kapattığı haftalar sayılır. Kaçan hafta sıfırlamaz, bir hafta ileri kaydırır. Ara veren saymayı durdurmaz
- Yazıldığı haftadan sayılır; o haftanın halkası kapandıysa sıradakinden
- Son halka kapanınca "Zamanı geldi" herkese bir kez çıkar, gün seçilir. Gün seçilince kazanılmıştır, işaret kalksa da geri gitmez
- Grupta herkes yazar, değiştirir ve gününü seçer
- "Yaptık" deyince "Birlikte yaptıklarınız" listesine geçer, kişinin kendi kaydında da durur
- Tek başınayken yazılan, zincir birlikte yürümeye başlayınca taşınır, kapanan halkalar sayılı kalır. Birliktelik bitince hedef herkeste kalır: kazanılmış olan olduğu gibi durur, yarım kalan sayılan halkalarıyla tek başına sürer. Zincir bitirilirse yarım kalan onunla durur
- Son düzlük (31 Aralık 2026, kullanıcı çizimini gördü, `lastStretch.ts`, `LastStretch.tsx`): uca dört ya da daha az halka kalınca zincir ekranında sekizin yerine son halkalar durur, uca doğru büyür. Son haftada bu haftanın halkası ışınların içindedir. "Bütün yıl" sekizi, "Yakından" bu çizimi açar. Süreli zincirin çemberi, yan tutulan telefon ve bilgisayarın yatık çizimi değişmez. Aynı düşünce Kitap Oku'da (son onda birde halkada kalan sayfa) ve Sigarayı Bırak'ın kumbarasında (son onda birde kalan para) vardır
- Günü gelince Bugün ekranında "Bugün: Sinema" kartı çıkar, günü geçince "Yapabildin mi?" diye sorar. Yaptım ya da Başka gün denene kadar durur
- Ana ekranda durmaz: zincirin alt gözünde (süreli zincirde ortasında), zincir ekranının altındaki satırda, birlikte ekranında kendi satırında. Tek halkalık zincirde yoktur
- Bildirim: gün seçilince ötekilere, o sabah 09.00'da herkese bir kez. Son halkanın haberi "Zamanı geldi" olarak gider

## Bir kez çıkan ipuçları
Ayrı bir tanıtım turu yok, yeri gelince tek cümle çıkar ve "Tamam" deyince bir daha gelmez (30 Aralık 2026). Mantık `src/lib/tips.ts`, görünüş `src/components/Tips.tsx`, okunanlar `seen.tips`.
- Ana ekranda aynı anda en çok biri, ilk gün işaretlenmeden hiçbiri: ana ekrana ekle (iPhone'da Safari) ya da kayıtların bu cihazda (girişsiz), ilk halka kapanınca zincirin ucu
- Zincir ekranında alt gözde: her halka bir hafta, içindeki sayı pazartesi

## Yılın son haftası
Yılın son haftasında başlayan yıllık zincir yeni yıla sayılır (`warmWeek`, `yearAt`, `weeksIn`). O haftanın halkası emeğe ve ışınlara girer, çizim yine yılın 52 halkasıdır. Altta o hafta seçili durur, yeni yıl sorusu bu zincir için çıkmaz (30 Aralık 2026).

## Ekranlar
- Karşılama: yana kayan iki sayfa (`src/components/Slides.tsx`): ilki uygulamanın ne olduğunu ve bir haftayı, ikincisi bütün yılı anlatır (31 Aralık 2026'da dörtten indi; Birlikte ve Uygulamalar kendi ekranlarında anlatılır), altında hep görünen giriş düğmeleri. Kendi kendine ilerlemez. Yeni bir özellik eklenince sloganlara da bakılır. Zincirler görünmez. "Girişsiz dene" kaydı cihazda tutar.
- Bugün: başlık, zincir kutuları. Geçen haftalarda kutuda düğme yoktur, günler bütün satıra yayılır.
- Zincir: yılın şekli, haftanın günleri, "Yaptım" ya da "Direndim". Zincirle ilgili her şey buradadır: aşağı kayınca Birlikte, Zincirin ucunda, Defter ve bağlı yan uygulama satırları gelir (`ChainLinks`). "Düzenle" yalnızca formdur, altında bitir ve sil durur. İkisi de önce sorulur. Biten zincir silinmez: Ben, Biten zincirler'den açılır ve "Zinciri sürdür" ile geri gelir (süresi dolmuşsa ne kadar uzayacağı sorulur). Birlikte yürüyen bağ ise geri gelmez.
- Yeni zincir: tek sayfa (31 Aralık 2026). Tür (Yapacağım, Bırakacağım), ad ve gün sayısı açık durur. Süre, başlangıç, saat ve neden hazır gelir, "Bugün başlar, bütün yıl sürer" kutusunda yazar ve orada değişir.
- Bir uygulamaya bağla (`Keeper.tsx`, `keepers`; 2 Ocak 2027, kullanıcı ekranı göremediğini söyledi): yeni zincirde ve Düzenle'de gün seçiminin altında, türe uyan yardımcıların hepsi açıkta durur. İlk satır "Kendim işaretlerim". Başka zincire bağlı olan gizlenmez, "Şimdi “Spor” zincirine bağlı" yazar; seçilirse bağ buraya geçer. Hiçbiri kendiliğinden seçilmez. Bağ yalnızca tarayıcıda kurulur.
- İlk giriş: hiç zinciri olmayana ilk zincir sayfası bir kez kendiliğinden açılır (`ilk` ipucu). Vazgeçen boş Bugün ekranına döner. İlk zincirin kutusunda, ilk işarete kadar, ne yapılacağı bir satırda yazar (`ChainCard`).
- Nasıl çalışır: üç çizimli adım (gün, hafta, yıl) ve kapalı duran altı başlık.
- Yılın adı zincire değil yıla aittir, bir kez yazılır (`yearName`, `yearNameOf`): yeni yıl ekranında sorulur, Ben, Yıl sayfası'ndan değişir. Bütün yıllık zincirlerde görünür, yeni zincir onu kendiliğinden alır. Düzenle'de sorulmaz (31 Aralık 2026).
- Alttaki çubuk (2 Ocak 2027, kullanıcı onayladı): Bugün, Yıl, Birlikte, Ben. Aynı çubuk yan uygulamalarda da durur, orada Bugün seçilidir (`YAN-UYGULAMALAR.md`). Önceden Yıl yerine Uygulamalar vardı.
- Yıl (2 Ocak 2027, `(tabs)/sun.tsx`, `Turn.tsx`): bütün zincirlerin güneşi parmakla çevrilir, tepedeki işaretin altına gelen hafta altta açılır: o haftanın halkaları, cümlesi ve yan uygulamalarda yapılan iş. Oklarla da gezilir. Gelecek haftaya çevrilmez. Altında Ayların, Defterin, Biten zincirler ve Yıl sayfası durur.
- Birlikte: gelen çağrılar, ortak zincirler, arkadaşlar. Ben: hesap, yardımcı uygulamalar, bildirimler, ses, nasıl çalışır, paylaş, gizlilik. Uygulamalar (`apps.tsx`) Ben'den açılır: dört yan uygulama ve başlanmış olanın altında "Zincirine işlensin" anahtarı.
- Uzun aradan dönüş, biten hafta ve oturan zincir ayrı ekran değildir, ana ekranda bir karttır (`Moment.tsx`, `nextNudge`). Tam ekran yalnızca kutlamalar, zincirin bitişi ve yeni yıl içindir.
- Halkan sana uysun (31 Aralık 2026, kullanıcı çizimini gördü, `easierFor`): yapma zincirinde halka üç hafta üst üste yarım kaldıysa Haftan'da gün sayısının altında "Üç haftadır 2 ya da 3 gün yapıyorsun" ve "3 gün olsun" düğmesi çıkar. Önerilen sayı üç haftanın en iyisidir. Hangi yanıt verilirse verilsin aynı zincir için 12 hafta sorulmaz. Yeni sayı pazartesiden geçerlidir, süren ve geçmiş halkalar değişmez, yan uygulamalar kendiliğinden alır. Bırakma zincirinde sorulmaz: az gün direnmek hedef gibi görünmesin. Hiç yapılmayan, tatille kısalan ya da hedefi değişmiş hafta varsa sorulmaz
- Zor anda kendi sözün (31 Aralık 2026, `ownWord.ts`): en son yazılan haftanın cümlesi, yoksa "Neden?" cevabı geri gelir. Uygulama kendi öğüdünü yazmaz, ikisi de yoksa hiçbir şey göstermez. Göründüğü yerler: halka bu hafta artık kapanamıyorsa zincirin kutusu, dönüş ve pazar kartı, tek zincirin o günkü hatırlatması. "Yarına bir satır" varsa o öndedir. Dönüş kartı son işaretin tarihini değil o güne kadar yapılan günü söyler. Yan uygulamalarda: Sigarayı Bırak dalganın ortasında bir neden, Kitap Oku on gün okunmayan kitapta altı çizilen son cümle, İngilizce Öğren yedi gün aradan sonra ilk anlatış
- Defterden gelen (31 Aralık 2026, kullanıcı seçti, `ortak/soz.js`): yaklaşık beş kapanışta birinde, kapanış ekranında sayıların yerine kişinin kendi eski sözü çıkar: haftanın cümlesi ya da Kitap Oku'da altını çizdiği yer. İngilizce Öğren'in kendi kapanışında ilk anlatışı da olabilir, ses yalnızca o cihazda durur. Bırakma zincirine yazılan söz yalnızca o zincirin kendi halkasında çıkar. Dört haftadan yeni söz çıkmaz, aynı söz bir yıl içinde yeniden çıkmaz, 160 harften uzun alıntı çıkmaz. Hangi haftada ve hangi sözün çıkacağı zincirden ve haftadan hesaplanır, kayıt tutulmaz, dört uygulamada aynıdır. Söz yoksa ekran her zamanki gibidir. Önceden haber verilmez, arkadaş görmez
- Canım çekti (31 Aralık 2026, `urge/[id].tsx`, `ortak/dalga.js`): her bırakma zincirinde, Bugün kutusunda ve zincir ekranının altında durur. Kendi sözü ve üç dakikalık dalga çıkar, geçtiyse "Geçti", sürüyorsa yeni bir tur. Sigara dışında isteğin ne zaman dineceği bilinmez: "geçiyor" diye söz verilmez, sağlık cümlesi yazılmaz. Yalnızca "Geçti" sayılır, kapatınca hiçbir şey yazılmaz. Sonda haftaların dalgaları yan yana çizilir, azaldıysa bir cümle söylenir; arttıysa yorum yapılmaz. Zincir Sigarayı Bırak'a bağlıysa Sigarayı Bırak'ın dalgası açılır, istek orada sayılır
- Ayın sayfası (31 Aralık 2026, `month.ts`, `month/[ay].tsx`): her zincirin o ayki halkaları, yan uygulamada yapılan iş ("412 sayfa, bir kitap bitti") ya da gün sayısı, en altta o ay yazılan son cümle. Hafta, pazartesisinin ayına sayılır. Ayın son halkasından sonra uygulama açılınca bir kez kendiliğinden gelir, sonra Yıl'da "Ayların" altında durur. Bildirim göndermez, bir şey sormaz. Boş geçen ay gösterilmez, aralığı yeni yıl ekranı anlatır. Yeni yıl, biten zincir, grup halkası, zincirin ucu ve ana ekrandaki kart varken beklenir
- Zincirde iz (31 Aralık 2026, `marks.ts`): Kitap Oku'da kitap, İngilizce Öğren'de ders bitince bağlı zincirde o haftanın halkasına küçük bir kitap ya da konuşma balonu takılır. Halkaya dokununca ne olduğu yazar, haftanın cümlesi varsa ikisi alt alta durur. Zincir ekranı, bitiş, yıl sayfası (kâğıtta yalnızca çizim) ve Defter'de görünür. Kendiliğinden gelir, elle eklenmez, arkadaş görmez
- Gün sayfasında hafta şeridi yoktur; "Bugünü geri al" ve ana ekrandan gelindiyse "Zincire git" durur. Yapılmış güne yeniden bakılınca başlık "Bugün yaptın" ya da "Bugün direndin", düğme çerçeveli "Kapat"tır; satır yazılırsa "Kaydet" olur. "Tamam" yalnızca gün yeni işaretlenince yazar (31 Aralık 2026).

## Bildirimler
Günlük hatırlatma: her zincir kendi saatinde, aynı saattekiler tek bildirimde birleşir (30 Aralık 2026; önce günde tek bildirim vardı, seçilen saat tutmuyordu). Ara veren zincir yalnızca pazartesi çağırır. Pazar 20.00 özeti önce yapılanı söyler.

Hatırlatma her gün aynı şeyi yazmaz (31 Aralık 2026, `plain`): başlık zincirin adıdır, cümle haftanın neresinde olduğunu söyler ("1 gün oldu, bugün ikincisi olur", "Geçen hafta kapandı. Sıradaki bugün başlıyor"). Sıkışan ve kaçan günde kendi sözü gelir. Sigarayı Bırak'ın zor saat haberi ayrıdır ve isteğe bağlıdır (`GECER.md`).
Arkadaş haberleri (30 Aralık 2026, `friendNews.ts`): arkadaşın oldu, seni çağırıyor, zincirine katıldı, halkanız kapandı. Uygulamada görülmüşse gitmez, her haber bir kez gider, en geç 5 dakikada gelir, 23.00 ile 08.00 arasında sabaha kalır. Arkadaşın her işareti haber verilmez, dürtme yoktur. Bildirimi kapalı olan, bağlantı gönderdikten sonra "Kabul edince haber ver" satırından açar.

Hatırlatma iki türdür, ayrı ayrı kapatılır: günlük (en çok bir tane, tehlikedeki halka öncelikli, uzun arada geri çağırır) ve haftalık özet (pazar 20.00). Aylık, yıllık ve "zincir biterken" bildirimleri kaldırıldı (29 Aralık 2026); o anların ekranı uygulama açılınca çıkar. Bir haftadır işaret yoksa yalnızca pazartesi hatırlatılır.

## Karar verilmedi
- Yan uygulamaların adı ne işe yaradığını söyler (1 Ocak 2027, kullanıcı seçti): Sigarayı Bırak, Kitap Oku, İngilizce Öğren, Spor Yap. Tek yerden gelir: `ortak/adlar.js`. Adresler (`gecer`, `kitap`, `ingilizce`) ve kayıt anahtarları değişmedi.
- Spor Yap (1 Ocak 2027, kullanıcı çizimlerini onayladı, `SPOR.md`): dördüncü yan uygulama. Setler, dinlenme, başka sporlar ve hareket hareket gelişim.
- Uygulamanın adı "Günebakan" (29 Aralık 2026, kullanıcı seçti): ayçiçeği, ışınlı halkaya benzer. Önceki adlar "Zinciri Kırma" (mağazalarda aynı adla başka uygulama var) ve "Güneşi Kaçırma". Mağaza ve TÜRKPATENT araması yapılmadı. Tasarım Barış Özcan'ın yönteminden geldiği için mağazaya çıkmadan önce izin alınması gerekir.
- iPhone uygulamasında Google ile giriş.
- Ücret.

## Öneri yok
Uygulama konu, örnek ya da ipucu önermez (Aralık 2026'da kullanıcı isteğiyle kaldırıldı). Yıl sonu hesabı (`aheadOf`) yılına ad verilmemiş zincirin içinde, alt gözde yazar (adı olanda ad, kapanan halkalar ve kalan haftalar durur): kullanıcının kendi hedefinden, her halka kapanırsa birikecek emek.
- Not iki türlüdür ve hep işe yarayacağı anda geri gelir (29 Aralık 2026, kullanıcı seçti). Aynı anda iki soru çıkmaz (`closesOn`), ikisi de boş geçilebilir. Serbest not alanı eklenmez.
  - Yarına bir satır (`next`, `lineFor`): gün işaretlenince bırakılır, bir sonraki işarete kadar Bugün ekranında zincirin altında, hatırlatmada, dönüş ekranında ve widget'ta durur.
  - Haftanın cümlesi (`cumleler`, 2 Ocak 2027'den önce zincir başına `lines`): haftada bir kez Haftan'da sorulur, bütün zincirlerindir. Yıl'da haftasının altında, ayın sayfasında ve Defter'de (`book.tsx`) birikir; defter zincir ekranından, bitişte ve yeni yılda açılır.
- Söz ver kaldırıldı (29 Aralık 2026): "Yarına bir satır" ile aynı işi görüyordu, ana ekran sadeleşti.
- Yuvarlaklar düğmedir: bugün ve haftanın geçmiş günleri olduğu yerde işaretlenir, geçmiş gün ikinci dokunuşta kalkar, işaretli bugün gün sayfasını açar. Gelecek günler basılmaz. Zincirin başlamadığı ya da bittiği gün yalnızca nokta olur.

## Zaman kuralı (31 Aralık 2026)

Tarihte gezilen her ekran yalnızca o yıla ve haftaya ait olanı gösterir.

- Zincirin yaşamadığı yıla geçilmez (`yearsOf`): başladığı yıldan bu yıla, bittiyse son işaretine kadar. Ucundaki gelecek yıla düşüyorsa o yıl da açılır. Tek yılı varsa ok durmaz
- Arkadaşın adı, birlikte yürünen ilk haftanın yılından başlayarak yazar (`weeksWith`)
- Ucundaki süren yılda ve ucun düştüğü yılda yazar. "Birlikte" ve "Zincirin ucunda" satırları bugünü anlatır, eski yılın sayfasında durmaz
- Başka hafta seçiliyken "Yaptım" yerine "Bu hafta" düğmesi durur
- Başlamadan önceki ve bittikten sonraki halkalar soluktur, "Boş kaldı" denmez (`livedIn`)
- Gün sayısı sonradan değiştiyse eski yılda o yılınki yazar (`askedIn`)
- Defter cümlenin yılına göre ayrılır (`pageYear`), süreli zincirinki de; Yıl'dan bütün yıllar gezilir
- Ortak hedefte sayım, ikinci kişinin de başladığı ilk haftayla başlar
- Pazar 20.00'de günlük hatırlatma ile özet tek bildirimdir: bekleyen zinciri özet söyler (`planAll`; 2 Ocak 2027).
- Ödül hedefi, süreli zincirin kapanabilecek son halkasını aşamaz. Halka kalmadıysa önce zinciri uzatma önerilir (`mostFor`).

