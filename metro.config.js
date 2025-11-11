const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Add support for web
config.resolver.sourceExts.push('jsx', 'js', 'ts', 'tsx', 'json', 'mjs', 'cjs');
config.resolver.assetExts.push('png', 'jpg', 'jpeg', 'gif', 'svg', 'mp3', 'wav', 'ttf', 'otf');

// Shim expo-constants to prevent PlatformConstants errors
config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  'expo-constants': path.resolve(__dirname, 'shim-expo-constants.js'),
};

module.exports = config;
