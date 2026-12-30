import { FRUITS, WATERMELON_NUMBER, fruitByNumber } from './fruits.js';
import { STEP_MS, WORLD_WIDTH, clampToBox, createGame } from './game.js';
import { createMilestones } from './milestones.js';
import { PERSONAL } from './personal.js';
import { createRenderer, drawFruitIcon } from './renderer.js';
import { createSound } from './sound.js';
import { loadSaved, save } from './storage.js';
import { VOICE_FILES, listUnlockedVoices, pickVoice } from './voices.js';

const HEARTBEAT_EVERY_MS = { near: 1500, over: 520 };
const GAME_OVER_SCREEN_DELAY_MS = 1300;
const NEW_BEST_MELODY_SECONDS = 1.1;
const GAME_OVER_MELODY_SECONDS = 1.2;
const WATERMELON_MELODY_SECONDS = 1;
const ALMOST_BEST_SHARE = 0.9;
const LONG_AWAY_MS = 7 * 24 * 60 * 60 * 1000;
const KEYBOARD_STEP = 8;
const LONGEST_FRAME_MS = 100;

const byId = (id) => document.getElementById(id);
const startScreen = byId('start-screen');
const menuScreen = byId('menu-screen');
const soundsScreen = byId('sounds-screen');
const voicesScreen = byId('voices-screen');
const overScreen = byId('over-screen');

const renderer = createRenderer(byId('box'));
const sound = createSound();
let saved = loadSaved();
let game = createGame();
let milestones = createMilestones(game);
let watermelonsMade = 0;
let hasCelebratedHighScore = false;
let aimX = WORLD_WIDTH / 2;
let aimedAtId = null;
let unspentMs = 0;
let lastFrameAt = performance.now();
let lastHeartbeatAt = 0;

await document.fonts.load('800 40px "Atkinson Hyperlegible Next"');
applySettings();
showPersonalTouch();
showVoiceCount();
listenToPlayer();
listenToScreens();
registerServiceWorker();
renderer.resize();
startScreen.showModal();
drawFruitIcon(byId('hero-fruit'), WATERMELON_NUMBER);
showScoreAndNext();
requestAnimationFrame(onFrame);

// --- Game loop

function onFrame(now) {
  const elapsedMs = Math.min(now - lastFrameAt, LONGEST_FRAME_MS);
  lastFrameAt = now;

  const isPaused = document.querySelector('dialog[open]') !== null;
  if (!isPaused) advance(elapsedMs, now);

  const landing = game.findLanding(aimX);
  renderer.draw(game, {
    landing,
    isMatch: isMatch(landing),
    dangerLevel: game.danger().level,
    background: saved.background,
  });
  requestAnimationFrame(onFrame);
}

function advance(elapsedMs, now) {
  unspentMs += elapsedMs;
  while (unspentMs >= STEP_MS) {
    unspentMs -= STEP_MS;
    game.step().forEach(reactTo);
    if (!game.isOver) celebrateMilestones(milestones.check());
  }
  beatHeartWhenInDanger(now);
}

function reactTo(event) {
  switch (event.type) {
    case 'ready':
      sound.fruitReady(event.number);
      if (isMatch(game.findLanding(aimX))) announceMatch(aimX);
      return;
    case 'land':
      return sound.land(event.number, event.x, event.speed);
    case 'merge':
      return celebrateMerge(event);
    case 'vanish':
      renderer.addPop(WATERMELON_NUMBER, event.x, event.y);
      return celebrateWatermelon('twoWatermelons');
    case 'over':
      return endGame();
  }
}

function celebrateMerge({ number, x, y }) {
  showScoreAndNext();
  renderer.addPop(number, x, y);
  if (number === WATERMELON_NUMBER) {
    watermelonsMade++;
    return celebrateWatermelon(watermelonsMade === 3 ? 'thirdWatermelon' : 'watermelon');
  }

  sound.merge(number, x);
  vibrate(25 + number * 8);
}

function celebrateWatermelon(moment) {
  showScoreAndNext();
  sound.watermelon();
  celebrateWithVoice(moment, { delaySeconds: WATERMELON_MELODY_SECONDS });
  vibrate([120, 60, 120, 60, 300]);
}

// These wait until no other recording is playing. A close call is old news by then, so that one is skipped.
function celebrateMilestones({ isCloseCall, hasHighScore }) {
  if (isCloseCall) celebrateWithVoice('closeCall', { canInterrupt: false });
  if (hasHighScore && !hasCelebratedHighScore) {
    hasCelebratedHighScore = celebrateWithVoice('highScore', { canInterrupt: false });
  }
}

function beatHeartWhenInDanger(now) {
  const { level, x } = game.danger();
  if (game.isOver || level === 'safe' || now - lastHeartbeatAt < HEARTBEAT_EVERY_MS[level]) return;

  lastHeartbeatAt = now;
  sound.heartbeat(x, level === 'over');
  if (level === 'over') vibrate([40, 80, 40]);
}

function endGame() {
  const isNewBest = game.score > saved.bestScore;
  const isAlmostBest = !isNewBest && game.score >= saved.bestScore * ALMOST_BEST_SHARE;
  if (isNewBest) updateSaved({ bestScore: game.score });

  sound[isNewBest ? 'newBest' : 'gameOver']();
  if (isNewBest) celebrateWithVoice('newBest', { delaySeconds: NEW_BEST_MELODY_SECONDS });
  if (isAlmostBest) celebrateWithVoice('almostBest', { delaySeconds: GAME_OVER_MELODY_SECONDS });
  vibrate(400);

  byId('over-title').textContent = isNewBest ? 'New best score!' : 'The box is full';
  byId('final-score').textContent = formatScore(game.score);
  byId('over-best').textContent = isNewBest ? '' : `Best score: ${formatScore(saved.bestScore)}`;
  setTimeout(() => overScreen.showModal(), GAME_OVER_SCREEN_DELAY_MS);
}

function startNewGame() {
  game = createGame();
  milestones = createMilestones(game);
  watermelonsMade = 0;
  hasCelebratedHighScore = false;
  aimedAtId = null;
  showScoreAndNext();
}

// --- Aiming and dropping

function listenToPlayer() {
  const stage = byId('stage');

  stage.addEventListener('pointerdown', (event) => {
    stage.setPointerCapture(event.pointerId);
    aimAt(renderer.worldXFromClientX(event.clientX));
  });
  stage.addEventListener('pointermove', (event) => aimAt(renderer.worldXFromClientX(event.clientX)));
  stage.addEventListener('pointerup', (event) => {
    if (event.isPrimary) dropFruit();
  });

  addEventListener('keydown', (event) => {
    if (document.querySelector('dialog[open]') || event.target.closest('button')) return;
    if (event.key === 'ArrowLeft') aimAt(aimX - KEYBOARD_STEP);
    if (event.key === 'ArrowRight') aimAt(aimX + KEYBOARD_STEP);
    if ((event.key === ' ' || event.key === 'ArrowDown') && !event.repeat) dropFruit();
    if (event.key === 'Escape') openMenu();
  });

  addEventListener('pointerdown', sound.unlock, { capture: true });
  addEventListener('keydown', sound.unlock, { capture: true });
  addEventListener('resize', renderer.resize);
}

function aimAt(x) {
  aimX = clampToBox(x, fruitByNumber(game.heldNumber).radius);

  const landing = game.findLanding(aimX);
  const landingId = landing.fruit?.id ?? 'floor';
  if (landingId === aimedAtId || game.readyInMs > 0 || game.isOver) return;

  aimedAtId = landingId;
  if (isMatch(landing)) return announceMatch(aimX);
  if (landing.fruit) return sound.aimOverFruit(landing.fruit.number, aimX);
  sound.aimOverFloor(aimX);
}

function isMatch(landing) {
  return landing.fruit?.number === game.heldNumber;
}

function announceMatch(x) {
  sound.aimOverMatch(x);
  vibrate(30);
}

function dropFruit() {
  if (!game.drop(aimX)) return;
  aimedAtId = null;
  sound.drop(aimX);
  showScoreAndNext();
}

function vibrate(pattern) {
  if (saved.isVibrationOn) navigator.vibrate?.(pattern);
}

// --- Screens and settings

function listenToScreens() {
  for (const button of document.querySelectorAll('[data-close]')) {
    button.addEventListener('click', () => button.closest('dialog').close());
  }

  startScreen.addEventListener('close', welcomePlayer);
  voicesScreen.addEventListener('close', sound.stopVoice);
  overScreen.addEventListener('close', startNewGame);
  byId('voices-button').addEventListener('click', openVoices);
  byId('menu-button').addEventListener('click', openMenu);
  byId('sounds-button').addEventListener('click', openSounds);
  byId('restart-button').addEventListener('click', restartOnSecondTap);

  byId('sound-toggle').addEventListener('click', () => updateSaved({ isSoundOn: !saved.isSoundOn }));
  byId('vibration-toggle').addEventListener('click', () => {
    updateSaved({ isVibrationOn: !saved.isVibrationOn });
    vibrate(60);
  });
  byId('background-toggle').addEventListener('click', () =>
    updateSaved({ background: saved.background === 'dark' ? 'light' : 'dark' }),
  );
  if (!navigator.vibrate) byId('vibration-toggle').hidden = true;

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !startScreen.open) updateSaved({ lastPlayedAt: Date.now() });
    if (document.hidden && !document.querySelector('dialog[open]') && !game.isOver) openMenu();
  });
}

function openMenu() {
  if (game.isOver) return;
  byId('restart-button').textContent = 'Start over';
  byId('best-score').textContent = formatScore(saved.bestScore);
  menuScreen.showModal();
}

function restartOnSecondTap() {
  const button = byId('restart-button');
  if (button.textContent === 'Start over') {
    button.textContent = 'Tap again to start over';
    return;
  }
  startNewGame();
  menuScreen.close();
}

function openSounds() {
  soundsScreen.showModal();
  soundsScreen.scrollTop = 0;

  const middle = WORLD_WIDTH / 2;
  byId('event-sounds').replaceChildren(
    createSoundButton('Match below you', () => sound.aimOverMatch(middle)),
    createSoundButton('Box is getting full', () => sound.heartbeat(middle, false)),
    createSoundButton('Over the line, hurry!', () => sound.heartbeat(middle, true)),
  );

  const fruitButtons = FRUITS.map((fruit) => {
    const button = createSoundButton(fruit.name, () => sound.merge(fruit.number, middle));
    button.prepend(document.createElement('canvas'));
    return button;
  });
  byId('fruit-sounds').replaceChildren(...fruitButtons);
  fruitButtons.forEach((button, i) => drawFruitIcon(button.firstChild, FRUITS[i].number));
}

function createSoundButton(label, play) {
  const button = document.createElement('button');
  button.type = 'button';
  button.append(label);
  button.addEventListener('click', play);
  return button;
}

function updateSaved(changes) {
  saved = { ...saved, ...changes };
  save(saved);
  applySettings();
}

function applySettings() {
  sound.setOn(saved.isSoundOn);
  document.documentElement.dataset.background = saved.background;
  byId('sound-toggle').lastElementChild.textContent = saved.isSoundOn ? 'On' : 'Off';
  byId('vibration-toggle').lastElementChild.textContent = saved.isVibrationOn ? 'On' : 'Off';
  byId('background-toggle').lastElementChild.textContent = saved.background === 'dark' ? 'Black' : 'White';
}

function showScoreAndNext() {
  byId('score').textContent = game.score; // no thousands comma, so five digits fit next to the next fruit
  byId('next-fruit').setAttribute('aria-label', fruitByNumber(game.nextNumber).name);
  drawFruitIcon(byId('next-fruit'), game.nextNumber);
}

function formatScore(score) {
  return score.toLocaleString('en');
}

// --- Personal touch

function showPersonalTouch() {
  if (PERSONAL.friendName) byId('start-title').textContent = `Hi ${PERSONAL.friendName}!`;
  for (const id of ['greeting', 'signature']) {
    byId(id).textContent = PERSONAL[id];
    byId(id).hidden = !PERSONAL[id];
  }
}

async function welcomePlayer() {
  const { lastPlayedAt } = saved;
  updateSaved({ lastPlayedAt: Date.now() });
  await loadVoices();

  const wasLongAway = lastPlayedAt !== null && Date.now() - lastPlayedAt >= LONG_AWAY_MS;
  if (wasLongAway) celebrateWithVoice('longAway', { canInterrupt: false });
}

function loadVoices() {
  return Promise.all(VOICE_FILES.map(sound.loadVoice));
}

// Plays a recording for this moment, which also unlocks it in the list of voice lines.
function celebrateWithVoice(moment, options) {
  const file = pickVoice(moment, saved.unlockedVoices);
  if (!sound.playVoice(file, options)) return false;

  if (!saved.unlockedVoices[file]) {
    updateSaved({ unlockedVoices: { ...saved.unlockedVoices, [file]: Date.now() } });
    showVoiceCount();
  }
  return true;
}

function showVoiceCount() {
  const count = `${listUnlockedVoices(saved.unlockedVoices).length}/${VOICE_FILES.length}`;
  byId('voices-count').textContent = count;
  byId('voices-button').setAttribute('aria-label', `Voice lines, ${count} unlocked`);
  byId('voices-title').textContent = `${count} voice lines unlocked!`;
}

function openVoices() {
  if (game.isOver) return;
  const unlocked = listUnlockedVoices(saved.unlockedVoices);
  byId('voices-hint').hidden = unlocked.length > 0;
  byId('voice-list').replaceChildren(
    ...unlocked.map(({ title, file }) => createSoundButton(title, () => sound.playVoice(file, { evenWhenOff: true }))),
  );
  voicesScreen.showModal();
  voicesScreen.scrollTop = 0;
}

// Makes the game work offline. Embedded previews don't allow it, and the game runs fine without.
function registerServiceWorker() {
  try {
    navigator.serviceWorker?.register('sw.js').catch((error) => console.warn('Offline mode is unavailable', error));
  } catch (error) {
    console.warn('Offline mode is unavailable', error);
  }
}
