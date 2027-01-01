# Spor Yap (yan uygulama)

Antrenman takibi. `public/spor/`, yayında `/gunebakan/spor/`. Çatı kullanmaz. İngilizcesi Work Out. Ekranları kullanıcı onayladı (1 Ocak 2027): antrenman ekranı "Tek sayfa", geri kalanı Duet'te çizilen ekranlar. "Tek düğme" (halter çizimi, "Sonraya bırak") seçilmedi.

## Mantık
- **Kurulum ve soru yok.** İlk antrenman yapılırken kurulur: hareket eklenir, set yapılır, sonraki sefer aynısı hazır gelir.
- **Geçen sefer ne yapıldıysa o yazar** (`hazirla`). Değişiklik yoksa her set tek dokunuştur. Hiç yapılmamış harekette hedef tekrar yazar, ağırlık boştur ve kutusu açık gelir.
- **Tek sayfa:** bütün hareketler alt alta, sıra serbesttir. Yuvarlağa dokununca set yapılmış olur, yapılmış sete dokununca sayısı düzeltilir ya da geri alınır. Ağırlığa dokununca kutu yerinde açılır; değişen ağırlık kalan setlere de geçer.
- **Dinlenme** setten sonra kendiliğinden başlar, altta dolar, bitince kısa bir çan çalar. Son setten sonra başlamaz. Süresi ayarlardan, hareketin kendi ayarından da değişir.
- **Süreli hareket** (plank) yuvarlağa dokununca sayar, hedefte kendiliğinden biter.
- **"Hedefini iki kez üst üste tutturdun."** (`tutturdu`): son iki seferde aynı ağırlıkla bütün setler hedefe ulaştıysa. Ağırlığı uygulama artırmaz, kişi artırır.
- **Sıradaki antrenman** (`siradaki`) son yapılandan sonrakidir. Düzenle'de seçilen öne geçer. Dün yapıldıysa "bugün dinlenebilirsin" yazar, ana düğme boşalır: dinlenilen gün eksik sayılmaz.
- **Başka bir spor:** halı saha, koşu, yürüyüş, yüzme, bisiklet ya da yazılan ad, süresiyle. O gün de yapılmış sayılır. Gece yarısından sonra dün de seçilir.
- **Bitişte** yalnızca artan yazar (`artanlar`): önce ağırlık, ağırlık aynıysa tekrar ya da süre. Düşen söylenmez.
- Bitirmesi unutulan antrenmanda süre son setin olduğu andır (`gecenDk`). Uygulama iki saat içinde yeniden açılırsa antrenmana döner, daha sonra ana ekranda "Antrenmana dön" durur.
- Puan, rozet, seri, kalori ve vücut ölçüsü yok.

## Kayıt ve hesap
- Cihazda `spor/v1`, hesapta `kullanicilar/{uid}.spor`. Hesaplar `kayit.js`, testi `src/lib/__tests__/spor.test.ts`.
- `seans.h` yapılan setleri tek yazıda tutar: `squat:60x8,60x8;plank:0x45`. Hesap belgesi 1 MB ile sınırlıdır ve bütün uygulamaların kaydı oradadır, set başına ayrı alan açılmaz.
- Ağırlık hep kilogram saklanır. Libre yalnızca ekranda çevrilir (`goster`, `kiloYap`), yarım libreye yuvarlanır.
- Hazır hareketler `hareketler.js` içindedir, kayda yalnızca kimliği yazılır. Kimlik değiştirilmez ve silinmez. Listede olmayan hareket adı ve türüyle `hareket` alanına yazılır.
- Süren antrenman (`acik`) yalnızca o cihazdadır, bitince hesaba gider.
- Zinciri kişi seçer, "Yeni Spor zinciri aç" haftada 3 günlük, 19.00 hatırlatmalı zincir açar. Zincir yokken halka 3 parçadır.
- Günebakan'a giden özet: "2 antrenman, 1 halı saha" (`haftalar`, `aylar`). Kaydı silinen haftanın özeti boş yazıyla gider, çünkü hesaptaki özet birleştirilir. Halkaya takılan iz ve eski söz yoktur, karar verilmedi.

## Arayüz
Vurgu mor (`#6A58AB`, koyu yazı `#4B3C84`), logo halkanın içinde halter. Kutu, düğme ve tuşlar ortak takımdandır (`ortak/dugme.css`), setin yuvarlağı Bugün'deki gün yuvarlağı gibi karalanır. Yeni simgeler: `halter`, `saat`.
