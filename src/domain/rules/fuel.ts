/** Fuel used = start + filled - end. */
export function fuelUsed(start: number, filled: number, end: number): number {
  return Math.round((start + filled - end) * 100) / 100;
}

/** Litres per engine hour, 1 decimal. 0 when no engine hours. */
export function litresPerHour(used: number, engineHours: number): number {
  return engineHours > 0 ? Math.round((used / engineHours) * 10) / 10 : 0;
}

/** Difference between the diesel bill and the sensor; 0 when within tolerance. */
export function billDifference(billLitres: number, sensorLitres: number, toleranceL: number): number {
  const diff = Math.abs(billLitres - sensorLitres);
  return diff > toleranceL ? diff : 0;
}
