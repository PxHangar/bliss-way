'use strict';

(() => {
  const canvas = document.querySelector('#flow');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.querySelector('#pause-toggle');
  const reset = document.querySelector('#pause-reset');
  const time = document.querySelector('#pause-time');
  const action = document.querySelector('#pause-action');
  const status = document.querySelector('#pause-status');
  const duration = 60000;
  let left = duration, end = null, frame, lastDraw = 0;

  // Sections of a twisted loop. The same clock drives its expansion and the control.
  function draw(t) {
    const w = canvas.width, h = canvas.height;
    const size = Math.min(w / 3.32, h / 3.08);
    ctx.resetTransform();
    ctx.clearRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    ctx.scale(size * 1.29, size);
    ctx.rotate(-.43);
    ctx.lineWidth = .0058;
    ctx.strokeStyle = '#303bf4';
    const turn = Math.PI * 2;
    const count = 132;
    for (let i = 0; i < count; ++i) {
      const u = turn * i / count;
      const twist = 1.5 * u + .62 + t * .24;
      const wave = Math.sin(2 * u + t * .33);
      const x = .87 * Math.cos(u);
      const y = .64 * Math.sin(u) + .16 * wave;
      const r = .61 + .075 * Math.cos(3 * u + t * .6);
      ctx.beginPath();
      ctx.ellipse(x, y, r, .23 + .035 * wave, twist, 0, turn);
      ctx.stroke();
    }
  }

  function fit() {
    const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * pixelRatio);
    canvas.height = Math.round(canvas.clientHeight * pixelRatio);
    draw(motion.matches ? 0 : (duration - left) / 1000);
  }

  function display() {
    const seconds = Math.ceil(left / 1000);
    time.textContent = seconds === 60 ? '01:00' : '00:' + String(seconds).padStart(2, '0');
    toggle.classList.toggle('playing', end !== null);
    action.textContent = end !== null ? 'Sospendi' : left === duration ? 'Un minuto per te' : left ? 'Riprendi' : 'Ripeti la pausa';
    reset.hidden = left === duration && end === null;
  }

  function tick() {
    const now = performance.now();
    const previous = Math.ceil(left / 1000);
    left = Math.max(0, end - now);
    if (!motion.matches && now - lastDraw > 33) {
      draw((duration - left) / 1000);
      lastDraw = now;
    }
    if (left === 0) {
      end = null;
      status.textContent = 'Pausa conclusa.';
    } else {
      frame = requestAnimationFrame(tick);
    }
    if (previous !== Math.ceil(left / 1000)) display();
  }
  toggle.addEventListener('click', () => {
    if (end === null) {
      if (!left) left = duration;
      end = performance.now() + left;
      status.textContent = 'Pausa avviata.';
      tick();
    } else {
      cancelAnimationFrame(frame);
      end = null;
      status.textContent = 'Pausa sospesa.';
    }
    display();
  });
  reset.addEventListener('click', () => {
    cancelAnimationFrame(frame);
    end = null;
    left = duration;
    draw(0);
    display();
    toggle.focus();
    status.textContent = 'Timer azzerato.';
  });
  new ResizeObserver(fit).observe(canvas);
  motion.addEventListener('change', fit);
  document.querySelector('.pause-controls').hidden = false;
})();
