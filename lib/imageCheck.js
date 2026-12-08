// Works out what kind of image a file really is by reading its first bytes
// (its "signature"), instead of trusting the type the browser claims.
// Returns { mime, extension } for JPEG, PNG or WEBP, or null for anything else.
export function detectImageType(buffer) {
  if (!buffer || buffer.length < 12) return null

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', extension: '.jpg' }
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
  if (pngSignature.every((byte, index) => buffer[index] === byte)) {
    return { mime: 'image/png', extension: '.png' }
  }

  // WEBP: "RIFF" ???? "WEBP"
  if (
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { mime: 'image/webp', extension: '.webp' }
  }

  return null
}
