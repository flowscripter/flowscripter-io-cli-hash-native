# flowscripter-io-cli-hash-native

[![version](https://raw.githubusercontent.com/flowscripter/flowscripter-io-cli-hash-native/badges/version.svg)](https://github.com/flowscripter/flowscripter-io-cli-hash-native/releases)
[![build](https://github.com/flowscripter/flowscripter-io-cli-hash-native/actions/workflows/release-bun-rust-library.yml/badge.svg?branch=main)](https://github.com/flowscripter/flowscripter-io-cli-hash-native/actions/workflows/release-bun-rust-library.yml?query=branch%3Amain+is%3Asuccess)
[![coverage](https://raw.githubusercontent.com/flowscripter/flowscripter-io-cli-hash-native/badges/coverage.svg)](https://github.com/flowscripter/flowscripter-io-cli-hash-native/blob/badges/coverage.md)
[![docs](https://raw.githubusercontent.com/flowscripter/flowscripter-io-cli-hash-native/badges/docs.svg)](https://flowscripter.github.io/flowscripter-io-cli-hash-native/index.html)
[![rust doc](https://img.shields.io/docsrs/flowscripter_io_cli_hash_native)](https://docs.rs/flowscripter_io_cli_hash_native)
[![license](https://raw.githubusercontent.com/flowscripter/flowscripter-io-cli-hash-native/badges/license.svg)](https://github.com/flowscripter/flowscripter-io-cli-hash-native/blob/main/LICENSE)

> Rust-backed sha256 hasher for [flowscripter-io-cli](https://github.com/flowscripter/flowscripter-io-cli), exposed via Bun FFI

## Bun Module Usage

Add the module:

`bun add @flowscripter/flowscripter-io-cli-hash-native`

Use the module:

```typescript
import {
  initNativeLib,
  Sha256Hasher,
} from "@flowscripter/flowscripter-io-cli-hash-native";

await initNativeLib();

const hasher = new Sha256Hasher();
hasher.update(new TextEncoder().encode("hello"));
const digest = hasher.final();
```

`initNativeLib()` installs the native library into `~/.flowscripter/lib/flowscripter_io_cli_hash_native/<version>/` by default, where `<version>` is this package's version. Pass `installDir` to use another folder, for example when the package is compiled into an executable (`bun build --compile`), where the package's own folder is virtual:

```typescript
await initNativeLib({ installDir: "/home/me/.my-cli/lib" });
```

## Development

Install dependencies:

`bun install`

Build (produces `dist/` for Node.js and TypeScript consumers; Bun uses raw source directly):

`bun run build`

Test:

`cargo test`

`cargo build --release && FLOWSCRIPTER_HASH_NATIVE_DEV_BUILD=1 bun test`

By default the native library is loaded from `~/.flowscripter/lib/flowscripter_io_cli_hash_native/<version>/`, or the same folder under the `installDir` passed to `initNativeLib()` (downloaded from the release if missing or if it does not match its checksum). Setting `FLOWSCRIPTER_HASH_NATIVE_DEV_BUILD=1` makes the package prefer its own `target/release` build instead (passed to the loader as `releaseDir`; without the variable `releaseDir` is `null`).

Format:

`bun fmt && cargo fmt`

Format check:

`bun fmt --check && cargo fmt -- --check`

Lint (warnings fail the check):

`bun lint --max-warnings=0 index.ts src/ tests/`

Formatting and linting use Bun's built-in `bun fmt` and `bun lint` with their default style and rules. Lint warnings fail the check, as they do in CI.

Generate HTML API Documentation:

`bunx typedoc index.ts`

## Documentation

### Overview

<!-- api-doc-links: ignore version -->

[`Sha256Hasher`](https://flowscripter.github.io/flowscripter-io-cli-hash-native/classes/Sha256Hasher.html) wraps a native Rust `sha2` implementation behind three `extern "C"` functions ([`hasher_init`](https://docs.rs/flowscripter_io_cli_hash_native/latest/flowscripter_io_cli_hash_native/fn.hasher_init.html), [`hasher_update`](https://docs.rs/flowscripter_io_cli_hash_native/latest/flowscripter_io_cli_hash_native/fn.hasher_update.html), [`hasher_final`](https://docs.rs/flowscripter_io_cli_hash_native/latest/flowscripter_io_cli_hash_native/fn.hasher_final.html)) loaded via `bun:ffi`'s `dlopen`.

Importing the package has no side effects. `initNativeLib()` must be awaited before the first [`Sha256Hasher`](https://flowscripter.github.io/flowscripter-io-cli-hash-native/classes/Sha256Hasher.html) is created: it finds, downloads, verifies and opens the native library once, using [`loadLibrary`](https://flowscripter.github.io/bun-ffi-loader/variables/loadLibrary.html) from [@flowscripter/bun-ffi-loader](https://github.com/flowscripter/bun-ffi-loader) with `verifyProvenance` set to this repository and the org's `release-bun-rust-library.yml` workflow, the release URL in `package.json`'s `ffiLibBaseUri` and `package.json`'s `version`.

Each release publishes a Sigstore provenance bundle, `<library file>.sigstore.json`, next to every native library. On download the loader verifies the bundle against Sigstore's public-good trust root, checks that it was signed by `flowscripter/.github/.github/workflows/release-bun-rust-library.yml` for `flowscripter/flowscripter-io-cli-hash-native`, and checks the library's sha256 against the attested digest before renaming it into the install folder (`installDir`, default `~/.flowscripter/lib`) along with a `.shasum` holding that digest. An installed library is checked offline against its `.shasum` before it is used (the loader skips the rehash while the file's stat matches its `.verified` stamp), and one that fails is downloaded again. `initNativeLib()` rejects with the loader's [`LibraryNotFoundError`](https://flowscripter.github.io/bun-ffi-loader/classes/LibraryNotFoundError.html) if the library cannot be obtained, its bundle is missing, or a download fails verification. The `target/release` dev build is not verified.

Each package version installs its own copy, so an upgrade downloads the new release's library even when an older one is installed, and the loader then removes the older version folders and any unversioned copy (best effort). The Rust library exports `version()`, returning its crate version as a static NUL-terminated string. The loader calls it on the installed copy and rejects with an error naming both versions if it differs from the package version. The `target/release` dev build is not checked.

`update()` accepts a JS-owned `Uint8Array` and passes a raw pointer straight into the synchronous Rust call using `bun:ffi`'s `ptr()` - no further copy is made once the bytes are in JS memory.

`updatePointer()` accepts an already-raw pointer/length pair - for example a chunk that originated from a native source and never had a JS-owned copy - and passes it straight through to the Rust call with no copy at all.

The resulting 32-byte digest is copied back to JS by `final()`, which is negligible in size regardless of how much data was hashed.

### API

Link to auto-generated API docs:

[API Documentation](https://flowscripter.github.io/flowscripter-io-cli-hash-native/index.html)

## Design Records

- [Architecture decision records](design/adr/) for decisions specific to this repo
- [Change specs and plans](design/changes/) from the agentic development workflow

## License

MIT © Flowscripter
