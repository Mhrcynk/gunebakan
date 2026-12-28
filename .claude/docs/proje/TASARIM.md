# Tasarım

Yön: Güneş. Kapanan her halka doğan bir güneştir. Renk ve yazı ölçüleri `src/theme.ts` içinde.

- Yazı: Sofia Sans, başlıklar Sofia Sans Extra Condensed italik.
- Çizgi: kurşun kalem. Aynı halka her açılışta aynı çizilir (tohumlu rastgelelik).
- Çizim kendi kendine olur. Kalem ve gülen yüz bilerek yok.
- Bilgisayarda ekranlar ortada telefon eninde durur, zincir ekranı tam genişlikte sonsuzluk olur (`src/lib/stage.ts`).
- Ses dosyaları `drawing.ts` içindeki sürelere göre üretildi. Süre değişirse ses de yeniden üretilmeli.
- Hareketi azalt açıksa çizim beklemeden tamamlanmış görünür.
