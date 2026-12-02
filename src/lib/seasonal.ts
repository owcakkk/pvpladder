export const CHRISTMAS_END_UTC = Date.UTC(2027, 0, 1, 0, 0, 0, 0);

export function isChristmasThemeActive(now: Date = new Date()): boolean {
  return now.getTime() < CHRISTMAS_END_UTC;
}