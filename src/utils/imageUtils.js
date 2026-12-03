export function stripWhiteBackground(src, options = {}) {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = pixels.data;
      const w = canvas.width;
      const h = canvas.height;

      const tolerance = options.tolerance ?? 32;
      const edgeTolerance = options.edgeTolerance ?? 48;

      const visited = new Uint8Array(w * h);
      const queue = [];

      function isBackground(r, g, b, a, tol) {
        if (a < 8) return true;
        const brightness = (r + g + b) / 3;
        const spread = Math.max(r, g, b) - Math.min(r, g, b);
        if (spread < tol && brightness > 255 - tol) return true;
        if (spread < tol + 8 && brightness > 240) return true;
        return false;
      }

      function enqueue(x, y) {
        const idx = y * w + x;
        if (visited[idx]) return;
        visited[idx] = 1;
        queue.push(x, y);
      }

      for (let x = 0; x < w; x++) {
        enqueue(x, 0);
        enqueue(x, h - 1);
      }
      for (let y = 0; y < h; y++) {
        enqueue(0, y);
        enqueue(w - 1, y);
      }

      while (queue.length > 0) {
        const y = queue.pop();
        const x = queue.pop();
        const i = (y * w + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];

        if (isBackground(r, g, b, a, edgeTolerance)) {
          data[i + 3] = 0;
          if (x > 0) enqueue(x - 1, y);
          if (x < w - 1) enqueue(x + 1, y);
          if (y > 0) enqueue(x, y - 1);
          if (y < h - 1) enqueue(x, y + 1);
        }
      }

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const a = data[i + 3];
          if (a === 0) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          if (isBackground(r, g, b, a, tolerance)) {
            let neighborBg = 0;
            let total = 0;
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const nx = x + dx, ny = y + dy;
                if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                  total++;
                  const ni = (ny * w + nx) * 4;
                  if (data[ni + 3] === 0) neighborBg++;
                }
              }
            }
            if (neighborBg > 0) {
              const ratio = neighborBg / total;
              data[i + 3] = Math.max(0, Math.min(255, a * (1 - ratio * 1.3)));
            }
          }
        }
      }

      ctx.putImageData(pixels, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    image.onerror = () => resolve(src);
    image.src = src;
  });
}

export function splitSpriteSheet(src, cols, rows) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const w = image.naturalWidth;
      const h = image.naturalHeight;
      const cellW = w / cols;
      const cellH = h / rows;
      const results = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const canvas = document.createElement('canvas');
          canvas.width = cellW;
          canvas.height = cellH;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(image, c * cellW, r * cellH, cellW, cellH, 0, 0, cellW, cellH);
          results.push(canvas.toDataURL('image/png'));
        }
      }
      resolve(results);
    };
    image.onerror = reject;
    image.src = src;
  });
}

export function trySplitConfigs(src, configs) {
  return new Promise((resolve) => {
    let attemptIndex = 0;
    const tryNext = () => {
      if (attemptIndex >= configs.length) {
        resolve(null);
        return;
      }
      const { cols, rows, minNonEmpty = 1 } = configs[attemptIndex++];
      splitSpriteSheet(src, cols, rows).then((splits) => {
        const nonEmpty = splits.filter((s) => s && s.length > 100).length;
        if (nonEmpty >= minNonEmpty) resolve(splits);
        else tryNext();
      }).catch(tryNext);
    };
    tryNext();
  });
}

export function cropImage(src, x, y, w, h) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, x, y, w, h, 0, 0, w, h);
      resolve(canvas.toDataURL('image/png'));
    };
    image.onerror = reject;
    image.src = src;
  });
}
