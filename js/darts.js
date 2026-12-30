import { createLoop, pointOn, prepare, reducedMotion } from './canvas.js';
import { RINGS, SECTORS, describeTurn, scoreDart } from './scoring.js';

const FACE = 225; // mm to the edge of the black surround that holds the numbers
const FLIGHT_SECONDS = 0.4;
const HOLD = 34; // the tip sits this far above the finger

const IVORY = '#dccfb1';
const BLACK = '#29271a';
const RED = '#7d2430';
const GREEN = '#3f5a38';

/** The dartboard figure: flick the dart, press the board, or use the button. */
export function startDarts({ canvas, grip, button, note }) {
  let stuck = []; // darts in the board: { x, y } in mm from the centre
  let turn = [];
  let flight = null;
  let held = null; // { id, start, at, trail }

  const wake = createLoop(step);

  function geometry() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const radius = Math.min(height * 0.345, width * 0.42);
    return { width, height, radius, mm: radius / FACE, x: width / 2, y: radius + height * 0.045, rest: { x: width / 2, y: height - 64 } };
  }

  function step(seconds) {
    if (!canvas.clientWidth) return false;
    if (flight) {
      flight.progress = reducedMotion.matches ? 1 : Math.min(1, flight.progress + seconds / FLIGHT_SECONDS);
      if (flight.progress === 1) land();
    }
    draw();
    return flight !== null;
  }

  /** `from` and `to` are where the tip starts and lands, in pixels. */
  function launch(from, to) {
    if (flight) return;
    if (stuck.length >= 3) {
      stuck = [];
      turn = [];
    }
    flight = { from, to, progress: 0 };
    wake();
  }

  function launchFromRest(target, spread) {
    const { rest } = geometry();
    const angle = Math.random() * Math.PI * 2;
    const miss = Math.random() * spread;
    launch({ x: rest.x, y: rest.y - HOLD }, { x: target.x + Math.cos(angle) * miss, y: target.y + Math.sin(angle) * miss });
  }

  function land() {
    const { x, y, mm } = geometry();
    const dart = { x: (flight.to.x - x) / mm, y: (flight.to.y - y) / mm };
    flight = null;
    stuck.push(dart);
    turn.push(scoreDart(dart.x, dart.y));
    note.textContent = describeTurn(turn);
  }

  // ---- Flicking. Only the grip takes these, so a phone can still scroll over the board.
  grip.addEventListener('pointerdown', (event) => {
    if (flight || held || event.button !== 0) return;
    const at = pointOn(canvas, event);
    grip.setPointerCapture(event.pointerId);
    held = { id: event.pointerId, start: at, at, trail: [{ ...at, time: event.timeStamp }] };
    wake();
  });

  grip.addEventListener('pointermove', (event) => {
    if (held?.id !== event.pointerId) return;
    held.at = pointOn(canvas, event);
    held.trail.push({ ...held.at, time: event.timeStamp });
    if (held.trail.length > 12) held.trail.shift();
    wake();
  });

  grip.addEventListener('pointerup', (event) => {
    if (held?.id !== event.pointerId) return;
    const { start, trail } = held;
    const end = pointOn(canvas, event);
    held = null;

    // Speed over roughly the last tenth of a second, so a slow aim before the flick doesn't count.
    const recent = trail.find((point) => event.timeStamp - point.time < 110) ?? trail[trail.length - 1];
    const seconds = Math.max(16, event.timeStamp - recent.time) / 1000;
    const velocity = { x: (end.x - recent.x) / seconds, y: (end.y - recent.y) / seconds };

    if (velocity.y < -250) {
      const speed = Math.hypot(velocity.x, velocity.y);
      const { rest, y } = geometry();
      // The low power evens out gentle and hard flicks, so most throws reach the board.
      const reach = (rest.y - y) * Math.min(1.7, (speed / 900) ** 0.4);
      launch(
        { x: end.x, y: end.y - HOLD },
        { x: start.x + (velocity.x / speed) * reach, y: Math.max(12, start.y + (velocity.y / speed) * reach) },
      );
    }
    wake();
  });

  grip.addEventListener('pointercancel', () => {
    held = null;
    wake();
  });

  canvas.addEventListener('click', (event) => launchFromRest(pointOn(canvas, event), geometry().radius * 0.13));
  button.addEventListener('click', () => {
    const { x, y, radius } = geometry();
    launchFromRest({ x, y }, radius * 0.6);
  });

  // ---- Drawing
  function draw() {
    const g = prepare(canvas);
    const { x, y, radius, mm, rest } = geometry();

    drawBoard(g, x, y, radius, mm);

    for (const dart of stuck) {
      const tip = { x: x + dart.x * mm, y: y + dart.y * mm };
      g.strokeStyle = 'rgba(0, 0, 0, .35)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(tip.x, tip.y);
      g.lineTo(tip.x + 9, tip.y + 25);
      g.stroke();
      drawDart(g, tip.x, tip.y, (dart.x / FACE) * 0.35, 0.48, 0.62);
    }

    if (flight) {
      const { from, to, progress } = flight;
      const left = 1 - progress;
      const arc = 100 * progress * left;
      drawDart(
        g,
        from.x + (to.x - from.x) * progress,
        from.y + (to.y - from.y) * progress - arc,
        Math.atan2(to.x - from.x, from.y - to.y) * left,
        0.48 + 0.32 * left,
        0.62 + 0.38 * left,
      );
    } else {
      const at = held?.at ?? rest;
      drawDart(g, at.x, at.y - HOLD, 0, 0.8, 1);
    }
  }

  new ResizeObserver(wake).observe(canvas);
  // The numbers are drawn, so they need redrawing once the typeface arrives.
  document.fonts.load('16px "Libre Caslon Text"').then(wake, wake);
}

function disc(g, color, x, y, radius) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, radius, 0, Math.PI * 2);
  g.fill();
}

function drawBoard(g, x, y, radius, mm) {
  const sector = (Math.PI * 2) / SECTORS.length;
  const { bull, outerBull, trebleInner, trebleOuter, doubleInner, doubleOuter } = RINGS;

  disc(g, 'rgba(20, 3, 8, .4)', x + 5, y + 9, radius);
  disc(g, '#1a180f', x, y, radius);

  SECTORS.forEach((_, i) => {
    const start = -Math.PI / 2 - sector / 2 + i * sector;
    const [plain, bright] = i % 2 ? [IVORY, GREEN] : [BLACK, RED];
    for (const [inner, outer, color] of [
      [outerBull, trebleInner, plain],
      [trebleInner, trebleOuter, bright],
      [trebleOuter, doubleInner, plain],
      [doubleInner, doubleOuter, bright],
    ]) {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x, y, outer * mm, start, start + sector);
      g.arc(x, y, inner * mm, start + sector, start, true);
      g.closePath();
      g.fill();
    }
  });

  // Wires
  g.strokeStyle = 'rgba(176, 141, 74, .75)';
  g.lineWidth = 1;
  for (const ring of [outerBull, trebleInner, trebleOuter, doubleInner, doubleOuter]) {
    g.beginPath();
    g.arc(x, y, ring * mm, 0, Math.PI * 2);
    g.stroke();
  }
  SECTORS.forEach((_, i) => {
    const angle = -Math.PI / 2 - sector / 2 + i * sector;
    g.beginPath();
    g.moveTo(x + Math.cos(angle) * outerBull * mm, y + Math.sin(angle) * outerBull * mm);
    g.lineTo(x + Math.cos(angle) * doubleOuter * mm, y + Math.sin(angle) * doubleOuter * mm);
    g.stroke();
  });

  disc(g, GREEN, x, y, outerBull * mm);
  disc(g, RED, x, y, bull * mm);

  g.fillStyle = IVORY;
  g.font = `${Math.max(12, radius * 0.1)}px "Libre Caslon Text", Georgia, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  SECTORS.forEach((number, i) => {
    const angle = -Math.PI / 2 + i * sector;
    g.fillText(number, x + Math.cos(angle) * 197 * mm, y + Math.sin(angle) * 197 * mm + 1);
  });
}

/** Draws a dart with its tip at (x, y). `length` below 1 shortens it as it turns away from the viewer. */
function drawDart(g, x, y, angle, scale, length) {
  const shape = (color, points) => {
    g.fillStyle = color;
    g.beginPath();
    for (const [px, py] of points) g.lineTo(px, py);
    g.closePath();
    g.fill();
  };
  const line = (color, width, x1, y1, x2, y2) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  };

  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(scale, scale * length);
  line('#d8dad6', 2.4, 0, 0, 0, 20); // point
  shape('#b08d4a', [[-2.5, 18], [2.5, 18], [5, 26], [5, 48], [2.5, 54], [-2.5, 54], [-5, 48], [-5, 26]]); // barrel
  for (let i = 30; i < 47; i += 4) line('#7d6230', 1, -5, i, 5, i);
  line('#101513', 3.4, 0, 55, 0, 78); // shaft
  shape(IVORY, [[0, 66], [-15, 80], [-15, 100], [0, 94]]); // flights
  shape('#cfc9b8', [[0, 66], [15, 80], [15, 100], [0, 94]]);
  g.fillStyle = GREEN;
  g.fillRect(-1.5, 66, 3, 30);
  g.restore();
}
