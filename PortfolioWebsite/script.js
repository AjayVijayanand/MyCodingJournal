document.documentElement.classList.add('js');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The kolam draws itself once, and again whenever it is pressed.

const kolam = document.getElementById('kolam');
function drawKolam() {
  kolam.classList.remove('drawing');
  void kolam.offsetWidth;   // restart the animation
  kolam.classList.add('drawing');
}
kolam.addEventListener('click', drawKolam);
drawKolam();

// Baby Boy: swap the poster for the YouTube player. Without JavaScript the
// button is an ordinary link to YouTube.

function youtube(id, title) {
  const frame = document.createElement('iframe');
  frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
  frame.title = title;
  frame.allow = 'autoplay; encrypted-media; fullscreen';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  return frame;
}

const player = document.getElementById('baby-boy');
player.querySelector('a').addEventListener('click', (event) => {
  event.preventDefault();
  const frame = youtube(player.dataset.youtube, 'Baby Boy, short film');
  player.replaceChildren(frame);
  frame.focus();
});

// Films: pointing at one, or reaching it with the keyboard, plays a short
// silent preview, downloaded only at that moment. Films on YouTube play here in
// a large player; the rest are links to Instagram.

const theatre = document.getElementById('theatre');
const screen = theatre.querySelector('.screen');
theatre.querySelector('[data-close]').addEventListener('click', () => theatre.close());
theatre.addEventListener('close', () => screen.replaceChildren());   // stops the sound

document.querySelectorAll('.film').forEach((film) => {
  if (film.dataset.youtube) {
    film.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;   // let people open a new tab
      event.preventDefault();
      screen.replaceChildren(youtube(film.dataset.youtube, film.querySelector('.film-title').textContent));
      theatre.showModal();
    });
  }

  let video = null;
  const start = () => {
    if (calm || video) return;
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

// Up Up Down Down Left Right Left Right B A drops every letter L from the page.
// The same code again puts them back.

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft',
  'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
const toast = document.getElementById('toast');
let konamiStep = 0;
let missingLs = null;
let toastTimer;

function say(text) {
  toast.textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.textContent = ''; }, 7000);
}

function toggleLs() {
  if (missingLs) {
    missingLs.forEach((text, node) => { node.data = text; });
    missingLs = null;
    say('All the Ls are back.');
    return;
  }
  toast.textContent = '';
  missingLs = new Map();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.parentElement.closest('script') || !/l/i.test(node.data)) continue;
    missingLs.set(node, node.data);
    node.data = node.data.replace(/l/gi, '');
  }
  say('In honour of "Recap Highights", a title I spelled wrong and nobody noticed.');
}

document.addEventListener('keydown', (event) => {
  if (viewer.open || theatre.open) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (key === KONAMI[konamiStep]) konamiStep += 1;
  else if (key === 'ArrowUp') konamiStep = konamiStep === 2 ? 2 : 1;
  else konamiStep = 0;
  if (konamiStep === KONAMI.length) {
    konamiStep = 0;
    toggleLs();
  }
});
