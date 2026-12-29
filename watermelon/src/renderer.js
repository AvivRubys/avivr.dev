import { EDGE_WIDTH, clearFruitSprites, drawFruit, drawFruitBehind, overhangOf } from './fruitArt.js';
import { fruitByNumber } from './fruits.js';
import { HELD_Y, LINE_Y, WORLD_HEIGHT, WORLD_WIDTH } from './game.js';

const THEMES = {
  dark: { background: '#000', outline: '#fff', highlight: '#ffe600', danger: '#ff6b6b' },
  light: { background: '#fff', outline: '#000', highlight: '#0a3cff', danger: '#c40000' },
};

const POP_MS = 260;
const WALL_PX = 3; // the canvas border in style.css

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let pops = [];

  return { resize, draw, addPop, worldXFromClientX };

  // Fits the whole box into the space the page gives it, at the screen's full sharpness.
  function resize() {
    const { clientWidth, clientHeight } = canvas.parentElement;
    const scale = Math.min((clientWidth - WALL_PX * 2) / WORLD_WIDTH, (clientHeight - WALL_PX) / WORLD_HEIGHT);
    canvas.style.width = `${WORLD_WIDTH * scale}px`;
    canvas.style.height = `${WORLD_HEIGHT * scale}px`;
    canvas.width = Math.round(WORLD_WIDTH * scale * devicePixelRatio);
    canvas.height = Math.round(WORLD_HEIGHT * scale * devicePixelRatio);
    clearFruitSprites();
  }

  function worldXFromClientX(clientX) {
    const { left, width } = canvas.getBoundingClientRect();
    return ((clientX - left) / width) * WORLD_WIDTH;
  }

  function addPop(number, x, y) {
    if (reducedMotion.matches) return;
    pops.push({ x, y, radius: fruitByNumber(number).radius, startedAt: performance.now() });
  }

  function draw(game, { landing, isMatch, dangerLevel, background }) {
    const theme = THEMES[background];
    const scale = canvas.width / WORLD_WIDTH;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = theme.background;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    drawDangerLine(theme, dangerLevel);
    // Leaves and stems go behind all fruits, so they never cover a number.
    for (const fruit of game.fruits()) drawInBox(drawFruitBehind, fruit);
    for (const fruit of game.fruits()) drawInBox(drawFruit, fruit);
    drawPops(theme);
    if (game.isOver) return;

    if (game.readyInMs <= 0) drawGuide(theme, game, landing, isMatch);
    drawHeldFruit(game, landing.x);
  }

  function drawInBox(drawLayer, { body, number, radius }) {
    ctx.save();
    ctx.translate(body.position.x, body.position.y);
    const scale = radius / fruitByNumber(number).radius; // below 1 while a merged fruit grows
    drawLayer(ctx, number, { angle: body.angle, scale });
    ctx.restore();
  }

  function drawHeldFruit(game, x) {
    ctx.save();
    ctx.globalAlpha = game.readyInMs > 0 ? 0.45 : 1;
    ctx.translate(x, HELD_Y);
    drawFruitBehind(ctx, game.heldNumber);
    drawFruit(ctx, game.heldNumber);
    ctx.restore();
  }

  function drawGuide(theme, game, landing, isMatch) {
    const { radius } = fruitByNumber(game.heldNumber);
    const color = isMatch ? theme.highlight : theme.outline;

    ctx.save();
    ctx.setLineDash(isMatch ? [] : [4, 14]);
    ctx.lineCap = 'round';
    ctx.lineWidth = isMatch ? 12 : 5;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(landing.x, HELD_Y + radius + 8);
    ctx.lineTo(landing.x, Math.max(landing.y - radius - 6, HELD_Y + radius + 8));
    ctx.stroke();
    ctx.setLineDash([]);
    strokeCircle(landing.x, landing.y, radius - 3, isMatch ? 7 : 5, color);
    ctx.restore();
  }

  function drawDangerLine(theme, dangerLevel) {
    ctx.save();
    ctx.setLineDash(dangerLevel === 'safe' ? [18, 14] : []);
    ctx.lineWidth = { safe: 4, near: 8, over: 16 }[dangerLevel];
    ctx.strokeStyle = theme.danger;
    ctx.beginPath();
    ctx.moveTo(0, LINE_Y);
    ctx.lineTo(WORLD_WIDTH, LINE_Y);
    ctx.stroke();
    ctx.restore();
  }

  function drawPops(theme) {
    const now = performance.now();
    pops = pops.filter((pop) => now - pop.startedAt < POP_MS);
    for (const pop of pops) {
      const progress = (now - pop.startedAt) / POP_MS;
      strokeCircle(pop.x, pop.y, pop.radius + progress * 26, 10 * (1 - progress) + 1, theme.outline);
    }
  }

  function strokeCircle(x, y, radius, width, color) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
}

export function drawFruitIcon(canvas, number) {
  canvas.width = canvas.height = Math.round(canvas.clientWidth * devicePixelRatio);
  const ctx = canvas.getContext('2d');
  const { radius } = fruitByNumber(number);
  const scale = canvas.width / (radius * (2 + overhangOf(number)) + EDGE_WIDTH * 2);
  ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height - (radius + EDGE_WIDTH) * scale);
  drawFruitBehind(ctx, number);
  drawFruit(ctx, number);
}
