/* /cafeterias: "Monte a bebida". Precisa de /demo.js. */
(function () {
  'use strict';
  var S = window.soDemo, ui = S && S.mount();
  if (!ui) return;
  var el = S.el, add = S.add, brl = S.brl, row = S.row, say = ui.say;

  /* [nome, centavos]; em tamanho, leite e extra o valor é o acréscimo. */
  var STEPS = [
    { label: 'Café', options: [['Café com leite', 900], ['Cappuccino', 1400], ['Latte', 1500], ['Mocha', 1700]] },
    { label: 'Tamanho', options: [['Pequeno', 0], ['Médio', 200], ['Grande', 400]] },
    { label: 'Leite', options: [['Integral', 0], ['Sem lactose', 150], ['Aveia', 200]] },
    { label: 'Extra', options: [['Nenhum', 0], ['Canela', 0], ['Chantilly', 250], ['Dose extra', 300]] }
  ];
  var build = S.screen('Cardápio · Mesa 3'), label = S.screen('Etiqueta do barista');
  add(ui.box, add(el('div', 'demo-cols'), build.node, label.node));
  var state;

  function reset() { state = { pick: [0, 0, 0, 0], sent: false }; }
  function price() {
    return STEPS.reduce(function (s, st, i) { return s + st.options[state.pick[i]][1]; }, 0);
  }

  function drawBuild(body) {
    STEPS.forEach(function (st, i) {
      var opts = S.group(st.label, 'demo-opts demo-opts--' + (st.options.length === 3 ? 3 : 2));
      st.options.forEach(function (o, j) {
        var extra = i && o[1] ? ' +' + brl(o[1]).replace('R$ ', '') : '';
        opts.appendChild(S.toggle(o[0] + extra, state.pick[i] === j, i + '-' + j, function () {
          state.pick[i] = j;
          state.sent = false;
          render(i + '-' + j);
          say('Preço: ' + brl(price()) + '.');
        }));
      });
      add(body, el('p', 'demo-label', st.label), opts);
    });
    body.appendChild(S.button('btn btn--primary btn--full', 'Enviar ao barista · ' + brl(price()), 'send', function () {
      state.sent = true;
      render('again', label.node);
      say('Pedido enviado. ' + label.body.querySelector('ul').textContent);
      S.track('bebida', 'enviar');
    }));
  }

  function drawLabel(body) {
    if (!state.sent) { body.appendChild(el('p', 'demo-empty', 'A etiqueta aparece aqui, um detalhe por linha.')); return; }
    var list = el('ul', 'ticket demo-tag');
    STEPS.forEach(function (st, i) { list.appendChild(row(st.label + ': ', st.options[state.pick[i]][0])); });
    list.appendChild(row('Total ', brl(price()), 'ticket__total'));
    add(body, el('p', 'demo-title', 'Mesa 3'), list,
      S.finish('bebida', function () { reset(); render('0-0', build.node); say('Simulação reiniciada.'); }));
  }

  function render(focus, show) {
    build.body.textContent = '';
    label.body.textContent = '';
    drawBuild(build.body);
    drawLabel(label.body);
    if (focus) S.focusKey(ui.box, focus);
    if (show) S.keepInView(show);
  }
  reset();
  render();
})();
