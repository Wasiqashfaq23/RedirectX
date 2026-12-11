import type QRCodeStyling from 'qr-code-styling';
export async function renderQR(
  qr: QRCodeStyling,
  config: { size: number; frame: boolean; cta: string; foreground: string; background: string },
  format: 'svg' | 'png',
): Promise<Blob> {
  const raw = await qr.getRawData('svg');
  if (!(raw instanceof Blob)) throw new Error('QR rendering failed');
  let svg = await raw.text();
  if (config.frame) {
    const ns = 'http://www.w3.org/2000/svg';
    const source = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
    const outer = document.createElementNS(ns, 'svg');
    const pad = 24;
    const caption = 48;
    outer.setAttribute('xmlns', ns);
    outer.setAttribute('width', String(config.size + pad * 2));
    outer.setAttribute('height', String(config.size + pad * 2 + caption));
    outer.setAttribute('viewBox', `0 0 ${config.size + pad * 2} ${config.size + pad * 2 + caption}`);
    const background = document.createElementNS(ns, 'rect');
    background.setAttribute('width', '100%');
    background.setAttribute('height', '100%');
    background.setAttribute('rx', '12');
    background.setAttribute('fill', config.background);
    background.setAttribute('stroke', config.foreground);
    background.setAttribute('stroke-width', '8');
    outer.append(background);
    source.setAttribute('x', String(pad));
    source.setAttribute('y', String(pad));
    outer.append(source);
    const text = document.createElementNS(ns, 'text');
    text.setAttribute('x', String((config.size + pad * 2) / 2));
    text.setAttribute('y', String(config.size + pad + 32));
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('font-family', 'Arial, sans-serif');
    text.setAttribute(
      'font-size',
      String(Math.min(24, ((config.size + pad) / Math.max(1, config.cta.length)) * 1.5)),
    );
    text.setAttribute('fill', config.foreground);
    text.textContent = config.cta;
    outer.append(text);
    svg = new XMLSerializer().serializeToString(outer);
  }
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  if (format === 'svg') return blob;
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    context.drawImage(image, 0, 0);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png'),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
