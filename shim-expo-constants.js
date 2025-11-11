// Shim for expo-constants to prevent PlatformConstants errors
// This provides minimal mock implementations for Expo Constants

const Constants = {
  appOwnership: 'expo',
  expoVersion: '54.0.0',
  installationId: 'mock-installation-id',
  isDevice: true,
  platform: {
    ios: {
      platform: 'ios',
    },
  },
  manifest: {},
  experienceUrl: '',
  linkingUri: '',
  sessionId: 'mock-session-id',
  statusBarHeight: 20,
  systemFonts: [],
  getWebViewUserAgentAsync: async () => 'mock-user-agent',
};

module.exports = {
  default: Constants,
  ...Constants,
};
