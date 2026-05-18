const fs = require('fs');
const path = require('path');

// Minimal valid 1024x1024 PNG (solid purple #7B2FBE) - using a 1x1 scaled approach
// For prebuild we just need valid PNGs, actual icons can be replaced later

const { createCanvas } = (() => {
  try { return require('canvas'); } catch(e) { return { createCanvas: null }; }
})();

// Generate a minimal valid PNG without external deps
// PNG signature + IHDR + IDAT + IEND for a 1x1 purple pixel
function createMinimalPNG(width, height) {
  // We'll use a simpler approach: create a valid PNG with node's built-in zlib
  const zlib = require('zlib');
  
  // PNG signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  
  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 2; // color type (RGB)
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace
  const ihdr = makeChunk('IHDR', ihdrData);
  
  // IDAT chunk - raw image data
  // Each row: filter byte (0) + RGB pixels
  const rowSize = 1 + width * 3;
  const rawData = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const offset = y * rowSize;
    rawData[offset] = 0; // no filter
    for (let x = 0; x < width; x++) {
      const px = offset + 1 + x * 3;
      rawData[px] = 0x7B;     // R
      rawData[px + 1] = 0x2F; // G
      rawData[px + 2] = 0xBE; // B
    }
  }
  const compressed = zlib.deflateSync(rawData);
  const idat = makeChunk('IDAT', compressed);
  
  // IEND chunk
  const iend = makeChunk('IEND', Buffer.alloc(0));
  
  return Buffer.concat([signature, ihdr, idat, iend]);
}

function makeChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, 'ascii');
  const crcData = Buffer.concat([typeBuffer, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcData), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0);
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

const outDir = path.join(__dirname, '..', 'assets', 'images');
fs.mkdirSync(outDir, { recursive: true });

// icon.png - 1024x1024
fs.writeFileSync(path.join(outDir, 'icon.png'), createMinimalPNG(1024, 1024));
// adaptive-icon.png - 1024x1024
fs.writeFileSync(path.join(outDir, 'adaptive-icon.png'), createMinimalPNG(1024, 1024));
// splash.png - 1284x2778
fs.writeFileSync(path.join(outDir, 'splash.png'), createMinimalPNG(1284, 2778));

console.log('Placeholder icons generated successfully!');
