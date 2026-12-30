import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeTurn, scoreDart } from '../js/scoring.js';

/** Points for a dart `mm` from the centre, `degrees` clockwise from the top. */
function pointsAt(mm, degrees) {
  const angle = (degrees * Math.PI) / 180;
  return scoreDart(Math.sin(angle) * mm, -Math.cos(angle) * mm).points;
}

test('scores the rings', () => {
  assert.equal(pointsAt(0, 0), 50);
  assert.equal(pointsAt(10, 0), 25);
  assert.equal(pointsAt(50, 0), 20);
  assert.equal(pointsAt(103, 0), 60);
  assert.equal(pointsAt(130, 0), 20);
  assert.equal(pointsAt(165, 0), 40);
  assert.equal(pointsAt(171, 0), 0);
});

test('scores the numbers clockwise', () => {
  assert.equal(pointsAt(50, 90), 6);
  assert.equal(pointsAt(50, 180), 3);
  assert.equal(pointsAt(50, 270), 11);
});

test('changes number halfway between two', () => {
  assert.equal(pointsAt(50, 8.9), 20);
  assert.equal(pointsAt(50, 9.1), 1);
  assert.equal(pointsAt(50, 350.9), 5);
  assert.equal(pointsAt(50, 351.1), 20);
});

test('totals only a full turn', () => {
  const darts = [scoreDart(0, -50), scoreDart(0, 200), scoreDart(0, 0)];
  assert.equal(describeTurn(darts.slice(0, 2)), '20, a miss.');
  assert.equal(describeTurn(darts), '20, a miss, bull. 70 for the turn.');
  assert.equal(describeTurn(darts.slice(2)), 'Bull.');
});
