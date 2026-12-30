import assert from 'node:assert/strict';
import { test } from 'node:test';
import { distance, shortestRoute } from '../js/route.js';

const lengthOf = (start, route) => route.reduce((sum, point, i) => sum + distance(i ? route[i - 1] : start, point), 0);

function shortestByTryingEverything(start, points) {
  if (points.length === 0) return 0;
  return Math.min(...points.map((point) => distance(start, point) + shortestByTryingEverything(point, points.filter((p) => p !== point))));
}

test('no litter means no route', () => {
  assert.deepEqual(shortestRoute({ x: 0, y: 0 }, []), []);
});

test('visits points on a line in order', () => {
  const [a, b, c] = [{ x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }];
  assert.deepEqual(shortestRoute({ x: 0, y: 0 }, [c, a, b]), [a, b, c]);
});

test('copes with two pieces in the same place', () => {
  assert.equal(shortestRoute({ x: 0, y: 0 }, [{ x: 5, y: 5 }, { x: 5, y: 5 }]).length, 2);
});

test('is as short as trying every order, on 200 random lawns', () => {
  const random = () => ({ x: Math.random() * 380, y: Math.random() * 285 });
  for (let i = 0; i < 200; i++) {
    const start = random();
    const points = Array.from({ length: i % 8 }, random);
    const route = shortestRoute(start, points);
    assert.deepEqual(new Set(route), new Set(points));
    assert.ok(Math.abs(lengthOf(start, route) - shortestByTryingEverything(start, points)) < 1e-9);
  }
});
