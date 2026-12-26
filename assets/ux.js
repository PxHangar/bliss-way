'use strict';
(() => {
  const nav = document.getElementById('primary-nav');
  const toggle = document.querySelector('.menu-toggle');
  const more = nav.querySelector('.more-nav');
  const compact = matchMedia('(max-width:1140px)');
  function setOpen(open) {
    more.open = false;
    nav.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Chiudi' : 'Menu';
  }
  function sync() {
    toggle.hidden = !compact.matches;
    setOpen(!compact.matches);
  }
  sync();
  compact.addEventListener('change', sync);
  toggle.addEventListener('click', () => setOpen(nav.hidden));
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (more.open) {
      more.open = false;
      more.querySelector('summary').focus();
    } else if (compact.matches && !nav.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });
  for (const event of ['click', 'focusin']) {
    document.addEventListener(event, ({target}) => {
      if (!more.contains(target)) more.open = false;
      if (compact.matches && !nav.hidden && !target.closest('.site-header')) setOpen(false);
    });
  }

  document.querySelectorAll('input[type=password]').forEach(input => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'password-toggle';
    button.textContent = 'Mostra password';
    input.closest('label').after(button);
    button.addEventListener('click', () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.textContent = show ? 'Nascondi password' : 'Mostra password';
    });
  });
})();

// The form remains a normal in-page destination without dialog support.
(() => {
  const compose = document.querySelector('#nuova');
  const opener = document.querySelector('a[href="#nuova"]');
  if (!compose || !opener || typeof HTMLDialogElement === 'undefined') return;
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-labelledby', 'compose-title');
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'outline';
  cancel.textContent = 'Chiudi';
  cancel.addEventListener('click', () => dialog.close());
  compose.append(cancel);
  compose.before(dialog);
  dialog.append(compose);
  const open = () => {
    dialog.showModal();
    compose.elements.namedItem('title').focus();
  };
  opener.setAttribute('aria-haspopup', 'dialog');
  opener.addEventListener('click', event => {
    event.preventDefault();
    open();
  });
  const error = document.querySelector('main > .error');
  if (error) compose.querySelector('h2').after(error);
  if (location.hash === '#nuova' || error) open();
})();
