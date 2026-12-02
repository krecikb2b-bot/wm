let cached: string | null = null;

/** Film-grain tile (generated once, ~128px PNG data URL). Animated via a compositor-only transform. */
export function grainDataUrl(): string {
  if (cached) return cached;
  const S = 128;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(S, S);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (Math.random() * 255) | 0;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  cached = c.toDataURL("image/png");
  return cached;
}
