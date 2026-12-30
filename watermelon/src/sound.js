import { WORLD_WIDTH } from './game.js';

// Every fruit has its own note. Small fruits are high, big fruits are low.
const FRUIT_NOTES_HZ = [1046.5, 880, 784, 659.3, 523.3, 440, 329.6, 261.6];

const noteOf = (number) => FRUIT_NOTES_HZ[number - 1];

export function createSound() {
  let context = null;
  let output = null;
  let isOn = true;
  const voiceBuffers = new Map();
  let playingVoice = null;

  return {
    setOn: (on) => (isOn = on),
    unlock,
    loadVoice,
    playVoice,
    stopVoice,

    fruitReady: (number) => pluck(noteOf(number), { gain: 0.6 }),

    // Dragging over the pile "plays" it: you hear the note of the fruit below your finger.
    aimOverFruit: (number, x) => pluck(noteOf(number), { x, gain: 0.5, decaySeconds: 0.18 }),
    aimOverFloor: (x) => thump(190, { x, gain: 0.5, decaySeconds: 0.09 }),
    aimOverMatch(x) {
      pluck(1318.5, { x, gain: 0.3, decaySeconds: 0.2 });
      pluck(1975.5, { x, gain: 0.3, decaySeconds: 0.35, delaySeconds: 0.09 });
    },

    drop: (x) => sweep(700, 260, { x, gain: 0.35, durationSeconds: 0.16 }),
    land(number, x, speed) {
      thump(260 - number * 14, { x, gain: Math.min(0.8, 0.35 + speed * 0.04), decaySeconds: 0.12 });
    },
    merge(number, x) {
      sweep(300, 900, { x, gain: 0.16, durationSeconds: 0.08 });
      pluck(noteOf(number), { x, gain: 0.45, decaySeconds: 0.6, delaySeconds: 0.05 });
      pluck(noteOf(number) * 1.5, { x, gain: 0.2, decaySeconds: 0.5, delaySeconds: 0.12 });
    },
    watermelon: () => playMelody([523.3, 659.3, 784, 1046.5, 784, 1046.5, 1318.5], 0.12),

    heartbeat(x, isUrgent) {
      const gain = isUrgent ? 0.7 : 0.45;
      thump(isUrgent ? 240 : 170, { x, gain, decaySeconds: 0.12 });
      thump(isUrgent ? 200 : 140, { x, gain: gain * 0.8, decaySeconds: 0.16, delaySeconds: 0.16 });
    },
    gameOver: () => playMelody([523.3, 440, 349.2, 261.6], 0.24),
    newBest: () => playMelody([523.3, 659.3, 784, 1046.5, 1318.5, 1568], 0.14),
  };

  // Browsers only allow sound after a touch or key press, and phones pause it after a call.
  function unlock() {
    if (!context) {
      context = new AudioContext();
      output = context.createDynamicsCompressor();
      output.connect(context.destination);
    }
    if (context.state !== 'running') context.resume();
  }

  async function loadVoice(url) {
    unlock();
    const response = await fetch(url);
    voiceBuffers.set(url, await context.decodeAudioData(await response.arrayBuffer()));
  }

  // Stops the recording before it, so two never talk at once. Tells whether the recording could be played.
  function playVoice(url, { delaySeconds = 0, canInterrupt = true, evenWhenOff = false } = {}) {
    if ((!isOn && !evenWhenOff) || !voiceBuffers.has(url)) return false;
    if (playingVoice && !canInterrupt) return false;

    stopVoice();
    playingVoice = context.createBufferSource();
    playingVoice.buffer = voiceBuffers.get(url);
    playingVoice.connect(output);
    playingVoice.onended = ({ target }) => {
      if (target === playingVoice) playingVoice = null;
    };
    playingVoice.start(context.currentTime + delaySeconds);
    return true;
  }

  function stopVoice() {
    playingVoice?.stop();
    playingVoice = null;
  }

  function playMelody(notesHz, secondsPerNote) {
    notesHz.forEach((hz, i) => pluck(hz, { gain: 0.4, decaySeconds: 0.5, delaySeconds: i * secondsPerNote }));
  }

  // A marimba-like note: the tone itself plus a short bright click two octaves up.
  function pluck(hz, { x, gain, decaySeconds = 0.3, delaySeconds = 0 }) {
    tone('sine', hz, hz, { x, gain, seconds: decaySeconds, delaySeconds });
    tone('sine', hz * 4, hz * 4, { x, gain: gain * 0.25, seconds: decaySeconds * 0.25, delaySeconds });
  }

  // Triangle waves have overtones, so these low sounds stay audible on small phone speakers.
  function thump(hz, { x, gain, decaySeconds, delaySeconds = 0 }) {
    tone('triangle', hz, hz * 0.6, { x, gain, seconds: decaySeconds, delaySeconds });
  }

  function sweep(fromHz, toHz, { x, gain, durationSeconds }) {
    tone('triangle', fromHz, toHz, { x, gain, seconds: durationSeconds, delaySeconds: 0 });
  }

  function tone(type, fromHz, toHz, { x = WORLD_WIDTH / 2, gain, seconds, delaySeconds }) {
    if (!isOn || !context) return;

    const startAt = context.currentTime + delaySeconds;
    const endAt = startAt + seconds;
    const oscillator = new OscillatorNode(context, { type, frequency: fromHz });
    const envelope = new GainNode(context, { gain: 0 });
    const panner = new StereoPannerNode(context, { pan: ((x / WORLD_WIDTH) * 2 - 1) * 0.85 });

    oscillator.frequency.setValueAtTime(fromHz, startAt);
    oscillator.frequency.exponentialRampToValueAtTime(toHz, endAt);
    envelope.gain.setValueAtTime(0, startAt);
    envelope.gain.linearRampToValueAtTime(gain, startAt + 0.005);
    envelope.gain.exponentialRampToValueAtTime(0.0001, endAt);

    oscillator.connect(envelope).connect(panner).connect(output);
    oscillator.start(startAt);
    oscillator.stop(endAt);
  }
}
