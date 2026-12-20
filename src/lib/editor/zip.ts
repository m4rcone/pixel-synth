import { crc32 } from "./png";

/**
 * A ZIP archive of files stored as they are (no compression: PNGs are
 * deflated already), written here so exports of several files need no
 * library. Names are UTF-8.
 */
export type ZipEntry = { name: string; data: Uint8Array<ArrayBuffer> };

const LOCAL_HEADER = 0x04034b50;
const CENTRAL_HEADER = 0x02014b50;
const END_OF_DIRECTORY = 0x06054b50;
/** Version 2.0: the lowest that lists a UTF-8 name flag's bit as known. */
const VERSION = 20;
/** General purpose bit 11: the name is UTF-8. */
const UTF8 = 0x0800;

/** MS-DOS time and date, as ZIP stores them: two seconds at best. */
function dosTime(date: Date) {
  const time =
    (date.getHours() << 11) |
    (date.getMinutes() << 5) |
    (date.getSeconds() >> 1);
  const day =
    (Math.max(0, date.getFullYear() - 1980) << 9) |
    ((date.getMonth() + 1) << 5) |
    date.getDate();
  return { time, day };
}

export function zipBytes(
  entries: ZipEntry[],
  date = new Date(),
): Uint8Array<ArrayBuffer> {
  const { time, day } = dosTime(date);
  const encoder = new TextEncoder();
  const names = entries.map((entry) => encoder.encode(entry.name));
  const size = entries.reduce(
    (sum, entry, n) => sum + 30 + 46 + 2 * names[n].length + entry.data.length,
    22,
  );
  const out = new Uint8Array(size);
  const view = new DataView(out.buffer);
  let at = 0;
  const u16 = (value: number) => {
    view.setUint16(at, value, true);
    at += 2;
  };
  const u32 = (value: number) => {
    view.setUint32(at, value >>> 0, true);
    at += 4;
  };
  const bytes = (data: Uint8Array) => {
    out.set(data, at);
    at += data.length;
  };

  const offsets: number[] = [];
  const sums: number[] = [];
  /** What the local and the central headers share. */
  const describe = (n: number) => {
    u16(VERSION);
    u16(UTF8);
    u16(0); // Stored.
    u16(time);
    u16(day);
    u32(sums[n]);
    u32(entries[n].data.length);
    u32(entries[n].data.length);
    u16(names[n].length);
    u16(0); // No extra field.
  };

  entries.forEach((entry, n) => {
    offsets[n] = at;
    sums[n] = crc32(entry.data);
    u32(LOCAL_HEADER);
    describe(n);
    bytes(names[n]);
    bytes(entry.data);
  });

  const directory = at;
  entries.forEach((_, n) => {
    u32(CENTRAL_HEADER);
    u16(VERSION);
    describe(n);
    u16(0); // No comment.
    u16(0); // Disk it starts on.
    u16(0); // Internal attributes.
    u32(0); // External attributes.
    u32(offsets[n]);
    bytes(names[n]);
  });

  const length = at - directory;
  u32(END_OF_DIRECTORY);
  u16(0);
  u16(0);
  u16(entries.length);
  u16(entries.length);
  u32(length);
  u32(directory);
  u16(0);
  return out;
}
