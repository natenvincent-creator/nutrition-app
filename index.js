import { Platform } from 'react-native';
import { registerRootComponent } from 'expo';

// Web (test/aperçu uniquement) : Skia a besoin de CanvasKit (wasm) avant le rendu.
if (Platform.OS === 'web') {
  const { LoadSkiaWeb } = require('@shopify/react-native-skia/lib/module/web');
  LoadSkiaWeb({ locateFile: () => '/canvaskit.wasm' }).then(() => registerRootComponent(require('./App').default));
} else {
  registerRootComponent(require('./App').default);
}
