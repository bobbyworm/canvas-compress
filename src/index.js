import { Canvas, Image, loadImage } from 'skia-canvas';

// Maximum width of image
const MAX_WIDTH = 4096;

/**
 * Encode data in image format (Lossless compression using PNG format).
 *
 * @param {string|Uint8Array|ArrayBuffer} data - Data to be compressed, can be string, Uint8Array or ArrayBuffer.
 * @param {boolean} encode - Whether to encode the result as a base64 string. Default is true.
 * @returns {string|Buffer} If encode is true, returns base64 encoded PNG image data; otherwise returns raw Buffer data.
 */
export function compress(data, encode=true) {
  // Convert input data types to a unified Uint8Array format.
  let bytes;
  if (typeof data === 'string') {
    bytes = new TextEncoder().encode(data);
  } else if (data instanceof Uint8Array) {
    bytes = data;
  } else {
    bytes = new Uint8Array(data);
  }

  // Header 4 bytes: Store original data length (32-bit integer, Big-Endian)
  const len = bytes.length;
  const header = new Uint8Array(4);
  header[0] = (len >> 24) & 0xff;
  header[1] = (len >> 16) & 0xff;
  header[2] = (len >> 8) & 0xff;
  header[3] = len & 0xff;

  // Merge header and data
  const stream = new Uint8Array(4 + bytes.length);
  stream.set(header, 0);
  stream.set(bytes, 4);

  // Calculate image dimensions
  const totalPixels = Math.ceil(stream.length / 3);
  const width = Math.min(totalPixels, MAX_WIDTH);
  const height = Math.ceil(totalPixels / width);

  // Create a canvas and obtain the context
  // Initialize it to fully transparent (Alpha=0), as end marker
  // then get the image data buffer for writing data
  const canvas = new Canvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);
  const imgData = ctx.getImageData(0, 0, width, height);
  const buf = imgData.data;

  // Write the data stream byte by byte into the image pixels
  let i = 0;
  while (i < stream.length) {
    const idx = (i / 3 | 0) * 4; // Calculate pixel index
    buf[idx]     = stream[i++];
    buf[idx + 1] = stream[i++] || 0; // If out of bounds (last pixel incomplete), fill with 0
    buf[idx + 2] = stream[i++] || 0;
    buf[idx + 3] = 255; // Valid data marker
  }

  // Render the processed image data back onto the canvas
  ctx.putImageData(imgData, 0, 0);

  // Based on the encode parameter, determine whether to return base64-encoded PNG data
  // or the original PNG buffer data
  if (encode) {
    return canvas.toDataURL('image/png').match(/,(.*)/)[1];
  } else {
    return canvas.toBuffer('png');
  }
}

/**
 * Decompress image data and return the decompressed content.
 *
 * @param {string|ImageData} data - Input data, can be Base64 encoded PNG image string or image object.
 * @param {boolean} decode - Whether to decode the result as text, default is true. If false, returns raw byte array.
 * @returns {Promise<string|Uint8Array>} Returns decompressed string or byte array, rejects exception object on failure
 */
export function decompress(data, decode=true) {
  return new Promise((resolve, reject) => {
    /**
     * Core logic for processing image data.
     * @param {HTMLImageElement} img - Loaded image object.
     */
    const process = (img) => {
      try {
        // Create Canvas and draw image
        const c = new Canvas(img.width, img.height);
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0);
        const raw = ctx.getImageData(0, 0, c.width, c.height).data;

        // Pre-allocate Buffer: Maximum possible length = total pixels * 3 (R,G,B)
        const buffer = Buffer.alloc(raw.length / 4 * 3);
        let offset = 0;

        // Write data to Buffer
        for (let i = 0; i < raw.length; i += 4) {
          if (raw[i + 3] === 0) break; // Stop when encountering end marker
          buffer[offset++] = raw[i];     // R
          buffer[offset++] = raw[i + 1]; // G
          buffer[offset++] = raw[i + 2]; // B
        }

        // Exception handling
        if (offset < 4) return resolve(new Uint8Array(0));

        // Parse length (first 4 bytes)
        const len = buffer.readUInt32BE(0);

        // Extract result: Start from index 4, take len length
        const result = buffer.subarray(4, 4 + Math.min(len, offset - 4));

        // Decide whether to decode as text based on decode parameter
        resolve(decode ? new TextDecoder().decode(result) : result);
      } catch (e) {
        reject(e);
      }
    };

    // Determine input type and load image through different methods
    if (typeof data === 'string') {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => process(img);
      img.src = `data:image/png;base64,${data}`;
    } else {
      loadImage(data).then(img => process(img)).catch(err => reject(err));
    }
  });
}