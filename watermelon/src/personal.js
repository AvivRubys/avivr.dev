// The personal part of the gift. Everything here is optional.
export const PERSONAL = {
  friendName: 'Lena',
  greeting: '',
  signature: '',

  // Every file here must also be in the list in sw.js, so it plays offline.
  watermelonVoice: 'voice/one-watermelon.m4a', // each time a watermelon is made
  twoWatermelonsVoice: 'voice/two-watermelons.m4a',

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
