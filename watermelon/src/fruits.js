// Radii are in world units (the box is 430 wide and 620 high). The biggest fruit takes up over half of its width.
// A sloppy bot still makes it in most games, so re-check that if you change the sizes or how many can drop.
export const FRUITS = [
  { number: 1, name: 'Blueberry', radius: 31 },
  { number: 2, name: 'Cherry', radius: 38 },
  { number: 3, name: 'Lemon', radius: 46 },
  { number: 4, name: 'Pomegranate', radius: 56 },
  { number: 5, name: 'Orange', radius: 68 },
  { number: 6, name: 'Coconut', radius: 83 },
  { number: 7, name: 'Pineapple', radius: 101 },
  { number: 8, name: 'Watermelon', radius: 123 },
];

export const BIGGEST_DROPPABLE_NUMBER = 3;
export const WATERMELON_NUMBER = 8;

export function fruitByNumber(number) {
  return FRUITS[number - 1];
}
