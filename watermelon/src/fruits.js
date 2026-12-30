// Radii are in world units (the box is 430 wide and 580 high). The biggest fruit is a third of its height.
// A sloppy bot joins two watermelons in about 6% of games, so re-check that if you change the sizes or the drops.
export const FRUITS = [
  { number: 1, name: 'Blueberry', radius: 31 },
  { number: 2, name: 'Cherry', radius: 38 },
  { number: 3, name: 'Lemon', radius: 46 },
  { number: 4, name: 'Pomegranate', radius: 54 },
  { number: 5, name: 'Orange', radius: 62 },
  { number: 6, name: 'Coconut', radius: 72 },
  { number: 7, name: 'Pineapple', radius: 83 },
  { number: 8, name: 'Watermelon', radius: 96 },
];

export const DROPPABLE_NUMBERS = [1, 2, 2, 3, 3]; // one is picked at random, so 1 comes half as often
export const WATERMELON_NUMBER = 8;

export function fruitByNumber(number) {
  return FRUITS[number - 1];
}
