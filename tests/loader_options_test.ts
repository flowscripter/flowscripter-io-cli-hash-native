import { describe, expect, test } from "bun:test";
import os from "node:os";
import path from "node:path";
import packageJson from "../package.json";
import {
  buildLoaderOptions,
  DEV_BUILD_ENV_VAR,
} from "../src/loader-options.ts";

describe("buildLoaderOptions", () => {
  test("downloads from this release with provenance verification", () => {
    const options = buildLoaderOptions({}, {});
    expect(options.baseUri).toBe(packageJson.ffiLibBaseUri);
    expect(options.verifyProvenance).toEqual({
      repository: "flowscripter/flowscripter-io-cli-hash-native",
      workflow:
        "flowscripter/.github/.github/workflows/release-bun-rust-library.yml",
    });
    expect("verifySha256" in options).toBe(false);
  });

  test("expects the package version", () => {
    expect(buildLoaderOptions({}, {}).version).toBe(packageJson.version);
  });

  test("skips the release build by default", () => {
    expect(buildLoaderOptions({}, {}).releaseDir).toBeNull();
  });

  test("skips the release build for values other than 1", () => {
    expect(
      buildLoaderOptions({}, { [DEV_BUILD_ENV_VAR]: "true" }).releaseDir,
    ).toBeNull();
  });

  test("uses the package's release build when enabled", () => {
    expect(
      buildLoaderOptions({}, { [DEV_BUILD_ENV_VAR]: "1" }, "/pkg").releaseDir,
    ).toBe(path.join("/pkg", "target", "release"));
  });

  test("leaves installDir to the loader's default when not given", () => {
    expect("installDir" in buildLoaderOptions({}, {})).toBe(false);
    expect("installDir" in buildLoaderOptions(undefined, {})).toBe(false);
  });

  test("passes installDir to the loader when given", () => {
    expect(buildLoaderOptions({ installDir: "/cli/lib" }, {}).installDir).toBe(
      "/cli/lib",
    );
  });

  test("default package root is absolute and independent of the working directory", () => {
    const original = process.cwd();
    try {
      process.chdir(os.tmpdir());
      const releaseDir = buildLoaderOptions(
        {},
        { [DEV_BUILD_ENV_VAR]: "1" },
      ).releaseDir!;
      expect(path.isAbsolute(releaseDir)).toBe(true);
      expect(releaseDir).toBe(
        path.resolve(import.meta.dirname, "..", "target", "release"),
      );
    } finally {
      process.chdir(original);
    }
  });
});
