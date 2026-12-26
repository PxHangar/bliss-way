'use strict';
(() => {
  const clock = document.getElementById('clock');
  const start = document.getElementById('start');
  const reset = document.getElementById('reset');
  if (!clock || !start || !reset) return;

  const duration = 20 * 60 * 1000;
  let remaining = duration;
  let deadline = null;
  let interval = null;
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = 'Sessione pronta.';
  reset.after(status);
  start.type = reset.type = 'button';

  function render() {
    const seconds = Math.ceil(remaining / 1000);
    clock.textContent = String(Math.floor(seconds / 60)).padStart(2, '0')
      + ':' + String(seconds % 60).padStart(2, '0');
    start.textContent = deadline !== null ? 'Pausa' : remaining === 0 ? 'Ricomincia' : remaining === duration ? 'Avvia' : 'Riprendi';
  }

  function stop() {
    if (interval !== null) clearInterval(interval);
    interval = null;
    deadline = null;
  }

  function tick() {
    if (deadline === null) return;
    remaining = Math.max(0, deadline - performance.now());
    if (remaining === 0) {
      stop();
      status.textContent = 'Sessione conclusa.';
    }
    render();
  }

  start.addEventListener('click', () => {
    if (deadline !== null) {
      tick();
      if (remaining === 0) return;
      stop();
      status.textContent = 'Sessione in pausa.';
    } else {
      if (remaining === 0) remaining = duration;
      deadline = performance.now() + remaining;
      interval = setInterval(tick, 200);
      status.textContent = 'Sessione in corso.';
    }
    render();
  });

  reset.addEventListener('click', () => {
    stop();
    remaining = duration;
    status.textContent = 'Sessione pronta.';
    render();
  });

  document.addEventListener('visibilitychange', tick);
  render();
})();
