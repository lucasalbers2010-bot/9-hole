import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.00bff159f8dd4d0889bb3b47beafb567',
  appName: 'Nine Hole - Golf Card Game',
  webDir: 'dist',
  server: {
    url: 'https://00bff159-f8dd-4d08-89bb-3b47beafb567.lovableproject.com?forceHideBadge=true',
    cleartext: true
  },
  ios: {
    contentInset: 'always'
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#507C5C',
      showSpinner: false
    },
    StatusBar: {
      style: 'dark',
      backgroundColor: '#507C5C'
    }
  }
};

export default config;
