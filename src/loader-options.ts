import path from "node:path";
import type { LoadLibraryOptions } from "@flowscripter/bun-ffi-loader";
import packageJson from "../package.json";

export const DEV_BUILD_ENV_VAR = "FLOWSCRIPTER_HASH_NATIVE_DEV_BUILD";

const PACKAGE_ROOT = path.resolve(import.meta.dirname, "..");

/**
 * Options for `loadLibrary`: download from this release with sha256 verification, and use the
 * package's own `target/release` build only when `FLOWSCRIPTER_HASH_NATIVE_DEV_BUILD=1`.
 */
export function buildLoaderOptions(
  env: Record<string, string | undefined> = process.env,
  packageRoot: string = PACKAGE_ROOT,
): LoadLibraryOptions {
  return {
    baseUri: packageJson.ffiLibBaseUri,
    releaseDir: env[DEV_BUILD_ENV_VAR] === "1" ? path.join(packageRoot, "target", "release") : null,
    verifySha256: true,
  };
}
