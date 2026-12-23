import { requireOptionalNativeModule } from 'expo';

const VERSION: string = (() => { try { return require('../app.json').expo.version; } catch { return ''; } })();
/** Numéro de l'APK installé (versionCode), qui ne change pas avec les mises à jour dans l'app. Vaut 1 avant la numérotation des APK. */
const APK: string | null = requireOptionalNativeModule<{ nativeBuildVersion?: string }>('ExpoApplication')?.nativeBuildVersion ?? null;

/** Version affichée, par exemple « 0.1.0 (1019) ». */
export const APP_VERSION = APK ? `${VERSION} (${APK})` : VERSION;
