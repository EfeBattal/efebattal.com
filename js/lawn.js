import { createLoop, fillRounded, pointOn, prepare, reducedMotion } from './canvas.js';
import { distance, shortestRoute } from './route.js';

const MAX_PIECES = 9;
const DRIVE_SPEED = 130; // pixels a second
const TURN_SPEED = 5; // radians a second
const TRACK_LENGTH = 1800;

// Where the first pieces lie, as fractions of the lawn.
const LAYOUT = [[0.13, 0.24], [0.4, 0.15], [0.86, 0.2], [0.72, 0.8], [0.2, 0.78]];

const IVORY = '#dccfb1';
const BLACK = '#101513';
const NAVY = '#1c3a5e';
const BRASS = '#b08d4a';
const OXBLOOD = '#7d2430';
const SHADE = 'rgba(8, 26, 18, .4)';

/** The litter rover figure: drop litter, see the shortest route, send the robot round it. */
export function startLawn({ canvas, button, note }) {
  let size = null;
  let robot = null;
  let pieces = [];
  let route = [];
  let tracks = [];
  let driving = false;

  const wake = createLoop(step);

  function scatter() {
    pieces = LAYOUT.map(([x, y], i) => ({ x: x * size.width, y: y * size.height, kind: i % LITTER.length, angle: i * 1.7 + 0.4 }));
  }

  function plan() {
    route = shortestRoute(robot, pieces);
    const n = pieces.length;
    let orders = 1;
    for (let i = 2; i <= n; i++) orders *= i;
    if (n === 0) note.textContent = 'All clear.';
    else if (n === 1) note.textContent = 'One piece, one way to go.';
    else note.textContent = `The shortest of ${orders.toLocaleString('en-CA')} possible orders.`;
    label();
  }

  function label() {
    if (driving) button.textContent = 'On its way';
    else button.textContent = pieces.length ? 'Send the robot' : 'Scatter some more';
  }

  function step(seconds) {
    if (!robot) return false;
    if (driving) drive(seconds);
    draw();
    return driving;
  }

  function drive(seconds) {
    const target = route[0];
    const heading = Math.atan2(target.y - robot.y, target.x - robot.x);
    const turn = Math.atan2(Math.sin(heading - robot.angle), Math.cos(heading - robot.angle));

    if (reducedMotion.matches) {
      Object.assign(robot, { x: target.x, y: target.y, angle: heading });
    } else {
      robot.angle += Math.sign(turn) * Math.min(Math.abs(turn), seconds * TURN_SPEED);
      if (Math.abs(turn) < 0.3) {
        const travel = Math.min(seconds * DRIVE_SPEED, distance(robot, target));
        robot.x += Math.cos(heading) * travel;
        robot.y += Math.sin(heading) * travel;
        tracks.push({ ...robot });
        if (tracks.length > TRACK_LENGTH) tracks.shift();
      }
    }

    if (distance(robot, target) < 2) {
      route.shift();
      pieces = pieces.filter((piece) => piece !== target);
      if (pieces.length === 0) {
        driving = false;
        plan();
      }
    }
  }

  function draw() {
    const g = prepare(canvas);
    const { width, height } = size;

    const count = Math.max(5, Math.round(width / 48));
    g.fillStyle = '#34482f';
    for (let i = 0; i < count; i += 2) g.fillRect((i * width) / count, 0, width / count, height);

    g.strokeStyle = 'rgba(14, 20, 11, .4)';
    g.lineWidth = 5;
    for (const side of [-12, 12]) {
      g.beginPath();
      let last = null;
      for (const { x, y, angle } of tracks) {
        const point = { x: x - Math.sin(angle) * side, y: y + Math.cos(angle) * side };
        // A sharp turn swings the wheels, so lift the pen instead of cutting the corner.
        if (last && distance(point, last) < 14) g.lineTo(point.x, point.y);
        else g.moveTo(point.x, point.y);
        last = point;
      }
      g.stroke();
    }

    g.strokeStyle = IVORY;
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(robot.x, robot.y);
    for (const { x, y } of route) g.lineTo(x, y);
    g.stroke();

    for (const piece of pieces) {
      place(g, piece.x + 3, piece.y + 5, piece.angle, 0.78, () => LITTER[piece.kind](g, true));
      place(g, piece.x, piece.y, piece.angle, 0.78, () => LITTER[piece.kind](g, false));
    }

    place(g, robot.x + 4, robot.y + 6, robot.angle, 0.7, () => fillRounded(g, 'rgba(8, 26, 18, .45)', -29, -24, 58, 48, 8));
    place(g, robot.x, robot.y, robot.angle, 0.7, () => drawRobot(g));
  }

  // A click, not a press, so that scrolling past on a phone drops nothing.
  canvas.addEventListener('click', (event) => {
    if (!robot) return;
    if (pieces.length >= MAX_PIECES) {
      note.textContent = `${MAX_PIECES} pieces is the most it will solve at once here.`;
      return;
    }
    pieces.push({ ...pointOn(canvas, event), kind: Math.floor(Math.random() * LITTER.length), angle: Math.random() * Math.PI * 2 });
    plan();
    wake();
  });

  button.addEventListener('click', () => {
    if (!robot || driving) return;
    tracks = [];
    if (pieces.length === 0) {
      scatter();
      plan();
    } else {
      driving = true;
      label();
    }
    wake();
  });

  new ResizeObserver(() => {
    const next = { width: canvas.clientWidth, height: canvas.clientHeight };
    if (!next.width || !next.height) return;
    if (!size) {
      size = next;
      robot = { x: size.width / 2, y: size.height / 2, angle: -0.35 };
      scatter();
      plan();
    } else {
      // The route holds the same objects as `pieces`, so this moves both.
      for (const thing of [robot, ...pieces, ...tracks]) {
        thing.x *= next.width / size.width;
        thing.y *= next.height / size.height;
      }
      size = next;
    }
    wake();
  }).observe(canvas);
}

function place(g, x, y, angle, scale, paint) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(scale, scale);
  paint();
  g.restore();
}

function polygon(g, color, points) {
  g.fillStyle = color;
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
  g.fill();
}

function drawRobot(g) {
  for (const y of [-25, 15]) for (const x of [-27, -8, 11]) fillRounded(g, BLACK, x, y, 16, 10, 3);

  // Gripper
  g.strokeStyle = BLACK;
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(18, 0);
  g.lineTo(36, 0);
  g.moveTo(44, -8);
  g.lineTo(36, -8);
  g.lineTo(36, 8);
  g.lineTo(44, 8);
  g.stroke();

  // Body and solar panel
  fillRounded(g, '#cfc9b8', -27, -17, 54, 34, 6);
  fillRounded(g, IVORY, -27, -18, 54, 33, 6);
  fillRounded(g, NAVY, -22, -13, 20, 23, 2);
  g.strokeStyle = 'rgba(255, 255, 255, .4)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(-12, -13);
  g.lineTo(-12, 10);
  g.moveTo(-22, -1.5);
  g.lineTo(-2, -1.5);
  g.stroke();

  // Cameras
  fillRounded(g, BRASS, 7, -11, 13, 19, 5);
  g.fillStyle = BLACK;
  for (const y of [-6, 3]) {
    g.beginPath();
    g.arc(15, y, 2.6, 0, Math.PI * 2);
    g.fill();
  }
}

// Each piece draws its outline in one flat colour when it is only a shadow.
const LITTER = [
  function can(g, shadow) {
    fillRounded(g, shadow ? SHADE : OXBLOOD, -14, -8, 28, 16, 3);
    if (shadow) return;
    g.fillStyle = IVORY;
    g.fillRect(-4, -8, 6, 16);
    fillRounded(g, '#c9c6bb', -15, -7, 4, 14, 2);
    fillRounded(g, '#c9c6bb', 11, -7, 4, 14, 2);
  },
  function paper(g, shadow) {
    polygon(g, shadow ? SHADE : IVORY, [[-13, -4], [-6, -12], [4, -10], [12, -6], [11, 5], [3, 12], [-7, 10], [-13, 5]]);
    if (shadow) return;
    g.strokeStyle = '#b5af9d';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(-6, -12);
    g.lineTo(-1, -1);
    g.lineTo(11, 5);
    g.moveTo(-1, -1);
    g.lineTo(-13, 5);
    g.stroke();
  },
  function bottle(g, shadow) {
    fillRounded(g, shadow ? SHADE : BRASS, -17, -7, 23, 14, 5);
    fillRounded(g, shadow ? SHADE : BRASS, 4, -4, 10, 8, 2);
    if (shadow) return;
    g.fillStyle = IVORY;
    g.fillRect(-11, -7, 10, 14);
    fillRounded(g, BLACK, 12, -4.5, 5, 9, 1);
  },
  function cup(g, shadow) {
    polygon(g, shadow ? SHADE : IVORY, [[-14, -7], [11, -11], [11, 11], [-14, 7]]);
    if (shadow) return;
    polygon(g, NAVY, [[-6, -8.3], [3, -9.7], [3, 9.7], [-6, 8.3]]);
    g.fillStyle = '#d9d4c4';
    g.beginPath();
    g.ellipse(11, 0, 4, 11, 0, 0, Math.PI * 2);
    g.fill();
  },
];
