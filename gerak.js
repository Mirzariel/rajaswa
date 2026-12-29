// Animasi detail. Tanpa skrip ini halaman tetap lengkap; semua gerak berjalan sekali atau mengikuti kursor.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Menu: garis tipis setelah digulir, dan penanda bagian yang sedang dibaca.
const header = document.querySelector('.bar');
const markHeader = () => header.classList.toggle('scrolled', scrollY > 8);
addEventListener('scroll', markHeader, { passive: true });
markHeader();

const reading = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    const link = header.querySelector(`nav a[href="#${target.id}"]`);
    if (isIntersecting) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}, { rootMargin: '-45% 0px -54% 0px' });
document.querySelectorAll('#pengalaman, #keahlian, #kontak').forEach(section => reading.observe(section));

// Cahaya lembut di kotak gelap mengikuti kursor.
document.querySelectorAll('.lit, .contact').forEach(tile => {
  tile.addEventListener('pointermove', event => {
    const box = tile.getBoundingClientRect();
    tile.style.setProperty('--x', `${event.clientX - box.left}px`);
    tile.style.setProperty('--y', `${event.clientY - box.top}px`);
  });
});

// Garis alur kerja terisi sekali dari Kas sampai Pajak ketika pertama kali terlihat.
if (!calm) {
  const steps = document.querySelector('.steps');
  steps.classList.add('waiting');
  const firstView = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    firstView.disconnect();
    steps.classList.remove('waiting');
  }, { threshold: 0.35 });
  firstView.observe(steps);
}
