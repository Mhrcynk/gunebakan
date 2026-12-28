const { withEntitlementsPlist } = require('expo/config-plugins');

// Hatırlatmalar telefonda kurulur, sunucudan gelmez. Uzaktan bildirim izni kalırsa
// ücretsiz Apple hesabıyla Xcode uygulamayı telefona kuramaz.
// app.json'da expo-notifications'tan ÖNCE durmalı, işlemler sondan başa çalışır.
module.exports = (config) =>
  withEntitlementsPlist(config, (c) => {
    delete c.modResults['aps-environment'];
    return c;
  });
