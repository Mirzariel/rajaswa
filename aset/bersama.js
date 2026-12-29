// Bagian umum halaman: pemutar jazz, lembar kontak, pembaca CV, foto besar, salin email, dan pilihan bergeser.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const spring = getComputedStyle(document.documentElement).getPropertyValue('--spring').trim();
const $$ = (query, root = document) => [...root.querySelectorAll(query)];

// ---------- Jazz ----------
// Halaman boleh membawa daftar lagunya sendiri lewat LAGU: [berkas, judul, keterangan].
const songs = window.LAGU || [['buka-buku', 'Buka Buku'], ['dua-kolom', 'Dua Kolom'], ['pulang-malam', 'Pulang Malam']];
const audio = new Audio();
audio.preload = 'none';
audio.volume = 0.7;
let song = 0;

const jazz = {
  load(index, play) {
    song = (index + songs.length) % songs.length;
    audio.src = `aset/jazz/${songs[song][0]}.mp3`;
    $$('[data-jazz=title]').forEach(place => { place.textContent = songs[song][1]; });
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: songs[song][1], artist: songs[song][2] || 'Portofolio Rajaswa', album: 'Rajaswa Argya Muhammad Farrel' });
    if (play) this.play();
    document.dispatchEvent(new Event('lagu'));
  },
  play() {
    return audio.play().catch(error => {
      if (error.name !== 'AbortError') toast('Musik belum bisa diputar'); // dijeda atau diganti sebelum mulai itu wajar
    });
  },
  toggle() { if (audio.paused) this.play(); else audio.pause(); },
  get progress() { return audio.duration ? audio.currentTime / audio.duration : 0; },
  get id() { return songs[song][0]; },
  // Keras-pelan lima wilayah nada tepat pada detik yang sedang terdengar.
  levels() {
    const at = Math.floor(audio.currentTime * 12) * 5;
    return [0, 1, 2, 3, 4].map(band => Number(PITA[this.id].pita[at + band] || 0) / 9);
  },
};

function drawMusic() {
  const levels = jazz.levels();
  $$('.eq').forEach(eq => [...eq.children].forEach((bar, i) => bar.style.setProperty('--l', 0.16 + levels[i] * 0.84)));
  document.documentElement.style.setProperty('--played', jazz.progress);
  document.dispatchEvent(new Event('ketukan'));
  if (!audio.paused) requestAnimationFrame(drawMusic);
}
audio.addEventListener('play', () => { document.body.classList.add('playing'); labelToggles('Jeda musik'); drawMusic(); });
audio.addEventListener('pause', () => {
  document.body.classList.remove('playing');
  labelToggles('Putar musik');
  $$('.eq i').forEach(bar => bar.style.removeProperty('--l'));
});
audio.addEventListener('ended', () => jazz.load(song + 1, true));
const labelToggles = text => $$('[data-jazz=toggle]').forEach(button => button.setAttribute('aria-label', text));
if ('mediaSession' in navigator) {
  navigator.mediaSession.setActionHandler('nexttrack', () => jazz.load(song + 1, true));
  navigator.mediaSession.setActionHandler('previoustrack', () => jazz.load(song - 1, true));
}

// ---------- Lembar ----------
document.body.insertAdjacentHTML('beforeend', `
<dialog class="sheet contact-sheet" aria-labelledby="judul-hubungi"><div class="panel"><h2 id="judul-hubungi">Hubungi saya</h2>
<ul><li><a href="https://wa.me/6287865265238" target="_blank" rel="noopener"><b>WhatsApp</b><span>+62 878-6526-5238</span></a></li>
<li><a href="mailto:rajaswa2807@gmail.com"><b>Email</b><span>rajaswa2807@gmail.com</span></a></li>
<li><button type="button" data-copy="rajaswa2807@gmail.com"><b>Salin alamat email</b></button></li></ul>
<button class="done" type="button">Selesai</button></div></dialog>
<dialog class="sheet reader" aria-labelledby="judul-cv"><div class="panel"><header><h2 id="judul-cv">CV Rajaswa</h2><a class="btn main" href="aset/CV-Rajaswa-Farrel.pdf" download>Unduh PDF</a><button class="done" type="button">Selesai</button></header>
<div class="paper" tabindex="0" role="region" aria-label="Isi CV"><img loading="lazy" src="aset/cv-rajaswa.webp" width="1692" height="2146" alt="CV Rajaswa Argya Muhammad Farrel, satu halaman. Versi teksnya ada di berkas PDF."></div></div></dialog>
<dialog class="viewer" aria-label="Foto diperbesar"><img class="panel" src="data:," alt=""><button class="done" type="button">Selesai</button></dialog>
<div class="toast" role="status"></div>`);

let toastTimer;
function toast(text) {
  const box = document.querySelector('.toast');
  (document.querySelector('dialog[open]') || document.body).append(box); // dialog menutupi semua yang di luarnya
  box.textContent = text;
  box.getBoundingClientRect();
  box.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), 2200);
}

// Dengan MORPH, lembar tumbuh dari tombol yang ditekan dan kembali ke sana saat ditutup.
const canMorph = window.MORPH && !calm && Boolean(document.startViewTransition);
const inView = element => { const box = element.getBoundingClientRect(); return box.width && box.bottom > 0 && box.top < innerHeight; };
async function morph(dialog, from, to, change) {
  dialog.classList.add('morphing');
  from.style.viewTransitionName = 'lembar';
  const transition = document.startViewTransition(() => {
    from.style.viewTransitionName = '';
    to.style.viewTransitionName = 'lembar';
    change();
  });
  transition.ready.catch(() => {});
  await transition.finished.catch(() => {});
  to.style.viewTransitionName = '';
  dialog.classList.remove('morphing');
}

function show(dialog, source) {
  dialog.querySelector('.panel').style.removeProperty('--drag');
  dialog.source = source;
  if (canMorph && source) {
    morph(dialog, source, dialog.querySelector('.panel'), () => { dialog.showModal(); dialog.classList.add('open'); });
    return;
  }
  dialog.showModal();
  dialog.getBoundingClientRect(); // memastikan posisi awal tergambar sebelum bergerak
  dialog.classList.add('open');
}
async function hide(dialog) {
  if (!dialog.classList.contains('open')) return;
  if (canMorph && dialog.source && inView(dialog.source)) {
    await morph(dialog, dialog.querySelector('.panel'), dialog.source, () => { dialog.classList.remove('open'); dialog.close(); });
    return;
  }
  dialog.classList.remove('open');
  await new Promise(done => setTimeout(done, calm ? 0 : 340));
  dialog.close();
}

// Tutup lewat tombol, Esc, ketukan di luar, atau tarikan ke bawah.
function setUpDialog(dialog, close) {
  const panel = dialog.querySelector('.panel');
  let from = null, moved = 0, pressedOutside = false;
  dialog.querySelector('.done').addEventListener('click', close);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('pointerdown', event => { pressedOutside = event.target === dialog; });
  dialog.addEventListener('click', event => { if (event.target === dialog && pressedOutside && event.detail < 2) close(); });
  panel.addEventListener('dragstart', event => event.preventDefault());
  panel.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.target.closest('.paper, input, .scroll')) return;
    from = event.clientY;
    moved = 0;
  });
  dialog.addEventListener('pointermove', event => {
    if (from === null) return;
    moved = Math.max(0, event.clientY - from);
    if (moved < 6) return;
    dialog.classList.add('dragging');
    panel.style.setProperty('--drag', `${moved}px`);
  });
  const release = () => {
    if (from === null) return;
    from = null;
    dialog.classList.remove('dragging');
    if (moved > 90) close(); else panel.style.removeProperty('--drag');
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  panel.addEventListener('click', event => { if (moved >= 6 && event.detail > 0) event.preventDefault(); }, true);
}

const contactSheet = document.querySelector('.contact-sheet');
const reader = document.querySelector('.reader');
const paper = reader.querySelector('.paper');
setUpDialog(contactSheet, () => hide(contactSheet));
setUpDialog(reader, () => hide(reader));

function zoomPaper(clientX, clientY) {
  const image = paper.querySelector('img'), page = image.getBoundingClientRect();
  const x = (clientX - page.left) / page.width, y = (clientY - page.top) / page.height;
  paper.classList.toggle('big');
  const zoomed = image.getBoundingClientRect(), view = paper.getBoundingClientRect();
  paper.scrollTo({ left: x * zoomed.width - view.width / 2, top: y * zoomed.height - view.height / 2, behavior: 'instant' });
}
let paperDrag = 0; // tarikan menggeser kertas, hanya ketukan yang memperbesar
paper.addEventListener('pointerdown', () => { paperDrag = 0; });
paper.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || event.buttons !== 1) return;
  paperDrag += Math.hypot(event.movementX, event.movementY);
  paper.scrollLeft -= event.movementX;
  paper.scrollTop -= event.movementY;
});
paper.addEventListener('click', event => { if (paperDrag < 6) zoomPaper(event.clientX, event.clientY); });
paper.addEventListener('keydown', event => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  const view = paper.getBoundingClientRect();
  zoomPaper(view.left + view.width / 2, view.top + view.height / 2);
});

// Foto membesar dari tempatnya dan kembali ke sana.
const viewer = document.querySelector('.viewer');
const photo = viewer.querySelector('img');
let source;
function fromSource() {
  const small = source.getBoundingClientRect(), big = photo.getBoundingClientRect();
  return `translate(${small.left + small.width / 2 - big.left - big.width / 2}px, ${small.top + small.height / 2 - big.top - big.height / 2}px) scale(${small.width / big.width})`;
}
async function openPhoto(button) {
  const image = button.querySelector('img');
  source = button;
  photo.src = image.currentSrc || image.src;
  photo.alt = image.alt;
  await photo.decode();
  show(viewer);
  button.classList.add('away');
  if (!calm) photo.animate([{ transform: fromSource() }, { transform: 'none' }], { duration: 800, easing: spring });
}
setUpDialog(viewer, async () => {
  if (!viewer.classList.contains('open')) return;
  if (!calm) {
    const dragged = getComputedStyle(photo).transform;
    photo.getAnimations().forEach(animation => animation.cancel());
    photo.style.setProperty('--drag', '0px');
    photo.style.transition = 'none';
    photo.animate([{ transform: dragged }, { transform: fromSource() }], { duration: 340, easing: 'cubic-bezier(.3,0,.1,1)', fill: 'forwards' });
  }
  await hide(viewer);
  source.classList.remove('away');
  source.focus({ preventScroll: true });
  photo.getAnimations().forEach(animation => animation.cancel());
  photo.style.transition = '';
});

// ---------- Ketukan ----------
document.addEventListener('click', async event => {
  const hit = query => event.target.closest(query);
  if (hit('[data-jazz=toggle]')) jazz.toggle();
  else if (hit('[data-jazz=next]')) jazz.load(song + 1, true);
  else if (hit('[data-jazz=prev]')) jazz.load(song - 1, true);
  else if (hit('.zoom')) openPhoto(hit('.zoom'));
  else if (hit('[data-cv]')) { event.preventDefault();
    const page = paper.querySelector('img');
    page.loading = 'eager';
    paper.classList.remove('big');
    await Promise.race([page.decode().catch(() => {}), new Promise(done => setTimeout(done, 500))]); // supaya kertasnya tidak muncul kosong
    if (!reader.open) show(reader, hit('[data-cv]'));
  }
  else if (hit('[data-contact]')) { event.preventDefault(); show(contactSheet, hit('[data-contact]')); }
  else if (hit('[data-copy]')) {
    try { await navigator.clipboard.writeText(hit('[data-copy]').dataset.copy); toast('Email tersalin'); }
    catch { toast(hit('[data-copy]').dataset.copy); }
  } else if (hit('[data-share]')) {
    const page = { title: document.title, url: location.href.split('#')[0] };
    if (navigator.share) navigator.share(page).catch(() => {});
    else { try { await navigator.clipboard.writeText(page.url); toast('Tautan tersalin'); } catch { toast(page.url); } }
  }
});

// Pilihan bergeser: kapsul mengikuti tombol yang dipilih.
function setUpSegment(seg, choose) {
  const thumb = seg.querySelector('.thumb');
  const place = () => {
    const button = seg.querySelector('[aria-pressed=true]');
    thumb.style.setProperty('--at', `${button.offsetLeft}px`);
    thumb.style.setProperty('--w', `${button.offsetWidth}px`);
  };
  seg.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    $$('button', seg).forEach(other => other.setAttribute('aria-pressed', other === button));
    place();
    choose(button.value);
  });
  document.fonts.ready.then(place);
  addEventListener('resize', place);
}
function smoothly(change) {
  if (calm || !document.startViewTransition) { change(); return; }
  const transition = document.startViewTransition(change);
  [transition.ready, transition.finished].forEach(step => step.catch(() => {})); // ketukan cepat memotong morph sebelumnya
}
jazz.load(0, false);
