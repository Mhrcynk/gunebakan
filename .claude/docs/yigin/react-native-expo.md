# Expo notları

- `ios` ve `android` klasörleri üretilir, elle düzenlenmez. Ayar `app.json` içindedir.
- Widget ve bildirim düğmeleri Expo Go'da çalışmaz, `npx expo run:ios` gerekir.
- `plugins/without-push.js` uzaktan bildirim iznini siler ve app.json'da `expo-notifications`'tan önce durur.
- Widget işlevi dışarıdaki sabitlere ve hook'lara erişemez.
- Bildirim kategori adında `:` ve `-` kullanılmaz.
