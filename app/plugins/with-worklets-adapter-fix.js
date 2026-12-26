// Works around an Expo SDK 58 bug that breaks native iOS builds.
//
// react-native-worklets 0.15 requires every pod that includes its C++ API to
// define WORKLETS_STABLE_API_TARGET. Reanimated and Gesture Handler do, but
// expo-modules-core 58.2.4's ExpoModulesWorkletsAdapter.podspec doesn't, so
// `expo run:ios` fails with:
//   StableApi.h: Define WORKLETS_STABLE_API_TARGET as a SemVer string ...
//
// This adds the same define Reanimated uses ("0.14.0") to that one target from
// the Podfile's post_install hook. It runs on every prebuild, so the generated
// ios/ folder never needs hand edits. Remove it once expo-modules-core sets
// the flag itself (check its ExpoModulesWorkletsAdapter.podspec).
const { withPodfile } = require('expo/config-plugins');

const MARKER = '# [with-worklets-adapter-fix]';
const SNIPPET = `
    ${MARKER} see app/plugins/with-worklets-adapter-fix.js
    installer.pods_project.targets.each do |target|
      next unless target.name == 'ExpoModulesWorkletsAdapter'
      target.build_configurations.each do |build_config|
        %w[OTHER_CFLAGS OTHER_CPLUSPLUSFLAGS].each do |key|
          build_config.build_settings[key] = '$(inherited) -DWORKLETS_STABLE_API_TARGET=\\"0.14.0\\"'
        end
      end
    end
`;

module.exports = function withWorkletsAdapterFix(config) {
  return withPodfile(config, (cfg) => {
    const podfile = cfg.modResults.contents;
    if (!podfile.includes(MARKER)) {
      const hook = 'post_install do |installer|';
      if (!podfile.includes(hook)) throw new Error('with-worklets-adapter-fix: no post_install hook in the Podfile');
      cfg.modResults.contents = podfile.replace(hook, hook + SNIPPET);
    }
    return cfg;
  });
};
