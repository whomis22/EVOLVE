// Web entry. Skia's CanvasKit must finish loading before any Skia module is evaluated.
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

LoadSkiaWeb({ locateFile: (file) => `${process.env.EXPO_BASE_URL ?? ""}/${file}` }).then(() => require('expo-router/entry'));
