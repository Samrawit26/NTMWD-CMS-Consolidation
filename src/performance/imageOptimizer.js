'use strict';

// Image optimization (acceptance criterion 2): a real nearest-neighbour
// downsample, operating on a raw RGB pixel array rather than a decoded
// JPEG/PNG -- this environment has no image-codec library (sharp/libvips)
// installed and no network access to add one, the same kind of gap
// STORY-001 hit with placeholder domains and STORY-013 hit with its demo
// credential store. The algorithm itself is real and verifiable; only the
// input format is a stand-in for a decoded photo.
function optimizeImage({ width, height, pixels }, { scale = 0.5 } = {}) {
  if (!Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0) {
    throw new TypeError('optimizeImage requires positive integer width and height');
  }
  if (!Array.isArray(pixels) || pixels.length !== width * height * 3) {
    throw new TypeError(`optimizeImage requires ${width * height * 3} pixel values (RGB), got ${Array.isArray(pixels) ? pixels.length : typeof pixels}`);
  }
  if (!(scale > 0 && scale <= 1)) {
    throw new RangeError('optimizeImage scale must be a number in (0, 1]');
  }

  const newWidth = Math.max(1, Math.round(width * scale));
  const newHeight = Math.max(1, Math.round(height * scale));
  const newPixels = new Array(newWidth * newHeight * 3);

  for (let y = 0; y < newHeight; y += 1) {
    const srcY = Math.min(height - 1, Math.floor(y / scale));
    for (let x = 0; x < newWidth; x += 1) {
      const srcX = Math.min(width - 1, Math.floor(x / scale));
      const srcIdx = (srcY * width + srcX) * 3;
      const dstIdx = (y * newWidth + x) * 3;
      newPixels[dstIdx] = pixels[srcIdx];
      newPixels[dstIdx + 1] = pixels[srcIdx + 1];
      newPixels[dstIdx + 2] = pixels[srcIdx + 2];
    }
  }

  return {
    width: newWidth,
    height: newHeight,
    pixels: newPixels,
    originalBytes: pixels.length,
    optimizedBytes: newPixels.length,
    savedBytes: pixels.length - newPixels.length,
  };
}

module.exports = { optimizeImage };
