/* /pizzarias: "Monte a pizza". Precisa de /demo.js. */
(function () {
  'use strict';
  var S = window.soDemo, ui = S && S.mount();
  if (!ui) return;
  var el = S.el, add = S.add, brl = S.brl, row = S.row, say = ui.say;

  var FLAVORS = [
    ['Mussarela', 4500], ['Calabresa', 4900], ['Frango com catupiry', 5600],
    ['Portuguesa', 5900], ['Quatro queijos', 6200]
  ];
  var NOTES = ['Sem cebola', 'Bem assada', 'Cortar em 8'];
  var PLACES = ['Mesa', 'Balcão', 'Entrega'];
  var AREAS = [['Vila das Acácias', 600], ['Jardim do Lago', 800], ['Parque Aurora', 1100]];
  var STATUS = [['new', 'Novo'], ['doing', 'Em preparo'], ['done', 'Pronto']];
  var order = S.screen('Atendimento'), oven = S.screen('Forno');
  add(ui.box, add(el('div', 'demo-cols'), order.node, oven.node));
  var state;

  function reset() { state = { flavors: [], notes: [], place: null, area: null, sent: false, step: 0 }; }
  /* Vale o sabor mais caro. */
  function top() {
    return state.flavors.reduce(function (best, i) { return best === null || FLAVORS[i][1] > FLAVORS[best][1] ? i : best; }, null);
  }
  function price() { return top() === null ? 0 : FLAVORS[top()][1]; }
  function delivery() { return state.place === 'Entrega'; }
  function fee() { return delivery() && state.area !== null ? AREAS[state.area][1] : 0; }
  function total() { return price() + fee(); }
  function why() { return 'vale o sabor mais caro: ' + FLAVORS[top()][0]; }
  function where() {
    if (delivery()) return 'Entrega · ' + AREAS[state.area][0];
    return state.place === 'Mesa' ? 'Mesa 5' : 'Balcão';
  }
  function flip(list, i) {
    var at = list.indexOf(i);
    if (at === -1) list.push(i); else list.splice(at, 1);
  }
  function missing() {
    if (!state.flavors.length) return 'Escolha o sabor';
    if (!state.place) return 'Escolha mesa, balcão ou entrega';
    if (delivery() && state.area === null) return 'Escolha o bairro';
    return '';
  }

  function drawOrder(body) {
    if (state.sent) {
      add(body, el('p', 'demo-ok', '✓ Enviado para o forno'),
        el('p', 'demo-hint', 'Acompanhe o pedido no painel do forno.'));
      return;
    }
    var flavors = S.group('Sabores', 'demo-menu');
    FLAVORS.forEach(function (f, i) {
      var on = state.flavors.indexOf(i) !== -1, full = !on && state.flavors.length === 3;
      var b = S.choice(f[0], brl(f[1]), on, 'f' + i, function () {
        if (full) { say('São no máximo 3 sabores. Tire um para trocar.'); return; }
        flip(state.flavors, i);
        render('f' + i);
        say(state.flavors.length ? 'Pizza: ' + brl(price()) + ', ' + why() + '.' : 'Nenhum sabor escolhido.');
      });
      if (full) b.setAttribute('aria-disabled', 'true');
      flavors.appendChild(b);
    });
    var notes = S.group('Observações', 'demo-opts demo-opts--3');
    NOTES.forEach(function (name, i) {
      notes.appendChild(S.toggle(name, state.notes.indexOf(i) !== -1, 'n' + i, function () {
        flip(state.notes, i);
        render('n' + i);
      }));
    });
    var places = S.group('Destino do pedido', 'demo-opts demo-opts--3');
    PLACES.forEach(function (name, i) {
      places.appendChild(S.toggle(name, state.place === name, 'p' + i, function () {
        state.place = name;
        render('p' + i);
      }));
    });
    add(body, el('p', 'demo-label', 'Sabores (de 1 a 3)'), flavors,
      el('p', 'demo-label', top() === null ? 'Toque nos sabores que o cliente pediu.' : 'Pizza: ' + brl(price()) + ' (' + why() + ')'),
      el('p', 'demo-label', 'Observações'), notes,
      el('p', 'demo-label', 'Para onde vai?'), places);
    if (delivery()) {
      var areas = S.group('Bairro da entrega', 'demo-menu');
      AREAS.forEach(function (a, i) {
        areas.appendChild(S.choice(a[0], 'taxa ' + brl(a[1]), state.area === i, 'a' + i, function () {
          state.area = i;
          render('a' + i);
          say('Total com entrega: ' + brl(total()) + '.');
        }));
      });
      add(body, el('p', 'demo-label', 'Bairro (fictício)'), areas);
    }
    var wait = missing();
    var send = S.button('btn btn--primary btn--full', wait || 'Enviar ao forno · ' + brl(total()), 'send', function () {
      state.sent = true;
      render('cook', oven.node);
      say('Pedido no forno. ' + where() + '.');
      S.track('pizza', 'enviar');
    });
    send.disabled = !!wait;
    body.appendChild(send);
  }

  function drawOven(body) {
    if (!state.sent) { body.appendChild(el('p', 'demo-empty', 'A comanda aparece aqui depois do envio.')); return; }
    var status = STATUS[state.step], n = state.flavors.length;
    add(body, add(el('p', 'demo-title'), el('strong', null, where()), el('span', 'status status--' + status[0], status[1])));
    body.appendChild(el('p', 'demo-label', '1 pizza, ' + n + (n === 1 ? ' sabor' : ' sabores')));
    var list = el('ul', 'ticket');
    state.flavors.forEach(function (i) {
      list.appendChild(row((n > 1 ? '1/' + n + ' ' : '') + FLAVORS[i][0], ''));
    });
    body.appendChild(list);
    state.notes.slice().sort().forEach(function (i) {
      body.appendChild(el('p', 'demo-change', NOTES[i].toUpperCase()));
    });
    if (state.step < 2) {
      body.appendChild(S.button('btn btn--primary btn--full', state.step === 0 ? 'Começar preparo' : 'Pronto', 'cook', function () {
        state.step++;
        render(state.step < 2 ? 'cook' : 'again');
        say(state.step < 2 ? 'Pizza em preparo.' : 'Pizza pronta. Total: ' + brl(total()) + '.');
        S.track('pizza', state.step < 2 ? 'preparo' : 'pronto');
      }));
      return;
    }
    var bill = el('ul', 'ticket');
    bill.appendChild(row('Pizza (' + FLAVORS[top()][0] + ')', brl(price())));
    if (delivery()) bill.appendChild(row('Taxa de entrega', brl(fee())));
    bill.appendChild(row('Total', brl(total()), 'ticket__total'));
    add(body, el('p', 'demo-label', 'Conta'), bill);
    if (delivery()) body.appendChild(el('p', 'demo-ok', '✓ Com o entregador: ' + AREAS[state.area][0] + ', ' + brl(total())));
    body.appendChild(S.finish('pizza', function () { reset(); render('f0', order.node); say('Simulação reiniciada.'); }));
  }

  function render(focus, show) {
    order.body.textContent = '';
    oven.body.textContent = '';
    drawOrder(order.body);
    drawOven(oven.body);
    if (focus) S.focusKey(ui.box, focus);
    if (show) S.keepInView(show);
  }
  reset();
  render();
})();
