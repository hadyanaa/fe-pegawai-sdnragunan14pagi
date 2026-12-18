/**
 * Utilitas pemroses gambar client-side untuk membaca file gambar menjadi Data URL
 * serta menghapus latar belakang putih/terang agar Tanda Tangan & Stempel tampak transparan.
 */
export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

export function removeWhiteBackground(dataUrl, threshold = 215) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        const maxDim = 800;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(img, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const px = imgData.data;
        const softEdge = threshold - 35;

        for (let i = 0; i < px.length; i += 4) {
          const r = px[i];
          const g = px[i + 1];
          const b = px[i + 2];
          const a = px[i + 3];
          if (a === 0) continue;

          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const chroma = Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b));
          if (lum > softEdge && chroma < 45) {
            if (lum >= threshold) {
              px[i + 3] = 0;
            } else {
              const alphaRatio = 1 - (lum - softEdge) / (threshold - softEdge);
              px[i + 3] = Math.round(a * alphaRatio);
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
