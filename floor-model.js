// The same floor as scan.js. X and Y are in metres on the slab and Z is up.
import * as THREE from './assets/vendor/three/three.module.js';

const EDGE = 0.22;
const PLASTER = 0xc8d8e5, CAP = 0xf2f8ff, STEEL = 0x9bb0c3, BASE = 0x8096ad;
const AMBER = 0xffa323;

// Split each wall at its openings, including the header over each door and window.
function buildStructure(data, {visit, selected, layers}, box, shade) {
  const {height, walls, stacks} = data;
  const bit = 1 << visit;
  for (const wall of walls) {
    if (!(wall.bits & bit) || !layers.plan || (!layers.scan && !wall.plan)) continue;
    const {x1, y1, length, windows, doors, planOffset} = wall;
    const vertical = x1 === wall.x2;
    const x = x1 + (layers.scan ? 0 : planOffset[0]);
    const y = y1 + (layers.scan ? 0 : planOffset[1]);
    const point = t => vertical ? [x, y + t] : [x + t, y];
    const issue = layers.issues ? data.issues[selected] : null;
    const highlighted = issue?.status === 'review' &&
      (vertical ? Math.abs(issue.at[0] - x) < .31 && issue.at[1] >= y && issue.at[1] <= y + length
        : issue.at[1] === y && issue.at[0] >= x && issue.at[0] <= x + length);
    const color = highlighted ? 0xffbf60 : windows.length ? 0xbbcddc : PLASTER;
    const depth = windows.length ? .32 : EDGE;

    function part(a, b, low, high, thickness, tint) {
      if (b <= a || high <= low) return;
      const [cx, cy] = point((a + b) / 2);
      box(cx, cy, low, vertical ? thickness : b - a, vertical ? b - a : thickness, high - low, tint);
    }
    function solid(a, b) {
      if (b <= a) return;
      part(a, b, 0, height, depth, color);
      part(a, b, 0, .11, depth + .035, highlighted ? AMBER : STEEL);
      shade(...point(a), ...point(b), depth);
    }
    const openings = [
      ...doors.map(d => ({...d, low: 0, high: 2.1})),
      ...windows.map(w => ({...w, low: .9, high: 2.35})),
    ].sort((a, b) => a.at - b.at);

    let start = 0;
    for (const {at, width, low, high} of openings) {
      const a = at - width / 2, b = at + width / 2;
      solid(start, a);
      part(a, b, high, height, depth, color);
      part(a, b, high, high + .06, depth + .055, STEEL);
      if (low) {
        part(a, b, 0, low, depth, color);
        part(a, b, low - .06, low, depth + .095, CAP);
        shade(...point(a), ...point(b), depth);
      } else {
        for (const t of [a, b]) part(t - .055, t + .055, 0, high + .06, depth + .08, STEEL);
      }
      start = b;
    }
    solid(start, length);
    part(0, length, height - .055, height, depth + .035, highlighted ? AMBER : STEEL);
    part(0, length, height, height + .055, depth + .055, highlighted ? AMBER : CAP);

    // Capped posts at the structural bay junctions and the ends of partitions.
    if (vertical) for (const t of [0, length]) {
      const [cx, cy] = point(t);
      const width = length >= 7 ? .52 : .28;
      box(cx, cy, 0, width + .12, width + .12, .13, BASE);
      box(cx, cy, .13, width, width, height + .07, highlighted ? AMBER : 0x96b3c7);
      box(cx, cy, height + .2, width + .04, width + .04, .065, CAP);
    }
  }

  for (const s of stacks) {
    if (!(s.bits & bit) || !layers.scan) continue;
    const {x1, y1, x2, y2, height} = s;
    const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
    shade(cx, y1, cx, y2, x2 - x1);
    for (let i = 0; i < 10; i++) {
      box(cx, cy, i * height / 10, x2 - x1, y2 - y1, height / 10 - .018, i === 9 ? CAP : 0xb2c7d9);
    }
    for (const y of [y1 + .6, y2 - .6]) box(cx, y, 0, x2 - x1 + .015, .055, height + .012, STEEL);
  }
}

// A metre grid and soft contact shadows are baked into the slab, not redrawn on orbit.
function drawSlab(ctx, data, state, box) {
  const [w, d] = data.size;
  const {layers} = state;
  const unit = ctx.canvas.width / w;
  ctx.setTransform(unit, 0, 0, unit, 0, 0);
  ctx.fillStyle = '#d3dfe9';
  ctx.fillRect(0, 0, w, d);
  ctx.strokeStyle = '#f5faff';
  ctx.lineWidth = .023;
  ctx.beginPath();
  for (let i = 0; i <= w; i++) { ctx.moveTo(i, 0); ctx.lineTo(i, d); }
  for (let i = 0; i <= d; i++) { ctx.moveTo(0, i); ctx.lineTo(w, i); }
  ctx.stroke();

  function shade(x1, y1, x2, y2, width) {
    ctx.save();
    ctx.shadowColor = '#344f6ecd';
    ctx.shadowBlur = unit * .62;
    ctx.strokeStyle = '#8498ab';
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.shadowBlur = unit * .18;
    ctx.stroke();
    ctx.restore();
  }
  buildStructure(data, state, box, shade);
  if (layers.plan) {
    const lines = data.planLines;
    ctx.beginPath();
    for (let i = 0; i < lines.length; i += 4) {
      ctx.moveTo(lines[i], lines[i + 1]); ctx.lineTo(lines[i + 2], lines[i + 3]);
    }
    ctx.strokeStyle = '#4a85c8'; ctx.lineWidth = .06; ctx.stroke();
  }
  if (layers.photos) {
    ctx.beginPath();
    for (const [x, y] of data.route) ctx.lineTo(x, y);
    ctx.setLineDash([.19, .19]); ctx.strokeStyle = '#738ba3'; ctx.lineWidth = .045;
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'white';
    for (const [x, y] of data.photoPins) {
      ctx.beginPath(); ctx.arc(x, y, .145, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    }
  }
}

function lighting(scene, target) {
  const sky = new THREE.HemisphereLight(0xffffff, 0xe4edf4, 1.98);
  sky.position.set(0, 0, 1);
  const sun = new THREE.DirectionalLight(0xfffdf9, 1.62);
  sun.target.position.copy(target);
  sun.position.copy(target).add(new THREE.Vector3(9, -12, 23));
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left:-24, right:24, top:24, bottom:-24, near:1, far:65});
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -.00015;
  sun.shadow.normalBias = .025;
  sun.shadow.radius = 4;
  scene.add(sky, sun, sun.target);
}

export function createModel(container, data, selectIssue, request) {
  const [w, d] = data.size;
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  container.prepend(canvas);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  const center = new THREE.Vector3(w / 2, d / 2, data.height / 2);
  lighting(scene, center);

  const slab = document.createElement('canvas');
  slab.width = w * 48; slab.height = d * 48;
  const texture = new THREE.CanvasTexture(slab);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({map:texture}));
  floor.position.set(w / 2, d / 2, 0);
  floor.receiveShadow = true;
  scene.add(floor);

  // A soft shadow grounds the cutaway on the pale background.
  const shadow = document.createElement('canvas');
  shadow.width = (w + 6) * 16; shadow.height = (d + 6) * 16;
  const paint = shadow.getContext('2d');
  paint.shadowColor = '#1d395d54';
  paint.shadowBlur = 18;
  paint.fillRect(48, 48, w * 16, d * 16);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(w + 6, d + 6),
    new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadow), transparent:true, depthWrite:false}));
  ground.position.set(w / 2, d / 2, -.35);
  scene.add(ground);

  // Batch the slab edges, walls, trim and framing in one draw call.
  const block = new THREE.BoxGeometry();
  const tones = [];
  for (let i = 0; i < block.attributes.position.count; i++) {
    const light = block.attributes.position.getZ(i) < 0 ? .78 : 1;
    tones.push(light, light, light);
  }
  block.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  const structure = new THREE.InstancedMesh(block, new THREE.MeshLambertMaterial({vertexColors:true}), 1024);
  structure.castShadow = structure.receiveShadow = true;
  structure.frustumCulled = false;
  scene.add(structure);
  const transform = new THREE.Matrix4(), tint = new THREE.Color();
  function box(x, y, z, sx, sy, sz, color) {
    transform.makeScale(sx, sy, sz).setPosition(x, y, z + sz / 2);
    structure.setMatrixAt(structure.count, transform);
    structure.setColorAt(structure.count++, tint.set(color));
  }

  // Keep the real scan samples visible through the model like a translucent survey overlay.
  const pointGeometry = new THREE.BufferGeometry();
  pointGeometry.setAttribute('position', new THREE.Float32BufferAttribute(data.points, 3));
  const indices = new THREE.Uint32BufferAttribute(new Uint32Array(data.pointVisits.length), 1);
  pointGeometry.setIndex(indices);
  const cloud = new THREE.Points(pointGeometry, new THREE.PointsMaterial({
    color:0x47769f, sizeAttenuation:false, depthTest:false, depthWrite:false, transparent:true
  }));
  scene.add(cloud);
  function updateScene(state) {
    structure.count = 0;
    box(w / 2, d / 2, -.34, w, d, .33, 0xb6c9d9);
    drawSlab(slab.getContext('2d'), data, state, box);
    structure.instanceMatrix.needsUpdate = true;
    structure.instanceColor.needsUpdate = true;
    texture.needsUpdate = true;
    renderer.shadowMap.needsUpdate = true;
    cloud.visible = state.layers.scan;
    let count = 0;
    data.pointVisits.forEach((bits, i) => { if (bits & (1 << state.visit)) indices.setX(count++, i); });
    indices.needsUpdate = true;
    pointGeometry.setDrawRange(0, count);
  }

  const camera = new THREE.PerspectiveCamera(28, 1, 1, 110);
  camera.up.set(0, 0, 1);
  const corners = [];
  for (const x of [0,w]) for (const y of [0,d]) for (const z of [0,data.height])
    corners.push(new THREE.Vector3(x,y,z));

  const home = {yaw:-.34, pitch:.59, zoom:1};
  const view = {...home};
  const zoomIn = container.querySelector('[data-camera="in"]');
  const zoomOut = container.querySelector('[data-camera="out"]');
  const maxZoom = 3.6;
  let width, height;
  function orbit(focus) {
    const {pitch, yaw, zoom} = view;
    const radius = 49;
    camera.position.set(-Math.sin(yaw)*Math.cos(pitch), -Math.cos(yaw)*Math.cos(pitch), Math.sin(pitch));
    camera.position.multiplyScalar(radius).add(center);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    camera.aspect = width / height;
    camera.zoom = 1;
    camera.clearViewOffset();

    // Fit the projected perimeter at any angle, with room for the pins and tools.
    const bounds = new THREE.Box3().setFromPoints(corners.map(p => p.clone().project(camera)));
    const span = bounds.getSize(new THREE.Vector3());
    const midpoint = bounds.getCenter(new THREE.Vector3());
    const fit = Math.min(1.86 / span.x, (width < 500 ? 1.28 : 1.57) / span.y);
    if (focus && zoom > 1) {
      const [x,y] = focus.at;
      const feature = new THREE.Vector3(x,y,data.height / 2).project(camera);
      midpoint.lerp(feature, Math.min(1, (zoom - 1) / 1.1));
    }
    camera.zoom = fit * zoom;
    const x = midpoint.x * camera.zoom, y = midpoint.y * camera.zoom;
    const margin = height * (.5 - span.y * fit / 4);
    const lift = Math.max(0, (width < 500 ? 52 : 64) - margin);
    camera.setViewOffset(width, height, x * width / 2, -y * height / 2 + lift, width, height);
    zoomIn.disabled = zoom >= maxZoom;
    zoomOut.disabled = zoom <= 1;
  }

  for (const button of container.querySelectorAll('[data-camera]')) {
    button.addEventListener('click', () => {
      const action = button.dataset.camera;
      if (action === 'reset') Object.assign(view, home);
      else view.zoom = THREE.MathUtils.clamp(view.zoom * (action === 'in' ? 1.45 : 1 / 1.45), 1, maxZoom);
      request();
    });
  }
  let drag;
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = {x:event.clientX, y:event.clientY, ...view};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag || !event.isPrimary) return;
    view.yaw = drag.yaw + (event.clientX - drag.x) * .007;
    view.pitch = THREE.MathUtils.clamp(drag.pitch + (event.clientY - drag.y) * .006, .2, 1.48);
    request();
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.addEventListener('webglcontextrestored', () => {
    renderer.shadowMap.needsUpdate = true;
    request();
  });

  const pins = data.issues.map((issue, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'model-pin';
    button.dataset.status = issue.status;
    button.setAttribute('aria-labelledby', 'issue-' + index);
    const label = document.createElement('span');
    label.className = 'model-label';
    const value = document.createElement('span');
    value.textContent = issue.measure;
    label.append(issue.feature, value);
    button.append(label);
    button.addEventListener('click', () => selectIssue(index));
    container.append(button);
    return button;
  });

  const labelWidths = pins.map(pin => pin.firstElementChild.offsetWidth);
  function placePins({layers, selected, visit}) {
    const markers = [];
    const occupied = [[0,height - 58,140,height], [width - 135,height - 58,width,height]];
    pins.forEach((button, index) => {
      const issue = data.issues[index];
      const [x,y] = issue.at;
      const pos = new THREE.Vector3(x, y, data.height).project(camera);
      const left = (1 + pos.x) * width / 2, yPos = (1 - pos.y) * height / 2;
      button.hidden = !layers.issues || visit < issue.from || visit > issue.to ||
        left < 12 || left > width - 12 || yPos < 0 || yPos > height;
      if (button.hidden) return;
      const top = Math.max(36, yPos);
      button.setAttribute('aria-pressed', String(index === selected));
      button.style.left = left + 'px';
      button.style.top = top + 'px';
      markers.push({button, index, left, top});
      occupied.push([left - 15, top - (issue.status === 'review' ? 36 : 13), left + 15, top]);
    });

    // Give the active callout priority. Flip other labels below the pin or omit
    // them when the camera angle crowds their neighbours.
    markers.sort((a,b) => Number(b.index === selected) - Number(a.index === selected));
    for (const {button, index, left, top} of markers) {
      const label = button.firstElementChild;
      label.hidden = true;
      button.classList.add('compact');
      if (index !== selected && width < 560) continue;
      const half = labelWidths[index] / 2;
      const positions = [[0,-67], [0,3], [half + 18,-34], [-half - 18,-34],
        [half + 18,-21], [-half - 18,-21], [half - 10,3], [10 - half,3], [0,28]];
      for (const [dx, dy] of positions) {
        const cx = THREE.MathUtils.clamp(left + dx, half + 5, width - half - 5);
        const y = top + dy;
        if (y < 4 || y + 29 > height - 4) continue;
        const overlaps = occupied.some(([x1,y1,x2,y2]) =>
          cx + half > x1 && cx - half < x2 && y + 29 > y1 && y < y2);
        if (overlaps) continue;
        label.hidden = false;
        button.classList.toggle('compact', dy !== -67);
        label.style.left = (17 + cx - left) + 'px';
        label.style.top = (36 + dy) + 'px';
        occupied.push([cx - half - 4, y - 4, cx + half + 4, y + 33]);
        break;
      }
    }
  }

  let previous;
  return {
    render(state) {
      const key = [state.visit, state.selected, ...Object.values(state.layers)].join('/');
      if (key !== previous) {
        updateScene(state);
        previous = key;
      }
      if (width !== container.clientWidth || height !== container.clientHeight) {
        width = container.clientWidth;
        height = container.clientHeight;
        renderer.setPixelRatio(THREE.MathUtils.clamp(devicePixelRatio, 1.5, 2));
        renderer.setSize(width, height, false);
      }
      if (!width || !height) return;
      const density = Math.min(1, width * view.zoom / 720);
      cloud.material.opacity = state.layers.plan ? .27 * density : .77;
      cloud.material.size = state.layers.plan ? 1.1 : 1.45;
      orbit(data.issues[state.selected]);
      placePins(state);
      renderer.render(scene, camera);
    }
  };
}
