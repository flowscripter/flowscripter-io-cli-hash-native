import { dlopen, FFIType, ptr, type Pointer } from "bun:ffi";
import { loadLibrary } from "@flowscripter/bun-ffi-loader";
import {
  buildLoaderOptions,
  type InitNativeLibOptions,
} from "./loader-options.ts";

export type { InitNativeLibOptions } from "./loader-options.ts";

const SYMBOLS = {
  hasher_init: {
    args: [],
    returns: FFIType.ptr,
  },
  hasher_update: {
    args: [FFIType.ptr, FFIType.ptr, FFIType.u64],
    returns: FFIType.void,
  },
  hasher_final: {
    args: [FFIType.ptr, FFIType.ptr],
    returns: FFIType.void,
  },
} as const;

type NativeSymbols = ReturnType<typeof dlopen<typeof SYMBOLS>>["symbols"];

let symbols: NativeSymbols | undefined;

/**
 * Resolve, download (if needed), verify and load the native library with
 * `@flowscripter/bun-ffi-loader`.
 *
 * Must be awaited before using {@link Sha256Hasher}. Safe to call repeatedly; the library is
 * loaded once, and options passed to later calls are ignored. Rejects if the library cannot be
 * obtained or fails checksum verification.
 *
 * Pass `installDir` when the package is compiled into an executable: there `import.meta.dir` is
 * a virtual folder, so the host has to say where the library belongs. Without it the library
 * goes to `~/.flowscripter/lib`.
 */
export async function initNativeLib(
  options: InitNativeLibOptions = {},
): Promise<void> {
  symbols ??= (
    await loadLibrary(
      "flowscripter_io_cli_hash_native",
      SYMBOLS,
      buildLoaderOptions(options),
    )
  ).symbols;
}

export const DIGEST_LENGTH = 32;

/**
 * Incremental sha256 hasher backed by a Rust `cdylib` via `bun:ffi`.
 *
 * `update()` passes a raw pointer into the caller's buffer straight to the
 * synchronous Rust FFI call - a zero-copy handoff for a JS-owned
 * `Uint8Array`, or a pure pointer passthrough for an already Rust-owned
 * buffer (`updatePointer()`).
 */
export class Sha256Hasher {
  #symbols: NativeSymbols;
  #ctx: Pointer | bigint;
  #finalized = false;

  constructor() {
    if (!symbols) {
      throw new Error("Native library not loaded: await initNativeLib() first");
    }
    this.#symbols = symbols;
    const ctx = symbols.hasher_init();
    if (!ctx) {
      throw new Error("Failed to initialise native hasher context");
    }
    this.#ctx = ctx;
  }

  /** Feed a JS-owned buffer into the hash - zero-copy via `bun:ffi`'s `ptr()`. */
  update(data: Uint8Array): void {
    if (this.#finalized) {
      throw new Error("Hasher has already been finalized");
    }
    this.#symbols.hasher_update(this.#ctx, ptr(data), BigInt(data.byteLength));
  }

  /**
   * Feed a chunk already referenced by a raw pointer/length (e.g. a
   * Rust-owned `NativeChunk`) into the hash - no copy at all, not even the
   * `ptr()` lookup `update()` needs for a JS-owned buffer.
   */
  updatePointer(dataPtr: number, length: number): void {
    if (this.#finalized) {
      throw new Error("Hasher has already been finalized");
    }
    this.#symbols.hasher_update(
      this.#ctx,
      dataPtr as unknown as Pointer,
      BigInt(length),
    );
  }

  /** Finalizes the hash and returns the digest. The hasher cannot be reused after this. */
  final(): Uint8Array {
    if (this.#finalized) {
      throw new Error("Hasher has already been finalized");
    }
    this.#finalized = true;
    const out = new Uint8Array(DIGEST_LENGTH);
    this.#symbols.hasher_final(this.#ctx, ptr(out));
    return out;
  }
}
