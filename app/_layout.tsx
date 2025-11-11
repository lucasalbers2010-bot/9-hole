import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Asset } from 'expo-asset';
import * as SplashScreen from 'expo-splash-screen';
import { images } from './theme/images';
import FontProvider from './providers/FontProvider';

// Keep splash visible while preloading
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        // Preload critical UI assets to prevent fade-in delay
        await Promise.all([
          Asset.fromModule(images.fairway).downloadAsync(),
          Asset.fromModule(require('../assets/images/Golf_sign-no background.png')).downloadAsync(),
        ]);
      } catch (e) {
        console.warn('Asset preload error', e);
      } finally {
        setReady(true);
        await SplashScreen.hideAsync();
      }
    })();
  }, []);

  if (!ready) return null;

  return (
    <FontProvider>
      <SafeAreaProvider>
        <Stack>
          <Stack.Screen name="index" options={{ headerShown: false }} />
        </Stack>
      </SafeAreaProvider>
    </FontProvider>
  );
}
