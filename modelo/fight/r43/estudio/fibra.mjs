// Textura de fibras ao longo das mechas. A faixa branca mantém intactas as peças sem cabelo.
export async function fibra(doc, sharp) {
  const width = 1536,
    height = 256,
    data = Buffer.alloc(width * height, 255);
  const { sin, cos, PI } = Math;
  for (let j = 12; j < height - 12; j++) {
    const y = j / height;
    for (let i = 0; i < width; i++) {
      const x = (i / width) * PI * 2;
      const w = x + 0.027 * sin(y * 6 + x * 3) + 0.019 * cos(x * 5 - y * 4) + 0.009 * sin(8 * x + 7 * y);
      const v =
        0.78 +
        0.105 * sin(33 * w + 1.3 * sin(12 * w - 4 * y)) +
        0.095 * cos(65 * w + 4 * y) +
        0.072 * cos(117 * w + 5 * y) +
        0.059 * sin(143 * w - 6 * y) +
        0.05 * sin(217 * w + y * 9) +
        0.044 * cos(338 * w - 6 * y);
      data[j * width + i] = Math.min(255, Math.round(255 * Math.pow(0.78 + 0.19 * (v - 0.78), 1 / 2.2)));
    }
  }
  const pixels = await sharp(data, { raw: { width, height, channels: 1 } })
    .png()
    .toBuffer();
  return doc.createTexture('Fibras').setImage(pixels).setMimeType('image/png');
}
