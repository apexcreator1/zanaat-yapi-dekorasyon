/* Zanaat Yapı Dekorasyon · sayfa davranışları (ağ isteği yok, file:// ile çalışır) */
(function () {
  'use strict';
  var html = document.documentElement;
  var cekim = /[?&]cekim/.test(location.search);

  /* ---------- Fotoğraf yuvaları: dosya varsa gösterilir, yoksa çizim kalır ---------- */
  var aciklama = window.GALERI_ACIKLAMA || {};
  function yuva(img, dolu, bos) {
    function ok() { if (img.naturalWidth) dolu(); else bos(); }
    if (img.complete && img.getAttribute('src')) ok();
    else { img.addEventListener('load', ok); img.addEventListener('error', bos); }
  }
  document.querySelectorAll('.kare').forEach(function (fig) {
    var img = fig.querySelector('img');
    var dosya = img.getAttribute('src').split('/').pop();
    var yazi = aciklama[dosya];
    if (yazi) { fig.querySelector('figcaption').textContent = yazi; img.alt = yazi; }
    yuva(img, function () { fig.classList.add('dolu'); fig.classList.remove('bos'); },
      function () { fig.classList.add('bos'); img.removeAttribute('alt'); img.style.display = 'none'; });
  });
  document.querySelectorAll('.hizmet-gorsel img, .ekip-gorsel img').forEach(function (img) {
    var et = img.parentNode.querySelector('span');
    yuva(img, function () { if (et) et.hidden = true; }, function () { img.style.display = 'none'; });
  });

  /* ---------- Büyük fotoğraf ---------- */
  var dlg = document.getElementById('buyuk');
  if (dlg && dlg.showModal) {
    var dImg = dlg.querySelector('img');
    document.querySelectorAll('.kare-ac').forEach(function (b) {
      b.addEventListener('click', function () {
        var img = b.querySelector('img');
        if (!img.naturalWidth) return;
        dImg.src = img.src; dImg.alt = img.alt || '';
        dlg.showModal();
      });
    });
    dlg.querySelector('.buyuk-kapat').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }

  /* ---------- Teklif formu (yalnız görünüm, gönderim yok) ---------- */
  var form = document.getElementById('teklif-form');
  if (form) {
    var hIs = document.getElementById('hata-is'), hTel = document.getElementById('hata-tel'), tel = document.getElementById('tel');
    var sonuc = document.getElementById('form-sonuc');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var isSecili = !!form.querySelector('input[name="is"]:checked');
      var telOk = tel.value.replace(/\D/g, '').length >= 10;
      hIs.hidden = isSecili; hTel.hidden = telOk;
      tel.setAttribute('aria-invalid', telOk ? 'false' : 'true');
      if (!isSecili) { form.querySelector('input[name="is"]').focus(); return; }
      if (!telOk) { tel.focus(); return; }
      sonuc.hidden = false; sonuc.focus();
    });
    form.addEventListener('change', function (e) { if (e.target.name === 'is') hIs.hidden = true; });
  }

  /* ---------- İmza sahnesi ---------- */
  if (!html.classList.contains('uc-boyut')) return;

  function sabiteDon() {
    html.classList.remove('uc-boyut'); html.classList.add('sabit');
    if (window.ScrollTrigger) ScrollTrigger.getAll().forEach(function (t) { t.kill(); });
  }

  var tuval = document.querySelector('.sahne-tuval');
  var s = document.createElement('script');
  s.src = 'assets/js/sahne.js';
  s.onerror = sabiteDon;
  s.onload = function () {
    if (!window.gsap || !window.ScrollTrigger || !window.ZanaatSahne) return sabiteDon();
    try { kur(); } catch (err) { sabiteDon(); }
  };
  // gsap 'defer' ile yüklenir; DOM hazır olunca sahneyi çağır
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(s); });
  else document.body.appendChild(s);

  function kur() {
    gsap.registerPlugin(ScrollTrigger);
    var dar = function () { return window.innerWidth < 820; };
    var sahne = ZanaatSahne.baslat(tuval, {
      mobil: dar() || matchMedia('(pointer:coarse)').matches,
      dar: dar(),
      kaydir: function (w, h) { return w < 820 ? [0, 0.15] : [0.2, 0.05]; }
    });

    var etiketler = {};
    document.querySelectorAll('.etiketler [data-et]').forEach(function (el) { etiketler[el.getAttribute('data-et')] = el; });
    var lejant = document.querySelectorAll('.lejant [data-l]');
    var lejantKutu = document.querySelector('.lejant');
    var EVRE = ZanaatSahne.EVRE;
    var sonW = 0, sonH = 0;

    function boyutla() {
      var w = tuval.clientWidth, h = tuval.clientHeight;
      // telefonda adres çubuğu oynayınca yeniden kurma
      if (w === sonW && Math.abs(h - sonH) < 140) return;
      sonW = w; sonH = h;
      sahne.boyut(w, h);
      ciz(durum.p);
    }

    function ciz(p) {
      var r = sahne.ciz(p);
      if (!r) return;
      var gor = Math.min(1, Math.max(0, (p - 0.885) / 0.045));
      var W = tuval.clientWidth;
      for (var k in etiketler) {
        var el = etiketler[k], xy = r.etiket[k];
        if (!xy) continue;
        var x = Math.min(Math.max(xy[0] - 9, 8), W - el.offsetWidth - 8);
        el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + (xy[1] - el.offsetHeight / 2).toFixed(1) + 'px,0)';
        el.style.opacity = gor;
      }
      var aktif = p < EVRE.siva[0] ? 'orgu' : p < EVRE.seramik[0] ? 'siva' : p < EVRE.kesit[0] ? 'seramik' : 'kesit';
      lejant.forEach(function (l) { l.classList.toggle('on', l.getAttribute('data-l') === aktif); });
      lejantKutu.style.opacity = Math.min(1, Math.max(0, (p - 0.07) / 0.04));
    }

    var durum = { p: 0 };
    var tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '#sahne', start: 'top top', end: 'bottom bottom', scrub: cekim ? true : 0.7 },
      onUpdate: function () { ciz(durum.p); }
    });
    tl.to(durum, { p: 1, duration: 1 }, 0);
    tl.to('.giris', { autoAlpha: 0, y: -28, duration: 0.04 }, 0.05);
    var evreler = [['orgu', 0.10, 0.39], ['siva', 0.43, 0.56], ['seramik', 0.60, 0.80], ['kesit', 0.85, null]];
    evreler.forEach(function (e) {
      var el = '.evre[data-evre="' + e[0] + '"] .evre-metin';
      tl.fromTo(el, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.03, immediateRender: false }, e[1]);
      if (e[2]) tl.to(el, { autoAlpha: 0, y: -24, duration: 0.03 }, e[2]);
    });

    window.addEventListener('resize', boyutla);
    sonW = 0; boyutla();
    ciz(0);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
})();
