// The personal part of the gift. Everything here is optional.
export const PERSONAL = {
  friendName: 'Lena',
  greeting: '',
  signature: '',

  // Recordings for special moments. The title is what the list of voice lines shows. When a moment has several
  // recordings, the ones not heard yet come first. Every file must also be in the list in sw.js, so it plays offline.
  voices: {
    watermelon: { title: 'You made a watermelon', files: ['voice/one-watermelon.m4a'] },
    twoWatermelons: { title: 'Two watermelons joined', files: ['voice/two-watermelons.m4a'] },
    thirdWatermelon: { title: 'Three watermelons in one game', files: ['voice/third-watermelon.m4a'] },
    closeCall: { title: 'Close call', files: ['voice/close-call.m4a'] },
    highScore: { title: '1000 points', files: ['voice/1000-points.m4a'] },
    longAway: { title: 'Back after a week', files: ['voice/back-after-a-week-away.m4a'] },
    almostBest: {
      title: 'Almost a best score',
      files: ['voice/almost-high-score-1.m4a', 'voice/almost-high-score-2.m4a'],
    },
    newBest: {
      title: 'New best score',
      firstFile: 'voice/first.m4a', // only for the very first best score
      files: [
        'voice/2.m4a',
        'voice/3.m4a',
        'voice/4.m4a',
        'voice/5.m4a',
        'voice/6.m4a',
        'voice/7.m4a',
        'voice/8.m4a',
      ],
    },
  },
};
