'use strict';

/* ------------------------------------------------------------------ *
 *  Blackout — found poems from old pages
 *  A typeset page, a marker, and a PNG.
 * ------------------------------------------------------------------ */

const PAGE_W = 900;
const PAGE_H = 1200;
const MARGIN = 70;
const BODY_BOTTOM = 1136;

const FONTS = {
  serif: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
  sans: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
};

const MARKERS = [
  { name: 'Ink', color: '#1b1a17' },
  { name: 'Red', color: '#b23a2b' },
  { name: 'Blue', color: '#1f3f66' },
  { name: 'Green', color: '#24553e' },
];

const PAPER = '#f3eddd';
const INK = '#1a1a17';
const RED = '#c9482f';

const SAMPLES = [
  {
    title: 'What the water kept',
    source: 'found from a page about the harbour',
    text: `[The] [harbour] [folded] its nets [at] [dusk.] [A] [lamp] swung above the pier while the water settled into blue. Somewhere a bell counted the boats home, one by one. The old men said [the] [sea] [keeps] [what] [it] [loves] and returns the rest as weather. Beyond the breakwater [a] [single] [light] leaned [toward] [morning,] [small] [and] [certain.] No one remembered who had left it there, or why the whole town slept easier for it. In the morning the gulls would find the bread set out on the sill, and the nets would be mended before the kettle sang. But for now the street was quiet, and the clock above the chandlery kept its slow argument with the dark, and every window held a little of the same blue. A boy counted the masts from the wall until the stars came out, and somewhere a door was locked, and a chair was drawn toward the fire, and the town let out its breath. Outside, the tide went on with its old business, and the lamps along the quay burned low, and nobody in the town could say what they were waiting for, only that it had not arrived yet.`,
  },
  {
    title: 'A ledger of losses',
    source: 'found from a page about a winter garden',
    text: `The garden [in] [winter] is a ledger of losses. [The] [roses] have [folded] their names [into] [the] [frost.] [A] [chair] sits [where] [the] [sun] [left] it, [patient] and wooden, and the path keeps a little of every footstep that ever hurried toward the gate. On the sill, [a] [jar] [of] [seeds] [waits] for a season it cannot see. [The] [gardener] [writes] the same word in the dirt with her thumb: [soon.] Nothing in the garden argues with her. [Even] [the] [wind] [slows] [down] [to] [listen.] She has learned to measure the days by what remains: a thread of green, a bud the size of a pin, the pale arithmetic of light on the wall. There is no hurry in her. She has seen winters before, and each one ended in a door of leaves. By the window a paper white narcissus turns its face to the glass, and the kettle ticks, and the afternoon goes on without asking anything of her. The snow came quietly in the night and made a clean page of the beds, and in the morning the garden looked like a letter written in a language she almost knew.`,
  },
];

const state = {
  sampleIndex: 0,
  words: [],
  strikes: new Set(),
  title: '',
  source: '',
  font: 'serif',
  size: 28,
  columns: 2,
  marker: '#1b1a17',
  show: 6,
  layout: null,
  painting: false,
  paintStruck: true,
  lastIndex: -1,
  lastPoint: null,
  sampleTitle: '',
  sampleSource: '',
  sampleText: '',
};

/* ------------------------------------------------------------------ *
 *  DOM
 * ------------------------------------------------------------------ */

const canvas = document.getElementById('page');
const ctx = canvas.getContext('2d');
const textInput = document.getElementById('textInput');
const titleInput = document.getElementById('titleInput');
const sourceInput = document.getElementById('sourceInput');
const captionEl = document.getElementById('caption');
const footWords = document.getElementById('footWords');
const fitNote = document.getElementById('fitNote');
const swatchesEl = document.getElementById('swatches');
const showInput = document.getElementById('show');
const showVal = document.getElementById('showVal');
const sizeInput = document.getElementById('size');
const sizeVal = document.getElementById('sizeVal');
const fontGroup = document.getElementById('fontGroup');
const colGroup = document.getElementById('colGroup');
const clearBtn = document.getElementById('clearBtn');
const newBtn = document.getElementById('newBtn');
const exportBtn = document.getElementById('exportBtn');
const toastEl = document.getElementById('toast');

let toastTimer = null;
let noisePattern = null;
let noiseSource = null;

/* ------------------------------------------------------------------ *
 *  Parsing samples
 * ------------------------------------------------------------------ */

function parseMarked(marked) {
  const words = [];
  const strikes = new Set();

  for (const raw of marked.split(/\s+/)) {
    if (!raw) continue;
    const keep = raw.includes('[') || raw.includes(']');
    const clean = raw.replace(/[\[\]]/g, '');
    if (!clean) continue;
    const index = words.length;
    words.push(clean);
    if (!keep) strikes.add(index);
  }

  return { words, strikes, text: words.join(' ') };
}

function loadSample(index) {
  const sample = SAMPLES[index % SAMPLES.length];
  const parsed = parseMarked(sample.text);
  state.sampleIndex = index % SAMPLES.length;
  state.words = parsed.words;
  state.strikes = parsed.strikes;
  state.title = sample.title;
  state.source = sample.source;
  state.sampleTitle = sample.title;
  state.sampleSource = sample.source;
  state.sampleText = parsed.text;
  textInput.value = parsed.text;
  titleInput.value = sample.title;
  sourceInput.value = sample.source;
  rebuild();
}

/* ------------------------------------------------------------------ *
 *  Typesetting
 * ------------------------------------------------------------------ */

function wrapLines(context, text, maxWidth) {
  const lines = [];
  let current = '';
  for (const word of text.split(/\s+/)) {
    if (!word) continue;
    const test = current ? `${current} ${word}` : word;
    if (context.measureText(test).width <= maxWidth || !current) {
      current = test;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function titleLayout() {
  ctx.font = `600 38px ${FONTS.serif}`;
  const lines = wrapLines(ctx, state.title.trim(), PAGE_W - MARGIN * 2);
  const maxLines = lines.slice(0, 3);

  let lastY = 118;
  if (maxLines.length) {
    lastY = 142 + (maxLines.length - 1) * 44;
  }
  const sourceY = lastY + 32;
  const bodyTop = sourceY + 46;

  return { lines: maxLines, lastY, sourceY, bodyTop };
}

function layoutWords(fontSize, columns, bodyTop) {
  ctx.font = `${fontSize}px ${FONTS[state.font]}`;
  const spaceW = ctx.measureText(' ').width;
  const lineH = fontSize * 1.52;
  const gutter = 38;
  const colW = (PAGE_W - MARGIN * 2 - gutter * (columns - 1)) / columns;

  const placed = [];
  let col = 0;
  let x = MARGIN;
  let y = bodyTop;
  let lineEmpty = true;
  let overflow = false;

  for (let i = 0; i < state.words.length; i++) {
    const text = state.words[i];
    const w = ctx.measureText(text).width;

    if (!lineEmpty && x + w > MARGIN + col * (colW + gutter) + colW + 0.5) {
      x = MARGIN + col * (colW + gutter);
      y += lineH;
      lineEmpty = true;
    }

    if (y > BODY_BOTTOM) {
      col++;
      if (col >= columns) {
        overflow = true;
        break;
      }
      x = MARGIN + col * (colW + gutter);
      y = bodyTop;
      lineEmpty = true;
    }

    placed.push({ index: i, text, x, y, w });
    x += w + spaceW;
    lineEmpty = false;
  }

  return { words: placed, overflow, fontSize };
}

function computeLayout() {
  const head = titleLayout();
  let chosen = null;
  for (let size = state.size; size >= 12; size--) {
    const body = layoutWords(size, state.columns, head.bodyTop);
    if (!body.overflow) {
      chosen = body;
      break;
    }
  }
  if (!chosen) {
    chosen = layoutWords(12, state.columns, head.bodyTop);
  }
  state.layout = {
    ...head,
    bodyWords: chosen.words,
    actualSize: chosen.fontSize,
  };
}

/* ------------------------------------------------------------------ *
 *  Drawing
 * ------------------------------------------------------------------ */

function makeNoise() {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const nctx = c.getContext('2d');
  const img = nctx.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  nctx.putImageData(img, 0, 0);
  noiseSource = c;
}

function renderPage(context, scale) {
  const layout = state.layout;
  if (!layout) return;

  context.save();
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.textBaseline = 'alphabetic';
  context.textAlign = 'left';

  context.fillStyle = PAPER;
  context.fillRect(0, 0, PAGE_W, PAGE_H);

  // Label.
  context.fillStyle = RED;
  context.fillRect(MARGIN, 75, 7, 7);
  context.font = `600 11.5px ${FONTS.mono}`;
  context.fillText('F O U N D   P O E M', MARGIN + 15, 85);

  // Title.
  context.fillStyle = INK;
  context.font = `600 38px ${FONTS.serif}`;
  layout.lines.forEach((line, i) => {
    context.fillText(line, MARGIN, 142 + i * 44);
  });

  // Source.
  if (state.source.trim()) {
    context.fillStyle = '#6f695c';
    context.font = `13px ${FONTS.mono}`;
    context.fillText(state.source.trim().toUpperCase(), MARGIN, layout.sourceY);
  }

  // Rule.
  context.strokeStyle = 'rgba(26, 26, 23, 0.28)';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(MARGIN, layout.sourceY + 16);
  context.lineTo(PAGE_W - MARGIN, layout.sourceY + 16);
  context.stroke();

  const size = layout.actualSize;
  context.font = `${size}px ${FONTS[state.font]}`;
  context.fillStyle = INK;
  for (const word of layout.bodyWords) {
    context.fillText(word.text, word.x, word.y);
  }

  // Marker bars.
  const barAlpha = 1 - (state.show / 100) * 0.62;
  for (const word of layout.bodyWords) {
    if (!state.strikes.has(word.index)) continue;
    const x0 = word.x - size * 0.17;
    const x1 = word.x + word.w + size * 0.17;
    const top = word.y - size * 0.82;
    const h = size * 1.08;
    context.globalAlpha = barAlpha;
    context.fillStyle = state.marker;
    context.beginPath();
    context.roundRect(x0, top, x1 - x0, h, Math.min(3, size * 0.1));
    context.fill();
    context.globalAlpha = barAlpha * 0.22;
    context.fillStyle = '#ffffff';
    context.fillRect(x0 + 2, top + 1.5, Math.max(0, x1 - x0 - 4), 1.4);
  }
  context.globalAlpha = 1;

  // Subtle paper grain.
  if (!noisePattern && noiseSource) {
    noisePattern = context.createPattern(noiseSource, 'repeat');
  }
  if (noisePattern) {
    context.save();
    context.globalAlpha = 0.045;
    context.fillStyle = noisePattern;
    context.fillRect(0, 0, PAGE_W, PAGE_H);
    context.restore();
  }

  context.restore();
}

function draw() {
  if (noiseSource) {
    noisePattern = ctx.createPattern(noiseSource, 'repeat');
  }
  renderPage(ctx, 1);
}

function rebuild() {
  computeLayout();
  draw();
  updateMeta();
}

function updateMeta() {
  const total = state.words.length;
  const kept = total - state.strikes.size;
  if (!total) {
    captionEl.textContent = 'Paste a passage to begin';
  } else if (state.strikes.size === 0) {
    captionEl.textContent = 'No marks yet — click or drag across words';
  } else if (kept === 0) {
    captionEl.textContent = 'Nothing left — click a bar to give a word back';
  } else {
    captionEl.textContent = `${kept} of ${total} words remain`;
  }
  footWords.textContent = `${kept} / ${total} kept`;
  fitNote.textContent = state.layout && state.layout.actualSize < state.size
    ? `auto-fit ${state.layout.actualSize}px`
    : '';
}

/* ------------------------------------------------------------------ *
 *  Redacting
 * ------------------------------------------------------------------ */

function toPage(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * PAGE_W,
    y: ((event.clientY - rect.top) / rect.height) * PAGE_H,
  };
}

function findWord(point) {
  const layout = state.layout;
  if (!layout) return null;
  const size = layout.actualSize;
  for (const word of layout.bodyWords) {
    if (
      point.x >= word.x - size * 0.16 &&
      point.x <= word.x + word.w + size * 0.16 &&
      point.y >= word.y - size * 0.9 &&
      point.y <= word.y + size * 0.28
    ) {
      return word;
    }
  }
  return null;
}

function markAt(point) {
  const word = findWord(point);
  if (!word) {
    state.lastIndex = -1;
    return;
  }
  if (word.index === state.lastIndex) return;
  state.lastIndex = word.index;

  if (state.paintStruck) state.strikes.add(word.index);
  else state.strikes.delete(word.index);

  draw();
  updateMeta();
}

canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  const point = toPage(event);
  const word = findWord(point);
  state.painting = true;
  state.paintStruck = word ? !state.strikes.has(word.index) : true;
  state.lastIndex = -1;
  state.lastPoint = point;
  try { canvas.setPointerCapture(event.pointerId); } catch (_) { /* synthetic */ }
  markAt(point);
});

canvas.addEventListener('pointermove', (event) => {
  if (!state.painting) return;
  const point = toPage(event);
  const size = state.layout ? state.layout.actualSize : 28;

  if (state.lastPoint) {
    const dx = point.x - state.lastPoint.x;
    const dy = point.y - state.lastPoint.y;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(dist / (size * 0.45)));
    for (let i = 1; i <= steps; i++) {
      markAt({
        x: state.lastPoint.x + (dx * i) / steps,
        y: state.lastPoint.y + (dy * i) / steps,
      });
    }
  } else {
    markAt(point);
  }
  state.lastPoint = point;
});

function endPaint() {
  state.painting = false;
  state.lastIndex = -1;
  state.lastPoint = null;
}

canvas.addEventListener('pointerup', endPaint);
canvas.addEventListener('pointercancel', endPaint);
window.addEventListener('pointerup', endPaint);

/* ------------------------------------------------------------------ *
 *  Controls
 * ------------------------------------------------------------------ */

function buildSwatches() {
  swatchesEl.innerHTML = '';
  for (const marker of MARKERS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch';
    btn.style.setProperty('--c', marker.color);
    btn.setAttribute('aria-label', `${marker.name} marker`);
    btn.setAttribute('aria-pressed', String(marker.color === state.marker));
    btn.title = marker.name;
    btn.addEventListener('click', () => {
      state.marker = marker.color;
      for (const b of swatchesEl.children) {
        b.setAttribute('aria-pressed', String(b === btn));
      }
      draw();
    });
    swatchesEl.append(btn);
  }
}

textInput.addEventListener('input', () => {
  const value = textInput.value;

  // A genuinely different passage should not inherit the sample's title or credit.
  if (state.sampleText && !value.startsWith(state.sampleText.slice(0, 16))) {
    if (state.title === state.sampleTitle) {
      state.title = '';
      titleInput.value = '';
    }
    if (state.source === state.sampleSource) {
      state.source = '';
      sourceInput.value = '';
    }
    state.sampleText = '';
  }

  state.words = value.split(/\s+/).filter(Boolean);
  state.strikes.clear();
  rebuild();
});

titleInput.addEventListener('input', () => {
  state.title = titleInput.value;
  rebuild();
});

sourceInput.addEventListener('input', () => {
  state.source = sourceInput.value;
  rebuild();
});

showInput.addEventListener('input', () => {
  state.show = Number(showInput.value);
  showVal.textContent = showInput.value;
  draw();
});

sizeInput.addEventListener('input', () => {
  state.size = Number(sizeInput.value);
  sizeVal.textContent = sizeInput.value;
  rebuild();
});

fontGroup.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-font]');
  if (!btn) return;
  state.font = btn.dataset.font;
  for (const b of fontGroup.querySelectorAll('button')) {
    b.setAttribute('aria-pressed', String(b === btn));
  }
  rebuild();
});

colGroup.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-cols]');
  if (!btn) return;
  state.columns = Number(btn.dataset.cols);
  for (const b of colGroup.querySelectorAll('button')) {
    b.setAttribute('aria-pressed', String(b === btn));
  }
  rebuild();
});

clearBtn.addEventListener('click', () => {
  state.strikes.clear();
  draw();
  updateMeta();
});

newBtn.addEventListener('click', () => {
  loadSample(state.sampleIndex + 1);
});

exportBtn.addEventListener('click', () => {
  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = PAGE_W * 2;
  exportCanvas.height = PAGE_H * 2;
  renderPage(exportCanvas.getContext('2d'), 2);
  exportCanvas.toBlob((blob) => {
    if (!blob) {
      toast('Could not export the PNG');
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'blackout-poem.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
    toast('PNG exported — 1800 × 2400');
  }, 'image/png');
});

function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2200);
}

/* ------------------------------------------------------------------ *
 *  Boot
 * ------------------------------------------------------------------ */

makeNoise();
buildSwatches();
sizeVal.textContent = String(state.size);
showVal.textContent = String(state.show);
loadSample(0);
