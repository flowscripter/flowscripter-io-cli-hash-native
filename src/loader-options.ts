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
 * Options for `loadLibrary`: download from this release, verifying the library against its
 * Sigstore provenance bundle (signed by the org's `release-bun-rust-library.yml` workflow for
 * this repository), into the folder for this package version under `installDir` when given,
 * check the installed copy against the attested sha256 and its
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
    verifyProvenance: {
      repository: "flowscripter/flowscripter-io-cli-hash-native",
      workflow:
        "flowscripter/.github/.github/workflows/release-bun-rust-library.yml",
    },
    version: packageJson.version,
    ...(options.installDir === undefined
      ? {}
      : { installDir: options.installDir }),
  };
}
