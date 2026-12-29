// Musik latar sederhana, mati secara bawaan. Nadanya sama dengan situs asli.
const chords = [[220, 330, 523, 494], [175, 262, 440, 523], [262, 392, 659, 587], [196, 294, 494, 392]];
const button = document.getElementById('musik');
let audio, timer, bar = 0;

function playNote(frequency, start, volume) {
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = 'triangle';
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + 1.4);
  osc.connect(gain).connect(audio.destination);
  osc.start(start);
  osc.stop(start + 1.5);
}

function playBar() {
  const chord = chords[bar++ % chords.length];
  chord.forEach((f, i) => playNote(f, audio.currentTime + i * 0.6, 0.08));
  playNote(chord[0] / 2, audio.currentTime, 0.06);
}

button.addEventListener('click', () => {
  if (timer) {
    clearInterval(timer);
    timer = null;
    audio.close();
  } else {
    audio = new AudioContext();
    playBar();
    timer = setInterval(playBar, 2400);
  }
  button.setAttribute('aria-pressed', Boolean(timer));
  button.setAttribute('aria-label', timer ? 'Matikan musik' : 'Putar musik');
});

// Ponsel menghentikan suara saat layar terkunci; lanjutkan ketika halaman dibuka lagi.
document.addEventListener('visibilitychange', () => {
  if (timer && !document.hidden) audio.resume();
});
