const $ = (id) => document.getElementById(id);

const els = {
  fileInput: $('fileInput'),
  dropZone: $('dropZone'),
  fileList: $('fileList'),
  clearFilesBtn: $('clearFilesBtn'),
  resetBtn: $('resetBtn'),
  downloadBtn: $('downloadBtn'),
  downloadZipBtn: $('downloadZipBtn'),
  applyBtn: $('applyBtn'),
  targetW: $('targetW'),
  targetH: $('targetH'),
  lockRatio: $('lockRatio'),
  fitMode: $('fitMode'),
  alignX: $('alignX'),
  alignY: $('alignY'),
  transparentPadding: $('transparentPadding'),
  backgroundColor: $('backgroundColor'),
  sampleMode: $('sampleMode'),
  alphaThreshold: $('alphaThreshold'),
  premultiplyAlpha: $('premultiplyAlpha'),
  paletteMode: $('paletteMode'),
  channelOptions: $('channelOptions'),
  channelLevels: $('channelLevels'),
  kmeansOptions: $('kmeansOptions'),
  colorCount: $('colorCount'),
  kmeansIterations: $('kmeansIterations'),
  customOptions: $('customOptions'),
  customPalette: $('customPalette'),
  ditherMode: $('ditherMode'),
  previewScale: $('previewScale'),
  showGrid: $('showGrid'),
  checkerboard: $('checkerboard'),
  alphaValue: $('alphaValue'),
  channelLevelsValue: $('channelLevelsValue'),
  colorCountValue: $('colorCountValue'),
  kmeansIterationsValue: $('kmeansIterationsValue'),
  previewScaleValue: $('previewScaleValue'),
  palettePreview: $('palettePreview'),
  sourceCanvas: $('sourceCanvas'),
  outputCanvas: $('outputCanvas'),
  sourceStage: $('sourceStage'),
  outputStage: $('outputStage'),
  activeName: $('activeName'),
  statusText: $('statusText'),
  metaInfo: $('metaInfo'),
  sourceInfo: $('sourceInfo'),
  outputInfo: $('outputInfo'),
  settingsSummary: $('settingsSummary'),
};

const DEFAULTS = {
  targetW: 64,
  targetH: 64,
  lockRatio: false,
  fitMode: 'cover',
  alignX: 'center',
  alignY: 'center',
  transparentPadding: true,
  backgroundColor: '#ffffff',
  sampleMode: 'area',
  alphaThreshold: 8,
  premultiplyAlpha: true,
  paletteMode: 'none',
  channelLevels: 6,
  colorCount: 16,
  kmeansIterations: 8,
  customPalette: '#000000 #ffffff #ff004d #00e436 #29adff #ffec27',
  ditherMode: 'none',
  previewScale: 8,
  showGrid: true,
  checkerboard: true,
};

const state = {
  images: [],
  activeId: null,
  lastOutputCanvas: null,
  lastPalette: [],
  debounceTimer: null,
  isRendering: false,
};

function clampInt(value, min, max, fallback) {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function setStatus(text) {
  els.statusText.textContent = text;
}

function getActiveImage() {
  return state.images.find((image) => image.id === state.activeId) ?? null;
}

function getOptions() {
  return {
    targetW: clampInt(els.targetW.value, 1, 512, DEFAULTS.targetW),
    targetH: clampInt(els.targetH.value, 1, 512, DEFAULTS.targetH),
    lockRatio: els.lockRatio.checked,
    fitMode: els.fitMode.value,
    alignX: els.alignX.value,
    alignY: els.alignY.value,
    transparentPadding: els.transparentPadding.checked,
    backgroundColor: hexToRgb(els.backgroundColor.value) ?? { r: 255, g: 255, b: 255 },
    sampleMode: els.sampleMode.value,
    alphaThreshold: clampInt(els.alphaThreshold.value, 0, 255, DEFAULTS.alphaThreshold),
    premultiplyAlpha: els.premultiplyAlpha.checked,
    paletteMode: els.paletteMode.value,
    channelLevels: clampInt(els.channelLevels.value, 2, 16, DEFAULTS.channelLevels),
    colorCount: clampInt(els.colorCount.value, 2, 64, DEFAULTS.colorCount),
    kmeansIterations: clampInt(els.kmeansIterations.value, 1, 20, DEFAULTS.kmeansIterations),
    customPalette: parsePalette(els.customPalette.value),
    ditherMode: els.ditherMode.value,
    previewScale: clampInt(els.previewScale.value, 1, 32, DEFAULTS.previewScale),
    showGrid: els.showGrid.checked,
    checkerboard: els.checkerboard.checked,
  };
}

function syncControlDisplays() {
  const options = getOptions();
  els.targetW.value = options.targetW;
  els.targetH.value = options.targetH;
  els.alphaValue.textContent = String(options.alphaThreshold);
  els.channelLevelsValue.textContent = String(options.channelLevels);
  els.colorCountValue.textContent = String(options.colorCount);
  els.kmeansIterationsValue.textContent = String(options.kmeansIterations);
  els.previewScaleValue.textContent = `${options.previewScale}x`;

  els.channelOptions.classList.toggle('hidden', options.paletteMode !== 'channel');
  els.kmeansOptions.classList.toggle('hidden', options.paletteMode !== 'kmeans');
  els.customOptions.classList.toggle('hidden', options.paletteMode !== 'custom');
  els.outputStage.classList.toggle('with-grid', options.showGrid);
  els.sourceStage.classList.toggle('checker', options.checkerboard);
  els.sourceStage.classList.toggle('no-checker', !options.checkerboard);
  els.outputStage.classList.toggle('checker', options.checkerboard);
  els.outputStage.classList.toggle('no-checker', !options.checkerboard);
}

function applyDefaults() {
  els.targetW.value = DEFAULTS.targetW;
  els.targetH.value = DEFAULTS.targetH;
  els.lockRatio.checked = DEFAULTS.lockRatio;
  els.fitMode.value = DEFAULTS.fitMode;
  els.alignX.value = DEFAULTS.alignX;
  els.alignY.value = DEFAULTS.alignY;
  els.transparentPadding.checked = DEFAULTS.transparentPadding;
  els.backgroundColor.value = DEFAULTS.backgroundColor;
  els.sampleMode.value = DEFAULTS.sampleMode;
  els.alphaThreshold.value = DEFAULTS.alphaThreshold;
  els.premultiplyAlpha.checked = DEFAULTS.premultiplyAlpha;
  els.paletteMode.value = DEFAULTS.paletteMode;
  els.channelLevels.value = DEFAULTS.channelLevels;
  els.colorCount.value = DEFAULTS.colorCount;
  els.kmeansIterations.value = DEFAULTS.kmeansIterations;
  els.customPalette.value = DEFAULTS.customPalette;
  els.ditherMode.value = DEFAULTS.ditherMode;
  els.previewScale.value = DEFAULTS.previewScale;
  els.showGrid.checked = DEFAULTS.showGrid;
  els.checkerboard.checked = DEFAULTS.checkerboard;
  syncControlDisplays();
  requestRender();
}

async function handleFiles(fileList) {
  const files = [...fileList].filter((file) => file.type.startsWith('image/'));
  if (files.length === 0) return;

  setStatus('이미지를 읽는 중입니다.');
  const loaded = [];
  for (const file of files) {
    try {
      const bitmap = await createImageBitmap(file);
      loaded.push({
        id: globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
        file,
        name: file.name,
        size: file.size,
        bitmap,
      });
    } catch (error) {
      console.error(error);
      alert(`${file.name} 파일을 읽지 못했습니다.`);
    }
  }

  state.images.push(...loaded);
  if (!state.activeId && loaded.length > 0) state.activeId = loaded[0].id;
  renderFileList();
  updateButtons();
  renderSourcePreview();
  requestRender();
}

function renderFileList() {
  els.fileList.innerHTML = '';
  for (const image of state.images) {
    const li = document.createElement('li');
    li.classList.toggle('active', image.id === state.activeId);

    const label = document.createElement('button');
    label.type = 'button';
    label.className = 'text-button';
    label.title = image.name;
    label.innerHTML = `<span class="file-name">${escapeHtml(image.name)}</span><span class="file-size">${formatBytes(image.size)} · ${image.bitmap.width}×${image.bitmap.height}</span>`;
    label.addEventListener('click', () => {
      state.activeId = image.id;
      renderFileList();
      renderSourcePreview();
      requestRender();
    });

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '삭제';
    remove.addEventListener('click', () => removeImage(image.id));

    li.append(label, remove);
    els.fileList.append(li);
  }
}

function removeImage(id) {
  const index = state.images.findIndex((image) => image.id === id);
  if (index < 0) return;
  state.images[index].bitmap.close?.();
  state.images.splice(index, 1);
  if (state.activeId === id) state.activeId = state.images[0]?.id ?? null;
  renderFileList();
  updateButtons();
  renderSourcePreview();
  requestRender();
}

function clearFiles() {
  for (const image of state.images) image.bitmap.close?.();
  state.images = [];
  state.activeId = null;
  state.lastOutputCanvas = null;
  els.sourceCanvas.width = 1;
  els.sourceCanvas.height = 1;
  els.outputCanvas.width = 1;
  els.outputCanvas.height = 1;
  els.activeName.textContent = '이미지를 업로드하세요';
  els.metaInfo.textContent = '-';
  els.sourceInfo.textContent = '-';
  els.outputInfo.textContent = '-';
  els.palettePreview.innerHTML = '';
  renderFileList();
  updateButtons();
  renderSettingsSummary();
  setStatus('로컬 브라우저에서만 처리됩니다.');
}

function updateButtons() {
  const hasImages = state.images.length > 0;
  els.applyBtn.disabled = !hasImages;
  els.downloadBtn.disabled = !state.lastOutputCanvas;
  els.downloadZipBtn.disabled = !hasImages;
}

function renderSourcePreview() {
  const image = getActiveImage();
  if (!image) return;

  const maxSide = 640;
  const scale = Math.min(1, maxSide / Math.max(image.bitmap.width, image.bitmap.height));
  const w = Math.max(1, Math.round(image.bitmap.width * scale));
  const h = Math.max(1, Math.round(image.bitmap.height * scale));
  els.sourceCanvas.width = w;
  els.sourceCanvas.height = h;
  const ctx = els.sourceCanvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(image.bitmap, 0, 0, w, h);

  els.activeName.textContent = image.name;
  els.sourceInfo.textContent = `${image.bitmap.width}×${image.bitmap.height}`;
  els.metaInfo.textContent = `${formatBytes(image.size)}`;
}

function requestRender() {
  syncControlDisplays();
  clearTimeout(state.debounceTimer);
  state.debounceTimer = setTimeout(() => {
    renderActiveImage().catch((error) => {
      console.error(error);
      setStatus('변환 중 오류가 발생했습니다.');
    });
  }, 120);
}

async function renderActiveImage() {
  const image = getActiveImage();
  if (!image) {
    renderSettingsSummary();
    updateButtons();
    return;
  }

  if (state.isRendering) return;
  state.isRendering = true;
  setStatus('변환 중입니다.');

  try {
    const options = getOptions();
    const result = processBitmap(image.bitmap, options);
    state.lastOutputCanvas = result.canvas;
    state.lastPalette = result.palette;
    drawOutputPreview(result.canvas, options.previewScale);
    renderPalette(result.palette);
    renderSettingsSummary();
    els.outputInfo.textContent = `${options.targetW}×${options.targetH} · ${options.sampleMode}`;
    setStatus('변환 완료.');
  } finally {
    state.isRendering = false;
    updateButtons();
  }
}

function processBitmap(bitmap, options) {
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = bitmap.width;
  srcCanvas.height = bitmap.height;
  const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  srcCtx.clearRect(0, 0, bitmap.width, bitmap.height);
  srcCtx.drawImage(bitmap, 0, 0);
  const srcImage = srcCtx.getImageData(0, 0, bitmap.width, bitmap.height);

  const output = document.createElement('canvas');
  output.width = options.targetW;
  output.height = options.targetH;
  const outCtx = output.getContext('2d', { willReadFrequently: true });
  const outData = outCtx.createImageData(options.targetW, options.targetH);

  const transform = getFitTransform(bitmap.width, bitmap.height, options);
  const bg = options.backgroundColor;

  for (let y = 0; y < options.targetH; y += 1) {
    for (let x = 0; x < options.targetW; x += 1) {
      const idx = (y * options.targetW + x) * 4;
      const rect = mapDestPixelToSourceRect(x, y, transform, bitmap.width, bitmap.height);
      let color;
      if (!rect) {
        color = options.transparentPadding ? { r: 0, g: 0, b: 0, a: 0 } : { r: bg.r, g: bg.g, b: bg.b, a: 255 };
      } else if (options.sampleMode === 'nearest') {
        color = sampleNearest(srcImage.data, bitmap.width, bitmap.height, rect.centerX, rect.centerY);
      } else if (options.sampleMode === 'center') {
        color = sampleCenter(srcImage.data, bitmap.width, bitmap.height, rect.centerX, rect.centerY);
      } else if (options.sampleMode === 'bilinear') {
        color = sampleBilinear(srcImage.data, bitmap.width, bitmap.height, rect.centerX, rect.centerY);
      } else {
        color = sampleAreaAverage(srcImage.data, bitmap.width, bitmap.height, rect.x0, rect.y0, rect.x1, rect.y1, options.premultiplyAlpha);
      }

      if (!options.transparentPadding && color.a < 255) {
        color = compositeOver(color, bg);
      }
      if (color.a < options.alphaThreshold) {
        color = { r: 0, g: 0, b: 0, a: 0 };
      }

      outData.data[idx + 0] = color.r;
      outData.data[idx + 1] = color.g;
      outData.data[idx + 2] = color.b;
      outData.data[idx + 3] = color.a;
    }
  }

  const palette = buildPalette(outData, options);
  applyPalette(outData, palette, options);
  outCtx.putImageData(outData, 0, 0);

  return { canvas: output, palette };
}

function getFitTransform(srcW, srcH, options) {
  let drawW = options.targetW;
  let drawH = options.targetH;
  let scale;

  if (options.fitMode === 'contain') {
    scale = Math.min(options.targetW / srcW, options.targetH / srcH);
    drawW = srcW * scale;
    drawH = srcH * scale;
  } else if (options.fitMode === 'cover') {
    scale = Math.max(options.targetW / srcW, options.targetH / srcH);
    drawW = srcW * scale;
    drawH = srcH * scale;
  }

  const offsetX = alignOffset(options.targetW, drawW, options.alignX);
  const offsetY = alignOffset(options.targetH, drawH, options.alignY);
  return { drawW, drawH, offsetX, offsetY };
}

function alignOffset(frame, content, align) {
  if (align === 'left' || align === 'top') return 0;
  if (align === 'right' || align === 'bottom') return frame - content;
  return (frame - content) / 2;
}

function mapDestPixelToSourceRect(x, y, transform, srcW, srcH) {
  const dx0 = x;
  const dy0 = y;
  const dx1 = x + 1;
  const dy1 = y + 1;

  const insideX0 = Math.max(dx0, transform.offsetX);
  const insideY0 = Math.max(dy0, transform.offsetY);
  const insideX1 = Math.min(dx1, transform.offsetX + transform.drawW);
  const insideY1 = Math.min(dy1, transform.offsetY + transform.drawH);
  if (insideX0 >= insideX1 || insideY0 >= insideY1) return null;

  const x0 = ((insideX0 - transform.offsetX) / transform.drawW) * srcW;
  const y0 = ((insideY0 - transform.offsetY) / transform.drawH) * srcH;
  const x1 = ((insideX1 - transform.offsetX) / transform.drawW) * srcW;
  const y1 = ((insideY1 - transform.offsetY) / transform.drawH) * srcH;
  return {
    x0: clampNumber(x0, 0, srcW),
    y0: clampNumber(y0, 0, srcH),
    x1: clampNumber(x1, 0, srcW),
    y1: clampNumber(y1, 0, srcH),
    centerX: clampNumber((x0 + x1) / 2, 0, srcW - 1),
    centerY: clampNumber((y0 + y1) / 2, 0, srcH - 1),
  };
}

function clampNumber(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function sampleNearest(data, w, h, x, y) {
  const sx = clampInt(Math.round(x), 0, w - 1, 0);
  const sy = clampInt(Math.round(y), 0, h - 1, 0);
  return getPixel(data, w, sx, sy);
}

function sampleCenter(data, w, h, x, y) {
  const sx = clampInt(Math.floor(x), 0, w - 1, 0);
  const sy = clampInt(Math.floor(y), 0, h - 1, 0);
  return getPixel(data, w, sx, sy);
}

function sampleBilinear(data, w, h, x, y) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(w - 1, x0 + 1);
  const y1 = Math.min(h - 1, y0 + 1);
  const tx = x - x0;
  const ty = y - y0;
  const c00 = getPixel(data, w, x0, y0);
  const c10 = getPixel(data, w, x1, y0);
  const c01 = getPixel(data, w, x0, y1);
  const c11 = getPixel(data, w, x1, y1);
  return {
    r: Math.round(lerp(lerp(c00.r, c10.r, tx), lerp(c01.r, c11.r, tx), ty)),
    g: Math.round(lerp(lerp(c00.g, c10.g, tx), lerp(c01.g, c11.g, tx), ty)),
    b: Math.round(lerp(lerp(c00.b, c10.b, tx), lerp(c01.b, c11.b, tx), ty)),
    a: Math.round(lerp(lerp(c00.a, c10.a, tx), lerp(c01.a, c11.a, tx), ty)),
  };
}

function sampleAreaAverage(data, w, h, x0, y0, x1, y1, premultiplyAlpha) {
  const ix0 = Math.max(0, Math.floor(x0));
  const iy0 = Math.max(0, Math.floor(y0));
  const ix1 = Math.min(w, Math.ceil(x1));
  const iy1 = Math.min(h, Math.ceil(y1));
  let r = 0;
  let g = 0;
  let b = 0;
  let a = 0;
  let area = 0;
  let alphaWeighted = 0;

  for (let sy = iy0; sy < iy1; sy += 1) {
    const oy = Math.max(0, Math.min(y1, sy + 1) - Math.max(y0, sy));
    if (oy <= 0) continue;
    for (let sx = ix0; sx < ix1; sx += 1) {
      const ox = Math.max(0, Math.min(x1, sx + 1) - Math.max(x0, sx));
      if (ox <= 0) continue;
      const weight = ox * oy;
      const pixel = getPixel(data, w, sx, sy);
      const alpha = pixel.a / 255;
      if (premultiplyAlpha) {
        r += pixel.r * alpha * weight;
        g += pixel.g * alpha * weight;
        b += pixel.b * alpha * weight;
        alphaWeighted += alpha * weight;
      } else {
        r += pixel.r * weight;
        g += pixel.g * weight;
        b += pixel.b * weight;
      }
      a += pixel.a * weight;
      area += weight;
    }
  }

  if (area <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  if (premultiplyAlpha) {
    if (alphaWeighted <= 0.000001) return { r: 0, g: 0, b: 0, a: 0 };
    return {
      r: Math.round(r / alphaWeighted),
      g: Math.round(g / alphaWeighted),
      b: Math.round(b / alphaWeighted),
      a: Math.round(a / area),
    };
  }
  return {
    r: Math.round(r / area),
    g: Math.round(g / area),
    b: Math.round(b / area),
    a: Math.round(a / area),
  };
}

function getPixel(data, w, x, y) {
  const i = (y * w + x) * 4;
  return { r: data[i], g: data[i + 1], b: data[i + 2], a: data[i + 3] };
}

function compositeOver(color, bg) {
  const alpha = color.a / 255;
  return {
    r: Math.round(color.r * alpha + bg.r * (1 - alpha)),
    g: Math.round(color.g * alpha + bg.g * (1 - alpha)),
    b: Math.round(color.b * alpha + bg.b * (1 - alpha)),
    a: 255,
  };
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function buildPalette(imageData, options) {
  if (options.paletteMode === 'custom') return options.customPalette;
  if (options.paletteMode === 'kmeans') return extractKMeansPalette(imageData, options.colorCount, options.kmeansIterations, options.alphaThreshold);
  if (options.paletteMode === 'channel') return [];
  return [];
}

function applyPalette(imageData, palette, options) {
  if (options.paletteMode === 'none') return;
  if (options.paletteMode === 'channel') {
    if (options.ditherMode === 'floyd') ditherChannel(imageData, options.channelLevels, options.alphaThreshold);
    else quantizeChannels(imageData, options.channelLevels, options.alphaThreshold);
    return;
  }
  if (!palette || palette.length === 0) return;
  if (options.ditherMode === 'floyd') ditherToPalette(imageData, palette, options.alphaThreshold);
  else mapToPalette(imageData, palette, options.alphaThreshold);
}

function extractKMeansPalette(imageData, count, iterations, alphaThreshold) {
  const pixels = [];
  const data = imageData.data;
  const seen = new Set();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < alphaThreshold) continue;
    const key = `${data[i]},${data[i + 1]},${data[i + 2]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    pixels.push([data[i], data[i + 1], data[i + 2]]);
  }
  if (pixels.length === 0) return [];
  if (pixels.length <= count) return pixels.map(([r, g, b]) => ({ r, g, b }));

  const centroids = [];
  const step = Math.max(1, Math.floor(pixels.length / count));
  for (let i = 0; i < count; i += 1) {
    const p = pixels[Math.min(pixels.length - 1, i * step)];
    centroids.push({ r: p[0], g: p[1], b: p[2] });
  }

  for (let iter = 0; iter < iterations; iter += 1) {
    const buckets = centroids.map(() => ({ r: 0, g: 0, b: 0, n: 0 }));
    for (const pixel of pixels) {
      const index = nearestPaletteIndex({ r: pixel[0], g: pixel[1], b: pixel[2] }, centroids);
      buckets[index].r += pixel[0];
      buckets[index].g += pixel[1];
      buckets[index].b += pixel[2];
      buckets[index].n += 1;
    }
    for (let i = 0; i < centroids.length; i += 1) {
      if (buckets[i].n === 0) continue;
      centroids[i] = {
        r: Math.round(buckets[i].r / buckets[i].n),
        g: Math.round(buckets[i].g / buckets[i].n),
        b: Math.round(buckets[i].b / buckets[i].n),
      };
    }
  }

  return centroids.sort((a, b) => luminance(a) - luminance(b));
}

function mapToPalette(imageData, palette, alphaThreshold) {
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < alphaThreshold) continue;
    const nearest = palette[nearestPaletteIndex({ r: data[i], g: data[i + 1], b: data[i + 2] }, palette)];
    data[i] = nearest.r;
    data[i + 1] = nearest.g;
    data[i + 2] = nearest.b;
  }
}

function quantizeChannels(imageData, levels, alphaThreshold) {
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < alphaThreshold) continue;
    data[i] = quantizeValue(data[i], levels);
    data[i + 1] = quantizeValue(data[i + 1], levels);
    data[i + 2] = quantizeValue(data[i + 2], levels);
  }
}

function ditherChannel(imageData, levels, alphaThreshold) {
  const { data, width, height } = imageData;
  const buffer = new Float32Array(data.length);
  for (let i = 0; i < data.length; i += 1) buffer[i] = data[i];
  diffuse(buffer, width, height, alphaThreshold, (r, g, b) => ({
    r: quantizeValue(r, levels),
    g: quantizeValue(g, levels),
    b: quantizeValue(b, levels),
  }));
  for (let i = 0; i < data.length; i += 4) {
    data[i] = clampInt(buffer[i], 0, 255, 0);
    data[i + 1] = clampInt(buffer[i + 1], 0, 255, 0);
    data[i + 2] = clampInt(buffer[i + 2], 0, 255, 0);
  }
}

function ditherToPalette(imageData, palette, alphaThreshold) {
  const { data, width, height } = imageData;
  const buffer = new Float32Array(data.length);
  for (let i = 0; i < data.length; i += 1) buffer[i] = data[i];
  diffuse(buffer, width, height, alphaThreshold, (r, g, b) => {
    const nearest = palette[nearestPaletteIndex({ r, g, b }, palette)];
    return nearest;
  });
  for (let i = 0; i < data.length; i += 4) {
    data[i] = clampInt(buffer[i], 0, 255, 0);
    data[i + 1] = clampInt(buffer[i + 1], 0, 255, 0);
    data[i + 2] = clampInt(buffer[i + 2], 0, 255, 0);
  }
}

function diffuse(buffer, width, height, alphaThreshold, quantizer) {
  const addError = (x, y, er, eg, eb, factor) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const idx = (y * width + x) * 4;
    if (buffer[idx + 3] < alphaThreshold) return;
    buffer[idx] += er * factor;
    buffer[idx + 1] += eg * factor;
    buffer[idx + 2] += eb * factor;
  };

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      if (buffer[idx + 3] < alphaThreshold) continue;
      const oldR = clampNumber(buffer[idx], 0, 255);
      const oldG = clampNumber(buffer[idx + 1], 0, 255);
      const oldB = clampNumber(buffer[idx + 2], 0, 255);
      const q = quantizer(oldR, oldG, oldB);
      buffer[idx] = q.r;
      buffer[idx + 1] = q.g;
      buffer[idx + 2] = q.b;
      const er = oldR - q.r;
      const eg = oldG - q.g;
      const eb = oldB - q.b;
      addError(x + 1, y, er, eg, eb, 7 / 16);
      addError(x - 1, y + 1, er, eg, eb, 3 / 16);
      addError(x, y + 1, er, eg, eb, 5 / 16);
      addError(x + 1, y + 1, er, eg, eb, 1 / 16);
    }
  }
}

function quantizeValue(value, levels) {
  const step = 255 / (levels - 1);
  return Math.round(Math.round(clampNumber(value, 0, 255) / step) * step);
}

function nearestPaletteIndex(color, palette) {
  let min = Number.POSITIVE_INFINITY;
  let selected = 0;
  for (let i = 0; i < palette.length; i += 1) {
    const p = palette[i];
    const dr = color.r - p.r;
    const dg = color.g - p.g;
    const db = color.b - p.b;
    const dist = dr * dr + dg * dg + db * db;
    if (dist < min) {
      min = dist;
      selected = i;
    }
  }
  return selected;
}

function luminance(color) {
  return color.r * 0.2126 + color.g * 0.7152 + color.b * 0.0722;
}

function drawOutputPreview(canvas, scale) {
  els.outputCanvas.width = canvas.width * scale;
  els.outputCanvas.height = canvas.height * scale;
  const ctx = els.outputCanvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, els.outputCanvas.width, els.outputCanvas.height);
  ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, canvas.width * scale, canvas.height * scale);
}

function renderPalette(palette) {
  els.palettePreview.innerHTML = '';
  if (!palette || palette.length === 0) return;
  for (const color of palette.slice(0, 64)) {
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.title = rgbToHex(color);
    swatch.style.backgroundColor = rgbToHex(color);
    els.palettePreview.append(swatch);
  }
}

function renderSettingsSummary() {
  const options = getOptions();
  const rows = [
    ['출력 크기', `${options.targetW}×${options.targetH}`],
    ['맞춤 방식', options.fitMode],
    ['정렬', `${options.alignX} / ${options.alignY}`],
    ['샘플링', options.sampleMode],
    ['알파 임계값', String(options.alphaThreshold)],
    ['팔레트', options.paletteMode],
    ['디더링', options.ditherMode],
    ['미리보기 확대', `${options.previewScale}x`],
  ];
  els.settingsSummary.innerHTML = '';
  for (const [key, value] of rows) {
    const div = document.createElement('div');
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = key;
    dd.textContent = value;
    div.append(dt, dd);
    els.settingsSummary.append(div);
  }
}

function parsePalette(text) {
  const matches = text.match(/#?[0-9a-fA-F]{6}/g) ?? [];
  return matches.map((hex) => hexToRgb(hex.startsWith('#') ? hex : `#${hex}`)).filter(Boolean);
}

function hexToRgb(hex) {
  const normalized = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : null;
  if (!normalized) return null;
  return {
    r: parseInt(normalized.slice(1, 3), 16),
    g: parseInt(normalized.slice(3, 5), 16),
    b: parseInt(normalized.slice(5, 7), 16),
  };
}

function rgbToHex(color) {
  const toHex = (n) => clampInt(n, 0, 255, 0).toString(16).padStart(2, '0');
  return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`;
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('PNG 변환 실패'));
    }, 'image/png');
  });
}

async function downloadCurrent() {
  if (!state.lastOutputCanvas) return;
  const active = getActiveImage();
  const blob = await canvasToBlob(state.lastOutputCanvas);
  const name = makeOutputName(active?.name ?? 'pixel-image', state.lastOutputCanvas.width, state.lastOutputCanvas.height, 'png');
  downloadBlob(blob, name);
}

async function downloadAllZip() {
  if (state.images.length === 0) return;
  setStatus('ZIP 생성 중입니다. 이미지 수가 많으면 시간이 걸릴 수 있습니다.');
  els.downloadZipBtn.disabled = true;
  try {
    const options = getOptions();
    const entries = [];
    for (let i = 0; i < state.images.length; i += 1) {
      const image = state.images[i];
      setStatus(`ZIP 생성 중: ${i + 1}/${state.images.length}`);
      const { canvas } = processBitmap(image.bitmap, options);
      const blob = await canvasToBlob(canvas);
      const buffer = await blob.arrayBuffer();
      entries.push({
        name: makeOutputName(image.name, options.targetW, options.targetH, 'png'),
        data: new Uint8Array(buffer),
      });
      await waitFrame();
    }
    const zipBlob = new Blob([createZip(entries)], { type: 'application/zip' });
    downloadBlob(zipBlob, `pixel_resampled_${options.targetW}x${options.targetH}.zip`);
    setStatus('ZIP 다운로드 준비 완료.');
  } catch (error) {
    console.error(error);
    setStatus('ZIP 생성 중 오류가 발생했습니다.');
  } finally {
    updateButtons();
  }
}

function waitFrame() {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function makeOutputName(original, w, h, ext) {
  const base = original.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9가-힣._-]+/g, '_') || 'pixel-image';
  return `${base}_${w}x${h}.${ext}`;
}

function createZip(entries) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const crc = crc32(entry.data);
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const localView = new DataView(localHeader.buffer);
    writeZipHeader(localView, 0x04034b50, crc, entry.data.length, nameBytes.length, 0, offset);
    localHeader.set(nameBytes, 30);
    localParts.push(localHeader, entry.data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const centralView = new DataView(centralHeader.buffer);
    writeCentralHeader(centralView, crc, entry.data.length, nameBytes.length, offset);
    centralHeader.set(nameBytes, 46);
    centralParts.push(centralHeader);

    offset += localHeader.length + entry.data.length;
  }

  const centralOffset = offset;
  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, entries.length, true);
  endView.setUint16(10, entries.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, centralOffset, true);

  const totalSize = localParts.reduce((sum, part) => sum + part.length, 0) + centralSize + end.length;
  const output = new Uint8Array(totalSize);
  let cursor = 0;
  for (const part of localParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  output.set(end, cursor);
  return output;
}

function writeZipHeader(view, signature, crc, size, nameLength) {
  view.setUint32(0, signature, true);
  view.setUint16(4, 20, true);
  view.setUint16(6, 0x0800, true);
  view.setUint16(8, 0, true);
  view.setUint16(10, 0, true);
  view.setUint16(12, 0, true);
  view.setUint16(14, 0, true);
  view.setUint32(14, crc, true);
  view.setUint32(18, size, true);
  view.setUint32(22, size, true);
  view.setUint16(26, nameLength, true);
  view.setUint16(28, 0, true);
}

function writeCentralHeader(view, crc, size, nameLength, offset) {
  view.setUint32(0, 0x02014b50, true);
  view.setUint16(4, 20, true);
  view.setUint16(6, 20, true);
  view.setUint16(8, 0x0800, true);
  view.setUint16(10, 0, true);
  view.setUint16(12, 0, true);
  view.setUint16(14, 0, true);
  view.setUint32(16, crc, true);
  view.setUint32(20, size, true);
  view.setUint32(24, size, true);
  view.setUint16(28, nameLength, true);
  view.setUint16(30, 0, true);
  view.setUint16(32, 0, true);
  view.setUint16(34, 0, true);
  view.setUint16(36, 0, true);
  view.setUint32(38, 0, true);
  view.setUint32(42, offset, true);
}

let crcTable = null;
function crc32(data) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let i = 0; i < 256; i += 1) {
      let c = i;
      for (let k = 0; k < 8; k += 1) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      crcTable[i] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) {
    crc = crcTable[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function escapeHtml(value) {
  return value.replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  }[char]));
}

function handleRatioLock(changed) {
  if (!els.lockRatio.checked) return;
  const image = getActiveImage();
  if (!image) return;
  const ratio = image.bitmap.width / image.bitmap.height;
  if (changed === 'w') {
    const w = clampInt(els.targetW.value, 1, 512, DEFAULTS.targetW);
    els.targetH.value = clampInt(Math.round(w / ratio), 1, 512, DEFAULTS.targetH);
  } else {
    const h = clampInt(els.targetH.value, 1, 512, DEFAULTS.targetH);
    els.targetW.value = clampInt(Math.round(h * ratio), 1, 512, DEFAULTS.targetW);
  }
}

function bindEvents() {
  els.fileInput.addEventListener('change', (event) => handleFiles(event.target.files));
  els.dropZone.addEventListener('dragover', (event) => {
    event.preventDefault();
    els.dropZone.classList.add('dragover');
  });
  els.dropZone.addEventListener('dragleave', () => els.dropZone.classList.remove('dragover'));
  els.dropZone.addEventListener('drop', (event) => {
    event.preventDefault();
    els.dropZone.classList.remove('dragover');
    handleFiles(event.dataTransfer.files);
  });

  document.querySelectorAll('.preset').forEach((button) => {
    button.addEventListener('click', () => {
      const size = button.dataset.size;
      els.targetW.value = size;
      els.targetH.value = size;
      requestRender();
    });
  });

  els.targetW.addEventListener('input', () => {
    handleRatioLock('w');
    requestRender();
  });
  els.targetH.addEventListener('input', () => {
    handleRatioLock('h');
    requestRender();
  });

  const controls = [
    els.lockRatio,
    els.fitMode,
    els.alignX,
    els.alignY,
    els.transparentPadding,
    els.backgroundColor,
    els.sampleMode,
    els.alphaThreshold,
    els.premultiplyAlpha,
    els.paletteMode,
    els.channelLevels,
    els.colorCount,
    els.kmeansIterations,
    els.customPalette,
    els.ditherMode,
    els.previewScale,
    els.showGrid,
    els.checkerboard,
  ];
  for (const control of controls) {
    control.addEventListener('input', requestRender);
    control.addEventListener('change', requestRender);
  }

  els.applyBtn.addEventListener('click', () => renderActiveImage());
  els.downloadBtn.addEventListener('click', downloadCurrent);
  els.downloadZipBtn.addEventListener('click', downloadAllZip);
  els.resetBtn.addEventListener('click', applyDefaults);
  els.clearFilesBtn.addEventListener('click', clearFiles);
}

bindEvents();
applyDefaults();
renderSettingsSummary();
updateButtons();
