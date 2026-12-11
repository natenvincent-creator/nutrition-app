import { registerRootComponent } from 'expo';

// Web (test/aperçu uniquement) : Skia a besoin de CanvasKit (wasm) avant le rendu.
const { LoadSkiaWeb } = require('@shopify/react-native-skia/lib/module/web');
LoadSkiaWeb({ locateFile: () => '/canvaskit.wasm' }).then(() => registerRootComponent(require('./App').default));
