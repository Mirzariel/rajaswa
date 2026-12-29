// Album: tiap pengalaman punya lagu pengiring sendiri.
const tracks = $$('.track');
function songChanged() {
  tracks.forEach((track, i) => track.classList.toggle('current', i === song));
  funk.aim(song);
}
document.addEventListener('lagu', songChanged);
songChanged();

// Membuka satu pengalaman: logo kecil di baris berubah menjadi logo besar di uraiannya, dan baris lain bergeser.
const openTrack = (track, then) => smoothly(() => {
  tracks.forEach(other => { other.open = other === track; });
  then?.();
});
document.querySelector('.tracks').addEventListener('click', event => {
  const track = event.target.closest('summary')?.parentElement;
  if (!track) return;
  event.preventDefault();
  const opening = !track.open;
  openTrack(opening ? track : null);
  // Kalau musik sedang menyala, lagunya ikut berganti.
  if (opening && !audio.paused && Number(track.dataset.i) !== song) jazz.load(Number(track.dataset.i), true);
});
// Logo di menu membuka uraian yang sama.
document.addEventListener('click', event => {
  const button = event.target.closest('[data-open]');
  if (!button) return;
  const track = tracks[Number(button.dataset.open)];
  openTrack(track, () => track.scrollIntoView({ block: 'start', behavior: 'instant' }));
  track.querySelector('summary').focus({ preventScroll: true });
});

// Menyaring menurut posisi yang dicari.
const list = document.querySelector('.tracks');
const names = { finance: 'finance', accounting: 'accounting', tax: 'pajak' };
setUpSegment(document.querySelector('.seg'), role => smoothly(() => {
  const fits = track => !role || track.dataset.for.split(' ').includes(role);
  const matching = tracks.filter(fits);
  [...matching, ...tracks.filter(track => !fits(track))].forEach(track => list.append(track));
  tracks.forEach(track => { track.classList.toggle('off', !fits(track)); track.open = track === matching[0]; });
  document.querySelector('.count').textContent = role ? `${matching.length} dari ${tracks.length} pengalaman cocok untuk ${names[role]}` : '';
}));

// Menu: satu kapsul meluncur ke bagian yang sedang dibaca.
const links = $$('.side nav a');
const pill = document.querySelector('.pill');
let reading;
function movePill() {
  const box = reading.parentElement;
  pill.style.cssText = `--x:${box.offsetLeft}px;--y:${box.offsetTop}px;--w:${box.offsetWidth}px;--h:${box.offsetHeight}px`;
}
function markReading() {
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
  const passed = links.filter(link => document.querySelector(link.hash).getBoundingClientRect().top < innerHeight * 0.45);
  const current = atEnd ? links.at(-1) : passed.at(-1) || links[0];
  if (current === reading) return;
  reading?.removeAttribute('aria-current');
  reading = current;
  reading.setAttribute('aria-current', 'true');
  movePill();
  const row = reading.closest('ul');
  if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: reading.parentElement.offsetLeft - 60, behavior: calm ? 'instant' : 'smooth' });
}
addEventListener('scroll', markReading, { passive: true });
addEventListener('resize', movePill);
markReading();
document.fonts.ready.then(movePill);

// Kartu di bawah layar tumbuh ke bentuk akhirnya, sekali saja.
if (!calm) {
  const arriving = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting) return;
    target.classList.remove('coming');
    arriving.unobserve(target);
  }), { threshold: 0.12 });
  $$('.stages li, .apps li, .notes > div, blockquote, .contact').forEach(card => {
    if (card.getBoundingClientRect().top < innerHeight) return;
    card.style.setProperty('--turn', `${[...card.parentElement.children].indexOf(card) % 7 * 0.05}s`);
    card.classList.add('coming');
    arriving.observe(card);
  });
}
addEventListener('beforeprint', () => tracks.forEach(track => { track.removeAttribute('name'); track.open = true; }));
