# Spor Yap (yan uygulama)

Antrenman takibi. `public/spor/`, yayında `/gunebakan/spor/`. Çatı kullanmaz. İngilizcesi Work Out. Ekranları kullanıcı onayladı (1 Ocak 2027): antrenman ekranı "Tek sayfa", geri kalanı Duet'te çizilen ekranlar. "Tek düğme" (halter çizimi, "Sonraya bırak") seçilmedi.

## Mantık
- **Program, zincirdeki gün sayısı kadardır** (`program`, `gunSayisi`; 2 Ocak 2027, kullanıcı kararı). Haftada 3 gün seçildiyse üç gün kurulur, zincir yoksa üçtür. Gün artınca boş gün açılır, azalınca fazlası silinmez, Programın'da "Kenarda duranlar" altında durur (`kenarda`).
- **Programı kişi kurar.** Hazır program ve hareket önerisi yok. Kurulum zorunlu değildir: boş günün hareketleri yaparken de eklenir, sonraki sefer aynısı hazır gelir. Bir güne hareket yerine spor da konur (halı saha gibi).
- **Geçen sefer ne yapıldıysa o yazar** (`hazirla`). Değişiklik yoksa her set tek dokunuştur. Hiç yapılmamış harekette hedef tekrar yazar, ağırlık boştur ve kutusu açık gelir.
- **Hareket adları İngilizcedir**, Türkçe ekranda da (2 Ocak 2027, kullanıcı istedi). Türkçe karşılığı aramada durur: "şınav" yazınca Push-up bulunur (`hareketler.js`, beşinci alan). Bölge adları ekranın dilindedir.
- **Tek sayfa:** bakılan hareket açık, ötekiler tek satırdır; sıra serbesttir. Açık harekette her set kendi satırında ağırlığı, tekrarı ve geçen seferi gösterir. Yuvarlağa dokununca set yapılmış olur, yeniden dokununca geri alınır. Satıra dokununca sayıları yerinde açılır. Isınma seti sayılmaz, `is` alanında durur.
- **Dinlenme** setten sonra kendiliğinden başlar, altta dolar, bitince kısa bir çan çalar. Son setten sonra başlamaz. Süresi ayarlardan, hareketin kendi ayarından da değişir.
- **Süreli hareket** (plank) yuvarlağa dokununca sayar, hedefte kendiliğinden biter.
- **"Hedefini iki kez üst üste tutturdun."** (`tutturdu`): son iki seferde aynı ağırlıkla bütün setler hedefe ulaştıysa. Ağırlığı uygulama artırmaz, kişi artırır.
- **Sıradaki gün** (`siradaki`) programda son yapılandan sonrakidir. Günler haftanın gününe bağlı değildir, kaçan gün bekler. Boş günün de sırası gelir. Ana ekranda dokunulan gün öne geçer. Dün yapıldıysa "bugün dinlenebilirsin" yazar, ana düğme boşalır: dinlenilen gün eksik sayılmaz.
- **Başka bir spor:** halı saha, koşu, yürüyüş, yüzme, bisiklet ya da yazılan ad, süresiyle. O gün de yapılmış sayılır. Programdaki bir günün sporuysa o gün de yapılmış olur (`sporGunu`). Gece yarısından sonra dün de seçilir.
- **Bitişte** yalnızca artan yazar (`artanlar`): önce ağırlık, ağırlık aynıysa tekrar ya da süre. Düşen söylenmez.
- Bitirmesi unutulan antrenmanda süre son setin olduğu andır (`gecenDk`). Uygulama iki saat içinde yeniden açılırsa antrenmana döner, daha sonra ana ekranda "Antrenmana dön" durur.
- Puan, rozet, seri, kalori ve vücut ölçüsü yok.

## Vücutta gelişim
Çizim `vucut.js` (önden, arkadan), hareketin çalıştırdığı yerler `hareketler.js` içindeki `KAS`: asıl|yardımcı. Yeni hareket eklenince oraya da yazılır, test denetler.
- **Kas büyüklüğünü değil güç artışını gösterir.** Yazıda da öyle söylenir: "güçlendi".
- **Baştan beri** (`gucKaslari`): açık çalıştı, orta güçlendi, koyu çok güçlendi. Bugün, son üç seferin en iyisidir; hafif geçen gün çizimi soldurmaz. "Çok" sınırı dörtte bir artış (`COK_ARTIS`), ağırlık ve tekrar birlikte ölçülür. Sınırlar başlangıç değeridir, denenince ayarlanır.
- **Bu hafta** ilk açılandır ve haftada iki gün kuralını gösterir (`haftaSikligi`, `SIK`; 2 Ocak 2027, kullanıcı istedi). On büyük bölge (`BUYUK`) haftada en az iki ayrı gün çalışmalıdır. Asıl çalıştığı gün bir, yalnızca yardımcı olduğu gün ve başka spor yarım sayılır. Boya: yok, az, 1 gün, 2 gün ve üstü. Altında kaç bölgenin tamam olduğu ve eksik kalanlar yazar. Kaynak: ACSM 2026 kuvvet çalışması bildirisi (büyük kas gruplarının hepsi haftada en az iki gün).
- **Programın** aynı kuralla boyanır (`programSikligi`): program bir hafta yapılınca hangi bölge kaç gün çalışır. Eksik bölgeye dokununca gün sorulur, o bölgenin hareketleri açılır. Hareketi kişi seçer, uygulama seçmez.
- Yardımcı çalışan yer yalnızca çalışmış sayılır. Spor da çalışmış sayılır, adı elle yazılan spor boyamaz.
- Kişinin eklediği harekette neresini çalıştırdığı bir kez sorulur, boş bırakılabilir; ayarından değişir.

## Kayıt ve hesap
- Cihazda `spor/v1`, hesapta `kullanicilar/{uid}.spor`. Hesaplar `kayit.js`, testi `src/lib/__tests__/spor.test.ts`.
- `seans.h` yapılan setleri tek yazıda tutar: `squat:60x8,60x8;plank:0x45`. Hesap belgesi 1 MB ile sınırlıdır ve bütün uygulamaların kaydı oradadır, set başına ayrı alan açılmaz.
- `plan` programın günleridir: `h` hareketler, `spor` ve `sporAd` yerine konan spor, `s` sırası. Boş günler `g1`, `g2` kimliğiyle açılır. Spor seansındaki `p` programdaki günüdür.
- Ağırlık hep kilogram saklanır. Libre yalnızca ekranda çevrilir (`goster`, `kiloYap`), yarım libreye yuvarlanır.
- Hazır hareketler `hareketler.js` içindedir, kayda yalnızca kimliği yazılır. Kimlik değiştirilmez ve silinmez. Listede olmayan hareket adı ve türüyle `hareket` alanına yazılır.
- Süren antrenman (`acik`) yalnızca o cihazdadır, bitince hesaba gider.
- Zinciri kişi seçer, "Yeni Spor zinciri aç" haftada 3 günlük, 19.00 hatırlatmalı zincir açar. Zincir yokken halka 3 parçadır.
- Günebakan'a giden özet: "2 antrenman, 1 halı saha" (`haftalar`, `aylar`). Kaydı silinen haftanın özeti boş yazıyla gider, çünkü hesaptaki özet birleştirilir. Halkaya takılan iz ve eski söz yoktur, karar verilmedi.

## Arayüz
"Işık" görünümü mor tonda. Ana ekranın başında vücut durur: bu hafta çalışan yerler yanar, sıradaki günün çalıştıracakları kor durur. Kutu, düğme ve tuşlar ortak takımdandır (`ortak/dugme.css`). Vücut üç parlaklıkta yanar (`Vucut.renk`). Yeni simgeler: `halter`, `saat`.
