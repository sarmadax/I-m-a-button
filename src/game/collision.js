/**
 * Pure 2D collision and geometry helpers used by gameplay and Vitest unit tests.
 */

/**
 * Checks overlap between two circles.
 * @param {{x:number,y:number,radius:number}} a
 * @param {{x:number,y:number,radius:number}} b
 * @returns {boolean}
 */
export function circleIntersectsCircle(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const rSum = a.radius + b.radius;
  return dx * dx + dy * dy <= rSum * rSum;
}

/**
 * Checks overlap between a circle and an axis-aligned rectangle (x, y are top-left).
 * @param {{x:number,y:number,radius:number}} circle
 * @param {{x:number,y:number,width:number,height:number}} rect
 * @returns {boolean}
 */
export function circleIntersectsRect(circle, rect) {
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

/**
 * Clamps a position inside the arena bounds respecting entity radius and padding.
 * @param {number} x
 * @param {number} y
 * @param {number} radius
 * @param {{width:number,height:number,padding:number}} arena
 * @returns {{x:number,y:number,hitWall:boolean}}
 */
export function clampToArena(x, y, radius, arena) {
  const minX = arena.padding + radius;
  const maxX = arena.width - arena.padding - radius;
  const minY = arena.padding + radius;
  const maxY = arena.height - arena.padding - radius;

  const clampedX = Math.max(minX, Math.min(maxX, x));
  const clampedY = Math.max(minY, Math.min(maxY, y));

  return {
    x: clampedX,
    y: clampedY,
    hitWall: clampedX !== x || clampedY !== y,
  };
}

/**
 * Computes Euclidean distance between two points.
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @returns {number}
 */
export function distanceBetween(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}
