# flowscripter-io-cli-hash-native

Rust `cdylib` sha256 hasher exposed to Bun via `bun:ffi`. Project type: Bun + Rust FFI library.

## Native Library Loading

- `initNativeLib()` in `src/lib.ts` loads the library with `loadLibrary` from `@flowscripter/bun-ffi-loader`. There is no repo-specific lookup, download or `dlopen` code.
- `initNativeLib(options?: { installDir?: string })`: `installDir` is passed to the loader only when given; otherwise the loader default `~/.flowscripter/lib` applies. `moduleDir` is not used: this package is compiled into the `flowscripter-io-cli` binary, where `import.meta.dir` is the virtual `/$bunfs` folder, so the host passes `installDir` (`~/.flowscripter-io-cli/lib`). Only the first call's options take effect.
- `src/loader-options.ts` builds the loader options (`buildLoaderOptions(options, env, packageRoot)`): `baseUri` from `package.json` `ffiLibBaseUri`, `verifyProvenance: { repository: "flowscripter/flowscripter-io-cli-hash-native", workflow: "flowscripter/.github/.github/workflows/release-bun-rust-library.yml" }` (needs loader `^1.5.0`; verifies the `<asset>.sigstore.json` bundle on download and stores the attested digest as `.shasum`; no `verifySha256`, which it implies; renaming the reusable release workflow needs this changed), `version` from `package.json` `version` (installs to `<installDir>/flowscripter_io_cli_hash_native/<version>/`, removes other installed versions after a download, and checks the installed copy's `version()`), `installDir` when given, and `releaseDir` set to the package's `target/release` only when `FLOWSCRIPTER_HASH_NATIVE_DEV_BUILD=1` (otherwise `null`, so a cwd `target/release` is never picked up).
- `src/loader-options.ts` is not exported from `index.ts`.
- `src/lib.rs` exports `version()` (no arguments, pointer to the static NUL-terminated `CARGO_PKG_VERSION`) for the loader's version check. The release workflow bumps `Cargo.toml` and `package.json` to the same version; keep them equal.
- No `bun build --compile` embedding (`embedded` option) is used.

## Checks

- `cargo build --release && FLOWSCRIPTER_HASH_NATIVE_DEV_BUILD=1 bun test`
- `cargo test`, `cargo fmt -- --check`, `cargo clippy`
- `bunx tsc --noEmit`, `bun lint --max-warnings=0 index.ts src/ tests/`, `bun fmt --check` (and `cargo fmt -- --check`)
- Running without the env var downloads from the release in `ffiLibBaseUri`; a release with no native assets or no `.sigstore.json` bundles (releases before v2.2.4) makes that fail with `LibraryNotFoundError`.

## README API Doc Links

- Exported names in `README.md` prose link to typedoc (TS) or docs.rs (Rust). After `bunx typedoc index.ts` and `cargo doc --no-deps`, run `python3 -I ~/projects/flowscripter/.github/actions/api-doc-links/api_doc_links.py --fix` from the repo root (see the API Doc Links section of the `.github` README). `version` is opted out in `README.md`: there it means the `package.json` field, not the Rust `version()` function.
