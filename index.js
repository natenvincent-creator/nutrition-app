import { registerRootComponent } from 'expo';

registerRootComponent(require('./App').default);

// Widgets Android : le gestionnaire doit être enregistré ici pour fonctionner app fermée. Sans effet sur un ancien APK.
if (require('react-native').Platform.OS === 'android') {
  try {
    const { registerWidgetTaskHandler } = require('react-native-android-widget');
    registerWidgetTaskHandler(require('./src/widgets/androidWidgets').widgetTaskHandler);
  } catch (e) { /* module natif absent */ }
}
