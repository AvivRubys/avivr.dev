import { STEP_MS } from './game.js';

const CLOSE_CALL_MS = 2000; // over the line this long. The game is lost after 3 seconds
const SAFE_AGAIN_MS = 500; // a fruit that bobs on the line isn't safe yet
const HIGH_SCORE = 1000;
const TIDY_BOX = { minDrops: 30, maxFruits: 4 };

// Spots the special moments of one game that have their own recording. Call check() after every game step.
export function createMilestones(game) {
  let drops = 0;
  let longestOverLineMs = 0;
  let safeMs = 0;

  return { check };

  function check(events) {
    const hasDropped = events.some((event) => event.type === 'ready');
    if (hasDropped) drops++;

    return {
      isCloseCall: checkCloseCall(),
      hasHighScore: game.score >= HIGH_SCORE,
      isBoxTidy: hasDropped && drops >= TIDY_BOX.minDrops && game.fruits().length <= TIDY_BOX.maxFruits,
    };
  }

  function checkCloseCall() {
    const overLineMs = Math.max(0, ...game.fruits().map((fruit) => fruit.overLineMs));
    if (overLineMs > 0) {
      longestOverLineMs = Math.max(longestOverLineMs, overLineMs);
      safeMs = 0;
      return false;
    }

    safeMs += STEP_MS;
    if (safeMs < SAFE_AGAIN_MS) return false;
    const isCloseCall = longestOverLineMs >= CLOSE_CALL_MS;
    longestOverLineMs = 0;
    return isCloseCall;
  }
}
