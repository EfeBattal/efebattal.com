export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * The shortest open path from `start` through every point, found exactly with
 * the Held-Karp algorithm. Returns the same point objects in visiting order.
 *
 * Checking every order would take n! steps. Held-Karp only remembers, for each
 * set of visited points and each point it could end on, the shortest way to get
 * there. That needs n² · 2ⁿ steps, which is instant for the 9 points used here
 * but doubles with each one added.
 */
export function shortestRoute(start, points) {
  const n = points.length;
  if (n === 0) return [];

  const sets = 1 << n;
  const best = new Float64Array(sets * n).fill(Infinity); // best[set * n + last]
  const previous = new Int8Array(sets * n).fill(-1);

  for (let i = 0; i < n; i++) best[(1 << i) * n + i] = distance(start, points[i]);

  for (let set = 1; set < sets; set++) {
    for (let last = 0; last < n; last++) {
      const soFar = best[set * n + last];
      if (soFar === Infinity) continue;
      for (let next = 0; next < n; next++) {
        if (set & (1 << next)) continue;
        const slot = (set | (1 << next)) * n + next;
        const length = soFar + distance(points[last], points[next]);
        if (length < best[slot]) {
          best[slot] = length;
          previous[slot] = last;
        }
      }
    }
  }

  let set = sets - 1;
  let last = 0;
  for (let i = 1; i < n; i++) if (best[set * n + i] < best[set * n + last]) last = i;

  const route = [];
  while (last !== -1) {
    route.push(points[last]);
    const before = previous[set * n + last];
    set &= ~(1 << last);
    last = before;
  }
  return route.reverse();
}
