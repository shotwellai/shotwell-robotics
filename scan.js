// The sheet: an invented floor as a LiDAR point cloud, with the plan, the photo route,
// the issues, and four visits. All geometry is made here. Units are metres.
// No project data is used.
import {createFloorPlan} from './floor-plan.js';

const canvas = document.querySelector('.floor .scan');
const ctx = canvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const css = getComputedStyle(document.documentElement);
const PAPER = css.getPropertyValue('--paper').trim();
const MARKUP = css.getPropertyValue('--markup').trim();
const PLAN = css.getPropertyValue('--plan').trim();
const OK = css.getPropertyValue('--ok').trim();
const INK = css.getPropertyValue('--ink').trim();
const POINT = css.getPropertyValue('--point').trim();

document.querySelector('#year').textContent = new Date().getFullYear();

const WALL_HEIGHT = 3;
const FLOOR = [36, 20];
const LAST_VISIT = 3;

// The issues. Each one has a mark on the floor and a row in the list.
// from and to are the first and the last visit that show the issue.
const ISSUES = [
  {
    status: 'review', from: 1, to: 3, at: [24.3, 4.2], cloud: [23.2, 1.2, 25.4, 7.2],
    feature: 'Partition E', measure: '12 in off',
    plan: 'The wall is on grid line E.',
    scan: 'The wall is 12 in east of grid line E.',
    manual: '±¼ in tolerance',
    photo: 'Exposed studs',
    seen: 'Dec 4',
    draft: 'Observation\nLevel 2, grid line E. The partition is 12 in east of its location on sheet A2.01.\nEvidence: scan and photo from Dec 4.\nRequest: move the wall before the board goes up.',
  },
  {
    status: 'review', from: 2, to: 3, at: [7.4, 17.3], cloud: [6.4, 14.1, 8.4, 20.5],
    feature: 'Extra wall', measure: '17 ft 9 in',
    plan: 'No wall at this location.',
    scan: 'A wall 17 ft 9 in long, 4 ft 7 in east of grid line B.',
    manual: 'RFI required for changes',
    photo: 'Framing and electrical boxes',
    seen: 'Dec 8',
    draft: 'RFI\nLevel 2, between grid lines B and C. A framed wall 17 ft 9 in long is on site. Sheet A2.01 shows no wall.\nEvidence: scan and photo from Dec 8.\nQuestion: is this wall part of a revision that is not in the current set?',
  },
  {
    status: 'unverified', from: 3, to: 3, at: [12, 4.3], cloud: [11.2, 2, 14.4, 6.6],
    feature: 'Wall C', measure: '14 ft 5 in seen',
    plan: 'A wall 27 ft 7 in long on grid line C.',
    scan: '14 ft 5 in measured. Pallets hide the other part.',
    manual: 'Can’t verify hidden section',
    photo: 'Drywall blocking the scan',
    seen: 'Dec 11',
    draft: '',
  },
  {
    status: 'compared', from: 1, to: 3, at: [3, 8.4], cloud: null,
    feature: 'Opening', measure: '3 ft 1⅝ in',
    plan: 'A rough opening 3 ft 1 1/2 in wide.',
    scan: 'The opening is 3 ft 1 5/8 in wide.',
    manual: 'Within ±¼ in tolerance',
    photo: 'Rough framing only',
    seen: 'Dec 4',
    draft: '',
  },
];

// A fixed seed, so each visitor sees the same floor.
let seed = 11;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const points = [];    // x, y, z for each scan point
const pointVisits = []; // for each point, one bit for each visit that shows it
const planLines = []; // x1, y1, x2, y2 for each line of the drawing
const walls = [], stacks = []; // same geometry and visit masks for the solid model

const visitBits = ([from, to]) => { let bits = 0; for (let v = from; v <= to; v++) bits |= 1 << v; return bits; };
function addPoint(x, y, z, bits) { points.push(x, y, z); pointVisits.push(bits); }

// One wall. The scan gets points on its face. The plan gets a line.
// doors and windows are {at, width}, measured along the wall from its first end.
// planOffset moves the line of the drawing away from the built wall.
// hidden is a [from, to] part of the wall that the scanner did not see.
// visits is the [first, last] visit that shows the wall.
function wall(x1, y1, x2, y2, {doors = [], windows = [], scan = true, plan = true, planOffset = [0, 0], hidden = null, visits = [0, LAST_VISIT], samplesOnly = false} = {}) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / length, uy = (y2 - y1) / length, bits = visitBits(visits);
  if (!samplesOnly) walls.push({x1, y1, x2, length, doors, windows, bits, plan, planOffset});
  if (scan) {
    // Rows of points, like the sweep lines of a scanner.
    for (let z = .11; z < WALL_HEIGHT; z += .22) {
      for (let along = random() * .3; along < length; along += .26 + random() * .12) {
        if (hidden && along > hidden[0] && along < hidden[1]) continue;
        if (doors.some(door => Math.abs(along - door.at) < door.width / 2 && z < 2.1)) continue;
        if (windows.some(win => Math.abs(along - win.at) < win.width / 2 && z > .9 && z < 2.35)) continue;
        const noise = (random() - .5) * .05;
        addPoint(x1 + ux * along - uy * noise, y1 + uy * along + ux * noise, z + (random() - .5) * .05, bits);
      }
    }
  }
  if (plan) {
    const [ox, oy] = planOffset;
    let from = 0;
    for (const door of [...doors].sort((a, b) => a.at - b.at)) {
      const to = door.at - door.width / 2;
      planLines.push(x1 + ux * from + ox, y1 + uy * from + oy, x1 + ux * to + ox, y1 + uy * to + oy);
      from = door.at + door.width / 2;
    }
    planLines.push(x1 + ux * from + ox, y1 + uy * from + oy, x2 + ox, y2 + oy);
  }
}

// Points on the top and the sides of a stack of stored board.
function stack(x1, y1, x2, y2, height, visits) {
  const bits = visitBits(visits);
  stacks.push({x1, y1, x2, y2, height, bits});
  for (let i = 0; i < 260; i++) {
    const x = x1 + random() * (x2 - x1), y = y1 + random() * (y2 - y1), side = random();
    if (side < .4) addPoint(x, y, height, bits);
    else if (side < .7) addPoint(x, random() < .5 ? y1 : y2, random() * height, bits);
    else addPoint(random() < .5 ? x1 : x2, y, random() * height, bits);
  }
}

function buildFloor() {
  const [W, D] = FLOOR;
  const door = at => ({at, width: .95});
  const framed = {visits: [1, LAST_VISIT]}, bathrooms = {visits: [2, LAST_VISIT]};

  // Visit 1: the slab, the outside walls with window openings, and the core.
  for (let i = 0; i < 1700; i++) addPoint(random() * W, random() * D, 0, visitBits([0, LAST_VISIT]));
  wall(0, 0, W, 0, {windows: [3, 9, 15, 21, 27, 33].map(at => ({at, width: 2.2}))});
  wall(0, D, W, D, {windows: [2.5, 7.5, 12.5, 23.5, 28.5, 33.5].map(at => ({at, width: 2.2}))});
  wall(0, 0, 0, D, {windows: [{at: 4.2, width: 2}, {at: 15.8, width: 2}]});
  wall(W, 0, W, D, {windows: [{at: 4.2, width: 2}, {at: 15.8, width: 2}]});
  wall(15, 11.6, 15, D);
  wall(21, 11.6, 21, D);
  wall(15, 15.4, 21, 15.4, {doors: [door(3)]});
  wall(18, 15.4, 18, D);

  // Visit 2: the corridor and the partitions between the units.
  wall(0, 8.4, W, 8.4, {doors: [3, 9, 15, 21, 27, 33].map(door), ...framed});
  wall(0, 11.6, W, 11.6, {doors: [2.5, 7.5, 12.5, 16.6, 19.4, 23.5, 28.5, 33.5].map(door), ...framed});
  for (const x of [6, 18, 30]) wall(x, 0, x, 8.4, framed);
  for (const x of [5, 10, 26, 31]) wall(x, 11.6, x, D, framed);
  // Issue 1: this wall was built 0.3 m (12 in) from its place on the plan.
  wall(24.3, 0, 24.3, 8.4, {planOffset: [-.3, 0], ...framed});
  // Issue 3: on the last visit, stored board hides a part of this wall.
  wall(12, 0, 12, 8.4, {hidden: [2.3, 6.3], ...framed});
  wall(12, 2.3, 12, 6.3, {plan: false, visits: [1, 2], samplesOnly: true});
  stack(12.5, 2.6, 13.9, 5.9, 1.5, [3, 3]);

  // Visit 3: a bathroom in each unit.
  for (const x of [0, 6, 12, 18, 24, 30]) {
    const shift = x === 24 ? .3 : 0;
    wall(x + 3.7 + shift, 5.7, x + 3.7 + shift, 8.4, bathrooms);
    wall(x + 3.7 + shift, 5.7, x + 6, 5.7, {doors: [door(1.1)], ...bathrooms});
  }
  for (const x of [0, 5, 26, 31]) {
    wall(x + 2.9, 11.6, x + 2.9, 14, bathrooms);
    wall(x + 2.9, 14, x + 5, 14, {doors: [door(1)], ...bathrooms});
  }
  // Issue 2: a wall that is on site but not on the plan.
  wall(7.4, 14.6, 7.4, D, {plan: false, ...bathrooms});
}

// The route of the person who carries the scanner.
const ROUTE = [[1, 10], [7.5, 10], [7.5, 16.5], [7.5, 10], [15, 10], [15, 4.4], [15, 10], [27, 10], [27, 4.4], [27, 10], [35, 10]];
// The lettered grid is shared by the printed plan and the scan overlay.
const GRID_LETTERS = [0, 6, 12, 18, 24, 30, 36];

// Start moving on the first frame. The scan rises through the fading ink
// as the camera sweeps down and back up to the inspection angle.
const TIP = [0, 2.3], TURN = [.18, 2.75], NOTES = [.18, .96], WALLS = [.48, 1.42];
const WALK = [.78, 3.88], BUILD = [.7, 3.68], TILT = [2.05, 4.3];
const ROW_RISE = .34, STAGGER = .65;
const ISSUE_AT = [4, 4.26, 4.52, 4.78], MARK_RISE = .32;
const END = ISSUE_AT[ISSUE_AT.length - 1] + MARK_RISE;

let routeSamples = [];  // x, y, time
let photoPins = [];     // x, y, time
let revealAt;           // the time at which each point comes into view
let buckets;            // point indexes, grouped by height for shading
let drawPlan;

function prepare() {
  buildFloor();
  drawPlan = createFloorPlan(ctx, {size: FLOOR, walls, grid: GRID_LETTERS});

  let total = 0;
  const legs = ROUTE.slice(1).map((end, i) => {
    const start = ROUTE[i], length = Math.hypot(end[0] - start[0], end[1] - start[1]);
    total += length;
    return {start, end, length};
  });
  let travelled = 0, nextPin = 0;
  for (const leg of legs) {
    const steps = Math.ceil(leg.length / .5);
    for (let i = 0; i <= steps; i++) {
      const f = i / steps, distance = travelled + leg.length * f;
      const time = WALK[0] + (WALK[1] - WALK[0]) * distance / total;
      const x = leg.start[0] + (leg.end[0] - leg.start[0]) * f, y = leg.start[1] + (leg.end[1] - leg.start[1]) * f;
      routeSamples.push([x, y, time]);
      if (distance >= nextPin) { photoPins.push([x, y, time]); nextPin += 3.2; }
    }
    travelled += leg.length;
  }

  // Start on the slab. Each successive row rises a little later, with a
  // slight stagger across the floor in the direction of the walk.
  const count = points.length / 3;
  const climb = BUILD[1] - BUILD[0] - ROW_RISE - STAGGER;
  revealAt = new Float32Array(count);
  buckets = [[], [], [], []];
  for (let i = 0; i < count; i++) {
    const x = points[3 * i], y = points[3 * i + 1], z = points[3 * i + 2];
    const across = .75 * x / FLOOR[0] + .25 * y / FLOOR[1];
    if (z > 0) revealAt[i] = BUILD[0] + climb * z / WALL_HEIGHT + STAGGER * across;
    buckets[z < .05 ? 0 : z < 1 ? 1 : z < 2 ? 2 : 3].push(i);
  }
}
const BUCKET_ALPHA = [.22, .46, .7, .96];

// State
const layers = {scan: true, photos: true, plan: true, issues: true};
let visit = LAST_VISIT, previousVisit = LAST_VISIT, visitChangedAt = -10;
let selected = 0;
let width = 0, height = 0, dpr = 1, scale = 1, centre = [0, 0];
let yaw = 0, pitch = 0, dragYaw = 0, shrink = 1, perspective = 0;
let tags = []; // the place of each issue mark on the screen, for clicks

function resize() {
  dpr = Math.min(2, devicePixelRatio || 1);
  width = canvas.clientWidth; height = canvas.clientHeight;
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
}

// From a place on the floor to a place on the screen.
function project(x, y, z) {
  const dx = x - FLOOR[0] / 2, dy = y - FLOOR[1] / 2;
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const rx = dx * cos - dy * sin, ry = dx * sin + dy * cos;
  const depth = ry * Math.cos(pitch) - z * Math.sin(pitch);
  const zoom = scale * shrink / (1 + depth * perspective);
  return [centre[0] + rx * zoom, centre[1] - (ry * Math.sin(pitch) + (z - 1.2) * Math.cos(pitch)) * zoom];
}

const ease = t => t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3);
function smooth(time, [from, to]) {
  const t = Math.max(0, Math.min(1, (time - from) / (to - from)));
  return t * t * (3 - 2 * t);
}
const shows = (issue, v) => v >= issue.from && v <= issue.to;

// A revision cloud: the scalloped outline that marks a change on a drawing.
function cloud([x1, y1, x2, y2]) {
  const corners = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]], ring = [];
  corners.forEach((from, i) => {
    const to = corners[(i + 1) % 4], parts = Math.max(2, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 1.15));
    for (let k = 0; k < parts; k++) ring.push(project(from[0] + (to[0] - from[0]) * k / parts, from[1] + (to[1] - from[1]) * k / parts, 0));
  });
  const middle = project((x1 + x2) / 2, (y1 + y2) / 2, 0);
  ctx.beginPath();
  ctx.moveTo(ring[0][0], ring[0][1]);
  for (let i = 1; i <= ring.length; i++) {
    const a = ring[i - 1], b = ring[i % ring.length];
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const ox = mx - middle[0], oy = my - middle[1], reach = Math.hypot(ox, oy) || 1;
    const bump = Math.hypot(b[0] - a[0], b[1] - a[1]) * .6;
    ctx.quadraticCurveTo(mx + ox / reach * bump, my + oy / reach * bump, b[0], b[1]);
  }
  ctx.closePath();
}

function drawScan(time, size) {
  // A change of visit fades the new points in and the old points out.
  const fade = reducedMotion.matches ? 1 : Math.min(1, (time - visitChangedAt) / .45);
  const now = 1 << visit, before = 1 << previousVisit;
  const building = time < BUILD[1];
  const slab = smooth(time, WALLS);
  ctx.fillStyle = POINT;
  buckets.forEach((bucket, shade) => {
    const base = BUCKET_ALPHA[shade] * (shade === 0 ? slab : 1);
    ctx.globalAlpha = base;
    for (const i of bucket) {
      if (building && time < revealAt[i]) continue;
      const isNow = pointVisits[i] & now;
      const wasBefore = fade < 1 && (pointVisits[i] & before);
      if (!isNow && !wasBefore) continue;
      const opacity = isNow ? (wasBefore ? 1 : fade) : 1 - fade;

      // Lift each row the last 30 cm in world space. The slab stays at z = 0.
      const z = points[3 * i + 2];
      const rise = building && z > 0 ? Math.min(1, (time - revealAt[i]) / ROW_RISE) : 1;
      const height = rise < 1 ? z - Math.min(.3, z) * (1 - rise) ** 2 : z;
      const [x, y] = project(points[3 * i], points[3 * i + 1], height);

      // Highlight the moving edge, then leave the original scan points in place.
      if (rise < 1) {
        ctx.fillStyle = PLAN;
        ctx.globalAlpha = opacity * Math.sin(Math.PI * rise);
        ctx.fillRect(x - .3, y - .3, size + .6, size + .6);
        ctx.fillStyle = POINT;
      }
      if (building || fade < 1) ctx.globalAlpha = base * opacity * rise;
      ctx.fillRect(x, y, size, size);
    }
  });
  ctx.globalAlpha = 1;
}

function draw(time) {
  const tip = smooth(time, TIP), overhead = smooth(time, TILT);
  const ink = 1 - smooth(time, WALLS);
  // Allow for dimension strings on all four sides and the view button below.
  const paperScale = Math.min((width - 10) / 44, (height - 42) / 26.5);
  const scanScale = Math.min(width * .95 / 45, (height - 16) / 28);
  // A gentle push in makes motion visible even while the view is nearly flat.
  const approach = .925 + .075 * ease(time / 1.9);
  scale = paperScale * approach * (1 - tip) + scanScale * tip;
  centre = [width * .5 + scale * .4 * tip, height * .5 + (scale * .4 - 17) * (1 - tip) - scale * .7 * tip];
  pitch = Math.PI / 2 * (1 - tip) + .55 * tip + .35 * overhead;
  yaw = (-.24 + (reducedMotion.matches ? 0 : .05 * Math.sin(time / 7))) * smooth(time, TURN) + dragYaw;
  perspective = .009 * smooth(time, [WALLS[1], TIP[1]]);
  // A turned floor is wider and taller on the screen. Make it smaller so that it stays in view.
  shrink = dragYaw < 0 ? 1 + .56 * dragYaw : 1 - .3 * dragYaw;
  const small = width < 560;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  if (ink > 0 && layers.plan) {
    // Until the fine ink is gone the projection is orthographic, so the full
    // drawing can use the projected origin and axes as its canvas transform.
    const [x, y] = project(0, 0, 0), [xx, xy] = project(1, 0, 0), [yx, yy] = project(0, 1, 0);
    ctx.save();
    ctx.transform(xx - x, xy - y, yx - x, yy - y, x, y);
    drawPlan(paperScale, 1 - smooth(time, NOTES), ink);
    ctx.restore();
  }

  if (ink < 1 && layers.scan) drawScan(time, small ? 1.1 : 1.4);

  if (ink < 1 && layers.plan) {
    ctx.strokeStyle = PLAN;
    ctx.globalAlpha = (1 - ink) * (.75 + .25 * overhead);
    ctx.lineWidth = small ? 1 : 1.3;
    ctx.beginPath();
    for (let i = 0; i < planLines.length; i += 4) {
      const [ax, ay] = project(planLines[i], planLines[i + 1], 0);
      const [bx, by] = project(planLines[i + 2], planLines[i + 3], 0);
      ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Grid bubbles, as on a drawing. The issues name these grid lines.
    if (overhead > 0) {
      const radius = small ? 7 : 10;
      ctx.globalAlpha = overhead;
      ctx.lineWidth = 1;
      ctx.font = `600 ${small ? 9 : 11}px Archivo, system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const bubble = (label, at, edge) => {
        const [x, y] = project(at[0], at[1], 0), [ex, ey] = project(edge[0], edge[1], 0);
        const reach = Math.hypot(ex - x, ey - y) || 1;
        ctx.beginPath();
        ctx.moveTo(x + (ex - x) / reach * radius, y + (ey - y) / reach * radius); ctx.lineTo(ex, ey);
        ctx.moveTo(x + radius, y); ctx.arc(x, y, radius, 0, 7);
        ctx.stroke();
        ctx.fillStyle = PLAN;
        ctx.fillText(label, x, y + .5);
      };
      GRID_LETTERS.forEach((x, i) => bubble('ABCDEFG'[i], [x, -2], [x, -.3]));
      ctx.globalAlpha = 1;
    }
  }

  if (layers.photos) {
    // The route, then a ring at each place where the camera took a 360° photo.
    ctx.strokeStyle = INK;
    ctx.globalAlpha = .6;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    let walker = null;
    for (const sample of routeSamples) {
      const [x, y, at] = sample;
      if (at > time) {
        // Interpolate between samples so the line and marker travel together.
        if (walker) {
          const f = (time - walker[2]) / (at - walker[2]);
          walker = [walker[0] + f * (x - walker[0]), walker[1] + f * (y - walker[1])];
          ctx.lineTo(...project(walker[0], walker[1], .02));
        }
        break;
      }
      const [px, py] = project(x, y, .02);
      walker ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      walker = sample;
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.fillStyle = PAPER;
    ctx.lineWidth = 1.4;
    for (const [x, y, at] of photoPins) {
      if (at > time) continue;
      const [px, py] = project(x, y, .02);
      ctx.globalAlpha = ease((time - at) / .16);
      ctx.beginPath(); ctx.arc(px, py, small ? 2.6 : 3.4, 0, 7); ctx.fill(); ctx.stroke();
    }
    if (walker && time < WALK[1] + .3) {
      const [px, py] = project(walker[0], walker[1], 1.5);
      ctx.globalAlpha = ease((time - WALK[0]) / .18) * (1 - smooth(time, [WALK[1], WALK[1] + .3]));
      ctx.fillStyle = MARKUP;
      ctx.beginPath(); ctx.arc(px, py, 5, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  tags = [];
  if (layers.issues) ISSUES.forEach((issue, index) => {
    if (!shows(issue, visit) || time < ISSUE_AT[index]) return;
    const lift = ease((time - ISSUE_AT[index]) / MARK_RISE);
    ctx.globalAlpha = lift;
    const active = index === selected;
    const color = issue.status === 'review' ? MARKUP : issue.status === 'compared' ? OK : INK;
    if (issue.cloud) {
      cloud(issue.cloud);
      if (active) { ctx.fillStyle = color; ctx.globalAlpha = .16 * lift; ctx.fill(); ctx.globalAlpha = lift; }
      ctx.strokeStyle = color;
      ctx.lineWidth = active ? 2.4 : 1.4;
      if (issue.status === 'unverified') ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // A leader from the floor up to the numbered mark.
    const [fx, fy] = project(issue.at[0], issue.at[1], 0), [x, y] = project(issue.at[0], issue.at[1], (WALL_HEIGHT + 1.6) * lift);
    const radius = (small ? 9 : 11) + (active ? 2 : 0);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(x, y + radius); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, radius, 0, 7);
    ctx.fillStyle = issue.status === 'review' ? MARKUP : PAPER;
    ctx.fill();
    ctx.lineWidth = active ? 2.4 : 1.5;
    if (issue.status === 'unverified') ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = issue.status === 'review' ? INK : color;
    ctx.font = `700 ${small ? 11 : 13}px Archivo, system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(index + 1), x, y + .5);
    ctx.globalAlpha = 1;
    tags.push({index, x, y});
  });
}

// Keep the complete drawing on screen until enough of the sheet is visible.
const START_VISIBLE = .2;
let elapsed = 0, last = null, visible = false, frame = 0;
function tick(now) {
  frame = 0;
  if (modelActive) {
    last = null;
    model.render({visit, layers, selected});
    return;
  }
  if (last !== null) elapsed += Math.min(.1, (now - last) / 1000);
  if (reducedMotion.matches) elapsed = Math.max(elapsed, END);
  draw(elapsed);
  const running = visible && !document.hidden && !reducedMotion.matches;
  last = running ? now : null;
  if (running) frame = requestAnimationFrame(tick);
}
function request() {
  if (!frame) frame = requestAnimationFrame(tick);
}

// A visitor using the sheet can go straight to the interactive scan.
function finishIntro() {
  if (elapsed >= END) return;
  elapsed = END;
  request();
}

// Keep the scan as the default. Load the model only on the first switch.
const viewToggle = document.querySelector('.view-toggle');
const modelContainer = document.querySelector('.model');
let model, modelActive = false;

viewToggle.addEventListener('click', async () => {
  if (viewToggle.hasAttribute('aria-busy')) return;
  if (!model) {
    viewToggle.setAttribute('aria-busy', 'true');
    try {
      const {createModel} = await import('./floor-model.js');
      model = createModel(modelContainer, {
        size: FLOOR, height: WALL_HEIGHT, walls, stacks, points, pointVisits, planLines,
        route: ROUTE, photoPins, issues: ISSUES
      }, selectIssue, request);
    } catch (error) {
      console.error('Unable to open the 3D view', error);
      viewToggle.querySelector('span').textContent = 'Retry 3D';
      return;
    } finally {
      viewToggle.removeAttribute('aria-busy');
    }
  }
  finishIntro();
  modelActive = !modelActive;
  modelContainer.inert = !modelActive;
  viewToggle.setAttribute('aria-pressed', String(modelActive));
  viewToggle.querySelector('span').textContent = modelActive ? 'Scan view' : '3D view';
  request();
});

// One shared detail panel follows the expanded finding in reading order.
const issueButtons = [...document.querySelectorAll('.issue-list > button')];
const panel = document.querySelector('#issue-panel');
const escalate = panel.querySelector('.escalate');
const draft = panel.querySelector('.draft');
const visitButtons = [...document.querySelectorAll('.visits button')];

function setDraft(open) {
  escalate.setAttribute('aria-expanded', String(open));
  escalate.textContent = open ? 'Close draft' : 'Escalate';
  draft.hidden = !open;
}

function selectIssue(index, focus = false) {
  if (focus) finishIntro();
  selected = index;
  issueButtons.forEach((button, i) => button.setAttribute('aria-expanded', String(i === index)));
  setDraft(false);
  panel.hidden = index < 0;
  if (index >= 0) {
    const issue = ISSUES[index];
    const button = issueButtons[index];
    button.after(panel);
    panel.setAttribute('aria-labelledby', button.id);
    panel.querySelector('.detail').setAttribute('aria-label', `Plan: ${issue.plan} Scan: ${issue.scan}`);
    panel.querySelectorAll('[data-detail]').forEach(drawing => {
      drawing.toggleAttribute('hidden', Number(drawing.dataset.detail) !== index);
    });
    for (const name of ['manual', 'photo', 'seen']) panel.querySelector(`[data-field="${name}"]`).textContent = issue[name];
    draft.textContent = issue.draft;
    escalate.hidden = !issue.draft;
    if (focus) {
      button.focus({preventScroll: true});
      button.scrollIntoView({block: 'nearest'});
    }
  }
  request();
}

function selectVisit(next) {
  if (next !== visit) { previousVisit = visit; visit = next; visitChangedAt = elapsed; }
  visitButtons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.visit) === visit)));
  document.querySelector('.issue-list').setAttribute('aria-label', 'Findings on ' + visitButtons[visit].textContent);
  document.querySelector('[data-phase]').textContent = visitButtons[visit].title;
  const open = ISSUES.map((issue, index) => shows(issue, visit) ? index : -1).filter(index => index >= 0);
  issueButtons.forEach((button, index) => { button.hidden = !open.includes(index); });
  document.querySelector('.no-issues').hidden = open.length > 0;
  selectIssue(open.includes(selected) ? selected : open.length ? open[0] : -1);
}

issueButtons.forEach((button, index) => {
  button.addEventListener('click', () => selectIssue(index === selected ? -1 : index, true));
  button.addEventListener('keydown', event => {
    const step = {ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1}[event.key];
    if (!step) return;
    event.preventDefault();
    const open = issueButtons.map((button, i) => button.hidden ? -1 : i).filter(i => i >= 0);
    selectIssue(open[(open.indexOf(index) + step + open.length) % open.length], true);
  });
});
escalate.addEventListener('click', () => {
  finishIntro();
  setDraft(escalate.getAttribute('aria-expanded') !== 'true');
});
visitButtons.forEach(button => button.addEventListener('click', () => {
  finishIntro();
  selectVisit(Number(button.dataset.visit));
}));

document.querySelectorAll('.layers button').forEach(button => button.addEventListener('click', () => {
  finishIntro();
  const on = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', String(on));
  layers[button.dataset.layer] = on;
  request();
}));

// Drag to turn the floor. A vertical touch still scrolls the page. A click on a mark selects its issue.
let dragFrom = null;
canvas.addEventListener('pointerdown', event => {
  dragFrom = [event.clientX, dragYaw, event.clientY];
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', event => {
  if (!dragFrom) return;
  if (elapsed < END) {
    if (Math.abs(event.clientX - dragFrom[0]) < 5) return;
    finishIntro();
  }
  dragYaw = Math.max(-.5, Math.min(.8, dragFrom[1] + (event.clientX - dragFrom[0]) * .005));
  request();
});
canvas.addEventListener('pointerup', event => {
  if (dragFrom && Math.hypot(event.clientX - dragFrom[0], event.clientY - dragFrom[2]) < 5) {
    const box = canvas.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top;
    const hit = tags.find(tag => Math.hypot(tag.x - x, tag.y - y) < 20);
    if (hit) selectIssue(hit.index);
  }
  dragFrom = null;
});
canvas.addEventListener('pointercancel', () => { dragFrom = null; });

prepare();
resize();
viewToggle.hidden = false;
selectVisit(LAST_VISIT);
new ResizeObserver(() => { resize(); request(); }).observe(canvas);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting && (elapsed > 0 || entry.intersectionRatio >= START_VISIBLE);
  if (visible) request();
}, {threshold: [0, START_VISIBLE]}).observe(canvas);
document.addEventListener('visibilitychange', request);
reducedMotion.addEventListener('change', request);
document.fonts?.ready.then(request);
