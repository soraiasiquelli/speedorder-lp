/* Página inicial: caminho do pedido e grupos de recursos. Precisa de /demo.js. */
(function () {
  'use strict';
  var S = window.soDemo;
  if (!S) return;
  var el = S.el, add = S.add, brl = S.brl, row = S.row, button = S.button, toggle = S.toggle, group = S.group;

  var PEDIDO = {
    origins: [
      { id: 'mesa', label: 'Mesa', name: 'Mesa 6', note: 'Mesas em todos os planos. Divisão de conta: a partir do plano Speed.' },
      { id: 'balcao', label: 'Balcão', name: 'Balcão', note: 'O caixa está em todos os planos.' },
      { id: 'whats', label: 'WhatsApp', name: 'WhatsApp, entrega', note: 'IA no WhatsApp: a partir do Turbo. Entregador: a partir do Speed.' }
    ],
    menu: [
      { name: 'Pizza grande', price: 6290 },
      { name: 'X-Salada', price: 2490 },
      { name: 'Porção de fritas', price: 2800 },
      { name: 'Refrigerante 2 L', price: 1400 }
    ],
    fee: 600
  };
  var GRUPOS = [
    { tab: 'Salão', title: 'Mesas', note: 'Cardápio digital e mesas com QR Code em todos os planos. Garçom e divisão de conta a partir do Speed.',
      rows: [['Mesa 2', 'Ocupada'], ['Mesa 4', 'Livre'], ['Mesa 6', 'Pediu a conta']] },
    { tab: 'Cozinha e caixa', title: 'Cozinha', note: 'Tela da cozinha e caixa em todos os planos.',
      rows: [['#126 Balcão', 'Pronto'], ['#127 WhatsApp', 'Preparando'], ['#128 Mesa 6', 'Novo']] },
    { tab: 'Delivery', title: 'Pedido pelo WhatsApp', note: 'IA e Pix automático a partir do Turbo. Entregador a partir do Speed. iFood só no Full Speed.',
      rows: [['Pizza grande', 'R$ 62,90'], ['Taxa de entrega', 'R$ 6,00'], ['Total', 'R$ 68,90']] },
    { tab: 'Gestão', title: 'Vendas de hoje', note: 'Valores de exemplo, só para mostrar a tela.',
      rows: [['Salão', 'R$ 820,50'], ['Balcão', 'R$ 310,00'], ['WhatsApp', 'R$ 642,90'], ['Total', 'R$ 1.773,40']] }
  ];

  /* CAMINHO DO PEDIDO */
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
    var say = S.liveRegion(root.parentNode);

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
        var b = S.choice(m.name, brl(m.price), on, 'm' + i, function () {
          var at = state.items.indexOf(i);
          if (at !== -1) state.items.splice(at, 1);
          else if (state.items.length < 3) state.items.push(i);
          else { say('São até 3 itens nesta simulação. Toque em um escolhido para tirar.'); return; }
          render('m' + i);
          say(state.items.length ? 'Total: ' + brl(total()) + '.' : 'Nenhum item escolhido.');
        });
        if (!on && state.items.length === 3) b.setAttribute('aria-disabled', 'true');
        menu.appendChild(b);
      });
      var send = button('btn btn--primary btn--full', state.items.length ? 'Enviar pedido · ' + brl(total()) : 'Escolha um item', 'send', function () {
        state.stage = 1;
        render('start', true);
        say('Pedido enviado. Apareceu na cozinha como Novo.');
        S.track('pedido', 'enviar_' + origin().id);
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
          S.track('pedido', 'preparar');
        } else {
          state.stage = 2;
          render(origin().id === 'mesa' ? 'p1' : 'again', true);
          say('Pedido pronto. A conta está no caixa: ' + brl(total()) + '.');
          S.track('pedido', 'pronto');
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
            S.track('pedido', 'dividir_' + n);
          });
          b.setAttribute('aria-label', n > 1 ? 'Dividir por ' + n : 'Não dividir');
          opts.appendChild(b);
        });
        add(body, el('p', 'demo-label', 'Dividir por'), opts);
        if (state.people > 1) {
          var parts = S.splitCents(total(), state.people);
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
        S.track('pedido', 'reiniciar');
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
      if (focus) S.focusKey(root, focus);
      if (moved) S.keepInView(bar.offsetParent ? bar : root);
    }
    reset();
    render();
  }

  /* GRUPOS DE RECURSOS */
  function featureTabs(root, data) {
    var panels = root.querySelectorAll(':scope > div');
    if (panels.length !== data.length) return;
    var bar = el('div', 'demo-tabs');
    bar.setAttribute('role', 'tablist');
    bar.setAttribute('aria-label', 'Grupos de recursos');
    var tabs = data.map(function (d, i) {
      var b = button('demo-opt', d.tab, null, function () { select(i); S.track('recursos', d.tab); });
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
  var groups = document.getElementById('grupos');
  if (order) orderDemo(order, PEDIDO);
  if (groups) featureTabs(groups, GRUPOS);
})();
