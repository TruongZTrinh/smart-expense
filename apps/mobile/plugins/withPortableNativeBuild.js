const { withProjectBuildGradle } = require("expo/config-plugins");
const begin = "// BEGIN TPT PORTABLE NATIVE BUILD";
const end = "// END TPT PORTABLE NATIVE BUILD";
const block = `
${begin}
// Generated from plugins/withPortableNativeBuild.js; no machine-specific paths.
// React Native's default task inputs omit workspace packages outside mobile/.
subprojects { tptProject ->
    tptProject.tasks.configureEach { tptTask ->
        if (tptTask.name == "createBundleReleaseJsAndAssets") {
            tptTask.inputs.dir(new File(rootDir, "../../../packages/core/src"))
                .withPropertyName("tptSharedCoreSource")
                .withPathSensitivity(org.gradle.api.tasks.PathSensitivity.RELATIVE)
        }
    }
}

// A short staging root and CMake hashing avoid Windows' native-tool path limit.
if (System.getProperty("os.name").toLowerCase().contains("windows")) {
    def tptRoot = System.getenv("TPT_NATIVE_CACHE_ROOT")
    def tptCache = tptRoot ? new File(tptRoot) : new File(rootDir.toPath().root.toFile(), ".tpt-native")
    def tptIdentity = rootDir.canonicalPath.digest("SHA-256").substring(0, 12)
    def tptConfigure = { tptProject ->
        def tptAndroid = tptProject.extensions.getByName("android")
        tptAndroid.externalNativeBuild.cmake.buildStagingDirectory = new File(tptCache, tptProject.name + "-" + tptIdentity)
        tptAndroid.defaultConfig.externalNativeBuild.cmake.arguments.add("-DCMAKE_OBJECT_PATH_MAX=240")
    }
    subprojects { tptProject ->
        tptProject.pluginManager.withPlugin("com.android.application") { tptConfigure(tptProject) }
        tptProject.pluginManager.withPlugin("com.android.library") { tptConfigure(tptProject) }
    }
}
${end}
`;
function configure(contents) {
  const start = contents.indexOf(begin);
  if (start >= 0) {
    const finish = contents.indexOf(end, start);
    if (finish < 0) throw Error("Incomplete portable native build block.");
    contents = contents.slice(0, start) + contents.slice(finish + end.length);
  }
  // Register before Expo/React root plugins can evaluate Android subprojects.
  const anchor = contents.search(/^apply plugin:/m);
  if (anchor < 0) throw Error("Cannot locate root Android plugin application.");
  return (
    contents.slice(0, anchor).trimEnd() +
    "\n" +
    block +
    "\n" +
    contents.slice(anchor).trim() +
    "\n"
  );
}
module.exports = (config) =>
  withProjectBuildGradle(config, (result) => {
    result.modResults.contents = configure(result.modResults.contents);
    return result;
  });
module.exports.configure = configure;
