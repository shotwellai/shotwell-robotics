// Follow the pointer on the intro's existing bottom-aligned grid.
const intro = document.querySelector('.intro');
const hover = matchMedia('(any-hover: hover) and (prefers-reduced-motion: no-preference)');
const grid = document.createElement('div');
grid.className = 'grid-hover';
grid.setAttribute('aria-hidden', 'true');
intro.append(grid);

const step = parseFloat(getComputedStyle(grid).getPropertyValue('--grid-step'));
let current = null;

function highlight(event) {
  if (!hover.matches || event.pointerType === 'touch') return;
  const bounds = grid.getBoundingClientRect();
  const x = event.clientX - bounds.left;
  const y = event.clientY - bounds.top;
  grid.style.setProperty('--x', x + 'px');
  grid.style.setProperty('--y', y + 'px');
  grid.classList.add('active');

  const left = Math.floor(x / step) * step;
  const bottom = Math.floor((bounds.height - y) / step) * step;
  const position = `${left},${bottom}`;
  if (current?.dataset.cell === position) return;

  fadeCell();
  // Reuse a fading tile when the pointer doubles back.
  current = grid.querySelector(`[data-cell="${position}"]`);
  if (current) {
    current.getAnimations().forEach(animation => animation.cancel());
  } else {
    current = document.createElement('span');
    current.dataset.cell = position;
    current.style.transform = `translate(${left}px, ${-bottom}px)`;
    grid.append(current);
  }
}

function fadeCell() {
  if (!current) return;
  const cell = current;
  current = null;
  const fade = cell.animate({opacity: [1, 0]}, {duration: 480, easing: 'ease-out'});
  fade.onfinish = () => { if (cell !== current) cell.remove(); };
}

function clearGrid() {
  grid.classList.remove('active');
  fadeCell();
}

intro.addEventListener('pointerenter', highlight);
intro.addEventListener('pointermove', highlight);
intro.addEventListener('pointerleave', clearGrid);
intro.addEventListener('pointercancel', clearGrid);
hover.addEventListener('change', clearGrid);
window.addEventListener('blur', clearGrid);
