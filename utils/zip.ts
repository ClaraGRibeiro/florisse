export type ZipEntry = {
  name: string;
  data: Uint8Array;
};

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);

  for (let index = 0; index < 256; index++) {
    let value = index;

    for (let bit = 0; bit < 8; bit++) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }

    table[index] = value;
  }

  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;

  for (const byte of data) {
    crc = CRC32_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function dosDateTime(date: Date): { time: number; day: number } {
  const year = Math.max(1980, date.getFullYear());

  return {
    time:
      (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1),
    day:
      ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  };
}

// DataView escreve big-endian por padrão: o ZIP precisa de little-endian.
function writeUint32(view: DataView, position: number, value: number): void {
  view.setUint32(position, value, true);
}

function writeUint16(view: DataView, position: number, value: number): void {
  view.setUint16(position, value, true);
}

/**
 * ZIP mínimo, sem dependência (funciona no navegador e no Node): cada arquivo
 * entra sem compressão — as imagens já vêm comprimidas — só com header local,
 * central directory e EOCD.
 */
export function createZip(entries: ZipEntry[]): Uint8Array<ArrayBuffer> {
  const { time, day } = dosDateTime(new Date());
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];

  let offset = 0;

  for (const entry of entries) {
    const name = new TextEncoder().encode(entry.name);
    const checksum = crc32(entry.data);

    const header = new Uint8Array(30);
    const view = new DataView(header.buffer);
    writeUint32(view, 0, 0x04034b50);
    writeUint16(view, 4, 20);
    writeUint16(view, 6, 0);
    writeUint16(view, 8, 0);
    writeUint16(view, 10, time);
    writeUint16(view, 12, day);
    writeUint32(view, 14, checksum);
    writeUint32(view, 18, entry.data.length);
    writeUint32(view, 22, entry.data.length);
    writeUint16(view, 26, name.length);
    writeUint16(view, 28, 0);

    parts.push(header, name, entry.data);

    const record = new Uint8Array(46);
    const centralView = new DataView(record.buffer);
    writeUint32(centralView, 0, 0x02014b50);
    writeUint16(centralView, 4, 20);
    writeUint16(centralView, 6, 20);
    writeUint16(centralView, 8, 0);
    writeUint16(centralView, 10, 0);
    writeUint16(centralView, 12, time);
    writeUint16(centralView, 14, day);
    writeUint32(centralView, 16, checksum);
    writeUint32(centralView, 20, entry.data.length);
    writeUint32(centralView, 24, entry.data.length);
    writeUint16(centralView, 28, name.length);
    writeUint16(centralView, 30, 0);
    writeUint16(centralView, 32, 0);
    writeUint16(centralView, 34, 0);
    writeUint16(centralView, 36, 0);
    writeUint32(centralView, 38, 0);
    writeUint32(centralView, 42, offset);

    central.push(record, name);

    offset += header.length + name.length + entry.data.length;
  }

  const centralBody = new Uint8Array(
    central.reduce((total, part) => total + part.length, 0),
  );

  let cursor = 0;

  for (const part of central) {
    centralBody.set(part, cursor);
    cursor += part.length;
  }

  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  writeUint32(endView, 0, 0x06054b50);
  writeUint16(endView, 4, 0);
  writeUint16(endView, 6, 0);
  writeUint16(endView, 8, entries.length);
  writeUint16(endView, 10, entries.length);
  writeUint32(endView, 12, centralBody.length);
  writeUint32(endView, 16, offset);
  writeUint16(endView, 20, 0); // length of the zip comment

  const zip = new Uint8Array(offset + centralBody.length + end.length);
  let position = 0;

  for (const part of parts) {
    zip.set(part, position);
    position += part.length;
  }

  zip.set(centralBody, position);
  zip.set(end, position + centralBody.length);

  return zip;
}
