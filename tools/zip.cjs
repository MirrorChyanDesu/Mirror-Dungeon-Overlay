'use strict';
// 标准 zip 写入：路径用 /，文件名按 UTF-8 保存并打上 UTF-8 标记，Windows 资源管理器和其他解压软件都能正确显示中文
const fs = require('fs'), path = require('path'), zlib = require('zlib');

const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function dosTime(d) {
  return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() };
}
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);

/** 把 folder 压缩成 out，压缩包里以 folder 的文件夹名为根 */
function zipFolder(folder, out) {
  const rootName = path.basename(folder);
  const fd = fs.openSync(out, 'w');
  let offset = 0; const central = [];
  const write = b => { fs.writeSync(fd, b); offset += b.length; };
  for (const file of walk(folder)) {
    const name = Buffer.from(rootName + '/' + path.relative(folder, file).split(path.sep).join('/'), 'utf8');
    const data = fs.readFileSync(file);
    const crc = crc32(data);
    let body = zlib.deflateRawSync(data, { level: 6 }); let method = 8;
    if (body.length >= data.length) { body = data; method = 0; }
    if (offset > 0xFFFFFFFF - body.length - 1024) throw Error('压缩包超过 4GB，需要 zip64');
    const { time, date } = dosTime(fs.statSync(file).mtime);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(method, 8);
    local.writeUInt16LE(time, 10); local.writeUInt16LE(date, 12); local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(name.length, 26); local.writeUInt16LE(0, 28);
    const headerOffset = offset;
    write(local); write(name); write(body);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(0x0800, 8); cen.writeUInt16LE(method, 10);
    cen.writeUInt16LE(time, 12); cen.writeUInt16LE(date, 14); cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(body.length, 20); cen.writeUInt32LE(data.length, 24);
    cen.writeUInt16LE(name.length, 28); cen.writeUInt16LE(0, 30); cen.writeUInt16LE(0, 32); cen.writeUInt16LE(0, 34); cen.writeUInt16LE(0, 36);
    cen.writeUInt32LE(0, 38); cen.writeUInt32LE(headerOffset, 42);
    central.push(Buffer.concat([cen, name]));
  }
  const cdStart = offset; for (const c of central) write(c);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length, 8); end.writeUInt16LE(central.length, 10);
  end.writeUInt32LE(offset - cdStart, 12); end.writeUInt32LE(cdStart, 16);
  write(end); fs.closeSync(fd);
  return central.length;
}
module.exports = { zipFolder };
