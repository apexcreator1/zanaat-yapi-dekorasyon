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
    var hTel = document.getElementById('hata-tel'), tel = document.getElementById('tel');
    var sonuc = document.getElementById('form-sonuc');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var telOk = tel.value.replace(/\D/g, '').length >= 10;
      hTel.hidden = telOk;
      tel.setAttribute('aria-invalid', telOk ? 'false' : 'true');
      if (!telOk) { tel.focus(); return; }
      sonuc.hidden = false; sonuc.focus();
    });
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
    var lejantAd = document.querySelector('.lejant-ad');
    var EVRE = ZanaatSahne.EVRE, SIRA = ZanaatSahne.SIRA;
    var adlar = {};
    lejant.forEach(function (l) { adlar[l.getAttribute('data-l')] = l.textContent; });
    var sonW = 0, sonH = 0, sonAktif = null;
    var kenet = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };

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
      var W = tuval.clientWidth, H = tuval.clientHeight;
      var v = EVRE.villa, vLen = v[1] - v[0];
      // Bitmiş evde bütün ustaların işi aynı anda işaretlenir
      var son = kenet((p - (v[0] + vLen * 0.48)) / (vLen * 0.2));
      for (var k in etiketler) {
        var el = etiketler[k], cifte = r.etiket[k], e = EVRE[k];
        if (!cifte || !e) continue;
        var len = e[1] - e[0];
        // Kendi aşamasında: gelir, bekler, gider
        var kendi = Math.min(kenet((p - (e[0] + len * 0.12)) / (len * 0.12)), kenet((e[1] - p) / (len * 0.12)));
        var j = son > 0 ? 1 : 0, op = son > 0 ? son : kendi, xy = cifte[j];
        var ic = xy && xy[2] &&xy[0] > -20 && xy[0] < W + 20 && xy[1] > 40 && xy[1] < H - 20;
        if (!ic) op = 0;
        if (op <= 0) { if (el.style.opacity !== '0') el.style.opacity = 0; continue; }
        var x = Math.min(Math.max(xy[0] - 9, 8), W - el.offsetWidth - 8);
        el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + (xy[1] - el.offsetHeight / 2).toFixed(1) + 'px,0)';
        el.style.opacity = op.toFixed(3);
      }
      // Alt gösterge: biten aşamalar dolu, şimdiki vurgulu
      var aktif = null;
      for (var i = 0; i < SIRA.length; i++) if (p >= EVRE[SIRA[i]][0]) aktif = SIRA[i];
      if (aktif !== sonAktif) {
        sonAktif = aktif;
        var ai = SIRA.indexOf(aktif);
        lejant.forEach(function (l) {
          var li = SIRA.indexOf(l.getAttribute('data-l'));
          l.classList.toggle('on', li === ai);
          l.classList.toggle('bitti', li < ai);
        });
        if (lejantAd) lejantAd.textContent = aktif ? adlar[aktif] : '';
      }
      lejantKutu.style.opacity = kenet((p - EVRE.temel[0] + 0.01) / 0.02);
    }

    var durum = { p: 0 };
    var tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '#sahne', start: 'top top', end: 'bottom bottom', scrub: cekim ? true : 0.7 },
      onUpdate: function () { ciz(durum.p); }
    });
    tl.to(durum, { p: 1, duration: 1 }, 0);
    tl.to('.giris', { autoAlpha: 0, y: -28, duration: 0.018 }, 0.014);
    // Her aşamanın yazısı kendi diliminde görünür; son yazı sayfa sonuna kadar kalır
    SIRA.forEach(function (k) {
      var e = EVRE[k], len = e[1] - e[0], el = '.evre[data-evre="' + k + '"] .evre-metin';
      var gir = k === 'villa' ? e[0] + len * 0.4 : e[0] + len * 0.06;
      tl.fromTo(el, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: Math.min(0.016, len * 0.2), immediateRender: false }, gir);
      if (k !== 'villa') tl.to(el, { autoAlpha: 0, y: -24, duration: Math.min(0.014, len * 0.18) }, e[1] - len * 0.2);
    });

    window.addEventListener('resize', boyutla);
    sonW = 0; boyutla();
    ciz(0);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
})();
