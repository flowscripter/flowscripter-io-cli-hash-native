import { describe, expect, test } from "bun:test";
import { dlopen, FFIType, suffix } from "bun:ffi";
import path from "node:path";
import packageJson from "../package.json";

const libName = "flowscripter_io_cli_hash_native";
const fileName =
  suffix === "dll" ? `${libName}.dll` : `lib${libName}.${suffix}`;

describe("version()", () => {
  test("returns the package version", () => {
    const lib = dlopen(
      path.join(import.meta.dir, "..", "target", "release", fileName),
      {
        version: { args: [], returns: FFIType.cstring },
      },
    );
    try {
      expect(String(lib.symbols.version())).toBe(packageJson.version);
    } finally {
      lib.close();
    }
  });
});
