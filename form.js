/* Hinnapäringu vorm: saadab andmed Google Apps Scripti kaudu e-postile vrprojektid@gmail.com */
(function () {
  var form = document.getElementById('paring');
  if (!form || !window.fetch) return;

  var en = (document.documentElement.lang || 'et').slice(0, 2) === 'en';
  var T = en ? {
    sending: 'Sending…',
    tooBig: 'The file is larger than 10 MB. Please send it by email instead.',
    failed: 'The request could not be sent. Please email us at <a href="mailto:vrprojektid@gmail.com">vrprojektid@gmail.com</a> or call <a href="tel:+37258442933">+372 5844 2933</a>.',
    next: '/en/thank-you/'
  } : {
    sending: 'Saadan…',
    tooBig: 'Fail on suurem kui 10 MB. Palun saada see e-postiga.',
    failed: 'Päringut ei õnnestunud saata. Palun kirjuta <a href="mailto:vrprojektid@gmail.com">vrprojektid@gmail.com</a> või helista <a href="tel:+37258442933">5844 2933</a>.',
    next: '/aitah/'
  };
  var MAX = 10 * 1024 * 1024;
  var button = form.querySelector('button[type="submit"]');
  var label = button.textContent;
  var status = document.createElement('p');
  status.className = 'form-status';
  status.setAttribute('role', 'alert');
  status.hidden = true;
  button.insertAdjacentElement('afterend', status);

  function show(html) { status.innerHTML = html; status.hidden = false; }
  function busy(on) { button.disabled = on; button.textContent = on ? T.sending : label; }

  function readFile(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(String(r.result).split(',')[1] || ''); };
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    status.hidden = true;
    var data = new URLSearchParams();
    var file = null;
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.disabled) return;
      if (el.type === 'file') { if (el.files && el.files[0]) file = el.files[0]; return; }
      if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
      data.append(el.name, el.value);
    });
    if (file && file.size > MAX) { show(T.tooBig); return; }
    busy(true);
    (file ? readFile(file) : Promise.resolve(null))
      .then(function (b64) {
        if (b64) {
          data.append('_file_name', file.name);
          data.append('_file_type', file.type || 'application/octet-stream');
          data.append('_file_data', b64);
        }
        return fetch(form.action, { method: 'POST', body: data });
      })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error('send failed');
        window.location.href = T.next;
      })
      .catch(function () {
        busy(false);
        show(T.failed);
      });
  });
})();
