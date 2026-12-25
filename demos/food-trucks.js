/* /food-trucks: "Pedido pela janela". A senha aparece só na tela do pedido. Precisa de /demo.js. */
(function () {
  'use strict';
  var S = window.soDemo, ui = S && S.mount();
  if (!ui) return;
  var el = S.el, add = S.add, brl = S.brl, row = S.row, say = ui.say;

  var MENU = [['Sanduíche de costela', 3200], ['Batata rústica', 1800], ['Refrigerante lata', 700], ['Brownie', 1200]];
  var SENHA = 27;
  var views = S.group('Qual tela ver', 'demo-opts demo-opts--2');
  var phone = S.screen('Celular do cliente'), truck = S.screen('Tela do truck');
  views.classList.add('demo-swap');
  add(ui.box, add(el('div', 'demo-window'), views, add(el('div', 'demo-cols'), phone.node, truck.node)));
  var narrow = window.matchMedia('(max-width: 700px)'); /* mesmo ponto do .demo-cols */
  var state;

  /* stage: 0 escolhendo, 1 enviado, 2 preparando, 3 pronto */
  function reset() { state = { view: 0, items: [], stage: 0 }; }
  function chosen() { return MENU.filter(function (m, i) { return state.items.indexOf(i) !== -1; }); }
  function total() { return chosen().reduce(function (s, m) { return s + m[1]; }, 0); }
  function itemList() {
    var list = el('ul', 'ticket');
    chosen().forEach(function (m) { list.appendChild(row('1 ' + m[0], brl(m[1]))); });
    list.appendChild(row('Total', brl(total()), 'ticket__total'));
    return list;
  }
  function switcher(to, text) {
    return S.button('btn btn--outline btn--full demo-swap', text, 'switch', function () { show(to, 'switch'); });
  }
  function show(to, focus) {
    state.view = to;
    render(focus === 'switch' ? (to ? (state.stage < 3 ? 'work' : 'switch') : (state.stage === 3 ? 'again' : 'switch')) : focus, views);
    say(to ? 'Tela do truck.' : 'Tela do cliente. ' + (state.stage === 3 ? 'Senha ' + SENHA + ' pronta para retirar.' : ''));
    S.track('janela', to ? 'ver_truck' : 'ver_cliente');
  }

  function drawPhone(body) {
    if (!state.stage) {
      var menu = S.group('Cardápio', 'demo-menu');
      MENU.forEach(function (m, i) {
        menu.appendChild(S.choice(m[0], brl(m[1]), state.items.indexOf(i) !== -1, 'm' + i, function () {
          var at = state.items.indexOf(i);
          if (at === -1) state.items.push(i); else state.items.splice(at, 1);
          render('m' + i);
          say(state.items.length ? 'Total: ' + brl(total()) + '.' : 'Nenhum item escolhido.');
        }));
      });
      var send = S.button('btn btn--primary btn--full', state.items.length ? 'Fazer pedido · ' + brl(total()) : 'Escolha um item', 'send', function () {
        state.stage = 1;
        render(narrow.matches ? 'switch' : 'work', phone.node);
        say('Pedido feito. Sua senha é ' + SENHA + '.');
        S.track('janela', 'pedir');
      });
      send.disabled = !state.items.length;
      add(body, el('p', 'demo-label', 'Cardápio aberto pelo QR Code'), menu, send);
      return;
    }
    var status = ['', 'Recebido pelo truck', 'Em preparo', 'Pronta para retirar na janela'][state.stage];
    var pass = add(el('div', 'demo-pass' + (state.stage === 3 ? ' demo-pass--ready' : '')),
      el('p', null, 'Sua senha'), el('strong', null, String(SENHA)), el('p', null, status));
    add(body, pass, itemList());
    if (state.stage < 3) body.appendChild(switcher(1, 'Ir para a tela do truck'));
    else {
      add(body, el('p', 'demo-hint', 'A senha muda aqui, na própria tela do pedido.'),
        S.finish('janela', function () { reset(); render('m0', narrow.matches ? views : phone.node); say('Simulação reiniciada.'); }));
    }
  }

  function drawTruck(body) {
    if (!state.stage) {
      add(body, el('p', 'demo-empty', 'Nenhum pedido ainda. Faça um na tela do cliente.'), switcher(0, 'Ir para a tela do cliente'));
      return;
    }
    var st = [null, ['new', 'Novo'], ['doing', 'Preparando'], ['done', 'Pronto']][state.stage];
    add(body, add(el('p', 'demo-title'), el('strong', null, 'Senha ' + SENHA), el('span', 'status status--' + st[0], st[1])), itemList());
    if (state.stage < 3) {
      body.appendChild(S.button('btn btn--primary btn--full', state.stage === 1 ? 'Começar preparo' : 'Marcar pronto', 'work', function () {
        state.stage++;
        render(state.stage < 3 ? 'work' : (narrow.matches ? 'switch' : 'again'));
        say(state.stage === 3 ? 'Senha ' + SENHA + ' pronta.' : 'Em preparo.');
        S.track('janela', state.stage === 3 ? 'pronto' : 'preparar');
      }));
    } else body.appendChild(switcher(0, 'Ver a tela do cliente'));
  }

  function render(focus, shown) {
    views.textContent = '';
    ['Cliente', 'Truck'].forEach(function (name, i) {
      views.appendChild(S.toggle('Tela do ' + name.toLowerCase(), state.view === i, 'v' + i, function () { show(i, 'v' + i); }));
    });
    phone.body.textContent = '';
    truck.body.textContent = '';
    drawPhone(phone.body);
    drawTruck(truck.body);
    phone.node.hidden = state.view !== 0;
    truck.node.hidden = state.view !== 1;
    if (focus) S.focusKey(!narrow.matches ? ui.box : (state.view ? truck.node : phone.node), focus);
    if (focus && focus.charAt(0) === 'v') S.focusKey(views, focus);
    if (shown) S.keepInView(shown);
  }
  reset();
  render();
})();
