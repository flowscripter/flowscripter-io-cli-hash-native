# flowscripter-io-cli-hash-native

Rust `cdylib` sha256 hasher exposed to Bun via `bun:ffi`. Project type: Bun + Rust FFI library.

## Native Library Loading

- `initNativeLib()` in `src/lib.ts` loads the library with `loadLibrary` from `@flowscripter/bun-ffi-loader`. There is no repo-specific lookup, download or `dlopen` code.
- `initNativeLib(options?: { installDir?: string })`: `installDir` is passed to the loader only when given; otherwise the loader default `~/.flowscripter/lib` applies. `moduleDir` is not used: this package is compiled into the `flowscripter-io-cli` binary, where `import.meta.dir` is the virtual `/$bunfs` folder, so the host passes `installDir` (`~/.flowscripter-io-cli/lib`). Only the first call's options take effect.
- `src/loader-options.ts` builds the loader options (`buildLoaderOptions(options, env, packageRoot)`): `baseUri` from `package.json` `ffiLibBaseUri`, `verifySha256: true`, `installDir` when given, and `releaseDir` set to the package's `target/release` only when `FLOWSCRIPTER_HASH_NATIVE_DEV_BUILD=1` (otherwise `null`, so a cwd `target/release` is never picked up).
- `src/loader-options.ts` is not exported from `index.ts`.
- No `bun build --compile` embedding (`embedded` option) is used.

## Checks

- `cargo build --release && FLOWSCRIPTER_HASH_NATIVE_DEV_BUILD=1 bun test`
- `cargo test`, `cargo fmt -- --check`, `cargo clippy`
- `bunx tsc --noEmit`, `bunx oxlint index.ts src/ tests/`, `bunx oxfmt --check`
- Running without the env var downloads from the release in `ffiLibBaseUri`; a release with no native assets makes that fail with `LibraryNotFoundError`.
