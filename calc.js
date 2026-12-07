/* Hoone veevajadus – EVS 835:2022
   Arvutusvooluhulk, valem (6.1):  Qa = Qn1 + θ(ΣQn − Qn1) + A·√(θ·Qk)·√(ΣQn − Qn1)
   Elamud ja ühiskondlikud hooned: θ = 0,015; A = 3,1; Qk = 0,2 l/s
   Ööpäevane tarbimine: lisa B, tabelid B.1 ja B.2 (vahemiku ülemine piir) */
(function () {
  var form = document.getElementById('calc');
  if (!form) return;

  var THETA = 0.015, A = 3.1, QK = 0.2;
  // L/ööp eluruumi kohta tubade arvu järgi: [duš min, duš max, vann min, vann max]
  var ROOMS = [[100, 150, 150, 200], [150, 250, 200, 300], [225, 300, 275, 350],
               [300, 350, 350, 400], [400, 450, 450, 600], [450, 500, 500, 600]];

  var lang = (document.documentElement.lang || 'et').slice(0, 2) === 'en' ? 'en' : 'et';
  var T = {
    et: {
      dec: ',', type: 'Ehitise tüüp', rooms: 'Tubade arv', flats: 'Kortereid kokku', extra: 'Täiendav pidev vooluhulk',
      sum: 'Normvooluhulkade summa ΣQn', max: 'Suurim normvooluhulk Qn1', qa: 'Arvutusvooluhulk Qa',
      day: 'Ööpäevane veetarbimine (max)', range: 'vahemik', perDay: 'm³/ööp', fittings: 'Veevõtuseadmed:',
      subject: 'Hinnapäring – veevajaduse arvutus',
      formIntro: 'Veevajaduse arvutus vkprojekt.ee kalkulaatoriga:\n',
      hello: 'Tere!\n\nSoovin hinnapakkumist. Arvutasin vkprojekt.ee lehel hoone veevajaduse:\n',
      tail: '\nKinnistu aadress:\nKatastritunnus:\nLisainfo:\n',
      empty: 'Sisesta vähemalt üks veevõtuseade.',
      noDay: 'Ööpäevase tarbimise jaoks sisesta tubade, korterite või kasutajate arv.',
      dayHow: 'Ööpäevane tarbimine on EVS 835:2022 lisa B soovituslike väärtuste järgi, vahemiku ülemise piiriga.'
    },
    en: {
      dec: '.', type: 'Building type', rooms: 'Rooms', flats: 'Apartments in total', extra: 'Additional continuous flow',
      sum: 'Sum of normative flows ΣQn', max: 'Largest normative flow Qn1', qa: 'Design flow Qa',
      day: 'Daily water use (max)', range: 'range', perDay: 'm³/day', fittings: 'Water fittings:',
      subject: 'Quote request – water demand calculation',
      formIntro: 'Water demand calculation from the vkprojekt.ee calculator:\n',
      hello: 'Hello,\n\nI would like a quote. I calculated the building water demand on vkprojekt.ee:\n',
      tail: '\nProperty address:\nCadastral number:\nOther details:\n',
      empty: 'Enter at least one water fitting.',
      noDay: 'To calculate daily use, enter the number of rooms, apartments or users.',
      dayHow: 'Daily use follows the recommended values in Annex B of EVS 835:2022, taking the upper end of each range.'
    }
  }[lang];

  function f(x, d) {
    d = d == null ? 2 : d;
    var k = Math.pow(10, d);
    return (Math.round(x * k + 1e-9) / k).toFixed(d).replace('.', T.dec);
  }
  function int(el) {
    var v = parseFloat(String(el && el.value || '0').replace(',', '.'));
    return isFinite(v) && v > 0 ? Math.floor(v) : 0;
  }
  function num(el) {
    var v = parseFloat(String(el && el.value || '0').replace(',', '.'));
    return isFinite(v) && v > 0 ? v : 0;
  }
  function q(name) { return form.querySelector('[name="' + name + '"]'); }
  function label(row) { return row.querySelector('label').childNodes[0].textContent.trim(); }

  function calculate() {
    var checked = form.querySelector('input[name="type"]:checked');
    var type = checked.value;
    var lines = [T.type + ': ' + checked.parentNode.textContent.trim(), T.fittings];
    var sum = 0, qn1 = 0, bath = false, dMin = 0, dMax = 0;

    // Veevõtuseadmed ja normvooluhulkade summa
    form.querySelectorAll('.fx tr[data-q], .fx tr[data-per]').forEach(function (row) {
      var c = int(row.querySelector('input')), flow = 0, unit = 0;
      if (c) {
        if (row.hasAttribute('data-per')) {       // grupiseade: üks seade, c veevõtukohta
          flow = parseFloat(row.getAttribute('data-base')) + c * parseFloat(row.getAttribute('data-per'));
          unit = flow;
        } else {
          unit = parseFloat(row.getAttribute('data-q'));
          flow = c * unit;
        }
        sum += flow;
        if (unit > qn1) qn1 = unit;
        if (row.querySelector('#fx-bath')) bath = true;
        lines.push('  ' + label(row) + ': ' + c);
      }
      var cell = row.querySelector('.sum'); if (cell) cell.textContent = f(flow);
    });
    var extra = num(q('extra'));
    if (extra) lines.push(T.extra + ': ' + f(extra) + ' l/s');

    // Ööpäevane tarbimine
    if (type === 'house') {
      var ri = +q('house-rooms').value, r = ROOMS[ri];
      dMin = bath ? r[2] : r[0]; dMax = bath ? r[3] : r[1];
      lines.push(T.rooms + ': ' + q('house-rooms').options[ri].text);
    } else if (type === 'flats') {
      var total = 0;
      for (var i = 0; i < ROOMS.length; i++) {
        var c = int(q('flats-r' + i));
        if (!c) continue;
        total += c;
        dMin += c * (bath ? ROOMS[i][2] : ROOMS[i][0]);
        dMax += c * (bath ? ROOMS[i][3] : ROOMS[i][1]);
        lines.push(label(q('flats-r' + i).closest('tr')) + ': ' + c);
      }
      if (total) lines.push(T.flats + ': ' + total);
    } else {
      form.querySelectorAll('[data-dmin]').forEach(function (row) {
        var c = int(row.querySelector('input'));
        if (!c) return;
        dMin += c * parseFloat(row.getAttribute('data-dmin'));
        dMax += c * parseFloat(row.getAttribute('data-dmax'));
        lines.push(label(row) + ': ' + c);
      });
    }

    var res = { sum: sum, qn1: qn1, extra: extra, lines: lines, dMin: dMin / 1000, dMax: dMax / 1000, qa: null };
    if (sum > 0) {
      var rest = Math.max(sum - qn1, 0);
      res.qa = qn1 + THETA * rest + A * Math.sqrt(THETA * QK) * Math.sqrt(rest) + extra;
    }
    return res;
  }

  var $ = function (id) { return document.getElementById(id); };
  var out = {
    tsum: $('r-tsum'), max: $('r-max'), qa: $('r-qa'), qh: $('r-qh'), day: $('r-day'), range: $('r-range'),
    how: $('r-how'), box: $('calc-result'), msg: $('r-msg'), mail: $('calc-mail')
  };

  function set(el, v) { if (el) el.textContent = v; }

  function render() {
    var type = form.querySelector('input[name="type"]:checked').value;
    form.querySelectorAll('.calc-panel').forEach(function (p) {
      p.hidden = p.getAttribute('data-for') !== type;
    });
    var r = calculate();
    set(out.tsum, f(r.sum) + ' l/s');

    if (r.dMax > 0) {
      set(out.day, f(r.dMax) + ' ' + T.perDay);
      set(out.range, r.dMin < r.dMax ? T.range + ' ' + f(r.dMin) + '–' + f(r.dMax) + ' ' + T.perDay : '');
    } else {
      set(out.day, '–');
      set(out.range, '');
    }

    if (r.qa === null) {
      out.box.classList.add('is-empty');
      out.msg.textContent = T.empty;
      set(out.max, '–'); set(out.qa, '–'); set(out.qh, '–'); set(out.how, '');
      calcText = '';
      out.mail.setAttribute('aria-disabled', 'true');
      return;
    }
    out.box.classList.remove('is-empty');
    out.msg.textContent = r.dMax > 0 ? '' : T.noDay;
    set(out.max, f(r.qn1) + ' l/s');
    set(out.qa, f(r.qa) + ' l/s');
    set(out.qh, f(r.qa * 3.6) + ' m³/h');
    set(out.how, 'Qa = ' + f(r.qn1) + ' + ' + f(THETA, 3) + ' × (' + f(r.sum) + ' − ' + f(r.qn1) + ') + ' +
      f(A, 1) + ' × √(' + f(THETA, 3) + ' × ' + f(QK, 1) + ') × √(' + f(r.sum) + ' − ' + f(r.qn1) + ')' +
      (r.extra ? ' + ' + f(r.extra) : '') + ' = ' + f(r.qa) + ' l/s. ' + T.dayHow);
    out.mail.removeAttribute('aria-disabled');

    var body = T.hello + r.lines.join('\n') + '\n\n' +
      T.qa + ': ' + f(r.qa) + ' l/s\n' +
      (r.dMax > 0 ? T.day + ': ' + f(r.dMax) + ' ' + T.perDay + '\n' : '') + T.tail;
    calcText = T.formIntro + r.lines.join('\n') + '\n\n' + T.qa + ': ' + f(r.qa) + ' l/s' +
      (r.dMax > 0 ? '\n' + T.day + ': ' + f(r.dMax) + ' ' + T.perDay : '') + '\n';
    out.mail.href = quoteMsg ? '#paring' : 'mailto:vrprojektid@gmail.com?subject=' + encodeURIComponent(T.subject) +
      '&body=' + encodeURIComponent(body);
  }

  // Arvutuse lisamine hinnapäringu vormi
  var calcText = '', inserted = '', quoteMsg = document.getElementById('quote-msg');
  out.mail.addEventListener('click', function (e) {
    if (!quoteMsg || !calcText) return;
    e.preventDefault();
    var cur = quoteMsg.value;
    if (inserted && cur.indexOf(inserted) !== -1) {
      quoteMsg.value = cur.replace(inserted, calcText);
    } else {
      cur = cur.replace(/\s+$/, '');
      quoteMsg.value = cur ? cur + '\n\n' + calcText : calcText;
    }
    inserted = calcText;
    var formEl = document.getElementById('paring');
    formEl.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    var first = formEl.querySelector('input:not([type=hidden]):not(.hp)');
    if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 400);
  });

  form.addEventListener('input', render);
  form.addEventListener('change', render);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  render();
})();
