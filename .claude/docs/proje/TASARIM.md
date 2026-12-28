# Tasarım

Yön: Güneş. Kapanan her halka doğan bir güneştir. Renk ve yazı ölçüleri `src/theme.ts` içinde.

- Yazı: ad, başlıklar, düğmeler, zincir adları ve sayılar Caveat Brush (`font.hand`, logonun fırça çizgisiyle aynı dil; tek kalınlığı var, `fontWeight` verilmez). Okunacak cümleler Sofia Sans.
- Logo ile uygulama aynı dildir: kalın, yuvarlak uçlu parçalar (`penWidth`, yarıçap 34 ve üstü), bugünün parçası turuncu (`hot`), zemin rengi `sand`. Kapanışta son parça turuncu çizilir, sonra koyulaşır. Widget da aynı kuralı izler.
- Çizgi: kurşun kalem. Aynı halka her açılışta aynı çizilir (tohumlu rastgelelik).
- Çizim kendi kendine olur. Kalem ve gülen yüz bilerek yok.
- Bilgisayarda ana ekran ikiye bölünür: solda liste, sağda seçilen zincir. Öbür ekranlar ortada telefon eninde durur (`Frame`, `src/lib/stage.ts`).

## Hareket
Bütün süre ve yaylar `src/lib/motion.ts` içindedir, ekranda elle süre yazılmaz. Yaylar beUI Native'den, süreler transitions.dev'den uyarlandı.
- Hareket yalnızca bir dokunuşun sonucunu gösterir. Açılışta kendiliğinden oynayan süs yok.
- `Press` basış, `Chips` kayan seçim, `Swap` değişen yazı, `Collapse` açılan bölüm, `Shake` eksik alan, `Sheet` alttan açılan sayfa.
- Ses dosyaları `drawing.ts` içindeki sürelere göre üretildi. Süre değişirse ses de yeniden üretilmeli.
- `Burst` işaretlemenin, `YearRays` halka kapanışının karşılığıdır; açılışta yalnızca karşılama halkası bir kez çizilir.
- Hareketi azalt açıksa çizim beklemeden tamamlanmış görünür.
