/* /fast-food: "Hora do pico". Sem cronômetro: os tempos são fixos. Precisa de /demo.js. */
(function () {
  'use strict';
  var S = window.soDemo, ui = S && S.mount();
  if (!ui) return;
  var el = S.el, add = S.add, say = ui.say;

  /* [senha, itens, minutos esperando] */
  var ORDERS = [
    [41, 'Combo clássico', 4], [42, 'Batata média e milk-shake', 11], [43, 'Combo frango', 7],
    [44, '2 combos clássicos', 2], [45, 'Combo frango e refrigerante', 9]
  ];
  var queue = S.screen('Fila da cozinha'), ready = S.screen('Prontos');
  var message = el('p', 'demo-alert');
  var after = el('div');
  add(ui.box, message, add(el('div', 'demo-cols'), queue.node, ready.node), after);
  var state;

  function reset() { state = { sorted: false, waiting: ORDERS.slice(), done: [] }; }

  function card(o, status) {
    var head = add(el('span', 'demo-order__head'), el('strong', null, '#' + o[0] + ' · há ' + o[2] + ' min'));
    if (status) head.appendChild(el('span', 'status status--' + status[0], status[1]));
    return [head, el('span', null, o[1])];
  }

  function drawQueue(body) {
    if (!state.waiting.length) { body.appendChild(el('p', 'demo-ok', '✓ Fila zerada')); return; }
    var list = el('ul', 'demo-queue');
    state.waiting.forEach(function (o, i) {
      var item;
      if (!state.sorted) {
        item = S.button('demo-order', null, 'n' + o[0], function () { sort(o); });
      } else {
        item = el('div', 'demo-order' + (i ? '' : ' demo-order--now'));
      }
      card(o, state.sorted && !i ? ['doing', 'Preparando'] : null).forEach(function (n) { item.appendChild(n); });
      list.appendChild(add(el('li'), item));
    });
    body.appendChild(list);
    if (state.sorted) body.appendChild(S.button('btn btn--primary btn--full', 'Marcar #' + state.waiting[0][0] + ' pronto', 'ready', markReady));
  }

  function drawReady(body) {
    if (!state.done.length) { body.appendChild(el('p', 'demo-empty', 'Os pedidos prontos aparecem aqui.')); return; }
    var list = el('ul', 'demo-queue');
    state.done.forEach(function (o) {
      var item = el('div', 'demo-order');
      card(o, ['done', 'Pronto']).forEach(function (n) { item.appendChild(n); });
      list.appendChild(add(el('li'), item));
    });
    body.appendChild(list);
  }

  function sort(touched) {
    state.sorted = true;
    state.waiting.sort(function (a, b) { return b[2] - a[2]; });
    var first = state.waiting[0];
    message.textContent = touched === first
      ? 'O #' + first[0] + ' é o que espera há mais tempo. A fila foi ordenada e ele já está em preparo.'
      : 'Você tocou no #' + touched[0] + '. Quem espera há mais tempo é o #' + first[0] + ': a fila põe esse na frente.';
    render('ready');
    say(message.textContent);
    S.track('fila', 'ordenar');
  }

  function markReady() {
    var o = state.waiting.shift();
    state.done.unshift(o);
    var next = state.waiting[0];
    message.textContent = '#' + o[0] + ' pronto. ' + (next ? 'O próximo, #' + next[0] + ', entrou em preparo.' : 'Todos saíram por ordem de espera.');
    render(next ? 'ready' : 'again');
    say(message.textContent);
    S.track('fila', 'pronto');
  }

  function render(focus, show) {
    queue.body.textContent = '';
    ready.body.textContent = '';
    after.textContent = '';
    drawQueue(queue.body);
    drawReady(ready.body);
    if (!state.waiting.length) {
      add(after, el('p', 'demo-hint', 'Tela da cozinha: em todos os planos.'),
        S.finish('fila', function () { reset(); intro(); render('n41', queue.node); say('Simulação reiniciada.'); }));
    }
    if (focus) S.focusKey(ui.box, focus);
    if (show) S.keepInView(show);
  }
  function intro() { message.textContent = 'Qual deve sair primeiro? Toque no pedido.'; }
  reset();
  intro();
  render();
})();
