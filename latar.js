// Latar: lipatan warna yang halus seperti kain. Warnanya bergeser pelan mengikuti lagu, tetapi tetap satu keluarga.
const palettes = [
  ['#0f153f', '#2a3480', '#6b5299', '#c98d92'], // Midea: malam biru ke senja mawar
  ['#181440', '#40307c', '#85568f', '#d39a80'], // MAP: ungu ke jingga lembut
  ['#0c1c40', '#23477c', '#5a62a0', '#b98fa6'], // KMNC: biru ke lembayung
  ['#14143f', '#363488', '#7a5a9e', '#d1a183'], // ATR/BPN: nila ke cahaya lampu
].map(colors => colors.flatMap(hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)));

const funk = (() => {
  const canvas = document.querySelector('.funk canvas');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return { paint() {}, aim() {} }; // tanpa WebGL, gradien di CSS yang terlihat
  const compile = (type, code) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `
    precision highp float;
    uniform vec2 size; uniform float time, zoom; uniform vec3 c[4];
    void main() {
      vec2 p = (gl_FragCoord.xy * 2. - size) / min(size.x, size.y) * zoom;
      for (float i = 1.; i < 4.; i++) {
        p.x += .58 / i * sin(i * 1.45 * p.y + time * .33 + i * 1.7);
        p.y += .58 / i * cos(i * 1.25 * p.x + time * .27 + i * .9);
      }
      float v = (sin(p.x * 1.1 + p.y * .85) * .5 + .5) * 2.998;
      float f = smoothstep(.12, .95, fract(v));
      vec3 color = v < 1. ? mix(c[0], c[1], f) : v < 2. ? mix(c[1], c[2], f) : mix(c[2], c[3], f);
      color *= .9 + .1 * smoothstep(0., .5, fract(v)); // lipatan tipis, tanpa garis tegas
      color += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .01;
      gl_FragColor = vec4(color, 1.);
    }`));
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);
  const at = name => gl.getUniformLocation(program, name);
  const [size, time, zoom, c] = ['size', 'time', 'zoom', 'c'].map(at);

  let clock = 40, last = 0, colors = [...palettes[0]], target = palettes[0];
  const copies = [...document.querySelectorAll('.copy')];

  function render(width, height, moment, scale, tint) {
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    gl.viewport(0, 0, width, height);
    gl.uniform2f(size, width, height);
    gl.uniform1f(time, moment);
    gl.uniform1f(zoom, scale);
    gl.uniform3fv(c, tint);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function draw() {
    const scale = 0.25; // lipatannya halus, jadi gambar kecil yang dibesarkan sudah cukup
    render(Math.round(innerWidth * scale), Math.round(innerHeight * scale), clock, 0.85, colors);
    copies.forEach(copyWaves);
  }
  // Bagian yang memuat tulisan memakai gelombang sendiri yang digelapkan dengan mengalikan warna, jadi tetap jenuh dan tidak kusam.
  function copyWaves(copy) {
    const box = copy.parentElement.getBoundingClientRect();
    if (!box.width || box.bottom < 0 || box.top > innerHeight) return;
    const width = Math.round(box.width * 0.25), height = Math.round(box.height * 0.25);
    if (copy.width !== width || copy.height !== height) { copy.width = width; copy.height = height; }
    const pen = copy.getContext('2d');
    const fit = Math.max(width / canvas.width, height / canvas.height);
    pen.globalCompositeOperation = 'source-over';
    pen.drawImage(canvas, (width - canvas.width * fit) / 2, (height - canvas.height * fit) / 2, canvas.width * fit, canvas.height * fit);
    pen.globalCompositeOperation = 'multiply';
    let dim = '#7a83b4';
    if (copy.dataset.dim === 'side') {
      const stacked = innerWidth <= 1180;
      dim = stacked ? pen.createLinearGradient(0, 0, 0, height) : pen.createLinearGradient(0, 0, width, 0);
      dim.addColorStop(stacked ? 0.3 : 0.38, '#fff');
      dim.addColorStop(stacked ? 0.52 : 0.6, '#7a83b4');
    }
    pen.fillStyle = dim;
    pen.fillRect(0, 0, width, height);
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || now - last < 40) return; // sekitar 25 gambar per detik
    const step = Math.min(0.1, (now - last) / 1000);
    last = now;
    const playing = !audio.paused;
    clock += step * (playing ? 0.55 : 0.25);
    colors = colors.map((value, i) => value + (target[i] - value) * 0.035);
    draw();
  }

  // Sampul kecil memakai gelombang yang sama, dicetak sekali.
  document.querySelectorAll('.art').forEach((art, i) => {
    render(300, 300, 7 + i * 5.3, 1.3, palettes[i % 4]);
    art.width = art.height = 300;
    art.getContext('2d').drawImage(canvas, 0, 0);
  });
  if (calm) { addEventListener('resize', draw); addEventListener('scroll', draw, { passive: true }); }
  else requestAnimationFrame(frame);
  draw();
  return {
    paint: draw,
    aim(index) {
      target = palettes[index % 4];
      if (calm) { colors = [...target]; draw(); }
    },
  };
})();
