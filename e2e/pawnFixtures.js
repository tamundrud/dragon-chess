import { tapSquare } from './helpers.js';

export const pawnCaptures = [
  { faction: 'hooligan', squares: ['e2', 'e4', 'd7', 'd5', 'e4', 'd5'], before: 'white', after: 'black' },
  { faction: 'meathead', squares: ['e2', 'e4', 'd7', 'd5', 'a2', 'a3', 'd5', 'e4'], before: 'black', after: 'white' },
];

export async function playPawnCapture(page, capture) {
  for (const square of capture.squares) {
    await tapSquare(page, square);
    await page.clock.runFor(32);
  }
}

export async function waitForPawnPhase(page, phase, expect) {
  await expect.poll(async () => {
    await page.clock.runFor(32);
    return page.locator('#game-ui').getAttribute('data-attack-state');
  }, { intervals: [0], timeout: 30000 }).toBe(phase);
}
