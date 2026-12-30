export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Matches the canvas to its size on the page and the screen's density, clears it, and returns its context. */
export function prepare(canvas) {
  const { clientWidth: width, clientHeight: height } = canvas;
  const density = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * density);
  const pixelHeight = Math.round(height * density);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  const g = canvas.getContext('2d');
  g.setTransform(density, 0, 0, density, 0, 0);
  g.clearRect(0, 0, width, height);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  return g;
}

export function pointOn(canvas, event) {
  const box = canvas.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
}

export function fillRounded(g, color, x, y, width, height, radius) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, width, height, radius);
  g.fill();
}

/**
 * Returns a function that asks for a frame. `step(seconds)` draws it, and
 * returns true to keep going, so nothing runs while the figure is still.
 */
export function createLoop(step) {
  let request = 0;
  let last = 0;
  function frame(now) {
    request = 0;
    const seconds = last ? Math.min(0.04, (now - last) / 1000) : 0.016;
    last = now;
    if (step(seconds)) request = requestAnimationFrame(frame);
    else last = 0;
  }
  return () => {
    if (!request) request = requestAnimationFrame(frame);
  };
}
