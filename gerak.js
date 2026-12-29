// Gerak halaman. Tanpa skrip ini semua isi tetap terbaca dan semua tautan tetap jalan.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const spring = getComputedStyle(document.documentElement).getPropertyValue('--spring').trim();

// Menu: kapsul bergeser ke bagian yang sedang dibaca.
const nav = document.querySelector('.bar nav');
const pill = nav.querySelector('.pill');

function movePill() {
  const link = nav.querySelector('[aria-current]');
  const visible = Boolean(link?.offsetWidth);
  pill.classList.toggle('on', visible);
  if (!visible) return;
  pill.style.setProperty('--at', `${link.offsetLeft + 3}px`);
  pill.style.setProperty('--w', `${link.offsetWidth - 6}px`);
}

const reading = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    const link = nav.querySelector(`a[href="#${target.id}"]`);
    if (isIntersecting) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  movePill();
}, { rootMargin: '-45% 0px -54% 0px' });
document.querySelectorAll('#pengalaman, #keahlian, #kontak').forEach(section => reading.observe(section));
addEventListener('resize', movePill);

// Cahaya lembut di kotak gelap mengikuti kursor.
document.querySelectorAll('.lit, .contact').forEach(tile => {
  tile.addEventListener('pointermove', event => {
    const box = tile.getBoundingClientRect();
    tile.style.setProperty('--x', `${event.clientX - box.left}px`);
    tile.style.setProperty('--y', `${event.clientY - box.top}px`);
  });
});

if (!calm) {
  // Kotak di bawah layar meluncur masuk sekali, bergiliran dari kiri ke kanan.
  const arriving = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, boundingClientRect: box } of entries) {
      if (!isIntersecting && box.top > 0) continue;
      target.style.setProperty('--wait', `${(box.left / innerWidth) * 0.18}s`);
      target.classList.remove('below');
      arriving.unobserve(target);
    }
  });
  document.querySelectorAll('.group .tile').forEach(tile => {
    if (tile.getBoundingClientRect().top < innerHeight) return;
    tile.classList.add('below');
    arriving.observe(tile);
  });

  // Garis alur kerja terisi sekali dari Kas sampai Pajak.
  const steps = document.querySelector('.steps');
  steps.classList.add('waiting');
  const firstView = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    firstView.disconnect();
    steps.classList.remove('waiting');
  }, { threshold: 0.35 });
  firstView.observe(steps);
}

// Dialog: buka dan tutup dengan pegas, tutup lewat tombol, Esc, ketukan di luar, atau tarikan ke bawah.
function setUpDialog(dialog, close) {
  const panel = dialog.querySelector('.panel');
  let from = null, moved = 0;

  dialog.querySelector('.done').addEventListener('click', close);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('click', event => { if (event.target === dialog) close(); });

  panel.addEventListener('dragstart', event => event.preventDefault());
  panel.addEventListener('pointerdown', event => {
    if (event.target.closest('.paper')) return; // isi CV digeser untuk dibaca, bukan untuk ditutup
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
    if (moved > 90) close();
    else panel.style.removeProperty('--drag');
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  // Tarikan yang berakhir di atas tautan bukan ketukan.
  panel.addEventListener('click', event => { if (moved >= 6) event.preventDefault(); }, true);
}

function show(dialog) {
  dialog.querySelector('.panel').style.removeProperty('--drag');
  dialog.showModal();
  dialog.getBoundingClientRect(); // memastikan posisi awal tergambar sebelum bergerak
  dialog.classList.add('open');
}

async function hide(dialog) {
  if (!dialog.classList.contains('open')) return;
  dialog.classList.remove('open');
  await new Promise(done => setTimeout(done, calm ? 0 : 340));
  dialog.close();
}

const sheet = document.querySelector('.contact-sheet');
setUpDialog(sheet, () => hide(sheet));
document.getElementById('hubungi').addEventListener('click', event => {
  event.preventDefault();
  show(sheet);
});

// CV terbuka di halaman; ketuk kertasnya untuk memperbesar bagian itu.
const reader = document.querySelector('.reader');
const paper = reader.querySelector('.paper');
setUpDialog(reader, () => hide(reader));
document.querySelectorAll('[data-cv]').forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  paper.classList.remove('big');
  show(reader);
}));
paper.addEventListener('click', event => {
  const page = paper.querySelector('img').getBoundingClientRect();
  const x = (event.clientX - page.left) / page.width, y = (event.clientY - page.top) / page.height;
  paper.classList.toggle('big');
  const zoomed = paper.querySelector('img').getBoundingClientRect(), view = paper.getBoundingClientRect();
  paper.scrollTo({ left: x * zoomed.width - view.width / 2, top: y * zoomed.height - view.height / 2, behavior: 'instant' });
});

// Foto: membesar dari tempatnya dan kembali ke sana.
const viewer = document.querySelector('.viewer');
const photo = viewer.querySelector('img');
let source;

function fromSource() {
  const small = source.getBoundingClientRect(), big = photo.getBoundingClientRect();
  const x = small.left + small.width / 2 - big.left - big.width / 2;
  const y = small.top + small.height / 2 - big.top - big.height / 2;
  return `translate(${x}px, ${y}px) scale(${small.width / big.width})`;
}

document.querySelectorAll('.zoom').forEach(button => button.addEventListener('click', async () => {
  const image = button.querySelector('img');
  source = button;
  photo.src = image.currentSrc || image.src;
  photo.alt = image.alt;
  await photo.decode();
  show(viewer);
  button.classList.add('away');
  if (!calm) photo.animate([{ transform: fromSource() }, { transform: 'none' }], { duration: 800, easing: spring });
}));

setUpDialog(viewer, async () => {
  if (!viewer.classList.contains('open')) return;
  if (!calm) {
    const dragged = getComputedStyle(photo).transform;
    photo.getAnimations().forEach(animation => animation.cancel());
    photo.style.setProperty('--drag', '0px');
    photo.style.transition = 'none';
    const target = fromSource();
    photo.animate([{ transform: dragged }, { transform: target }], { duration: 340, easing: 'cubic-bezier(.3,0,.1,1)', fill: 'forwards' });
  }
  await hide(viewer);
  source.classList.remove('away');
  source.focus({ preventScroll: true });
  photo.getAnimations().forEach(animation => animation.cancel());
  photo.style.transition = '';
});
