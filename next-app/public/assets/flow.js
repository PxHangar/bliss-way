'use strict';

(() => {
  const canvas = document.querySelector('#flow');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const {sin, cos} = Math;
  const width = 650, height = 500;
  let visible = true, frame = 0, last = 0, time = 0;
  let targetX = 0, targetY = 0, x = 0, y = 0;

  function gradient(brush, ...stops) {
    for (const [position, color] of stops) brush.addColorStop(position, color);
    return brush;
  }

  function drawOrb(cx, cy, r) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = gradient(
      ctx.createRadialGradient(cx - .32*r, cy - .58*r, 1, cx - .18*r, cy - .22*r, 1.31*r),
      [0, '#f5feff'], [.18, '#d3eaff'], [.33, '#a4d8ff'], [.52, '#6785ff'],
      [.72, '#3934fa'], [.85, '#2a0fc0'], [.94, '#707cff'], [1, '#badbff']
    );
    ctx.fill();
    ctx.fillStyle = gradient(
      ctx.createLinearGradient(cx-r, cy-r, cx+r, cy+r),
      [0, '#306aff'], [.11, '#806aff25'], [.47, '#7777ff00'], [.84, '#ced4ff00'], [1, '#ffffff']
    );
    ctx.fill();
  }

  // Draw successive cross sections of the W from back to front.
  function drawWave(t, lift) {
    ctx.save();
    ctx.translate(350, 266 + lift * 8);
    ctx.scale(.96, .88);
    ctx.rotate(-.135 + .05 * cos(t * .55) + x * .04);
    const sheen = 13 * sin(t * .46) + 18 * x;
    const body = gradient(
      ctx.createLinearGradient(-230 + sheen, -82, 244 + sheen, 36),
      [0, '#4970ff'], [.12, '#2506cf'], [.20, '#0e047a'], [.34, '#3032f4'],
      [.45, '#858dff'], [.48, '#d0d2ff'], [.505, '#8fe6ff'], [.57, '#3f59ff'],
      [.69, '#2e13c6'], [.82, '#1b14a4'], [1, '#5ed8ff']
    );
    const edge = gradient(
      ctx.createLinearGradient(-231, -80, 225, 50),
      [0, '#aff7ff'], [.13, '#bcd6ff'], [.25, '#6463ff'], [.42, '#e1ddff'],
      [.53, '#ffffff'], [.67, '#8cb8ff'], [.8, '#8282ff'], [1, '#e2ffff']
    );
    const lean = 46 + 14 * cos(t * .36) - x * 14;
    const layers = 54;
    ctx.fillStyle = body;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.35;
    for (let i = 0; i <= layers; ++i) {
      const u = i / layers, depth = 2*u - 1;
      const wave = sin(t*.61 + u*2.7 + .3);
      const span = 219 + depth*23 + 15*wave;
      const left = 85 + 49*wave;
      const right = 60 + 31*cos(t*.76 + u*2.5);
      const valley = 57 + 15*wave;
      const center = -27 + 14*cos(t*.72 + 3*u);
      ctx.save();
      ctx.translate(-depth * lean, (68 + y*6) * depth);
      ctx.beginPath();
      ctx.moveTo(-span, -left-37);
      ctx.bezierCurveTo(-span+72, -left-44, -165, valley-20, -117, valley-20);
      ctx.bezierCurveTo(-76, valley-20, -66, center, 0, center);
      ctx.bezierCurveTo(68, center, 80, valley-25, 119, valley-25);
      ctx.bezierCurveTo(162, valley-25, span-75, -right-30, span, -right-56);
      ctx.bezierCurveTo(span-12, -right+48, 190, valley+28, 116, valley+28);
      ctx.bezierCurveTo(49, valley+28, 44, center+49, 0, center+49);
      ctx.bezierCurveTo(-38, center+49, -44, valley+31, -116, valley+31);
      ctx.bezierCurveTo(-200, valley+31, -span+5, -left+44, -span, -left-37);
      ctx.closePath();
      ctx.globalAlpha = .31 + .15*wave;
      ctx.fill();
      ctx.globalAlpha = .92;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    const lift = sin(time*.95);
    ctx.save();
    ctx.translate(331, 466);
    ctx.scale(1, .075);
    ctx.fillStyle = gradient(ctx.createRadialGradient(0, 0, 0, 0, 0, 230 + lift * 9),
      [0, '#2f21a538'], [.56, '#6653e41d'], [1, '#7073fb00']);
    ctx.fillRect(-240, -240, 480, 480);
    ctx.restore();
    drawWave(time, lift);
    drawOrb(339 + x*19 + cos(time*.55)*10, 85 + 12*sin(time*.72) + 7*y, 59 + 3*lift);
  }

  function fit() {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.min(1300, Math.round(canvas.clientWidth * ratio));
    if (w === 0) return;
    canvas.width = w;
    canvas.height = Math.round(w * height / width);
    ctx.setTransform(w / width, 0, 0, canvas.height / height, 0, 0);
    draw();
    canvas.parentElement.classList.add('drawn');
  }

  function animate(now) {
    const delta = now - last;
    if (delta >= 1000 / 30 - 1) {
      time += Math.min(delta, 100) * .001;
      last = now;
      x += (targetX - x) * .08;
      y += (targetY - y) * .08;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden || reduced.matches) return;
    last = performance.now();
    frame = requestAnimationFrame(animate);
  }

  canvas.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || reduced.matches) return;
    const box = canvas.getBoundingClientRect();
    targetX = 2 * (event.clientX - box.left) / box.width - 1;
    targetY = 2 * (event.clientY - box.top) / box.height - 1;
  });
  canvas.addEventListener('pointerleave', () => { targetX = targetY = 0; });
  const resize = new ResizeObserver(fit);
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncMotion();
  });
  fit();
  resize.observe(canvas);
  viewport.observe(canvas);
  document.addEventListener('visibilitychange', syncMotion);
  reduced.addEventListener('change', syncMotion);
  syncMotion();
})();
