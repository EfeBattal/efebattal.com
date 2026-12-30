/** Numbers clockwise from the top of a standard dartboard. */
export const SECTORS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

/** Ring edges in millimetres from the centre, as on a standard board. */
export const RINGS = {
  bull: 6.35,
  outerBull: 15.9,
  trebleInner: 99,
  trebleOuter: 107,
  doubleInner: 162,
  doubleOuter: 170,
};

/** Scores a dart `x` mm right of and `y` mm below the centre of the board. */
export function scoreDart(x, y) {
  const radius = Math.hypot(x, y);
  if (radius <= RINGS.bull) return { points: 50, name: 'bull' };
  if (radius <= RINGS.outerBull) return { points: 25, name: 'outer bull' };
  if (radius > RINGS.doubleOuter) return { points: 0, name: 'a miss' };

  const turn = Math.PI * 2;
  const sector = turn / SECTORS.length;
  // Clockwise from the top, shifted half a sector because 20 is centred there.
  const angle = (Math.atan2(x, -y) + turn + sector / 2) % turn;
  const number = SECTORS[Math.floor(angle / sector) % SECTORS.length];

  if (radius >= RINGS.trebleInner && radius <= RINGS.trebleOuter) return { points: number * 3, name: `treble ${number}` };
  if (radius >= RINGS.doubleInner) return { points: number * 2, name: `double ${number}` };
  return { points: number, name: String(number) };
}

/** One line for a turn of up to three darts, such as "20, treble 5, bull. 85 for the turn." */
export function describeTurn(darts) {
  const names = darts.map((dart) => dart.name).join(', ');
  const line = `${names.charAt(0).toUpperCase()}${names.slice(1)}.`;
  if (darts.length < 3) return line;
  return `${line} ${darts.reduce((sum, dart) => sum + dart.points, 0)} for the turn.`;
}
