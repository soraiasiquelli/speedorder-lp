/* ==================================================================
   SPEEDORDER: peças das demonstrações (simulação, nada é enviado)
   1. Peças reaproveitáveis (window.soDemo)   2. Escolhedor de plano
   A demonstração de cada página fica em /demos/<pagina>.js.
   Sem JavaScript a página continua completa, com o exemplo do HTML.
   Eventos (demo_step) passam por window.soTrack, que respeita o consentimento.
================================================================== */
(function () {
  'use strict';

  /* 1. PEÇAS ======================================================== */
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function track(demo, step) {
    if (typeof window.soTrack === 'function') window.soTrack('demo_step', { demo: demo, step: step });
  }
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]);
    return parent;
  }
  /* Dinheiro sempre em centavos, para a conta fechar. */
  function brl(c) {
    var s = String(c % 100);
    return 'R$ ' + String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+$)/g, '.') + ',' + (s.length < 2 ? '0' + s : s);
  }
  /* Divide em partes iguais; os centavos que sobram vão para as primeiras pessoas. */
  function splitCents(total, n) {
    var base = Math.floor(total / n), rest = total - base * n, parts = [];
    for (var i = 0; i < n; i++) parts.push(base + (i < rest ? 1 : 0));
    return parts;
  }
  function button(cls, text, key, onClick) {
    var b = el('button', cls, text);
    b.type = 'button';
    if (key) b.setAttribute('data-k', key);
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }
  /* Botão liga/desliga. */
  function toggle(text, pressed, key, onClick) {
    var b = button('demo-opt', text, key, onClick);
    b.setAttribute('aria-pressed', String(pressed));
    return b;
  }
  /* Opção de cardápio: nome à esquerda, preço à direita. */
  function choice(name, price, pressed, key, onClick) {
    var b = toggle('', pressed, key, onClick);
    return add(b, el('span', null, (pressed ? '✓ ' : '+ ') + name), el('span', null, price));
  }
  function group(label, cls) {
    var g = el('div', cls);
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', label);
    return g;
  }
  function row(left, right, cls) {
    return add(el('li', cls), el('span', null, left), el('span', null, right));
  }
  function liveRegion(parent) {
    var p = el('p', 'sr-only');
    p.setAttribute('aria-live', 'polite');
    parent.appendChild(p);
    return function (text) { p.textContent = text; };
  }
  function focusKey(root, key) {
    var n = root.querySelector('[data-k="' + key + '"]');
    if (n) n.focus({ preventScroll: true });
  }
  /* Só rola quando o começo do bloco saiu da tela (abaixo do menu fixo). */
  function keepInView(node) {
    var top = node.getBoundingClientRect().top;
    if (top < 68 || top > window.innerHeight * 0.6) {
      node.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  }
  /* Tela do sistema com cabeçalho e corpo. */
  function screen(title) {
    var node = el('div', 'screen demo-screen');
    var body = el('div', 'demo-body');
    add(node, add(el('div', 'screen__head', title), el('span', null, 'Simulação')), body);
    return { node: node, body: body };
  }
  /* Fim de toda demonstração: agendar ou recomeçar. */
  function finish(demo, onRestart) {
    var go = el('a', 'btn btn--primary', 'Agendar demonstração');
    go.href = '#comecar';
    go.addEventListener('click', function () { track(demo, 'agendar'); });
    var again = button('btn btn--outline', 'Recomeçar', 'again', function () { track(demo, 'recomecar'); onRestart(); });
    return add(el('div', 'demo-finish'), go, again);
  }
  /* Troca o exemplo parado do HTML pela demonstração. */
  function mount() {
    var root = document.getElementById('demo');
    if (!root) return null;
    root.textContent = '';
    root.appendChild(el('p', 'demo-note', 'Simulação com valores ilustrativos.'));
    var box = el('div', 'demo-box');
    root.appendChild(box);
    return { box: box, say: liveRegion(root) };
  }

  window.soDemo = {
    track: track, el: el, add: add, brl: brl, splitCents: splitCents, button: button, toggle: toggle,
    choice: choice, group: group, row: row, liveRegion: liveRegion, focusKey: focusKey,
    keepInView: keepInView, screen: screen, finish: finish, mount: mount
  };

  /* 2. ESCOLHEDOR DE PLANO ========================================== */
  var PLANS = [
    { name: 'Start', price: 89 },
    { name: 'Speed', price: 129 },
    { name: 'Turbo', price: 180 },
    { name: 'Full Speed', price: 250 }
  ];
  /* Como a mensagem do WhatsApp se apresenta em cada página. */
  var HOUSES = {
    home: ['', ' para o meu restaurante'],
    pizzaria: ['Tenho uma pizzaria. ', ''],
    restaurante: ['Tenho um restaurante. ', ''],
    bar: ['Tenho um bar. ', ''],
    cafeteria: ['Tenho uma cafeteria. ', ''],
    'fast-food': ['Tenho um fast food. ', ''],
    'food-truck': ['Tenho um food truck. ', ''],
    lanchonete: ['Tenho uma lanchonete. ', '']
  };

  /* answers: [garçom/entrega/divisão de conta, mais de um usuário, IA no WhatsApp, iFood ou nota] */
  function pickPlan(a) {
    if (a[3]) return { i: 3, why: 'iFood e nota fiscal (NFC-e) só entram no Full Speed; a nota exige certificado digital e cadastro fiscal.' };
    if (a[2]) return { i: 2, why: 'A IA atendendo o WhatsApp começa no plano Turbo.' };
    if (a[0] && a[1]) return { i: 1, why: 'Garçom, entrega, divisão de conta e equipe com várias pessoas começam no plano Speed.' };
    if (a[0]) return { i: 1, why: 'App do garçom, entrega e divisão de conta começam no plano Speed.' };
    if (a[1]) return { i: 1, why: 'Para mais de uma pessoa usar o sistema, a equipe ilimitada começa no Speed.' };
    return { i: 0, why: 'Pedido pelo QR Code da mesa e no balcão, tela da cozinha e caixa, para 1 usuário.' };
  }

  function planChooser(root) {
    var cards = document.querySelectorAll('#planos .plan');
    var links = document.querySelectorAll('#comecar a[href*="wa.me"]');
    var house = HOUSES[document.body.getAttribute('data-segment')] || HOUSES.home;
    var questions = ['Tem garçom, faz entrega ou divide a conta?', 'Mais de uma pessoa usa o sistema?', 'Quer a IA atendendo o WhatsApp?', 'Recebe pedidos do iFood ou precisa emitir nota fiscal?'];
    var answers = [null, null, null, null];
    if (cards.length !== PLANS.length) return;

    add(root, el('h3', null, 'Qual plano serve para você?'), el('p', 'demo-hint', 'Responda sim ou não.'));
    var list = el('ol', 'chooser__list');
    var result = el('div', 'chooser__result');
    questions.forEach(function (q, i) {
      var opts = group(q, 'demo-opts demo-opts--2');
      [true, false].forEach(function (v) {
        var b = toggle(v ? 'Sim' : 'Não', false, 'q' + i + (v ? 's' : 'n'), function () {
          answers[i] = v;
          opts.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
          show();
        });
        opts.appendChild(b);
      });
      add(list, add(el('li'), el('p', null, q), opts));
    });
    add(root, list, result);
    var say = liveRegion(root);
    root.hidden = false;

    function show() {
      var left = answers.filter(function (a) { return a === null; }).length;
      result.textContent = '';
      if (left) {
        result.appendChild(el('p', 'demo-empty', (left === 1 ? 'Falta 1 pergunta.' : 'Faltam ' + left + ' perguntas.')));
        return;
      }
      var pick = pickPlan(answers), plan = PLANS[pick.i];
      var title = 'Plano ' + plan.name + ': R$ ' + plan.price + ' por mês';
      var wa = 'https://wa.me/5511944007513?text=' + encodeURIComponent('Olá! ' + house[0] + 'Quero conhecer o plano ' + plan.name + ' do SpeedOrder' + house[1] + '.');
      var go = el('a', 'btn btn--primary', 'Agendar demonstração');
      go.href = '#comecar';
      go.addEventListener('click', function () { track('plano', 'agendar_' + plan.name); });
      var zap = el('a', 'btn btn--outline', 'Perguntar no WhatsApp');
      zap.href = wa;
      zap.target = '_blank';
      zap.rel = 'noopener noreferrer';
      zap.addEventListener('click', function () { track('plano', 'whatsapp_' + plan.name); });
      add(result, el('p', 'chooser__plan', title), el('p', null, pick.why), add(el('div', 'chooser__actions'), go, zap));
      cards.forEach(function (c, i) { c.classList.toggle('plan--pick', i === pick.i); });
      links.forEach(function (a) { a.href = wa; });
      say(title + '. ' + pick.why);
      track('plano', 'resultado_' + plan.name);
    }
    show();
  }

  var chooser = document.getElementById('escolher-plano');
  if (chooser) planChooser(chooser);
})();
