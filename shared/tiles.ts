// Negative IDs are reusable punctuation tiles, non-negative IDs are dealt words.
export const punctuation = ['.', ',', '!', '?', ':', ';'];
export const punctuationName = ['Full stop', 'Comma', 'Exclamation mark', 'Question mark', 'Colon', 'Semicolon'];
export const maxWords = 10;
export const maxPunctuation = 12;
export const wordCount = (tiles: number[]) => tiles.filter(i => i >= 0).length;
export const punctuationCount = (tiles: number[]) => tiles.length - wordCount(tiles);
export const tileText = (hand: string[], i: number) => i < 0 ? punctuation[-i-1] : hand[i];
export function answerText(hand: string[], tiles: number[]) {
  return tiles.reduce((text, i) => text + (i >= 0 && text ? ' ' : '') + tileText(hand, i), '');
}
export function validAnswer(tiles: unknown, hand: string[], submit = false): tiles is number[] {
  if (!Array.isArray(tiles) || tiles.length > maxWords + maxPunctuation) return false;
  if (tiles.some(i => !Number.isInteger(i) || i < -punctuation.length || i >= hand.length)) return false;
  const words = tiles.filter(i => i >= 0);
  return words.length <= maxWords && punctuationCount(tiles) <= maxPunctuation
    && new Set(words).size === words.length && (!submit || words.length > 0);
}
