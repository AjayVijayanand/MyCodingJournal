document.documentElement.classList.add('js');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function youtube(id, title) {
  const frame = document.createElement('iframe');
  frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
  frame.title = title;
  frame.allow = 'autoplay; encrypted-media; fullscreen';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  return frame;
}

// The section links stay on screen and underline the section being read.

const nav = document.querySelector('.nav');
const links = [...nav.querySelectorAll('.nav-links a')];
const sections = links.map((link) => document.querySelector(link.hash));
function followPage() {
  nav.classList.toggle('scrolled', scrollY > 40);
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  const reading = atEnd ? sections.length - 1
    : sections.findLastIndex((section) => section.getBoundingClientRect().top < innerHeight * 0.35);
  links.forEach((link, index) => {
    if (index === reading) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}
addEventListener('scroll', followPage, { passive: true });
addEventListener('resize', followPage);
followPage();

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

// Footage from the FIRST teaser plays silently behind its title while it is on
// screen. It is downloaded only when it comes near, and never for people who ask
// for less motion or less data; they keep the still.
const loop = document.querySelector('[data-loop]');
const pauseLoop = document.getElementById('pause-loop');
if (!calm && !navigator.connection?.saveData) {
  let wanted = true;
  let onScreen = false;
  const update = () => {
    if (wanted && onScreen) loop.play().catch(() => {});
    else loop.pause();
    pauseLoop.textContent = wanted ? 'Pause' : 'Play';
  };
  loop.muted = true;
  loop.addEventListener('playing', () => {
    loop.classList.add('playing');
    pauseLoop.hidden = false;
  });
  pauseLoop.addEventListener('click', () => { wanted = !wanted; update(); });
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !loop.src) loop.src = loop.dataset.loop;
  }, { rootMargin: '400px' }).observe(loop);
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    update();
  }, { threshold: 0.25 }).observe(loop);
}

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
  'ARV03358.jpg': 'A man in silhouette facing the CN Tower and the Toronto skyline at sunset',
  'ARV05722.jpg': 'An orange McLaren Formula 1 car at speed',
  'ARV02938.jpg': 'A bright blue lake winding between snowy mountains and forest',
  'DSC09132.jpg': 'Rows of glowing mosaic lanterns',
  'ARV03148.jpg': 'A red and white six-wheeled glacier bus below snowy mountains',
  'DSC09180.jpg': 'The honeycomb facade of a curved tower',
  'IMG_1906.jpg': 'A turquoise lake between mountains, with boulders on the shore',
  'DSC09478.jpg': 'A pink water lily with a yellow centre',
  'ARV01211.jpg': 'A pink and blue Formula 1 car seen through a fence',
  'DSC09590.jpg': 'A brightly painted dragon sculpture',
  'ARV02858.jpg': 'Looking straight up through tall trees in a forest',
  'ARV05478.jpg': 'A teal Formula 1 car blurred by speed',
  'ARV01411.jpg': 'The front wheel of a black and teal Mercedes Formula 1 car on display',
  'DSC09156.jpg': 'Colourful fabric strung across a street of murals',
  'IMG_2519.jpg': 'Trees and blue sky mirrored in still water',
  'DSC09540.jpg': 'A black and white cat asleep on a yellow ledge',
  'ARV03398.jpg': 'A red hand on a pedestrian signal at night',
  'DSC09728.jpg': 'A waterfall running down a rock face in a forest',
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

// 'no-cache' makes the browser check for a newer list, so new photos show up at once
fetch('gallery/photos.json', { cache: 'no-cache' })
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
// opens three small things: Formula 1 start lights, hand cricket and my kolams.

const arcade = document.getElementById('arcade');
const panels = [...arcade.querySelectorAll('.panel')];
const tabs = [...arcade.querySelectorAll('[data-panel]')];
const again = arcade.querySelector('[data-again]');
let frame = 0;
const isOpen = (name) => arcade.open && !document.getElementById(name).hidden;

// The button that starts the open panel over; an empty label hides it
function offer(label) {
  again.hidden = !label;
  again.textContent = label;
}

// Start lights: five red lights come on and go out after a random pause, and the
// next key or tap is timed.

const lights = document.getElementById('lights');
const board = lights.querySelector('canvas');
const brush = board.getContext('2d');
const verdict = lights.querySelector('.verdict');
let stage = 'closed';   // closed, lights, waiting, go, done
let lit = 0;
let goAt = 0;
let best = Infinity;
let timers = [];

function stopLights() {
  timers.forEach(clearTimeout);
  cancelAnimationFrame(frame);
  stage = 'closed';
}

function drawBoard(now) {
  if (!isOpen('lights')) return;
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
  frame = requestAnimationFrame(drawBoard);
}

function startLights() {
  stopLights();
  verdict.replaceChildren();
  offer('');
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
  frame = requestAnimationFrame(drawBoard);
}

function showVerdict(headline, note) {
  stage = 'done';
  const big = document.createElement('strong');
  big.textContent = headline;
  verdict.replaceChildren(big, note);
  offer('Go again');
  setTimeout(() => { if (stage === 'done' && isOpen('lights')) again.focus(); }, 500);   // so the reaction key does not press it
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
  if (event.key === 'Escape' || event.key === 'Tab' || event.repeat || stage === 'done') return;
  event.preventDefault();
  react(event.timeStamp);
});
lights.addEventListener('pointerdown', (event) => react(event.timeStamp));

// Hand cricket, from CodesForFun/Python/Games: both sides show a number from 1 to 6.
// If they match, the batter is out; if not, the batter scores the number they showed.

const cricket = document.getElementById('cricket');
const scoreLine = cricket.querySelector('.score');
const umpire = cricket.querySelector('.umpire');
const hands = [...cricket.querySelectorAll('.hands strong')];
const shots = [...cricket.querySelectorAll('.shots button')];
let batting = true;
let playing = false;
let mine = 0;
let theirs = 0;

function startMatch() {
  batting = true;
  playing = true;
  mine = 0;
  theirs = 0;
  offer('');
  shots.forEach((shot) => { shot.disabled = false; });
  hands.forEach((hand) => { hand.textContent = '?'; });
  scoreLine.textContent = 'You’re batting: 0';
  umpire.textContent = 'Pick a number to score that many runs. If the computer picks the same one, you’re out.';
  shots[0].focus();
}

function endMatch(result) {
  playing = false;
  scoreLine.textContent = `You ${mine}, computer ${theirs}`;
  umpire.textContent = result;
  shots.forEach((shot) => { shot.disabled = true; });
  offer('Play again');
  again.focus();
}

function play(pick) {
  if (!playing) return;
  const computer = 1 + Math.floor(Math.random() * 6);
  const runs = batting ? pick : computer;
  hands[0].textContent = pick;
  hands[1].textContent = computer;
  if (pick === computer) {
    if (batting) {
      batting = false;
      scoreLine.textContent = `Computer’s batting: 0, needs ${mine + 1}`;
      umpire.textContent = `Got ’em! You’re out for ${mine}. Now you bowl: match the computer’s number to get it out.`;
    } else if (theirs === mine) endMatch('Got ’em! Scores are tied.');
    else endMatch(`Got ’em! You won by ${mine - theirs} ${mine - theirs === 1 ? 'run' : 'runs'}.`);
    return;
  }
  if (batting) mine += runs;
  else theirs += runs;
  const call = runs === 5 ? 'Oh no, an overthrow! 5 runs.'
    : runs === 4 || runs === 6 ? `${batting ? 'You hit' : 'It hits'} a ${runs}!`
      : `${batting ? 'You take' : 'It takes'} a quick ${runs}.`;
  scoreLine.textContent = batting ? `You’re batting: ${mine}` : `Computer’s batting: ${theirs}, needs ${mine + 1}`;
  if (theirs > mine) endMatch(`${call} The computer won.`);
  else umpire.textContent = call;
}

shots.forEach((shot, index) => shot.addEventListener('click', () => play(index + 1)));
arcade.addEventListener('keydown', (event) => {
  if (isOpen('cricket') && !event.repeat && /^[1-6]$/.test(event.key)) play(Number(event.key));
});

// Kolams, from CodesForFun/Python/Turtles, redrawn stroke by stroke with a small
// version of Python's turtle.

const cloth = document.querySelector('#kolam canvas');

function turtle(program) {
  const strokes = [];
  const dots = [];
  let x = 0;
  let y = 0;
  let heading = 0;
  let down = true;
  const t = {
    pen(on) { down = on; },
    left(angle) { heading += angle; },
    home() { x = 0; y = 0; },
    dot() { dots.push([x, y, strokes.length]); },
    forward(length) {
      const from = [x, y];
      x += length * Math.cos(heading * Math.PI / 180);
      y += length * Math.sin(heading * Math.PI / 180);
      if (down) strokes.push([...from, x, y]);
    },
    circle(radius, angle) {
      const steps = Math.ceil(angle / 6);
      const turn = Math.sign(radius) * angle / steps;
      const length = 2 * Math.abs(radius) * Math.sin(angle / steps * Math.PI / 360);
      t.left(turn / 2);
      for (let i = 0; i < steps; i++) { t.forward(length); t.left(turn); }
      t.left(-turn / 2);
    },
  };
  program(t);
  const xs = [...strokes.flatMap((s) => [s[0], s[2]]), ...dots.map((d) => d[0])];
  const ys = [...strokes.flatMap((s) => [s[1], s[3]]), ...dots.map((d) => d[1])];
  const box = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return { strokes, dots, box };
}

function flower(t) {
  const loops = (count, length, radius, turn, step, angle) => {
    for (let i = 0; i < count; i++) {
      t.pen(true); t.forward(length); t.circle(radius, angle);
      t.pen(false); t.left(turn); t.forward(step); t.dot();
      t.forward(step); t.left(turn); t.circle(radius, 180);
    }
  };
  const petals = (radius) => {
    t.pen(true);
    for (let i = 0; i < 4; i++) { t.circle(radius, 270); t.left(180); }
    t.pen(false);
  };
  loops(4, 50, -10, -90, 10, 270);
  loops(2, 50, 15, 90, 15, 180);
  t.forward(10); t.left(-90); t.forward(10); t.left(180);
  loops(2, 50, -15, -90, 15, 180);
  t.left(180); t.circle(15, 90); t.left(-90);
  petals(40);
  t.left(90); t.circle(15, 90); t.left(180); t.circle(10, 135); t.left(-90);
  petals(45);
}

function star(t) {
  const walk = (steps) => steps.forEach(([length, turn]) => { t.forward(length); t.left(turn); t.dot(); });
  for (const inked of [false, true]) {   // the dots first, then the lines between them
    t.pen(inked);
    for (let i = 0; i < 2; i++) {
      t.dot();
      walk([[50, 45], [70, -45], [50, 45], [70, 90], [70, -90], [70, 90], [70, 45], [50, -45], [70, 45]]);
    }
    t.pen(false);
    t.forward(50); t.left(45); t.forward(70); t.left(135); t.forward(75);
    t.pen(inked);
    t.left(225);
    for (let i = 0; i < 2; i++) walk([[70, -45], [50, 135], [70, -90], [70, 135], [50, -45], [70, 90]]);
    if (!inked) { t.left(45); t.forward(100); t.dot(); t.left(-90); t.home(); }
  }
}

const KOLAMS = [turtle(flower), turtle(star)];
let kolamShown = -1;
let kolamStart = 0;

function paintKolam(now) {
  if (!isOpen('kolam')) return;
  const { strokes, dots, box: [left, right, bottom, top] } = KOLAMS[kolamShown];
  const scale = Math.min(devicePixelRatio || 1, 2);
  cloth.width = Math.round(cloth.clientWidth * scale);
  cloth.height = Math.round(cloth.clientHeight * scale);
  const pencil = cloth.getContext('2d');
  const span = Math.max(right - left, top - bottom);
  const line = span / 62;
  const size = Math.min(cloth.width, cloth.height) / (span + line * 2);
  pencil.setTransform(size, 0, 0, -size, cloth.width / 2 - (left + right) / 2 * size, cloth.height / 2 + (top + bottom) / 2 * size);
  pencil.lineWidth = line;
  pencil.lineCap = 'round';
  pencil.strokeStyle = '#ffffff';
  const drawn = calm ? strokes.length : Math.min(1, Math.max(0, now - kolamStart) / 6000) * strokes.length;
  pencil.beginPath();
  strokes.forEach(([x1, y1, x2, y2], index) => {
    const part = Math.min(1, drawn - index);
    if (part <= 0) return;
    pencil.moveTo(x1, y1);
    pencil.lineTo(x1 + (x2 - x1) * part, y1 + (y2 - y1) * part);
  });
  pencil.stroke();
  pencil.fillStyle = '#c2f21b';
  pencil.beginPath();
  for (const [x, y, after] of dots) {
    if (after > drawn) continue;
    pencil.moveTo(x + line * 1.1, y);
    pencil.arc(x, y, line * 1.1, 0, Math.PI * 2);
  }
  pencil.fill();
  if (drawn < strokes.length) frame = requestAnimationFrame(paintKolam);
}

function startKolam() {
  cancelAnimationFrame(frame);
  kolamShown = (kolamShown + 1) % KOLAMS.length;
  kolamStart = performance.now();
  offer('Next kolam');
  frame = requestAnimationFrame(paintKolam);
}
new ResizeObserver(() => { frame = requestAnimationFrame(paintKolam); }).observe(cloth);

const START = { lights: startLights, cricket: startMatch, kolam: startKolam };

function show(name) {
  stopLights();
  panels.forEach((panel) => { panel.hidden = panel.id !== name; });
  tabs.forEach((tab) => tab.setAttribute('aria-pressed', tab.dataset.panel === name));
  START[name]();
}

function openArcade() {
  if (arcade.open) return;
  arcade.showModal();
  show('lights');
}

tabs.forEach((tab) => tab.addEventListener('click', () => show(tab.dataset.panel)));
again.addEventListener('click', () => START[panels.find((panel) => !panel.hidden).id]());
arcade.addEventListener('close', stopLights);
arcade.querySelector('[data-close]').addEventListener('click', () => arcade.close());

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
    openArcade();
  }
});

let taps = [];
document.getElementById('portrait').addEventListener('click', (event) => {
  taps = [...taps.filter((time) => event.timeStamp - time < 2500), event.timeStamp];
  if (taps.length === 5) {
    taps = [];
    openArcade();
  }
});
