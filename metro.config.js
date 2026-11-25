const { getDefaultConfig } = require('@react-native/metro-config');
const { withNativeWind } = require("nativewind/metro");
const path = require('path');

const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname)];

module.exports = withNativeWind(config, { input: './global.css' });