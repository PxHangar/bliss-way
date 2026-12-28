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

  const search = document.querySelector('.portal-search input[type=search]');
  if (search) {
    document.querySelector('.portal-search kbd').hidden = false;
    document.addEventListener('keydown', event => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      if (event.target.closest('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]')) return;
      event.preventDefault();
      search.focus();
      search.select();
    });
  }

  const controls = portal.querySelector('.voice-controls');
  if (controls) {
    const voices = portal.querySelectorAll('.voice');
    let index = 0;
    controls.hidden = false;
    const changeVoice = direction => {
      voices[index].hidden = true;
      index = (index + direction + voices.length) % voices.length;
      voices[index].hidden = false;
      controls.querySelector('.voice-index').textContent = (index + 1) + ' / ' + voices.length;
    };
    controls.querySelector('.next-voice').addEventListener('click', () => changeVoice(1));
    controls.querySelector('.prev-voice').addEventListener('click', () => changeVoice(-1));
  }

  const compose = document.querySelector('.compose');
  if (compose) {
    const editor = compose.querySelector('.compose-tools');
    const toggle = editor.querySelector('button');
    const preview = compose.querySelector('.compose-preview');
    const body = compose.elements.namedItem('body');
    const title = compose.elements.namedItem('title');
    const category = compose.elements.namedItem('category');
    editor.hidden = false;
    const count = () => {
      editor.querySelector('.length').textContent = body.value.length + ' / ' + body.maxLength;
    };
    count();
    body.addEventListener('input', count);
    const setPreview = show => {
      if (show) {
        if (!compose.reportValidity()) return;
        preview.querySelector('small').textContent = category.value;
        preview.querySelector('h3').textContent = title.value;
        preview.querySelector('p').textContent = body.value;
      }
      compose.querySelectorAll('label').forEach(label => label.hidden = show);
      preview.hidden = !show;
      toggle.textContent = show ? 'Torna alla modifica' : 'Anteprima';
      toggle.setAttribute('aria-pressed', String(show));
      if (!show) body.focus();
    };
    toggle.addEventListener('click', () => setPreview(preview.hidden));
    compose.closest('dialog')?.addEventListener('close', () => {
      if (!preview.hidden) setPreview(false);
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

  function focusReply(root) {
    const reply = root.querySelector('#rispondi textarea');
    if (!reply) return;
    root.querySelectorAll('a[href="#rispondi"]').forEach(link => {
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        reply.form.scrollIntoView({block: 'center'});
        reply.focus({preventScroll: true});
      });
    });
  }
  focusReply(portal);

  // The canonical topic link works independently of the optional reading panel.
  const reader = portal.querySelector('.reader');
  if (!reader || !reader.showModal || !window.fetch) return;
  const content = reader.querySelector('.reader-content');
  const status = reader.querySelector('.reader-state');
  const back = reader.querySelector('.close-reader');
  const full = reader.querySelector('.open-page');
  // A dismissed reply stays in memory only for this feed page.
  const drafts = new Map();
  let pending;
  let previousLink;
  let activeTopic;

  async function loadThread(link, signal) {
    const response = await fetch(link.href, {signal, cache: 'no-store', mode: 'same-origin'});
    if (!response.ok) throw new Error();
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    return page.querySelector('.thread');
  }

  function dismiss() {
    pending?.abort();
    const body = content.querySelector('#rispondi textarea');
    if (body && activeTopic) drafts.set(activeTopic, body.value);
    content.replaceChildren();
    reader.close();
  }
  function closePanel() {
    dismiss();
    if (history.state?.blissReader) history.back();
  }
  back.addEventListener('click', closePanel);
  reader.addEventListener('cancel', event => {
    event.preventDefault();
    closePanel();
  });
  reader.addEventListener('click', event => {
    if (event.target === reader && event.clientX < reader.getBoundingClientRect().left) closePanel();
  });
  window.addEventListener('popstate', event => {
    if (reader.open) return dismiss();
    if (event.state?.blissReader && previousLink?.isConnected) openThread(previousLink, false);
  });

  async function openThread(link, push = true) {
    pending?.abort();
    const request = new AbortController();
    pending = request;
    status.textContent = 'Apertura della discussione…';
    status.hidden = false;
    full.href = link.href;
    reader.showModal();
    previousLink = link;
    // A reload can retain the panel’s history entry even when the dialog is closed.
    if (push && !history.state?.blissReader) {
      try { history.pushState({blissReader: true}, ''); } catch {}
    }
    try {
      const thread = await loadThread(link, request.signal);
      if (request.signal.aborted) return;
      if (!thread) {
        status.textContent = 'Questa discussione non è più disponibile.';
        return;
      }
      // Posting must still target the topic even while the address bar shows the feed.
      thread.querySelectorAll('form').forEach(form => form.setAttribute('action', link.href.split('#')[0]));
      const url = new URL(link.href);
      activeTopic = url.searchParams.get('id');
      const body = thread.querySelector('#rispondi textarea');
      if (body && drafts.has(activeTopic)) body.value = drafts.get(activeTopic);
      status.hidden = true;
      content.replaceChildren(thread);
      focusReply(content);
      content.scrollTop = 0;
      const anchor = url.hash.substring(1);
      const target = anchor && document.getElementById(anchor);
      if (target && content.contains(target)) {
        target.classList.add('reading-target');
        target.scrollIntoView({block: 'start'});
      }
      if (body && anchor === 'risposte' && link.classList.contains('no-replies')) body.focus();
    } catch {
      if (!request.signal.aborted) status.textContent = 'Caricamento non riuscito. Prova ad aprire la pagina intera.';
    }
  }

  portal.querySelectorAll('a[data-read]').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openThread(link);
    });
  });
})();
