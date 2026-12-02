const fs = require('fs');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

// Canonicalize Windows drive-letter casing (c:\ -> C:\) so Metro's file map
// matches require.resolve() paths regardless of shell cwd casing.
const projectRoot = fs.realpathSync.native(__dirname);
const canon = p => {
  try {
    return fs.realpathSync.native(p);
  } catch {
    return p;
  }
};

const defaultConfig = getDefaultConfig(projectRoot);

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  projectRoot,
  resolver: {
    emptyModulePath: canon(defaultConfig.resolver.emptyModulePath),
  },
  serializer: {
    getPolyfills: () => defaultConfig.serializer.getPolyfills().map(canon),
    getModulesRunBeforeMainModule: () =>
      defaultConfig.serializer.getModulesRunBeforeMainModule().map(canon),
  },
  transformer: {
    asyncRequireModulePath: canon(
      defaultConfig.transformer.asyncRequireModulePath,
    ),
    babelTransformerPath: canon(defaultConfig.transformer.babelTransformerPath),
  },
};

module.exports = mergeConfig(defaultConfig, config);
