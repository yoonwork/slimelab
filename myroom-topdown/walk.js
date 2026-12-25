const seatPoseByDirection = Object.freeze({up: 'desk', down: 'sofa', left: 'seat-left', right: 'seat-right'});
const seatDirectionByPose = Object.freeze(Object.fromEntries(
  Object.entries(seatPoseByDirection).map(([direction, pose]) => [pose, direction])
));

(() => {
  'use strict';

  const directions = [[0, -1], [-1, 0], [1, 0], [0, 1]];

  window.createWalker = function createWalker({grid, initial, onChange, onDirectionalStep, speed = 5}) {
    const {cols, rows} = grid;
    const state = {x: initial[0], y: initial[1], dir: 'down', phase: 0, moving: false, pose: 'stand'};
    let segment = null;
    let segmentDirection = null; // Set only for a direction-pad tile, until arrival or cancellation.
    let route = [];
    let arrival = null;
    let held = null;
    const queuedPresses = [];
    let tilePhase = 0; // 0 and .5 start the two halves of the stride sheet.

    function face(dx, dy) {
      if (dx) state.dir = dx < 0 ? 'left' : 'right';
      else if (dy) state.dir = dy < 0 ? 'up' : 'down';
    }

    function open(x, y) {
      return Number.isInteger(x) && Number.isInteger(y) &&
        x >= 0 && y >= 0 && x < cols && y < rows && !grid.blocked(x, y);
    }

    function findPath(x, y, gx, gy) {
      const start = y * cols + x;
      const goal = gy * cols + gx;
      const parent = new Int32Array(cols * rows).fill(-1);
      parent[start] = start;
      const queue = [start];
      for (let cursor = 0; cursor < queue.length && parent[goal] < 0; cursor++) {
        const cell = queue[cursor];
        for (const [dx, dy] of directions) {
          const nx = cell % cols + dx;
          const ny = Math.floor(cell / cols) + dy;
          const next = ny * cols + nx;
          if (!open(nx, ny) || parent[next] >= 0) continue;
          parent[next] = cell;
          queue.push(next);
        }
      }
      if (parent[goal] < 0) return null;
      const path = [];
      for (let cell = goal; cell !== start; cell = parent[cell]) {
        path.push([cell % cols, Math.floor(cell / cols)]);
      }
      return path.reverse();
    }

    function finish() {
      state.moving = false;
      state.pose = arrival || 'stand';
      if (arrival) state.dir = arrival === 'lie' ? 'down' : seatDirectionByPose[arrival];
      arrival = null;
    }

    function go(x, y, arrivalPose = null) {
      if (!open(x, y) || (arrivalPose !== null && arrivalPose !== 'lie' && !Object.hasOwn(seatDirectionByPose, arrivalPose))) return false;
      // Finish a partly traversed tile before taking the new path, so turns stay on grid.
      const [sx, sy] = segment || [state.x, state.y];
      const fresh = findPath(sx, sy, x, y);
      if (fresh === null) return false;
      held = null;
      segmentDirection = null;
      queuedPresses.length = 0;
      route = fresh;
      arrival = arrivalPose;
      state.moving = Boolean(segment || route.length);
      if (state.moving) {
        state.pose = 'stand';
        const first = segment || route[0];
        face(first[0] - state.x, first[1] - state.y);
      }
      else finish();
      onChange?.(state);
      return true;
    }

    function step(dx, dy) {
      if (!Number.isInteger(dx) || !Number.isInteger(dy) || Math.abs(dx) + Math.abs(dy) !== 1) return false;
      const [x, y] = segment || [state.x, state.y];
      return go(x + dx, y + dy);
    }

    // Direction-pad steps share a continuous stride across tile boundaries.
    // A short tap always reaches the first tile, even if released before the first frame.
    function startHeldTile(direction) {
      const [dx, dy] = direction;
      face(dx, dy);
      if (onDirectionalStep?.(state, dx, dy)) return false;
      if (!open(state.x + dx, state.y + dy)) return false;
      segment = [state.x + dx, state.y + dy];
      segmentDirection = direction;
      state.moving = true;
      state.pose = 'stand';
      return true;
    }

    function hold(dx, dy, newPress = true) {
      if (!Number.isInteger(dx) || !Number.isInteger(dy) || Math.abs(dx) + Math.abs(dy) !== 1) return false;
      held = [dx, dy];
      route = [];
      arrival = null;
      if (segment || queuedPresses.length) {
        if (newPress) queuedPresses.push(held);
      }
      else if (!startHeldTile(held)) finish();
      onChange?.(state);
      return state.moving;
    }

    function release() {
      held = null;
      if (state.moving && !segment && !route.length && !queuedPresses.length) finish();
    }

    function tick(dt) {
      if (!state.moving || !Number.isFinite(dt) || dt <= 0) return false;
      let budget = dt * speed;
      while (budget > 0 && state.moving) {
        if (!segment) {
          if (route.length) segment = route.shift();
          else {
            const direction = queuedPresses.shift() || held;
            if (!direction || !startHeldTile(direction)) {
              if (queuedPresses.length) continue;
              finish();
              break;
            }
          }
        }
        const dx = segment[0] - state.x;
        const dy = segment[1] - state.y;
        const distance = Math.abs(dx) + Math.abs(dy);
        const advance = Math.min(budget, distance);
        face(dx, dy);
        state.x += Math.sign(dx) * advance;
        state.y += Math.sign(dy) * advance;
        state.phase = tilePhase + (1 - distance + advance) * .5;
        budget -= advance;
        // Floating-point addition can reach the destination even when this
        // frame's budget is a fraction smaller than the remaining distance.
        if (advance >= distance || (state.x === segment[0] && state.y === segment[1])) {
          [state.x, state.y] = segment;
          tilePhase = tilePhase === 0 ? .5 : 0;
          state.phase = tilePhase;
          segment = null;
          if (segmentDirection) onDirectionalStep?.(state, ...segmentDirection);
          segmentDirection = null;
          if (!route.length && !held && !queuedPresses.length) finish();
        }
      }
      onChange?.(state);
      return true;
    }

    function stopAfterTile() {
      release();
      segmentDirection = null;
      queuedPresses.length = 0;
      route = [];
      arrival = null;
      if (!segment) finish();
      onChange?.(state);
    }

    return {state, go, step, hold, release, tick, stopAfterTile, running: false};
  };
})();
