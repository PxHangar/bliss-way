'use strict';
(() => {
  const portal = document.querySelector('.portal');
  if (!portal) return;

  // Only remember the layout. No account data or reading history on the device.
  const density = portal.querySelector('.density');
  if (density) {
    const setDensity = compact => {
      portal.classList.toggle('compact-feed', compact);
      density.setAttribute('aria-pressed', String(compact));
      density.title = compact ? 'Vista estesa' : 'Vista compatta';
    };
    density.hidden = false;
    try { setDensity(localStorage.getItem('bliss.compact') === '1'); } catch {}
    density.addEventListener('click', () => {
      const compact = !portal.classList.contains('compact-feed');
      setDensity(compact);
      try { localStorage.setItem('bliss.compact', compact ? '1' : '0'); } catch {}
    });
  }

  const next = portal.querySelector('.next-voice');
  if (next) {
    const voices = portal.querySelectorAll('.voice');
    let index = 0;
    next.hidden = false;
    next.addEventListener('click', () => {
      voices[index].hidden = true;
      index = (index + 1) % voices.length;
      voices[index].hidden = false;
    });
  }

  const areas = portal.querySelector('.areas');
  if (areas) {
    const small = matchMedia('(max-width: 1000px)');
    const syncAreas = () => { areas.open = !small.matches; };
    syncAreas();
    small.addEventListener('change', syncAreas);
  }

  const copy = portal.querySelector('.copy-link');
  if (copy && navigator.clipboard && location.protocol === 'https:') {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      const url = new URL(location.href);
      url.hash = '';
      for (const key of [...url.searchParams.keys()]) {
        if (key !== 'p' && key !== 'id') url.searchParams.delete(key);
      }
      try {
        await navigator.clipboard.writeText(url.href);
        copy.querySelector('span').textContent = 'Link copiato';
      } catch {
        copy.querySelector('span').textContent = 'Copia il link dalla barra degli indirizzi';
      }
    });
  }

  const reply = portal.querySelector('#rispondi textarea');
  if (reply) {
    portal.querySelectorAll('a[href="#rispondi"]').forEach(link => {
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        reply.form.scrollIntoView({block: 'center'});
        reply.focus({preventScroll: true});
      });
    });
  }
})();
