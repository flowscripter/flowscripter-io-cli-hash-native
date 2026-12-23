import path from "node:path";
import type { LoadLibraryOptions } from "@flowscripter/bun-ffi-loader";
import packageJson from "../package.json";

export const DEV_BUILD_ENV_VAR = "FLOWSCRIPTER_HASH_NATIVE_DEV_BUILD";

const PACKAGE_ROOT = path.resolve(import.meta.dirname, "..");

/** Options for `initNativeLib`. */
export interface InitNativeLibOptions {
  /**
   * Folder the native library is installed into and downloaded to. Defaults to the loader's
   * default, `~/.flowscripter/lib`.
   */
  installDir?: string;
}

/**
 * Options for `loadLibrary`: download from this release with sha256 verification into the
 * folder for this package version under `installDir` when given, check the installed copy's
 * `version()` against the package version, and use the package's own `target/release` build only when
 * `FLOWSCRIPTER_HASH_NATIVE_DEV_BUILD=1`.
 */
export function buildLoaderOptions(
  options: InitNativeLibOptions = {},
  env: Record<string, string | undefined> = process.env,
  packageRoot: string = PACKAGE_ROOT,
): LoadLibraryOptions {
  return {
    baseUri: packageJson.ffiLibBaseUri,
    releaseDir:
      env[DEV_BUILD_ENV_VAR] === "1"
        ? path.join(packageRoot, "target", "release")
        : null,
    verifySha256: true,
    version: packageJson.version,
    ...(options.installDir === undefined
      ? {}
      : { installDir: options.installDir }),
  };
}
