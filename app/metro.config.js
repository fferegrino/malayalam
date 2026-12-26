// The analysis engine (../malayalam.js) is shared with the website at the repo
// root, so Metro has to watch the folder above this project too.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.watchFolders = [...(config.watchFolders || []), path.resolve(__dirname, '..')];
// Only resolve packages from this project's node_modules.
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];

// Import .svg files as React components (react-native-svg-transformer), so
// icons can use currentColor and follow the theme.
config.transformer.babelTransformerPath = require.resolve('react-native-svg-transformer/expo');
config.resolver.assetExts = config.resolver.assetExts.filter((ext) => ext !== 'svg');
config.resolver.sourceExts = [...config.resolver.sourceExts, 'svg'];

module.exports = config;
