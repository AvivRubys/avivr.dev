import { PERSONAL } from './personal.js';

// unlockedVoices maps the file of every recording heard so far to the time it was first played.
const MOMENTS = Object.values(PERSONAL.voices);

export const VOICE_FILES = MOMENTS.flatMap(filesOf);

export function pickVoice(moment, unlockedVoices) {
  const { firstFile, files } = PERSONAL.voices[moment];
  if (firstFile && !unlockedVoices[firstFile]) return firstFile;

  const unheard = files.filter((file) => !unlockedVoices[file]);
  return pickRandom(unheard.length > 0 ? unheard : files);
}

// Newest first. Recordings of the same moment are numbered in the order they were unlocked.
export function listUnlockedVoices(unlockedVoices) {
  return MOMENTS.flatMap((moment) => {
    const files = filesOf(moment);
    return files
      .filter((file) => unlockedVoices[file])
      .sort((a, b) => unlockedVoices[a] - unlockedVoices[b])
      .map((file, i) => ({
        file,
        title: files.length > 1 ? `${moment.title} ${i + 1}` : moment.title,
        unlockedAt: unlockedVoices[file],
      }));
  }).sort((a, b) => b.unlockedAt - a.unlockedAt);
}

function filesOf({ firstFile, files }) {
  return firstFile ? [firstFile, ...files] : files;
}

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}
