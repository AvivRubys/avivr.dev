import { fruitByNumber } from './fruits.js';

// How each fruit looks. Everything here is drawn in units of the fruit's radius: the fruit is a circle
// of radius 1 around 0,0, and its top is at y = -1.
//
// drawBehind: stems, leaves and crowns that stick out. They're only decoration, the physics is a circle.
// drawBody:   the fruit itself, cut off at its edge.
// traceShape: the edge, when it isn't a plain circle.
// isShiny:    whole fruits get a highlight and a shadow, cut fruits stay flat.
// overhang:   how much taller or wider than the circle the drawing is, so icons can leave room for it.
const ART = {
  1: { drawBehind: drawBlueberryCrown, drawBody: drawBlueberry, isShiny: true, overhang: 0.42 },
  2: { drawBehind: drawCherryStem, drawBody: drawCherry, isShiny: true, overhang: 0.6 },
  3: { drawBody: drawLemon, traceShape: traceLemon, isShiny: true, overhang: 0.5 },
  4: { drawBehind: drawPomegranateCrown, drawBody: drawPomegranateHalf, overhang: 0.4 },
  5: { drawBody: drawOrangeSlice },
  6: { drawBody: drawCoconutHalf },
  7: { drawBehind: drawPineappleCrown, drawBody: drawPineapple, isShiny: true, overhang: 0.5 },
  8: { drawBody: drawWatermelonSlice },
};

// A thin dark edge keeps touching fruits apart. On the black background it can't be seen by itself.
export const EDGE_WIDTH = 2.5; // world units
const EDGE_COLOR = '#000';
const SPRITE_SIZE = { behind: 3.4, body: 2.6, front: 2 }; // in radii, with room for what sticks out
// Where the outline leaves a colored speck inside a digit: x, y and height, relative to the font size.
const HOLES_IN_DIGITS = {
  6: [[0, -0.2, 0.12]],
  8: [[0, -0.5, 0.1], [0, -0.18, 0.1]],
};
const LEAF = '#3fbf55';
const LEAF_DARK = '#1f8a3f';
const STEM = '#a8743a';
const POMEGRANATE = '#c4127a';

const spritesByKey = new Map();

export function clearFruitSprites() {
  spritesByKey.clear();
}

export function overhangOf(number) {
  return ART[number].overhang ?? 0;
}

export function drawFruitBehind(ctx, number, { angle = 0, scale = 1 } = {}) {
  if (ART[number].drawBehind) drawSprite(ctx, 'behind', number, angle, scale);
}

// The fruit turns as it rolls. The light and the number always stay upright.
export function drawFruit(ctx, number, { angle = 0, scale = 1 } = {}) {
  drawSprite(ctx, 'body', number, angle, scale);
  drawSprite(ctx, 'front', number, 0, scale);
}

// Fruits are detailed, so each layer is drawn once at screen resolution and then reused.
function drawSprite(ctx, layer, number, angle, scale) {
  const { radius } = fruitByNumber(number);
  const pixelsPerRadius = Math.ceil(radius * ctx.getTransform().a);
  const key = `${layer} ${number} ${pixelsPerRadius}`;
  if (!spritesByKey.has(key)) spritesByKey.set(key, createSprite(layer, number, pixelsPerRadius));

  const size = radius * scale * SPRITE_SIZE[layer];
  ctx.save();
  ctx.rotate(angle);
  ctx.drawImage(spritesByKey.get(key), -size / 2, -size / 2, size, size);
  ctx.restore();
}

function createSprite(layer, number, pixelsPerRadius) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.ceil(pixelsPerRadius * SPRITE_SIZE[layer]);
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(pixelsPerRadius, pixelsPerRadius);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const edgeWidth = EDGE_WIDTH / fruitByNumber(number).radius;
  if (layer === 'behind') ART[number].drawBehind(ctx, edgeWidth);
  if (layer === 'body') drawBodyWithEdge(ctx, ART[number], edgeWidth);
  if (layer === 'front') drawFront(ctx, number);
  return canvas;
}

function drawBodyWithEdge(ctx, { drawBody, traceShape = traceCircle }, edgeWidth) {
  ctx.beginPath();
  traceShape(ctx);
  ctx.save();
  ctx.clip();
  drawBody(ctx);
  ctx.restore();

  ctx.beginPath();
  traceShape(ctx);
  ctx.lineWidth = edgeWidth * 2;
  ctx.strokeStyle = EDGE_COLOR;
  ctx.stroke();
}

function drawFront(ctx, number) {
  if (ART[number].isShiny) drawLight(ctx);
  drawNumber(ctx, number);
}

function drawLight(ctx) {
  ctx.beginPath();
  ctx.arc(0, 0, 0.86, 0, Math.PI * 2);
  ctx.arc(-0.2, -0.2, 0.9, 0, Math.PI * 2);
  ctx.save();
  ctx.clip('evenodd');
  fillCircle(ctx, 0, 0, 0.86, 'rgb(0 0 0 / 0.22)');
  ctx.restore();
  fillEllipse(ctx, -0.52, -0.56, 0.2, 0.1, -Math.PI / 4, 'rgb(255 255 255 / 0.95)');
}

// Big fruits get a relatively smaller number, so more of the fruit shows. It's still their biggest detail.
function drawNumber(ctx, number) {
  const { radius } = fruitByNumber(number);
  const fontSize = Math.min(radius * 1.3, 40 + radius * 0.35) / radius;

  ctx.font = `800 ${fontSize}px "Atkinson Hyperlegible Next", sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = fontSize * 0.28;
  ctx.strokeStyle = '#000';
  const baseline = fontSize * 0.34;
  ctx.strokeText(number, 0, baseline);
  for (const [x, y, height] of HOLES_IN_DIGITS[number] ?? []) {
    fillEllipse(ctx, x * fontSize, baseline + y * fontSize, 0.1 * fontSize, height * fontSize, 0, '#000');
  }
  ctx.fillStyle = '#fff';
  ctx.fillText(number, 0, baseline);
}

// --- The fruits, from small to big

function drawBlueberryCrown(ctx, edgeWidth) {
  const spikes = [[-0.42, -0.78], [-0.5, -1.32], [-0.2, -1.17], [0, -1.4], [0.2, -1.17], [0.5, -1.32], [0.42, -0.78]];
  drawSticker(ctx, edgeWidth, '#4f6bff', () => tracePolygon(ctx, spikes));
}

function drawBlueberry(ctx) {
  fillAll(ctx, '#7391ff');
  fillEllipse(ctx, 0, -0.86, 0.4, 0.14, 0, '#24369c');
}

function drawCherryStem(ctx, edgeWidth) {
  const traceStem = () => {
    ctx.moveTo(0, -0.8);
    ctx.quadraticCurveTo(0.08, -1.25, 0.42, -1.5);
  };
  drawStickerLine(ctx, edgeWidth, STEM, 0.14, traceStem);
  drawLeaf(ctx, edgeWidth, 0.36, -1.42, 0.75, 0.35, LEAF);
}

function drawCherry(ctx) {
  fillAll(ctx, '#ee1c40');
  fillEllipse(ctx, 0, -0.84, 0.34, 0.12, 0, '#8f0a22');
}

function traceLemon(ctx) {
  ctx.arc(0, 0, 1, Math.PI * 1.15, Math.PI * 1.85);
  ctx.quadraticCurveTo(1.04, -0.2, 1.2, -0.15);
  ctx.quadraticCurveTo(1.28, 0, 1.2, 0.15);
  ctx.quadraticCurveTo(1.04, 0.2, Math.cos(0.15 * Math.PI), Math.sin(0.15 * Math.PI));
  ctx.arc(0, 0, 1, Math.PI * 0.15, Math.PI * 0.85);
  ctx.quadraticCurveTo(-1.04, 0.2, -1.2, 0.15);
  ctx.quadraticCurveTo(-1.28, 0, -1.2, -0.15);
  ctx.quadraticCurveTo(-1.04, -0.2, Math.cos(1.15 * Math.PI), Math.sin(1.15 * Math.PI));
  ctx.closePath();
}

function drawLemon(ctx) {
  fillAll(ctx, '#ffe433');
  const pores = [[-0.72, 0.1], [-0.55, 0.52], [-0.1, 0.76], [0.4, 0.68], [0.72, 0.3], [0.74, -0.2], [0.45, -0.66], [0, -0.78], [-0.75, -0.2]];
  for (const [x, y] of pores) fillCircle(ctx, x, y, 0.055, '#c99a00');
}

function drawPomegranateCrown(ctx, edgeWidth) {
  const spikes = [[-0.26, -0.8], [-0.44, -1.36], [-0.16, -1.16], [0, -1.4], [0.16, -1.16], [0.44, -1.36], [0.26, -0.8]];
  drawSticker(ctx, edgeWidth, POMEGRANATE, () => tracePolygon(ctx, spikes));
}

// Magenta rather than red, so it doesn't look like the cherry.
function drawPomegranateHalf(ctx) {
  fillAll(ctx, POMEGRANATE);
  fillCircle(ctx, 0, 0, 0.8, '#ffeccf');
  repeatAround(ctx, 10, () => {
    fillEllipse(ctx, 0, -0.54, 0.155, 0.2, 0, POMEGRANATE);
    fillEllipse(ctx, -0.05, -0.62, 0.035, 0.055, 0, '#ffb3dc');
  });
}

function drawOrangeSlice(ctx) {
  fillAll(ctx, '#ff8a00');
  fillCircle(ctx, 0, 0, 0.83, '#fff3d6');
  fillCircle(ctx, 0, 0, 0.75, '#ffa01f');
  repeatAround(ctx, 10, () => strokeLine(ctx, 0, 0, 0, -0.78, 0.1, '#fff3d6'));
}

function drawCoconutHalf(ctx) {
  fillAll(ctx, '#a0652f');
  repeatAround(ctx, 36, () => strokeLine(ctx, 0, -0.86, 0.05, -0.97, 0.035, '#dba86c'));
  fillCircle(ctx, 0, 0, 0.8, '#fff');
  fillCircle(ctx, 0, 0, 0.55, '#cfdde3');
  fillCircle(ctx, 0.05, 0.06, 0.48, '#e6f0f3');
}

function drawPineappleCrown(ctx, edgeWidth) {
  const leaves = [[-1.2, 0.62], [1.2, 0.62], [-0.8, 0.75], [0.8, 0.75], [-0.4, 0.82], [0.4, 0.82], [0, 0.85]];
  leaves.forEach(([lean, length], i) => {
    ctx.save();
    ctx.translate(lean * 0.22, -0.72);
    ctx.rotate(lean * 0.75);
    drawSticker(ctx, edgeWidth, i % 4 < 2 ? LEAF_DARK : LEAF, () => {
      ctx.moveTo(-0.13, 0);
      ctx.quadraticCurveTo(-0.17, -length * 0.5, 0, -length);
      ctx.quadraticCurveTo(0.17, -length * 0.5, 0.13, 0);
      ctx.closePath();
    });
    ctx.restore();
  });
}

function drawPineapple(ctx) {
  fillAll(ctx, '#ffbd1f');
  for (let offset = -1.75; offset <= 1.75; offset += 0.35) {
    strokeLine(ctx, offset - 0.8, -1, offset + 0.8, 1, 0.05, '#a85f00');
    strokeLine(ctx, offset + 0.8, -1, offset - 0.8, 1, 0.05, '#a85f00');
  }
  for (let row = -4; row <= 4; row++) {
    for (let column = -3; column <= 3; column++) {
      const x = column * 0.35 + (row % 2 === 0 ? 0.175 : 0);
      fillCircle(ctx, x, row * 0.219, 0.035, '#6e3b00');
    }
  }
}

function drawWatermelonSlice(ctx) {
  fillAll(ctx, '#1f9a48');
  repeatAround(ctx, 18, () => strokeLine(ctx, 0, -0.9, 0, -1, 0.13, '#7be389'));
  fillCircle(ctx, 0, 0, 0.84, '#f2fbd8');
  fillCircle(ctx, 0, 0, 0.77, '#ff3d52');
  repeatAround(ctx, 9, () => drawSeed(ctx, 0, -0.6));
  ctx.rotate(Math.PI / 9);
  repeatAround(ctx, 9, () => drawSeed(ctx, 0, -0.38));
}

function drawSeed(ctx, x, y) {
  ctx.beginPath();
  ctx.moveTo(x, y + 0.09);
  ctx.bezierCurveTo(x - 0.09, y - 0.02, x - 0.05, y - 0.09, x, y - 0.09);
  ctx.bezierCurveTo(x + 0.05, y - 0.09, x + 0.09, y - 0.02, x, y + 0.09);
  ctx.fillStyle = '#1a0a08';
  ctx.fill();
}

// --- Drawing helpers

// Parts that stick out get the same edge as the fruits, like a sticker.
function drawSticker(ctx, edgeWidth, color, trace) {
  ctx.beginPath();
  trace();
  ctx.lineWidth = edgeWidth * 1.5;
  ctx.strokeStyle = EDGE_COLOR;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawStickerLine(ctx, edgeWidth, color, width, trace) {
  ctx.beginPath();
  trace();
  ctx.lineWidth = width + edgeWidth * 1.5;
  ctx.strokeStyle = EDGE_COLOR;
  ctx.stroke();
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function drawLeaf(ctx, edgeWidth, x, y, length, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  drawSticker(ctx, edgeWidth, color, () => {
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(length * 0.45, -length * 0.42, length, 0);
    ctx.quadraticCurveTo(length * 0.45, length * 0.42, 0, 0);
    ctx.closePath();
  });
  ctx.restore();
}

function traceCircle(ctx) {
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
}

function tracePolygon(ctx, points) {
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath();
}

function fillAll(ctx, color) {
  ctx.fillStyle = color;
  ctx.fillRect(-1.3, -1.3, 2.6, 2.6);
}

function fillCircle(ctx, x, y, radius, color) {
  fillEllipse(ctx, x, y, radius, radius, 0, color);
}

function fillEllipse(ctx, x, y, radiusX, radiusY, angle, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, angle, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function strokeLine(ctx, x1, y1, x2, y2, width, color) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function repeatAround(ctx, count, draw) {
  for (let i = 0; i < count; i++) {
    ctx.save();
    ctx.rotate((i / count) * Math.PI * 2);
    draw();
    ctx.restore();
  }
}
