/* ==================================================================
   SPEEDORDER: demonstrações das páginas (simulação, nada é enviado)
   1. Peças reaproveitáveis   2. Dados de cada página
   3. Caminho do pedido       4. Escolhedor de plano
   5. Grupos de recursos
   Sem este arquivo a página continua completa, com o conteúdo do HTML.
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
    if (top < 68 || top > window.innerHeight * 0.7) {
      node.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  }

  /* 2. DADOS DE CADA PÁGINA ========================================= */
  var PLANS = [
    { name: 'Start', price: 89 },
    { name: 'Speed', price: 129 },
    { name: 'Turbo', price: 180 },
    { name: 'Full Speed', price: 250 }
  ];

  var PAGES = {
    home: {
      pedido: {
        origins: [
          { id: 'mesa', label: 'Mesa', name: 'Mesa 6', note: 'Mesas e divisão de conta: a partir do plano Speed.' },
          { id: 'balcao', label: 'Balcão', name: 'Balcão', note: 'O caixa faz parte do plano Speed em diante.' },
          { id: 'whats', label: 'WhatsApp', name: 'WhatsApp, entrega', note: 'IA no WhatsApp: a partir do Turbo. Entregador: a partir do Speed.' }
        ],
        menu: [
          { name: 'Pizza grande', price: 6290 },
          { name: 'X-Salada', price: 2490 },
          { name: 'Porção de fritas', price: 2800 },
          { name: 'Refrigerante 2 L', price: 1400 }
        ],
        fee: 600
      },
      grupos: [
        { tab: 'Salão', title: 'Mesas', note: 'Cardápio digital em todos os planos. Mesas, garçom e divisão de conta a partir do Speed.',
          rows: [['Mesa 2', 'Ocupada'], ['Mesa 4', 'Livre'], ['Mesa 6', 'Pediu a conta']] },
        { tab: 'Cozinha e caixa', title: 'Cozinha', note: 'Tela da cozinha em todos os planos. Caixa a partir do Speed.',
          rows: [['#126 Balcão', 'Pronto'], ['#127 WhatsApp', 'Preparando'], ['#128 Mesa 6', 'Novo']] },
        { tab: 'Delivery', title: 'Pedido pelo WhatsApp', note: 'IA e Pix automático a partir do Turbo. Entregador a partir do Speed. iFood só no Full Speed.',
          rows: [['Pizza grande', 'R$ 62,90'], ['Taxa de entrega', 'R$ 6,00'], ['Total', 'R$ 68,90']] },
        { tab: 'Gestão', title: 'Vendas de hoje', note: 'Valores de exemplo, só para mostrar a tela.',
          rows: [['Salão', 'R$ 820,50'], ['Balcão', 'R$ 310,00'], ['WhatsApp', 'R$ 642,90'], ['Total', 'R$ 1.773,40']] }
      ]
    }
  };

  var page = PAGES[document.body.getAttribute('data-segment')];
  if (!page) return;

  /* 3. CAMINHO DO PEDIDO ============================================ */
  function orderDemo(root, data) {
    var screens = root.querySelectorAll('.screen');
    if (screens.length !== 3) return;
    var names = ['Cliente', 'Cozinha', 'Caixa'];
    var bodies = [], state;

    var bar = el('ol', 'demo-stages');
    bar.setAttribute('aria-label', 'Etapas do pedido');
    names.forEach(function (n, i) { bar.appendChild(el('li', null, (i + 1) + ' ' + n)); });
    root.parentNode.insertBefore(bar, root);
    root.parentNode.insertBefore(el('p', 'demo-note', 'Simulação com valores ilustrativos. Toque e acompanhe o pedido.'), bar);
    var say = liveRegion(root.parentNode);

    screens.forEach(function (s, i) {
      s.removeAttribute('role');
      s.removeAttribute('aria-label');
      s.textContent = '';
      var body = el('div', 'demo-body');
      add(s, add(el('div', 'screen__head', names[i]), el('span', null, 'Simulação')), body);
      bodies.push(body);
    });
    root.classList.add('is-demo');

    function reset() { state = { stage: 0, origin: 0, items: [], doing: false, people: 1 }; }
    function origin() { return data.origins[state.origin]; }
    function chosen() { return data.menu.filter(function (m, i) { return state.items.indexOf(i) !== -1; }); }
    function total() {
      return chosen().reduce(function (s, m) { return s + m.price; }, 0) + (origin().id === 'whats' ? data.fee : 0);
    }
    function itemList(withPrice) {
      var ul = el('ul', 'ticket');
      chosen().forEach(function (m) { ul.appendChild(row('1 ' + m.name, withPrice ? brl(m.price) : '')); });
      return ul;
    }

    function client(body) {
      if (state.stage > 0) {
        add(body, el('p', 'demo-label', origin().name), itemList(false), el('p', 'demo-ok', '✓ Enviado para a cozinha'));
        return;
      }
      var from = group('De onde vem o pedido', 'demo-opts demo-opts--3');
      data.origins.forEach(function (o, i) {
        from.appendChild(toggle(o.label, i === state.origin, 'o' + i, function () {
          state.origin = i;
          render('o' + i);
          say('Pedido de: ' + o.name + '.');
        }));
      });
      var menu = group('Cardápio: escolha de 1 a 3 itens', 'demo-menu');
      data.menu.forEach(function (m, i) {
        var on = state.items.indexOf(i) !== -1;
        var b = toggle('', on, 'm' + i, function () {
          var at = state.items.indexOf(i);
          if (at !== -1) state.items.splice(at, 1);
          else if (state.items.length < 3) state.items.push(i);
          else { say('São até 3 itens nesta simulação. Toque em um escolhido para tirar.'); return; }
          render('m' + i);
          say(state.items.length ? 'Total: ' + brl(total()) + '.' : 'Nenhum item escolhido.');
        });
        add(b, el('span', null, (on ? '✓ ' : '+ ') + m.name), el('span', null, brl(m.price)));
        if (!on && state.items.length === 3) b.setAttribute('aria-disabled', 'true');
        menu.appendChild(b);
      });
      var send = button('btn btn--primary btn--full', state.items.length ? 'Enviar pedido · ' + brl(total()) : 'Escolha um item', 'send', function () {
        state.stage = 1;
        render('start', true);
        say('Pedido enviado. Apareceu na cozinha como Novo.');
        track('pedido', 'enviar_' + origin().id);
      });
      send.disabled = !state.items.length;
      add(body, el('p', 'demo-label', 'De onde vem?'), from,
        el('p', 'demo-label', 'Toque em 1 a 3 itens'), menu,
        origin().id === 'whats' ? el('p', 'demo-hint', 'Taxa de entrega: ' + brl(data.fee)) : null,
        send, el('p', 'demo-hint', origin().note));
    }

    function kitchen(body) {
      if (!state.stage) { body.appendChild(el('p', 'demo-empty', 'O pedido enviado aparece aqui.')); return; }
      var status = state.stage > 1 ? ['done', 'Pronto'] : state.doing ? ['doing', 'Preparando'] : ['new', 'Novo'];
      add(body, add(el('p', 'demo-title'), el('strong', null, origin().name), el('span', 'status status--' + status[0], status[1])), itemList(false));
      if (state.stage !== 1) return;
      body.appendChild(button('btn btn--primary btn--full', state.doing ? 'Marcar pronto' : 'Começar preparo', 'start', function () {
        if (!state.doing) {
          state.doing = true;
          render('start');
          say('Status: Preparando.');
          track('pedido', 'preparar');
        } else {
          state.stage = 2;
          render(origin().id === 'mesa' ? 'p1' : 'again', true);
          say('Pedido pronto. A conta está no caixa: ' + brl(total()) + '.');
          track('pedido', 'pronto');
        }
      }));
    }

    function cashier(body) {
      if (state.stage < 2) { body.appendChild(el('p', 'demo-empty', 'A conta aparece aqui quando o pedido fica pronto.')); return; }
      var id = origin().id, bill = itemList(true);
      if (id === 'whats') bill.appendChild(row('Taxa de entrega', brl(data.fee)));
      bill.appendChild(row('Total', brl(total()), 'ticket__total'));
      add(body, el('p', 'demo-label', 'Conta · ' + origin().name), bill);

      if (id === 'mesa') {
        var opts = group('Dividir a conta por', 'demo-opts demo-opts--4');
        [1, 2, 3, 4].forEach(function (n) {
          var b = toggle(n === 1 ? 'Não' : String(n), n === state.people, 'p' + n, function () {
            state.people = n;
            render('p' + n);
            say(n === 1 ? 'Conta sem divisão: ' + brl(total()) + '.' : body.querySelector('.demo-split').textContent);
            track('pedido', 'dividir_' + n);
          });
          if (n > 1) b.setAttribute('aria-label', 'Dividir por ' + n);
          else b.setAttribute('aria-label', 'Não dividir');
          opts.appendChild(b);
        });
        add(body, el('p', 'demo-label', 'Dividir por'), opts);
        if (state.people > 1) {
          var parts = splitCents(total(), state.people);
          var list = el('ul', 'ticket demo-split');
          parts.forEach(function (v, i) {
            var extra = v > parts[parts.length - 1];
            list.appendChild(row('Pessoa ' + (i + 1) + (extra ? ' (1 centavo a mais) ' : ' '), brl(v)));
          });
          body.appendChild(list);
        }
      }
      if (id === 'whats') body.appendChild(el('p', 'demo-ok', 'Entregador: pedido pronto para sair, cobrar ' + brl(total()) + '.'));
      body.appendChild(button('btn btn--outline btn--full', 'Fazer outro pedido', 'again', function () {
        reset();
        render('o0', true);
        say('Simulação reiniciada.');
        track('pedido', 'reiniciar');
      }));
    }

    function render(focus, moved) {
      [client, kitchen, cashier].forEach(function (draw, i) {
        bodies[i].textContent = '';
        draw(bodies[i]);
        screens[i].parentNode.classList.toggle('is-current', i === state.stage);
        if (i === state.stage) bar.children[i].setAttribute('aria-current', 'step');
        else bar.children[i].removeAttribute('aria-current');
      });
      if (focus) focusKey(root, focus);
      if (moved) keepInView(bar.offsetParent ? bar : root);
    }
    reset();
    render();
  }

  /* 4. ESCOLHEDOR DE PLANO ========================================== */
  /* answers: [mesas/garçom, mais de um usuário, IA no WhatsApp, iFood ou nota] */
  function pickPlan(a) {
    if (a[3]) return { i: 3, why: 'iFood e nota fiscal (NFC-e) só entram no Full Speed; a nota exige certificado digital e cadastro fiscal.' };
    if (a[2]) return { i: 2, why: 'A IA atendendo o WhatsApp começa no plano Turbo.' };
    if (a[0] && a[1]) return { i: 1, why: 'Mesas, garçom e equipe com várias pessoas começam no plano Speed.' };
    if (a[0]) return { i: 1, why: 'Mesas e garçom começam no plano Speed.' };
    if (a[1]) return { i: 1, why: 'Para mais de uma pessoa usar o sistema, a equipe ilimitada começa no Speed.' };
    return { i: 0, why: 'Pedidos, cardápio digital e tela da cozinha para 1 usuário; o caixa começa no Speed.' };
  }

  function planChooser(root) {
    var cards = document.querySelectorAll('#planos .plan');
    var links = document.querySelectorAll('#comecar a[href*="wa.me"]');
    var questions = ['Tem mesas ou garçom?', 'Mais de uma pessoa usa o sistema?', 'Quer a IA atendendo o WhatsApp?', 'Recebe pedidos do iFood ou precisa emitir nota fiscal?'];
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
      var wa = 'https://wa.me/5511944007513?text=' + encodeURIComponent('Olá! Quero conhecer o plano ' + plan.name + ' do SpeedOrder para o meu restaurante.');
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

  /* 5. GRUPOS DE RECURSOS =========================================== */
  function featureTabs(root, data) {
    var panels = root.querySelectorAll(':scope > div');
    if (panels.length !== data.length) return;
    var bar = el('div', 'demo-tabs');
    bar.setAttribute('role', 'tablist');
    bar.setAttribute('aria-label', 'Grupos de recursos');
    var tabs = data.map(function (d, i) {
      var b = button('demo-opt', d.tab, null, function () { select(i); track('recursos', d.tab); });
      b.setAttribute('role', 'tab');
      b.id = 'grupo-aba-' + i;
      b.setAttribute('aria-controls', 'grupo-' + i);
      bar.appendChild(b);

      var panel = panels[i];
      panel.id = 'grupo-' + i;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', b.id);
      var list = el('ul', 'ticket');
      d.rows.forEach(function (r) { list.appendChild(row(r[0], r[1], r[0] === 'Total' ? 'ticket__total' : null)); });
      add(panel, add(el('div', 'screen'), add(el('div', 'screen__head', d.title), el('span', null, 'Simulação')), list),
        el('p', 'demo-hint', d.note + (i === 3 ? '' : ' Tela com valores ilustrativos.')));
      return b;
    });
    function select(n) {
      tabs.forEach(function (t, i) {
        t.setAttribute('aria-selected', String(i === n));
        t.tabIndex = i === n ? 0 : -1;
        panels[i].hidden = i !== n;
      });
    }
    bar.addEventListener('keydown', function (e) {
      var at = tabs.indexOf(document.activeElement);
      var to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (at === -1 || to === undefined) return;
      e.preventDefault();
      to = (to + tabs.length) % tabs.length;
      tabs[to].focus();
      tabs[to].click();
    });
    root.parentNode.insertBefore(bar, root);
    root.classList.add('is-tabs');
    select(0);
  }

  var order = document.getElementById('demo-pedido');
  var chooser = document.getElementById('escolher-plano');
  var groups = document.getElementById('grupos');
  if (order && page.pedido) orderDemo(order, page.pedido);
  if (chooser) planChooser(chooser);
  if (groups && page.grupos) featureTabs(groups, page.grupos);
})();
