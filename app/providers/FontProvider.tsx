import React, { PropsWithChildren, useEffect } from 'react';
import { Text } from 'react-native';
import { SplashScreen } from 'expo-router';
import {
  useFonts,
  Manrope_400Regular,
  Manrope_600SemiBold,
} from '@expo-google-fonts/manrope';
import {
  OldStandardTT_700Bold,
} from '@expo-google-fonts/old-standard-tt';
import {
  Pacifico_400Regular,
} from '@expo-google-fonts/pacifico';

SplashScreen.preventAutoHideAsync();

export default function FontProvider({ children }: PropsWithChildren) {
  const [fontsLoaded] = useFonts({
    Manrope_400Regular,
    Manrope_600SemiBold,
    OldStandardTT_700Bold,
    Pacifico_400Regular,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  // Safe default for any <Text> without explicit fontFamily
  (Text as any).defaultProps = (Text as any).defaultProps || {};
  (Text as any).defaultProps.allowFontScaling = false;
  (Text as any).defaultProps.style = [
    (Text as any).defaultProps.style || {},
    { fontFamily: 'Manrope_400Regular' }
  ];

  return <>{children}</>;
}
