/**
 * A minimal ZIP writer for the plugin package: Framer's Marketplace takes the built
 * plugin as one `.zip` of the `dist` folder (framer-plugin-tools 1.2.3, `pack`). Deflate entries,
 * no directories entries, no ZIP64 (the plugin is a few hundred kilobytes), a fixed date so the
 * same files always give the same bytes. Written here because the repository pins no ZIP library
 * and the format needed is about fifty lines (APPNOTE.TXT 6.3.3, sections 4.3.7, 4.3.12, 4.3.16).
 */
import { crc32, deflateRawSync } from "node:zlib";

/** One file of the archive. */
export interface ZipEntry {
  /** The path inside the archive, with `/` between folders. */
  readonly name: string;
  readonly data: Uint8Array;
}

/** 1980-01-01 00:00, the earliest date the format holds: entries carry no build time. */
const DOS_TIME = 0;
const DOS_DATE = (0 << 9) | (1 << 5) | 1;
/** Bit 11 of the flags: the name is UTF-8. */
const UTF8_NAMES = 0x0800;
const DEFLATE = 8;
const VERSION = 20;
const LIMIT = 0xffff;

/**
 * Writes a ZIP archive.
 *
 * Inputs: the files, in the order they are stored. Output: the archive's bytes. Errors:
 * `RangeError` for a name that is empty, absolute, has a backslash or a `..` segment, for a
 * repeated name, and for more files or bytes than the plain format holds. Side effects: none.
 */
export function zip(entries: readonly ZipEntry[]): Uint8Array {
  if (entries.length > LIMIT) throw new RangeError("too many files for a plain ZIP archive");
  const seen = new Set<string>();
  const locals: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    if (!isArchivePath(entry.name) || seen.has(entry.name)) {
      throw new RangeError(`not a usable archive path: ${JSON.stringify(entry.name)}`);
    }
    seen.add(entry.name);
    const name = Buffer.from(entry.name, "utf8");
    const packed = deflateRawSync(entry.data);
    const fields = Buffer.alloc(26);
    fields.writeUInt16LE(VERSION, 0);
    fields.writeUInt16LE(UTF8_NAMES, 2);
    fields.writeUInt16LE(DEFLATE, 4);
    fields.writeUInt16LE(DOS_TIME, 6);
    fields.writeUInt16LE(DOS_DATE, 8);
    fields.writeUInt32LE(crc32(entry.data), 10);
    fields.writeUInt32LE(packed.length, 14);
    fields.writeUInt32LE(entry.data.length, 18);
    fields.writeUInt16LE(name.length, 22);
    const local = Buffer.concat([signature(0x04034b50), fields, name, packed]);
    // Comment length, disk number, internal and external attributes (all zero), then the offset.
    const directory = Buffer.alloc(14);
    directory.writeUInt32LE(offset, 10);
    central.push(
      Buffer.concat([signature(0x02014b50), Buffer.from([VERSION, 0]), fields, directory, name]),
    );
    locals.push(local);
    offset += local.length;
  }
  if (offset > 0xffffffff) throw new RangeError("too many bytes for a plain ZIP archive");
  const centralBytes = Buffer.concat(central);
  const end = Buffer.alloc(18);
  end.writeUInt16LE(entries.length, 4);
  end.writeUInt16LE(entries.length, 6);
  end.writeUInt32LE(centralBytes.length, 8);
  end.writeUInt32LE(offset, 12);
  return Buffer.concat([...locals, centralBytes, signature(0x06054b50), end]);
}

function signature(value: number): Buffer {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32LE(value, 0);
  return bytes;
}

function isArchivePath(name: string): boolean {
  return (
    name !== "" &&
    Buffer.byteLength(name, "utf8") <= LIMIT &&
    !name.startsWith("/") &&
    !name.includes("\\") &&
    !name.split("/").some((segment) => segment === "" || segment === "." || segment === "..")
  );
}
