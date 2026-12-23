// Donne à l'icône Android un nom de ressource à elle (ic_olos au lieu du ic_launcher d'Expo).
// Pourquoi : l'écran d'accueil Samsung gardait l'ancienne icône après l'installation du nouvel APK.
// Si l'icône change encore et reste bloquée, changer NOM (et le même nom dans scripts/verif-apk.py).
const { withAndroidManifest, withFinalizedMod, AndroidConfig } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const NOM = 'ic_olos';

module.exports = (config) => {
  config = withAndroidManifest(config, (c) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
    app.$['android:icon'] = `@mipmap/${NOM}`;
    app.$['android:roundIcon'] = `@mipmap/${NOM}_round`;
    return c;
  });
  // En dernier : les images d'Expo doivent déjà exister.
  return withFinalizedMod(config, ['android', (c) => {
    const res = path.join(c.modRequest.platformProjectRoot, 'app/src/main/res');
    let copies = 0;
    for (const dossier of fs.readdirSync(res).filter((d) => d.startsWith('mipmap'))) {
      for (const fichier of fs.readdirSync(path.join(res, dossier))) {
        const m = /^ic_launcher(_round)?(\.\w+)$/.exec(fichier);
        if (!m) continue;
        fs.copyFileSync(path.join(res, dossier, fichier), path.join(res, dossier, `${NOM}${m[1] ?? ''}${m[2]}`));
        copies += 1;
      }
    }
    if (!copies) throw new Error('Aucune icône ic_launcher à renommer');
    return c;
  }]);
};
