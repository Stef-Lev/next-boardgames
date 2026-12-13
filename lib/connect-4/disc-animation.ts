export function discDropDuration(row: number) {
  return 300 + (row + 1) * 60;
}

export function discLandingDelay(row: number) {
  return discDropDuration(row) * 0.55;
}
