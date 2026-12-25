/* /lanchonetes: "Sem tomate, por favor". Precisa de /demo.js. */
(function () {
  'use strict';
  var S = window.soDemo, ui = S && S.mount();
  if (!ui) return;
  var el = S.el, add = S.add, brl = S.brl, row = S.row, say = ui.say;

  var PRICE = 2200;
  var BASE = ['Queijo', 'Alface', 'Tomate', 'Cebola', 'Maionese', 'Picles'];
  var EXTRAS = [['Bacon', 400], ['Ovo', 300], ['Queijo extra', 350]];
  var build = S.screen('Monte o X-Salada'), grill = S.screen('Chapa');
  add(ui.box, add(el('div', 'demo-cols'), build.node, grill.node));
  var state;

  function reset() { state = { out: [], extra: [], sent: false }; }
  function total() {
    return state.extra.reduce(function (s, i) { return s + EXTRAS[i][1]; }, PRICE);
  }
  function flip(list, i) {
    var at = list.indexOf(i);
    if (at === -1) list.push(i); else list.splice(at, 1);
    state.sent = false;
  }

  function drawBuild(body) {
    var base = S.group('Ingredientes do lanche', 'demo-opts demo-opts--2');
    BASE.forEach(function (name, i) {
      var goes = state.out.indexOf(i) === -1;
      var b = S.toggle((goes ? '✓ ' : 'Sem ') + (goes ? name : name.toLowerCase()), goes, 'b' + i, function () {
        flip(state.out, i);
        render('b' + i);
        say(name + (goes ? ' retirado.' : ' de volta.'));
      });
      base.appendChild(b);
    });
    var extras = S.group('Acrescentar', 'demo-menu');
    EXTRAS.forEach(function (x, i) {
      extras.appendChild(S.choice(x[0], '+ ' + brl(x[1]), state.extra.indexOf(i) !== -1, 'x' + i, function () {
        flip(state.extra, i);
        render('x' + i);
        say('Preço: ' + brl(total()) + '.');
      }));
    });
    add(body, el('p', 'demo-label', 'Toque para tirar'), base, el('p', 'demo-label', 'Acrescentar'), extras,
      S.button('btn btn--primary btn--full', 'Enviar para a chapa · ' + brl(total()), 'send', function () {
        state.sent = true;
        render('again', grill.node);
        say('Pedido na chapa. ' + Array.prototype.map.call(grill.body.querySelectorAll('.demo-change'), function (n) { return n.textContent; }).join(', '));
        S.track('lanche', 'enviar');
      }));
  }

  function drawGrill(body) {
    if (!state.sent) { body.appendChild(el('p', 'demo-empty', 'O pedido aparece aqui com o que sai e o que entra.')); return; }
    add(body, add(el('p', 'demo-title'), el('strong', null, '1 X-Salada · Balcão'), el('span', 'status status--new', 'Novo')));
    state.out.slice().sort().forEach(function (i) {
      body.appendChild(el('p', 'demo-change demo-change--out', 'SEM ' + BASE[i].toLowerCase()));
    });
    state.extra.slice().sort().forEach(function (i) {
      body.appendChild(el('p', 'demo-change', 'COM ' + EXTRAS[i][0].toLowerCase()));
    });
    if (!state.out.length && !state.extra.length) body.appendChild(el('p', 'demo-hint', 'Sem alterações: vai completo.'));
    var bill = el('ul', 'ticket');
    bill.appendChild(row('X-Salada', brl(PRICE)));
    state.extra.slice().sort().forEach(function (i) { bill.appendChild(row(EXTRAS[i][0], brl(EXTRAS[i][1]))); });
    bill.appendChild(row('Total', brl(total()), 'ticket__total'));
    add(body, bill, S.finish('lanche', function () { reset(); render('b0', build.node); say('Simulação reiniciada.'); }));
  }

  function render(focus, show) {
    build.body.textContent = '';
    grill.body.textContent = '';
    drawBuild(build.body);
    drawGrill(grill.body);
    if (focus) S.focusKey(ui.box, focus);
    if (show) S.keepInView(show);
  }
  reset();
  render();
})();
