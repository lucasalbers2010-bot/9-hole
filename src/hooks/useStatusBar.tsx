import { useEffect } from 'react';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Capacitor } from '@capacitor/core';

export const useStatusBar = (style: Style = Style.Dark, backgroundColor: string = '#507C5C') => {
  useEffect(() => {
    // Only run on native platforms
    if (!Capacitor.isNativePlatform()) return;

    const setupStatusBar = async () => {
      try {
        await StatusBar.setStyle({ style });
        await StatusBar.setBackgroundColor({ color: backgroundColor });
      } catch (error) {
        console.warn('StatusBar not available:', error);
      }
    };

    setupStatusBar();
  }, [style, backgroundColor]);
};
