(function () {
  var body = document.body;

  function showApp() {
    body.classList.remove('show-landing');
    window.scrollTo(0, 0);
    if (location.hash !== '#app') history.replaceState(null, '', '#app');
    window.dispatchEvent(new Event('resize'));
  }

  function showLanding() {
    body.classList.add('show-landing');
    history.replaceState(null, '', location.pathname);
    window.scrollTo(0, 0);
  }

  if (location.hash === '#app' || localStorage.getItem('certificates_saas_token')) {
    body.classList.remove('show-landing');
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-lp]');
    if (!t) return;
    var action = t.getAttribute('data-lp');
    if (action === 'start') showApp();
    if (action === 'login') {
      var open = document.getElementById('authOpenBtn');
      if (open) open.click();
    }
    if (action === 'register') {
      showApp();
      var o = document.getElementById('authOpenBtn');
      var sw = document.getElementById('authSwitchBtn');
      if (o) o.click();
      if (sw) sw.click();
    }
  });

  var landing = document.getElementById('landing');
  var themeBtn = document.getElementById('lpThemeBtn');
  function applyTheme(t) {
    landing.classList.toggle('light', t === 'light');
    themeBtn.textContent = t === 'light' ? '☀️' : '🌙';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'light' ? '#f8fafc' : '#1e3a8a');
  }
  applyTheme(localStorage.getItem('landing_theme') === 'light' ? 'light' : 'dark');
  themeBtn.addEventListener('click', function () {
    var next = landing.classList.contains('light') ? 'dark' : 'light';
    localStorage.setItem('landing_theme', next);
    applyTheme(next);
  });

  var home = document.getElementById('homeBtn');
  if (home) home.addEventListener('click', showLanding);

  fetch('/api/billing/plans')
    .then(function (r) { return r.json(); })
    .then(function (d) {
      var wrap = document.getElementById('lpPlans');
      var plans = (d && d.plans) || [];
      if (!plans.length) { wrap.innerHTML = '<p class="lp-muted">تواصل معنا لمعرفة الباقات.</p>'; return; }
      wrap.innerHTML = '';
      plans.forEach(function (p, i) {
        var card = document.createElement('div');
        card.className = 'lp-plan' + (i === 1 ? ' featured' : '');
        var days = p.duration_days;
        var dur = days >= 360 ? 'سنة' : days >= 28 ? (Math.round(days / 30) === 1 ? 'شهر' : Math.round(days / 30) + ' أشهر') : days + ' يومًا';
        var h = document.createElement('h3'); h.textContent = p.name_ar;
        var pr = document.createElement('div'); pr.className = 'lp-price';
        pr.textContent = Number(p.amount_dzd).toLocaleString('ar-DZ') + ' دج';
        var per = document.createElement('small'); per.textContent = ' / ' + dur; pr.appendChild(per);
        var desc = document.createElement('p'); desc.textContent = p.description_ar;
        var ul = document.createElement('ul');
        ['حتى ' + p.max_batch_size + ' شهادة في الدفعة', 'طباعة وتصدير PDF', 'حفظ سحابي'].forEach(function (x) {
          var li = document.createElement('li'); li.textContent = x; ul.appendChild(li);
        });
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'btn ' + (i === 1 ? 'btn-primary' : 'btn-outline');
        b.setAttribute('data-lp', 'register'); b.textContent = 'اشترك الآن';
        [h, pr, desc, ul, b].forEach(function (n) { card.appendChild(n); });
        wrap.appendChild(card);
      });
    })
    .catch(function () {
      var wrap = document.getElementById('lpPlans');
      if (wrap) wrap.innerHTML = '<p class="lp-muted">تعذّر تحميل الباقات حاليًا.</p>';
    });
})();
