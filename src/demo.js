import fs from 'node:fs';
import { compress, decompress } from './index.js';

// Convert any binary file to image
const data = fs.readFileSync('D:/Downloads/data.7z');

let time = Date.now();
const compressed = await compress(data, false);
console.log('Compression time:', Date.now() - time, 'ms');

fs.writeFileSync('./demo.png', compressed);

time = Date.now();
const decompressed = await decompress(compressed, false);
console.log('Decompression time:', Date.now() - time, 'ms');

fs.writeFileSync('./demo.decompressed.7z', decompressed);
