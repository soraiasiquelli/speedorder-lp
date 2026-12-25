/* /restaurantes: "Da mesa à conta". Precisa de /demo.js. */
(function () {
  'use strict';
  var S = window.soDemo, ui = S && S.mount();
  if (!ui) return;
  var el = S.el, add = S.add, brl = S.brl, row = S.row, say = ui.say;

  var MENU = [
    ['Filé à parmegiana', 6800], ['Risoto de cogumelos', 5900], ['Suco de laranja', 1200],
    ['Água com gás', 695], ['Petit gâteau', 2900]
  ];
  var order = S.screen('Pedido · Mesa 8'), bill = S.screen('Conta · Mesa 8');
  add(ui.box, add(el('div', 'demo-cols'), order.node, bill.node));
  var state;

  function reset() { state = { person: 0, items: [[], []], sent: false, mode: null }; }
  function sum(p) { return state.items[p].reduce(function (s, i) { return s + MENU[i][1]; }, 0); }
  function total() { return sum(0) + sum(1); }

  function personList(p, withPrice) {
    var ul = el('ul', 'ticket');
    state.items[p].forEach(function (i) { ul.appendChild(row(MENU[i][0], withPrice ? brl(MENU[i][1]) : '')); });
    return ul;
  }

  function drawOrder(body) {
    if (state.sent) {
      [0, 1].forEach(function (p) { add(body, el('p', 'demo-label', 'Pessoa ' + (p + 1)), personList(p, false)); });
      body.appendChild(el('p', 'demo-ok', '✓ Enviado para a cozinha'));
      return;
    }
    var who = S.group('Quem está escolhendo', 'demo-opts demo-opts--2');
    [0, 1].forEach(function (p) {
      var n = state.items[p].length;
      who.appendChild(S.toggle('Pessoa ' + (p + 1) + (n ? ' · ' + brl(sum(p)) : ''), p === state.person, 'who' + p, function () {
        state.person = p;
        render('who' + p);
        say('Escolhendo para a pessoa ' + (p + 1) + '.');
      }));
    });
    var menu = S.group('Cardápio', 'demo-menu');
    MENU.forEach(function (m, i) {
      var list = state.items[state.person];
      menu.appendChild(S.choice(m[0], brl(m[1]), list.indexOf(i) !== -1, 'm' + i, function () {
        var at = list.indexOf(i);
        if (at === -1) list.push(i); else list.splice(at, 1);
        render('m' + i);
        say('Pessoa ' + (state.person + 1) + ': ' + brl(sum(state.person)) + '.');
      }));
    });
    var ready = state.items[0].length && state.items[1].length;
    var missing = state.items[0].length ? 'Agora escolha para a pessoa 2' : 'Escolha para a pessoa 1';
    var send = S.button('btn btn--primary btn--full', ready ? 'Enviar pedido · ' + brl(total()) : missing, 'send', function () {
      state.sent = true;
      render('equal', bill.node);
      say('Pedido enviado. A conta da mesa é ' + brl(total()) + '. Escolha como dividir.');
      S.track('mesa', 'enviar');
    });
    send.disabled = !ready;
    add(body, el('p', 'demo-label', 'Quem está escolhendo?'), who, el('p', 'demo-label', 'Toque nos itens'), menu, send);
  }

  function drawBill(body) {
    if (!state.sent) { body.appendChild(el('p', 'demo-empty', 'A conta da mesa aparece aqui depois do envio.')); return; }
    var all = el('ul', 'ticket');
    [0, 1].forEach(function (p) {
      state.items[p].forEach(function (i) { all.appendChild(row(MENU[i][0] + ' (P' + (p + 1) + ')', brl(MENU[i][1]))); });
    });
    all.appendChild(row('Total', brl(total()), 'ticket__total'));
    var how = S.group('Como dividir a conta', 'demo-opts demo-opts--2');
    [['equal', 'Partes iguais'], ['own', 'Cada um paga o que pediu']].forEach(function (m) {
      how.appendChild(S.toggle(m[1], state.mode === m[0], m[0], function () {
        state.mode = m[0];
        render(m[0]);
        say(body.querySelector('.demo-split').textContent);
        S.track('mesa', 'dividir_' + m[0]);
      }));
    });
    add(body, all, el('p', 'demo-label', 'Como dividir?'), how);
    if (!state.mode) return;
    var parts = state.mode === 'equal' ? S.splitCents(total(), 2) : [sum(0), sum(1)];
    var list = el('ul', 'ticket demo-split');
    parts.forEach(function (v, p) {
      var extra = state.mode === 'equal' && v > parts[1];
      list.appendChild(row('Pessoa ' + (p + 1) + ' paga ' + (extra ? '(1 centavo a mais) ' : ''), brl(v)));
    });
    list.appendChild(row('Soma ', brl(parts[0] + parts[1]), 'ticket__total'));
    add(body, list, el('p', 'demo-hint', 'Divisão de conta: a partir do plano Speed.'),
      S.finish('mesa', function () { reset(); render('who0', order.node); say('Simulação reiniciada.'); }));
  }

  function render(focus, show) {
    order.body.textContent = '';
    bill.body.textContent = '';
    drawOrder(order.body);
    drawBill(bill.body);
    if (focus) S.focusKey(ui.box, focus);
    if (show) S.keepInView(show);
  }
  reset();
  render();
})();
