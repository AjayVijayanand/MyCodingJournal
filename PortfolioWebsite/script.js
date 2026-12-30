document.documentElement.classList.add('js');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The portrait is drawn as a halftone: one dot per grid point, larger where the
// photo is darker. Dots near the pointer turn purple.

const canvas = document.getElementById('portrait');
const pen = canvas.getContext('2d');
const photo = new Image();
const pointer = { x: 0, y: 0, pull: 0, target: 0 };
let dots = [];
let pitch = 0;
let frameId = 0;
const opened = performance.now();

function layDots() {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !photo.naturalWidth) return;
  const scale = Math.min(devicePixelRatio || 1, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  pen.setTransform(scale, 0, 0, scale, 0, 0);

  const small = document.createElement('canvas');
  small.width = photo.naturalWidth;
  small.height = photo.naturalHeight;
  const reader = small.getContext('2d', { willReadFrequently: true });
  reader.drawImage(photo, 0, 0);
  const { data } = reader.getImageData(0, 0, small.width, small.height);

  pitch = width / 92;
  dots = [];
  for (let row = 0; row * pitch / 2 < height; row++) {
    for (let x = row % 2 ? pitch / 2 : 0; x < width; x += pitch) {
      const y = row * pitch / 2;
      const px = Math.floor(x / width * small.width);
      const py = Math.floor(y / height * small.height);
      const dark = 1 - data[(py * small.width + px) * 4] / 255;
      if (dark > 0.06) dots.push({ x, y, r: Math.sqrt(dark) * pitch * 0.47 });
    }
  }
  wake();
}

function paint(now) {
  frameId = 0;
  const { width, height } = canvas.getBoundingClientRect();
  const arrive = calm ? 1 : (now - opened) / 1100;
  const reach = width * 0.2;
  pointer.pull += (pointer.target - pointer.pull) * 0.16;
  const plain = new Path2D();
  const touched = new Path2D();
  for (const dot of dots) {
    const grown = Math.min(1, Math.max(0, arrive * 2 - dot.x / width));   // sweeps in from the left
    const near = pointer.pull * Math.max(0, 1 - Math.hypot(dot.x - pointer.x, dot.y - pointer.y) / reach);
    const r = dot.r * grown;
    if (r < 0.2) continue;
    const path = near > 0.08 ? touched : plain;
    path.moveTo(dot.x + r, dot.y);
    path.arc(dot.x, dot.y, r, 0, Math.PI * 2);
  }
  pen.clearRect(0, 0, width, height);
  pen.fillStyle = '#1226c4';
  pen.fill(plain);
  pen.fillStyle = '#7a1fe0';
  pen.fill(touched);
  if (arrive < 1 || Math.abs(pointer.target - pointer.pull) > 0.01) wake();
}

function wake() {
  if (!frameId) frameId = requestAnimationFrame(paint);
}

canvas.addEventListener('pointermove', (event) => {
  pointer.x = event.offsetX;
  pointer.y = event.offsetY;
  pointer.target = 1;
  wake();
});
for (const leave of ['pointerleave', 'pointercancel']) {
  canvas.addEventListener(leave, () => { pointer.target = 0; wake(); });
}
new ResizeObserver(layDots).observe(canvas);
photo.addEventListener('load', layDots);
// A tiny copy of ajay.jpg with the background removed, kept here so the page also works when opened as a file
photo.src = 'data:image/webp;base64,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';

function youtube(id, title) {
  const frame = document.createElement('iframe');
  frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
  frame.title = title;
  frame.allow = 'autoplay; encrypted-media; fullscreen';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  return frame;
}

// Films: pointing at one, or reaching it with the keyboard, plays a short
// silent preview, downloaded only at that moment. Films on YouTube play here in
// a large player; the rest are links to Instagram.

const theatre = document.getElementById('theatre');
const screen = theatre.querySelector('.screen');
theatre.querySelector('[data-close]').addEventListener('click', () => theatre.close());
theatre.addEventListener('close', () => screen.replaceChildren());   // stops the sound

document.querySelectorAll('[data-youtube]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;   // let people open a new tab
    event.preventDefault();
    const title = link.dataset.title || link.querySelector('.film-title').textContent;
    screen.replaceChildren(youtube(link.dataset.youtube, title));
    theatre.showModal();
  });
});

document.querySelectorAll('.film').forEach((film) => {
  let video = null;
  const start = () => {
    if (calm || video || !film.dataset.preview) return;
    video = document.createElement('video');
    Object.assign(video, { muted: true, loop: true, playsInline: true, src: film.dataset.preview });
    film.querySelector('.frame').append(video);
    video.play().catch(() => {});
  };
  const stop = () => {
    if (!video) return;
    video.remove();
    video = null;
  };
  film.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') start(); });
  film.addEventListener('pointerleave', stop);
  film.addEventListener('focus', () => { if (film.matches(':focus-visible')) start(); });
  film.addEventListener('blur', stop);
});

const garage = document.getElementById('garage-films');
const moreFilms = document.getElementById('more-films');
moreFilms.hidden = false;
moreFilms.addEventListener('click', () => {
  garage.classList.add('open');
  moreFilms.remove();
  garage.querySelector('.extra a').focus({ preventScroll: true });
});

// Photos. gallery/photos.json lists every photo with its size (build_gallery.py
// writes it). FAVOURITES come first and are the only ones shown until "Show all".

const FAVOURITES = {
  'ARV05722.jpg': 'An orange McLaren Formula 1 car at speed',
  'DSC09132.jpg': 'Rows of glowing mosaic lanterns',
  'DSC09478.jpg': 'A pink water lily with a yellow centre',
  'DSC09180.jpg': 'The honeycomb facade of a curved tower',
  'DSC09590.jpg': 'A brightly painted dragon sculpture',
  'ARV05478.jpg': 'A teal Formula 1 car blurred by speed',
  'DSC09156.jpg': 'Colourful fabric strung across a street of murals',
  'DSC09403.jpg': 'The sun setting behind clouds over still water',
  'DSC09540.jpg': 'A black and white cat asleep on a yellow ledge',
  'DSC09728.jpg': 'A waterfall running down a rock face in a forest',
  'DSC09253.jpg': 'An elephant sculpture reflected in a pool',
  'ARV05768.jpg': 'A red and white Formula 1 car on the Singapore street circuit',
};
const GAP = 8;
const gallery = document.getElementById('gallery');
const morePhotos = document.getElementById('more-photos');
const viewer = document.getElementById('viewer');
const viewerImage = viewer.querySelector('img');
let photos = [];
let showing = 0;
let current = 0;

// Split the visible photos into rows that each fill the full width exactly.
function layout() {
  const width = gallery.clientWidth;
  if (!width) return;
  const target = width < 600 ? 170 : 300;
  const rows = [];
  let row = [];
  let aspects = 0;
  photos.forEach((photo, index) => { photo.el.hidden = index >= showing; });
  for (const photo of photos.slice(0, showing)) {
    row.push(photo);
    aspects += photo.aspect;
    if (aspects * target + GAP * (row.length - 1) >= width) {
      rows.push(row);
      row = [];
      aspects = 0;
    }
  }
  if (row.length) {
    const short = aspects * target < width * 0.6;
    if (short && rows.length) rows[rows.length - 1].push(...row);
    else rows.push(row);
  }
  for (const r of rows) {
    const total = r.reduce((sum, photo) => sum + photo.aspect, 0);
    const height = (width - GAP * (r.length - 1)) / total;
    for (const photo of r) {
      photo.el.style.width = `${(photo.aspect * height - 0.05).toFixed(2)}px`;
      photo.el.style.height = `${height.toFixed(2)}px`;
    }
  }
}

function view(index) {
  current = (index + showing) % showing;
  viewerImage.src = `gallery/${encodeURIComponent(photos[current].file)}`;
  viewerImage.alt = photos[current].alt;
  if (!viewer.open) viewer.showModal();
}

viewer.addEventListener('click', (event) => {
  const { step, close } = event.target.dataset;
  if (step) view(current + Number(step));
  if (close !== undefined || event.target === viewerImage) viewer.close();
});
viewer.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowRight') view(current + 1);
  if (event.key === 'ArrowLeft') view(current - 1);
});

fetch('gallery/photos.json')
  .then((response) => (response.ok ? response.json() : []))
  .then((list) => {
    const order = Object.keys(FAVOURITES);
    const rank = (photo) => (order.includes(photo.file) ? order.indexOf(photo.file) : order.length);
    photos = list
      .map((photo) => ({ ...photo, aspect: photo.width / photo.height, alt: FAVOURITES[photo.file] || 'Photo by Ajay' }))
      .sort((a, b) => rank(a) - rank(b));
    photos.forEach((photo, index) => {
      photo.el = document.createElement('button');
      photo.el.type = 'button';
      photo.el.hidden = true;
      const img = document.createElement('img');
      Object.assign(img, { loading: 'lazy', width: photo.width, height: photo.height, alt: photo.alt });
      img.src = `gallery/thumbs/${encodeURIComponent(photo.file)}`;
      photo.el.append(img);
      photo.el.addEventListener('click', () => view(index));
      gallery.append(photo.el);
    });
    showing = Math.min(order.length, photos.length);
    if (photos.length > showing) {
      morePhotos.hidden = false;
      morePhotos.textContent = `Show all ${photos.length} photos`;
      morePhotos.addEventListener('click', () => {
        const next = showing;
        showing = photos.length;
        morePhotos.remove();
        layout();
        photos[next].el.focus({ preventScroll: true });
      });
    }
    layout();
    new ResizeObserver(layout).observe(gallery);
  })
  .catch(() => {});

// Up Up Down Down Left Right Left Right B A, or five quick taps on the portrait,
// opens a Formula 1 start: five red lights come on, go out after a random pause,
// and the next key or tap is timed.

const lights = document.getElementById('lights');
const board = lights.querySelector('canvas');
const brush = board.getContext('2d');
const verdict = lights.querySelector('.verdict');
const again = lights.querySelector('[data-again]');
let stage = 'closed';   // closed, lights, waiting, go, done
let lit = 0;
let goAt = 0;
let best = Infinity;
let timers = [];

function drawBoard(now) {
  if (!lights.open) return;
  const scale = Math.min(devicePixelRatio || 1, 2);
  const width = board.clientWidth;
  const height = board.clientHeight;
  if (board.width !== Math.round(width * scale)) board.width = Math.round(width * scale);
  if (board.height !== Math.round(height * scale)) board.height = Math.round(height * scale);
  brush.setTransform(scale, 0, 0, scale, 0, 0);
  if (stage === 'go' && !goAt) goAt = now;

  const gap = Math.max(9, width / 110);
  const radius = Math.min(width * 0.075, height * 0.16);
  const sweep = goAt ? (calm ? 9 : (now - goAt) / 450) : 0;   // green rushes in from the left
  const shapes = { '#2b3fe0': new Path2D(), '#ff2a1f': new Path2D(), '#c2f21b': new Path2D() };
  for (let row = 0; row * gap / 2 < height + gap; row++) {
    for (let x = row % 2 ? gap / 2 : 0; x < width + gap; x += gap) {
      const y = row * gap / 2;
      let r = gap * 0.09;
      let colour = '#2b3fe0';
      if (sweep > x / width) {
        colour = '#c2f21b';
        r = gap * Math.min(0.34, 0.12 + (sweep - x / width) * 0.8);
      } else {
        const lamp = Math.min(4, Math.floor(x / width * 5));
        const away = Math.hypot(x - (lamp + 0.5) * width / 5, y - height * 0.42);
        if (away < radius) {
          r = gap * (0.44 - 0.2 * away / radius);
          if (!goAt && lamp < lit) colour = '#ff2a1f';
        }
      }
      shapes[colour].moveTo(x + r, y);
      shapes[colour].arc(x, y, r, 0, Math.PI * 2);
    }
  }
  brush.clearRect(0, 0, width, height);
  for (const [colour, path] of Object.entries(shapes)) {
    brush.fillStyle = colour;
    brush.fill(path);
  }
  requestAnimationFrame(drawBoard);
}

function startLights() {
  timers.forEach(clearTimeout);
  verdict.replaceChildren();
  again.hidden = true;
  stage = 'lights';
  lit = 0;
  goAt = 0;
  lights.focus();   // keep listening for keys once Go again is hidden
  verdict.textContent = 'When the lights go out, press any key or tap.';
  timers = [1, 2, 3, 4, 5].map((count) => setTimeout(() => {
    lit = count;
    if (count === 5) verdict.textContent = '';
  }, 600 + count * 800));
  timers.push(setTimeout(() => { stage = 'go'; }, 600 + 5 * 800 + 700 + Math.random() * 2300));
}

function openLights() {
  if (lights.open) return;
  lights.showModal();
  startLights();
  requestAnimationFrame(drawBoard);
}

function showVerdict(headline, note) {
  stage = 'done';
  const big = document.createElement('strong');
  big.textContent = headline;
  verdict.replaceChildren(big, note);
  again.hidden = false;
  setTimeout(() => { if (stage === 'done') again.focus(); }, 500);   // so the reaction key does not press it
}

function react(now) {
  if (stage === 'lights') {
    timers.forEach(clearTimeout);
    lit = 0;
    showVerdict('Jump start', 'You went before the lights did. Drive-through penalty.');
  } else if (stage === 'go' && goAt) {
    const time = Math.max(0, now - goAt) / 1000;
    const note = time < 0.2 ? 'Straight into the lead.'
      : time < 0.3 ? 'A clean getaway.'
        : time < 0.45 ? 'You lost a place into turn one.'
          : 'Stalled on the grid.';
    const record = time < best;
    const previous = best;
    best = Math.min(best, time);
    showVerdict(`${time.toFixed(3)} s`, Number.isFinite(previous) ? `${note} ${record ? 'Your best yet.' : `Your best is ${best.toFixed(3)} s.`}` : note);
  }
}

lights.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' || event.repeat || stage === 'done') return;
  if (event.key === 'Tab' || event.target.closest('button')) return;
  event.preventDefault();
  react(event.timeStamp);
});
lights.addEventListener('pointerdown', (event) => {
  if (!event.target.closest('button')) react(event.timeStamp);
});
lights.addEventListener('close', () => { timers.forEach(clearTimeout); stage = 'closed'; });
lights.querySelector('[data-close]').addEventListener('click', () => lights.close());
again.addEventListener('click', startLights);

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft',
  'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let konamiStep = 0;
document.addEventListener('keydown', (event) => {
  if (document.querySelector('dialog[open]')) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (key === KONAMI[konamiStep]) konamiStep += 1;
  else if (key === 'ArrowUp') konamiStep = konamiStep === 2 ? 2 : 1;
  else konamiStep = 0;
  if (konamiStep === KONAMI.length) {
    konamiStep = 0;
    event.preventDefault();
    openLights();
  }
});

let taps = [];
canvas.addEventListener('click', (event) => {
  taps = [...taps.filter((time) => event.timeStamp - time < 2500), event.timeStamp];
  if (taps.length === 5) {
    taps = [];
    openLights();
  }
});
