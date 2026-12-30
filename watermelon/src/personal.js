// The personal part of the gift. Everything here is optional.
export const PERSONAL = {
  friendName: 'Lena',
  greeting: '',
  signature: '',

  // Recordings. Every file must also be in the list in sw.js, so it plays offline. Leave one empty to skip it.
  watermelonVoice: 'voice/one-watermelon.m4a', // each time a watermelon is made
  twoWatermelonsVoice: 'voice/two-watermelons.m4a',
  thirdWatermelonVoice: 'voice/third-watermelon.m4a', // the third one made in a game, instead of watermelonVoice
  closeCallVoice: 'voice/close-call.m4a', // fruit was over the line for 2 seconds, and then wasn't
  highScoreVoice: 'voice/1000-points.m4a', // 1000 points, once per game
  tidyBoxVoice: '', // the box is almost empty after 30 drops, once per game
  // Lost with at least 90% of the best score. They take turns.
  almostBestVoices: ['voice/almost-high-score-1.m4a', 'voice/almost-high-score-2.m4a'],
  welcomeBackVoice: 'voice/back-after-a-week-away.m4a', // back after a week or more

  // Recordings for a new high score. The first one plays once, for the very first high score. After that the
  // others take turns, in this order.
  firstNewBestVoice: 'voice/first.m4a',
  newBestVoices: [
    'voice/2.m4a',
    'voice/3.m4a',
    'voice/4.m4a',
    'voice/5.m4a',
    'voice/6.m4a',
    'voice/7.m4a',
    'voice/8.m4a',
  ],
};
