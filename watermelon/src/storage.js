const KEY = 'watermelon-8-fruits'; // scores from the version with 11 fruits can't be compared

const DEFAULTS = {
  bestScore: 0,
  newBestVoicesPlayed: 0,
  almostBestVoicesPlayed: 0,
  lastPlayedAt: null,
  isSoundOn: true,
  isVibrationOn: true,
  background: 'dark',
};

// Browsers can block storage (private mode, embedded pages). The game still works then, it just forgets.
export function loadSaved() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return DEFAULTS;
  }
}

export function save(saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Nothing to do: see loadSaved.
  }
}
