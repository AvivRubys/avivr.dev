import { DROPPABLE_NUMBERS, WATERMELON_NUMBER, fruitByNumber } from './fruits.js';

const { Engine, Bodies, Body, Composite, Events } = globalThis.Matter;

export const WORLD_WIDTH = 430;
export const WORLD_HEIGHT = 580;
export const LINE_Y = 120;
export const HELD_Y = 58;
export const STEP_MS = 1000 / 60;

const TWO_WATERMELONS_BONUS = 100;
const NEXT_FRUIT_DELAY_MS = 550;
const OVER_LINE_LIMIT_MS = 3000;
const OVER_LINE_GRACE_MS = 300;
const NEAR_LINE_DISTANCE = 70;
const SETTLED_SPEED = 1;
const WALL_THICKNESS = 200;

// Low friction lets fruits roll and shove each other.
const GRAVITY = 1.7;
const FRICTION = 0.01;
const STATIC_FRICTION = 0.02;
const AIR_FRICTION = 0.01125;
const BOUNCINESS = 0.35;

// Matter.js moves overlapping fruits apart without giving them speed, so merges and landings get their own push.
// It's spread over several steps, because packed fruits swallow a single big kick at once and stop dead.
const PUSH_STEPS = 12; // 0.2 seconds
const PUSH_SPEED = 14; // away from the pushing fruit, in any direction. All steps together
const SIDE_PUSH_SPEED = 11.5; // extra, straight left or right
const PUSH_RADIUS = 60; // a fruit of this size pushes at the speeds above, a bigger one pushes harder
const MERGE_PUSH = { strength: 1, reach: 40 }; // it fades to nothing across a gap as wide as its reach
const LANDING_PUSH = { strength: 0.3, reach: 4 };

// Rules and physics only, no drawing or sound. step() returns what happened:
//   { type: 'ready', number }                 the held fruit can be dropped
//   { type: 'land', number, x, speed }        a dropped fruit touched something
//   { type: 'merge', number, x, y }           two fruits became a fruit with this number
//   { type: 'vanish', x, y }                  two watermelons met
//   { type: 'over' }                          the box is full
export function createGame({ random = Math.random } = {}) {
  const engine = Engine.create({ positionIterations: 10, velocityIterations: 8, gravity: { y: GRAVITY } });
  const floor = createWall(WORLD_WIDTH / 2, WORLD_HEIGHT + WALL_THICKNESS / 2, WORLD_WIDTH * 3, WALL_THICKNESS);
  const leftWall = createWall(-WALL_THICKNESS / 2, 0, WALL_THICKNESS, WORLD_HEIGHT * 4);
  const rightWall = createWall(WORLD_WIDTH + WALL_THICKNESS / 2, 0, WALL_THICKNESS, WORLD_HEIGHT * 4);
  Composite.add(engine.world, [floor, leftWall, rightWall]);

  const fruitsByBodyId = new Map();
  const touchingPairs = [];
  Events.on(engine, 'collisionStart', ({ pairs }) => touchingPairs.push(...pairs));
  Events.on(engine, 'collisionActive', ({ pairs }) => touchingPairs.push(...pairs));

  const game = {
    score: 0,
    isOver: false,
    heldNumber: randomNumber(),
    nextNumber: randomNumber(),
    readyInMs: 0,
    fruits: () => [...fruitsByBodyId.values()],
    addFruit,
    drop,
    step,
    danger,
    findLanding: (x) => findLanding(game.fruits(), x, fruitByNumber(game.heldNumber).radius),
  };
  return game;

  function randomNumber() {
    return DROPPABLE_NUMBERS[Math.floor(random() * DROPPABLE_NUMBERS.length)];
  }

  function addFruit(number, x, y, { hasLanded = false } = {}) {
    const { radius } = fruitByNumber(number);
    const body = Bodies.circle(x, y, radius, {
      restitution: BOUNCINESS,
      friction: FRICTION,
      frictionStatic: STATIC_FRICTION,
      frictionAir: AIR_FRICTION,
      density: densityFor(radius),
      slop: 0.02,
    });
    const fruit = { id: body.id, number, body, radius, push: null, hasLanded, overLineMs: 0, ageMs: 0 };
    fruitsByBodyId.set(body.id, fruit);
    Composite.add(engine.world, body);
    return fruit;
  }

  function removeFruit(fruit) {
    fruitsByBodyId.delete(fruit.id);
    Composite.remove(engine.world, fruit.body);
  }

  function drop(x) {
    if (game.isOver || game.readyInMs > 0) return false;

    addFruit(game.heldNumber, clampToBox(x, fruitByNumber(game.heldNumber).radius), HELD_Y);
    game.heldNumber = game.nextNumber;
    game.nextNumber = randomNumber();
    game.readyInMs = NEXT_FRUIT_DELAY_MS;
    return true;
  }

  function step() {
    if (game.isOver) return [];

    for (const fruit of fruitsByBodyId.values()) if (fruit.push) continuePush(fruit);

    touchingPairs.length = 0;
    Engine.update(engine, STEP_MS);

    return [...markLandedFruits(), ...mergeTouchingFruits(), ...tickHeldFruit(), ...tickOverLine()];
  }

  function markLandedFruits() {
    const events = [];
    for (const { bodyA, bodyB } of touchingPairs) {
      if (isSideWall(bodyA) || isSideWall(bodyB)) continue;

      for (const body of [bodyA, bodyB]) {
        const fruit = fruitsByBodyId.get(body.id);
        if (!fruit || fruit.hasLanded) continue;
        fruit.hasLanded = true;
        startPush(fruit, LANDING_PUSH);
        events.push({ type: 'land', number: fruit.number, x: body.position.x, speed: body.speed });
      }
    }
    return events;
  }

  function mergeTouchingFruits() {
    const events = [];
    for (const { bodyA, bodyB } of touchingPairs) {
      const a = fruitsByBodyId.get(bodyA.id);
      const b = fruitsByBodyId.get(bodyB.id);
      if (!a || !b || a.number !== b.number) continue;

      removeFruit(a);
      removeFruit(b);
      game.score += (a.number * (a.number + 1)) / 2;
      const x = (bodyA.position.x + bodyB.position.x) / 2;
      const y = (bodyA.position.y + bodyB.position.y) / 2;

      if (a.number === WATERMELON_NUMBER) {
        game.score += TWO_WATERMELONS_BONUS;
        events.push({ type: 'vanish', x, y });
        continue;
      }

      const number = a.number + 1;
      const merged = addFruit(number, x, y, { hasLanded: true });
      Body.setVelocity(merged.body, {
        x: (bodyA.velocity.x + bodyB.velocity.x) / 2,
        y: (bodyA.velocity.y + bodyB.velocity.y) / 2,
      });
      resize(merged, a.radius);
      startPush(merged, MERGE_PUSH);
      events.push({ type: 'merge', number, x, y });
    }
    return events;
  }

  function startPush(fruit, { strength, reach }) {
    fruit.push = { strength, reach, startRadius: fruit.radius, stepsLeft: PUSH_STEPS };
  }

  // A merged fruit also grows to its full size during its push, so it doesn't bump its neighbors aside in one step.
  function continuePush(fruit) {
    const { startRadius, stepsLeft } = fruit.push;
    pushNeighborsAway(fruit);

    const progress = 1 - (stepsLeft - 1) / PUSH_STEPS;
    const growth = fruitByNumber(fruit.number).radius - startRadius;
    resize(fruit, startRadius + growth * easeInOut(progress));

    fruit.push = stepsLeft > 1 ? { ...fruit.push, stepsLeft: stepsLeft - 1 } : null;
  }

  function resize(fruit, radius) {
    Body.scale(fruit.body, radius / fruit.radius, radius / fruit.radius);
    fruit.radius = radius;
  }

  function pushNeighborsAway(pusher) {
    const center = pusher.body.position;
    const { radius } = fruitByNumber(pusher.number);
    const { strength, reach, stepsLeft } = pusher.push;

    for (const { body, number } of fruitsByBodyId.values()) {
      if (body === pusher.body) continue;

      const dx = body.position.x - center.x;
      const dy = body.position.y - center.y;
      const distance = Math.hypot(dx, dy);
      const gap = Math.max(0, distance - radius - fruitByNumber(number).radius);
      if (gap > reach) continue;

      const share = strength * shareOfPush(stepsLeft) * (radius / PUSH_RADIUS) * (1 - gap / reach);
      Body.setVelocity(body, {
        x: body.velocity.x + share * ((dx / distance) * PUSH_SPEED + Math.sign(dx) * SIDE_PUSH_SPEED),
        y: body.velocity.y + share * (dy / distance) * PUSH_SPEED,
      });
    }
  }

  function tickHeldFruit() {
    if (game.readyInMs <= 0) return [];
    game.readyInMs -= STEP_MS;
    return game.readyInMs <= 0 ? [{ type: 'ready', number: game.heldNumber }] : [];
  }

  function tickOverLine() {
    for (const fruit of fruitsByBodyId.values()) {
      fruit.ageMs += STEP_MS;
      const isOverLine = fruit.hasLanded && topOf(fruit) < LINE_Y;
      fruit.overLineMs = isOverLine ? fruit.overLineMs + STEP_MS : 0;
      if (fruit.overLineMs > OVER_LINE_LIMIT_MS) game.isOver = true;
    }
    return game.isOver ? [{ type: 'over' }] : [];
  }

  // 'over': a fruit is past the line and the 3 second countdown runs. 'near': the pile is close to the line.
  function danger() {
    const landed = game.fruits().filter((fruit) => fruit.hasLanded);
    const overLine = landed.find((fruit) => fruit.overLineMs > OVER_LINE_GRACE_MS);
    if (overLine) return { level: 'over', x: overLine.body.position.x };

    const nearLine = landed.find(
      (fruit) => topOf(fruit) < LINE_Y + NEAR_LINE_DISTANCE && fruit.body.speed < SETTLED_SPEED,
    );
    if (nearLine) return { level: 'near', x: nearLine.body.position.x };

    return { level: 'safe' };
  }

  function isSideWall(body) {
    return body === leftWall || body === rightWall;
  }
}

export function clampToBox(x, radius) {
  return Math.min(Math.max(x, radius), WORLD_WIDTH - radius);
}

// Where a fruit dropped straight down at x first touches something. fruit is null when that's the floor.
export function findLanding(fruits, x, radius) {
  const droppedX = clampToBox(x, radius);
  let landing = { x: droppedX, y: WORLD_HEIGHT - radius, fruit: null };

  for (const fruit of fruits) {
    const reach = radius + fruitByNumber(fruit.number).radius;
    const sideways = Math.abs(fruit.body.position.x - droppedX);
    if (sideways >= reach || !fruit.hasLanded) continue;

    const y = fruit.body.position.y - Math.sqrt(reach ** 2 - sideways ** 2);
    if (y < landing.y) landing = { x: droppedX, y, fruit };
  }
  return landing;
}

// The push swells and fades. The shares of all steps add up to 1.
function shareOfPush(stepsLeft) {
  return (Math.PI / (2 * PUSH_STEPS)) * Math.sin((Math.PI * (stepsLeft - 0.5)) / PUSH_STEPS);
}

function easeInOut(progress) {
  return progress ** 2 * (3 - 2 * progress);
}

// Big fruits are made of lighter stuff, so a cherry can still shove a coconut aside.
function densityFor(radius) {
  return 0.12 / radius ** 1.5;
}

function topOf(fruit) {
  return fruit.body.position.y - fruitByNumber(fruit.number).radius;
}

function createWall(x, y, width, height) {
  return Bodies.rectangle(x, y, width, height, { isStatic: true, friction: FRICTION });
}
