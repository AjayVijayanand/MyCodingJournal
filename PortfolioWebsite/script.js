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
// opens hand cricket next to a kolam. Both are rewritten from my Python programs in
// this repository: CodesForFun/Python/Games and CodesForFun/Python/Turtles.

const cricket = document.getElementById('cricket');
const board = cricket.querySelector('canvas');
const scoreLine = cricket.querySelector('.score');
const umpire = cricket.querySelector('.umpire');
const shots = [...cricket.querySelectorAll('.shots button')];
const again = cricket.querySelector('[data-again]');

// A small version of Python's turtle that remembers every stroke
function drawKolam() {
  const strokes = [];
  const dots = [];
  let x = 0;
  let y = 0;
  let heading = 0;
  let down = true;
  const forward = (length) => {
    const from = [x, y];
    x += length * Math.cos(heading * Math.PI / 180);
    y += length * Math.sin(heading * Math.PI / 180);
    if (down) strokes.push([...from, x, y]);
  };
  const left = (angle) => { heading += angle; };
  const circle = (radius, angle) => {
    const steps = Math.ceil(angle / 6);
    const turn = Math.sign(radius) * angle / steps;
    const length = 2 * Math.abs(radius) * Math.sin(angle / steps * Math.PI / 360);
    left(turn / 2);
    for (let i = 0; i < steps; i++) { forward(length); left(turn); }
    left(-turn / 2);
  };
  const loops = (count, length, radius, turn, step, angle) => {
    for (let i = 0; i < count; i++) {
      down = true;
      forward(length);
      circle(radius, angle);
      down = false;
      left(turn);
      forward(step);
      dots.push([x, y, strokes.length]);
      forward(step);
      left(turn);
      circle(radius, 180);
    }
  };
  const petals = (radius) => {
    down = true;
    for (let i = 0; i < 4; i++) { circle(radius, 270); left(180); }
    down = false;
  };
  loops(4, 50, -10, -90, 10, 270);
  loops(2, 50, 15, 90, 15, 180);
  forward(10); left(-90); forward(10); left(180);
  loops(2, 50, -15, -90, 15, 180);
  left(180); circle(15, 90); left(-90);
  petals(40);
  left(90); circle(15, 90); left(180); circle(10, 135); left(-90);
  petals(45);
  return { strokes, dots };
}

const kolam = drawKolam();
let kolamStart = 0;
let kolamColour = '#ffffff';

function paintKolam(now) {
  if (!cricket.open) return;
  const scale = Math.min(devicePixelRatio || 1, 2);
  const width = board.clientWidth;
  const height = board.clientHeight;
  board.width = Math.round(width * scale);
  board.height = Math.round(height * scale);
  const brush = board.getContext('2d');
  const size = Math.min(width, height) / 226 * scale;   // the drawing is 217 across, plus its line
  brush.setTransform(size, 0, 0, -size, board.width / 2 - 25.25 * size, board.height / 2 + 14.75 * size);
  brush.lineWidth = 3.5;
  brush.lineCap = 'round';
  brush.strokeStyle = kolamColour;
  const drawn = calm ? kolam.strokes.length : Math.max(0, now - kolamStart) / 5000 * kolam.strokes.length;
  brush.beginPath();
  for (const [x1, y1, x2, y2] of kolam.strokes.slice(0, drawn)) {
    brush.moveTo(x1, y1);
    brush.lineTo(x2, y2);
  }
  brush.stroke();
  brush.fillStyle = '#c2f21b';
  brush.beginPath();
  for (const [x, y, after] of kolam.dots) {
    if (after > drawn) continue;
    brush.moveTo(x + 2.5, y);
    brush.arc(x, y, 2.5, 0, Math.PI * 2);
  }
  brush.fill();
  if (drawn < kolam.strokes.length) requestAnimationFrame(paintKolam);
}

// Hand cricket: both sides show a number from 1 to 6. If they match, the batter is out;
// if not, the batter scores the number they showed.
let batting = true;
let mine = 0;
let theirs = 0;

function showScore() {
  const runs = document.createElement('strong');
  runs.textContent = batting ? mine : theirs;
  scoreLine.replaceChildren(runs, batting ? ' You are batting' : ` Computer needs ${mine + 1} to win`);
}

function startMatch() {
  batting = true;
  mine = 0;
  theirs = 0;
  kolamColour = '#ffffff';
  kolamStart = performance.now();
  again.hidden = true;
  shots.forEach((shot) => { shot.disabled = false; });
  umpire.textContent = 'Pick a number to score that many runs. If the computer picks the same one, you’re out.';
  showScore();
  shots[0].focus();
  requestAnimationFrame(paintKolam);
}

function endMatch(result, won) {
  umpire.textContent = result;
  scoreLine.lastChild.textContent = ` Computer’s score, chasing your ${mine}`;
  shots.forEach((shot) => { shot.disabled = true; });
  if (won) {
    kolamColour = '#c2f21b';
    requestAnimationFrame(paintKolam);
  }
  again.hidden = false;
  again.focus();
}

function play(pick) {
  if (!again.hidden) return;
  const computer = 1 + Math.floor(Math.random() * 6);
  const runs = batting ? pick : computer;
  const shown = `You showed ${pick}, the computer showed ${computer}.`;
  if (pick === computer) {
    if (batting) {
      batting = false;
      umpire.textContent = `${shown} Got ’em! You’re out for ${mine}. Now you bowl: match the computer’s number to get it out.`;
      showScore();
    } else if (theirs === mine) endMatch(`${shown} Got ’em! Scores are tied.`, false);
    else endMatch(`${shown} Got ’em! You won by ${mine - theirs} ${mine - theirs === 1 ? 'run' : 'runs'}.`, true);
    return;
  }
  if (batting) mine += runs;
  else theirs += runs;
  showScore();
  const call = runs === 5 ? 'Oh no, an overthrow! 5 runs.'
    : runs === 4 || runs === 6 ? `${batting ? 'You hit' : 'It hits'} a ${runs}!`
      : `${batting ? 'You take' : 'It takes'} a quick ${runs}.`;
  if (theirs > mine) endMatch(`${shown} ${call} The computer won.`, false);
  else umpire.textContent = `${shown} ${call}`;
}

function openCricket() {
  if (cricket.open) return;
  cricket.showModal();
  startMatch();
}

shots.forEach((shot, index) => shot.addEventListener('click', () => play(index + 1)));
cricket.addEventListener('keydown', (event) => {
  if (!event.repeat && /^[1-6]$/.test(event.key)) play(Number(event.key));
});
cricket.querySelector('[data-close]').addEventListener('click', () => cricket.close());
again.addEventListener('click', startMatch);
new ResizeObserver(() => requestAnimationFrame(paintKolam)).observe(board);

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
    openCricket();
  }
});

let taps = [];
document.getElementById('portrait').addEventListener('click', (event) => {
  taps = [...taps.filter((time) => event.timeStamp - time < 2500), event.timeStamp];
  if (taps.length === 5) {
    taps = [];
    openCricket();
  }
});
