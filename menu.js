/* Menu do celular. Uso em qualquer página com .navbar e .navbar__nav:
   <script src="/menu.js" defer></script>
   O botão é criado aqui. Fecha com Esc, ao tocar num link e ao sair do menu. */
(function () {
  'use strict';

  var header = document.querySelector('.navbar');
  var menu = header && header.querySelector('.navbar__nav');
  if (!menu) return;
  if (!menu.id) menu.id = 'menu-principal';

  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'navbar__toggle';
  button.setAttribute('aria-controls', menu.id);
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="navbar__toggle-open" d="M4 7h16M4 12h16M4 17h16"/><path class="navbar__toggle-close" d="M6 6l12 12M18 6 6 18"/></svg>';
  menu.parentNode.insertBefore(button, menu);
  document.body.classList.add('has-menu');

  function setOpen(open) {
    header.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  }
  function isOpen() { return header.classList.contains('is-open'); }
  setOpen(false);

  button.addEventListener('click', function () { setOpen(!isOpen()); });
  menu.addEventListener('click', function (e) {
    if (e.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) {
      setOpen(false);
      button.focus();
    }
  });
  header.addEventListener('focusout', function (e) {
    if (e.relatedTarget && !header.contains(e.relatedTarget)) setOpen(false);
  });
  window.matchMedia('(min-width: 901px)').addEventListener('change', function () { setOpen(false); });
})();
