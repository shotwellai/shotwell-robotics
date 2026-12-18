// Architectural linework for the opening view. Draw in the same metres as the
// scan, on its z = 0 plane. Only the design walls belong on the printed sheet.
const INK = '#171d28';
const FINE = '#46505f';
const PAPER = '#fff';

function dimension(metres) {
  const inches = Math.round(metres / .0254);
  return `${Math.floor(inches / 12)}′-${inches % 12}″`;
}

export function createFloorPlan(ctx, {size: [width, depth], walls, grid}) {
  const design = walls.filter(w => w.plan).map(w => ({
    ...w, x: w.x1 + w.planOffset[0], y: w.y1 + w.planOffset[1], vertical: w.x1 === w.x2
  }));
  const corridor = design.filter(w => w.length === width && w.doors.length);
  const [south, north] = corridor.map(w => w.y);
  const rows = [0, south, north, depth];
  const bays = [0, ...design.filter(w => w.vertical && w.y === north && w.y + w.length === depth)
    .map(w => w.x).sort((a, b) => a - b), width];

  let unit, compact;

  function line(x1, y1, x2, y2, weight = .035, color = FINE) {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(.5 / unit, weight);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function box(x, y, w, h, fill = PAPER, weight = .04) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(.55 / unit, weight);
    ctx.strokeRect(x, y, w, h);
  }

  function text(label, x, y, size, weight = 500, knockout = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 100, -size / 100);
    ctx.font = `${weight} 100px Archivo, sans-serif`;
    if (knockout) {
      const span = ctx.measureText(label).width + 25;
      ctx.fillStyle = PAPER;
      ctx.fillRect(-span / 2, -48, span, 96);
    }
    ctx.fillStyle = INK;
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }

  function bubble(label, x, y) {
    const radius = compact ? .71 : .55;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.lineWidth = Math.max(.65 / unit, .04);
    ctx.strokeStyle = INK;
    ctx.stroke();
    text(label, x, y, compact ? .89 : .61, 600);
  }

  // Dimension strings with extension lines and diagonal architectural ticks.
  function chain(stops, edge, offset) {
    const y = edge + offset, dir = Math.sign(offset);
    line(stops[0] - .25, y, stops.at(-1) + .25, y, .033, INK);
    stops.forEach((x, i) => {
      line(x, edge + dir * .23, x, y + dir * .2, .03);
      line(x - .14, y - .14, x + .14, y + .14, .085, INK);
      if (!i) return;
      const length = x - stops[i - 1];
      if (!compact || length > 4) text(dimension(length), x - length / 2, y + (compact ? .47 : .34), compact ? .7 : .48, 500, true);
    });
  }

  function axes() {
    ctx.setLineDash([.7, .14, .11, .14]);
    for (const x of grid) line(x, -2, x, depth + 2.85, .024, '#818997');
    rows.forEach(y => line(-3.2, y, width + 3.2, y, .024, '#818997'));
    ctx.setLineDash([]);

    chain(grid, 0, -1.07);
    chain(bays, depth, .52);
    if (!compact) chain([0, width], depth, 1.45);
    ctx.save();
    ctx.rotate(Math.PI / 2);
    chain(rows, 0, .56);
    chain([0, depth], -width, -1.32);
    ctx.restore();
    grid.forEach((x, i) => {
      const letter = String.fromCharCode(65 + i);
      bubble(letter, x, -2);
      bubble(letter, x, depth + 2.85);
    });
    rows.forEach((y, i) => {
      bubble(i + 1, -3.2, y);
      bubble(i + 1, width + 3.2, y);
    });
  }

  // Diamond window tags with leaders pointing to the actual side openings.
  function windowTag(x, y, side) {
    const target = x + 3.2 * side;
    line(x, y + .45, x + 1.95 * side, y + 1.2);
    line(x + 1.95 * side, y + 1.2, target, y + 1.2);
    ctx.save();
    ctx.translate(target, y + 1.2);
    ctx.rotate(Math.PI / 4);
    box(-.49, -.49, .98, .98);
    ctx.restore();
    text('W2', target, y + 1.2, .42, 650);
  }

  function title() {
    const size = Math.max(.61, 9 / unit);
    const right = width + 3.2, base = -2.8 - 1.7 * size;
    // Scale in feet, measured in the same world coordinates as the walls.
    if (!compact) {
      const end = right - 19 * size, step = 4 * .3048;
      for (let i = 0; i < 4; i++) {
        box(end - (4 - i) * step, base - .23, step, .23, i % 2 ? PAPER : INK);
      }
      text('0', end - 4 * step, base + .4, .46);
      text('8', end - 2 * step, base + .4, .46);
      text('16′', end, base + .4, .46);
    }
    text('LEVEL 2 FLOOR PLAN', right - 12 * size, base + .23 * size, size, 650);
    text('A2.01', right - 4.3 * size, base + .23 * size, size, 700);
    line(right - 17.5 * size, base - .5 * size, right - 2.7 * size, base - .5 * size, .068, INK);
    ctx.save();
    ctx.translate(right - .5 * size, base - .12 * size);
    ctx.scale(size, size);
    ctx.beginPath();
    ctx.arc(0, 0, .84, 0, 2 * Math.PI);
    ctx.stroke();
    line(-1.1, 0, 1.1, 0, .07, INK);
    line(0, -1.1, 0, 1.1, .07, INK);
    ctx.beginPath();
    ctx.moveTo(0, 1.1);
    ctx.lineTo(-.36, 0);
    ctx.lineTo(0, 0);
    ctx.fillStyle = INK;
    ctx.fill();
    text('N', 0, 1.52, .73, 700);
    ctx.restore();
  }

  // Conventional fixture symbols on the paper layer only. The short return
  // walls set the width, position and handedness of each bathroom.
  function bath({x, y, length}) {
    const back = Math.abs(y - (y < south ? south : north)) - .14;
    const right = length - .14;
    ctx.save();
    ctx.translate(x, y);
    if (y > north) ctx.scale(1, -1);
    box(right - .86, back - 1, .86, 1);
    line(right - .86, back - 1, right, back);
    line(right - .86, back, right, back - 1);
    box(.34, back - .19, .51, .19);
    ctx.beginPath();
    ctx.ellipse(.595, back - .46, .195, .27, 0, 0, Math.PI * 2);
    ctx.stroke();
    box(right - .42, .19, .42, .82);
    box(right - .35, .38, .28, .44);
    ctx.restore();
  }

  // A cut through each wall, with a separate line weight for the frames,
  // casements and leaves. Distances along the wall come from the scan openings.
  function cut(wall) {
    const {x, y, vertical, length, windows, doors} = wall;
    const thickness = windows.length ? .32 : .22;
    const half = thickness / 2;
    ctx.save();
    ctx.translate(x, y);
    if (vertical) ctx.rotate(Math.PI / 2);
    const solid = (a, b) => {
      box(a, -half, b - a, thickness, windows.length ? '#78808b' : '#dae0e6', .075);
      if (!compact) line(a, 0, b, 0, .024, '#7c8289');
    };
    let from = -half;
    for (const opening of windows.length ? windows : doors) {
      const {at, width: span} = opening;
      const a = at - span / 2, b = at + span / 2;
      solid(from, a);
      if (windows.length) {
        box(a, -.09, span, .18);
        line(a, 0, b, 0);
        for (const pos of [a, at, b]) line(pos, -half, pos, half, .064, INK);
      } else {
        const direction = y === south || y > north ? -1 : 1;
        const jamb = direction * half;
        box(a, jamb, .055, direction * span, PAPER, .036);
        ctx.strokeStyle = FINE;
        ctx.lineWidth = Math.max(.55 / unit, .035);
        ctx.beginPath();
        ctx.arc(a, jamb, span, 0, direction * Math.PI / 2, direction < 0);
        ctx.stroke();
      }
      from = b;
    }
    solid(from, length + half);
    ctx.restore();
  }

  function roomTag(x, y, number, area) {
    if (compact) {
      box(x - 1.22, y - .57, 2.44, 1.14);
      text(number, x, y, .84, 650);
    } else {
      box(x - 1.45, y - .71, 2.9, 1.42);
      line(x - 1.45, y, x + 1.45, y);
      text(`UNIT  ${number}`, x, y + .35, .49, 650);
      text(`${Math.round(area / .3048 ** 2)} SF`, x, y - .37, .46);
    }
  }

  function rooms() {
    // Schedule the units clockwise around the corridor. Two entries share the core.
    let number = 201;
    for (let i = 1; i < bays.length; i++) {
      const left = bays[i - 1], right = bays[i];
      if (corridor[1].doors.filter(d => d.at > left && d.at < right).length > 1) {
        text('CORE', (left + right) / 2, north + 1.88, compact ? .78 : .56, 650, true);
      } else {
        roomTag((left + right) / 2, depth - 3.2, number++, (right - left) * (depth - north));
      }
    }
    for (let i = grid.length - 1; i > 0; i--) {
      roomTag((grid[i] + grid[i - 1]) / 2, 3.2, number++, (grid[i] - grid[i - 1]) * south);
    }
    const middle = (north + south) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, south, width, north - south);
    ctx.clip();
    for (let x = -4; x < width; x += .36) line(x, south, x + north - south, north, .025, '#c4cad2');
    ctx.restore();
    box(width / 2 - 2.5, middle - .55, 5, 1.1);
    text('CORRIDOR', width / 2, middle, compact ? .74 : .58, 650);
  }

  return function drawPlan(scale, detail, cutWeight) {
    unit = scale;
    compact = unit < 12;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (detail > 0) {
      ctx.globalAlpha = detail;
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, width, depth);
      axes();
      rooms();
      title();
      for (const wall of design) {
        if (wall.doors.length && wall.length < 3) bath(wall);
        if (wall.vertical && !compact) {
          wall.windows.forEach(w => windowTag(wall.x, wall.y + w.at, wall.x === 0 ? -1 : 1));
        }
      }
    }
    ctx.globalAlpha = cutWeight;
    design.forEach(cut);
    ctx.restore();
  };
}
