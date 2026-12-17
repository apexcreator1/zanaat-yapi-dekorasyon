/* Zanaat Yapı Dekorasyon · sayfa davranışları (ağ isteği yok, file:// ile çalışır) */
(function () {
  'use strict';
  var html = document.documentElement;
  var cekim = /[?&]cekim/.test(location.search);

  /* ---------- Fotoğraf yuvaları: dosya varsa gösterilir, yoksa çizim kalır ---------- */
  var aciklama = window.GALERI_ACIKLAMA || {};
  var ornekler = window.ORNEK_GORSEL || [];
  /* Örnek (internetten alınmış) görsel mi? Listede adı geçen dosya "Örnek görsel" etiketi taşır. */
  function ornekMi(img) {
    var yol = img.getAttribute('src').replace(/^.*fotograflar\//, '');
    return ornekler.indexOf(yol) > -1;
  }
  function ornekAlt(img) {
    if (img.alt && img.alt.indexOf('Örnek görsel') !== 0) img.alt = 'Örnek görsel: ' + img.alt;
  }
  function yuva(img, dolu, bos) {
    function ok() { if (img.naturalWidth) dolu(); else bos(); }
    if (img.complete && img.getAttribute('src')) ok();
    else { img.addEventListener('load', ok); img.addEventListener('error', bos); }
  }
  document.querySelectorAll('.kare').forEach(function (fig) {
    var img = fig.querySelector('img');
    var dosya = img.getAttribute('src').split('/').pop();
    var yazi = aciklama[dosya];
    var ornek = ornekMi(img);
    if (yazi) { fig.querySelector('figcaption').textContent = yazi; img.alt = yazi; }
    if (ornek) ornekAlt(img);
    yuva(img, function () { fig.classList.add('dolu'); fig.classList.remove('bos'); if (ornek) fig.classList.add('ornek'); },
      function () { fig.classList.add('bos'); fig.classList.remove('ornek'); img.removeAttribute('alt'); img.style.display = 'none'; });
  });
  document.querySelectorAll('.hizmet-gorsel img, .ekip-gorsel img').forEach(function (img) {
    var kutu = img.parentNode, et = kutu.querySelector('span');
    var ornek = ornekMi(img);
    if (ornek) ornekAlt(img);
    yuva(img, function () { if (et) et.hidden = true; if (ornek) kutu.classList.add('ornek'); },
      function () { img.style.display = 'none'; });
  });

  /* ---------- Büyük fotoğraf ---------- */
  var dlg = document.getElementById('buyuk');
  if (dlg && dlg.showModal) {
    var dImg = dlg.querySelector('img'), dNot = dlg.querySelector('.buyuk-not');
    document.querySelectorAll('.kare-ac').forEach(function (b) {
      b.addEventListener('click', function () {
        var img = b.querySelector('img');
        if (!img.naturalWidth) return;
        dImg.src = img.src; dImg.alt = img.alt || '';
        if (dNot) dNot.hidden = !b.parentNode.classList.contains('ornek');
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
    var EVRE = ZanaatSahne.EVRE, GRUP = ZanaatSahne.GRUP;
    var adlar = {}, grupSon = {};
    lejant.forEach(function (l) { adlar[l.getAttribute('data-l')] = l.textContent; });
    var v = EVRE.villa, vLen = v[1] - v[0], sonBas = v[0] + vLen * 0.48;
    // Her iş adımının etiketi kendi aşaması bitene kadar (ve o aşamada durulurken) ekranda kalır
    GRUP.forEach(function (g) { g[1].forEach(function (k) { grupSon[k] = g[0] === 'villa' ? sonBas - 0.004 : g[3]; }); });
    var sonW = 0, sonH = 0, sonAktif = null;
    var kenet = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
    var yer = [];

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
      // Bitmiş evde bütün ustaların işi aynı anda işaretlenir
      var son = kenet((p - sonBas) / (vLen * 0.2));
      yer.length = 0;
      for (var k in etiketler) {
        var el = etiketler[k], cifte = r.etiket[k], e = EVRE[k];
        if (!cifte || !e) continue;
        var len = e[1] - e[0], gir = Math.max(len * 0.15, 0.008);
        var kendi = Math.min(kenet((p - e[0] - len * 0.1) / gir), kenet((grupSon[k] + 0.015 - p) / 0.012));
        var j = son > 0 ? 1 : 0, op = son > 0 ? son : kendi, xy = cifte[j];
        var ic = xy && xy[2] && xy[0] > -20 && xy[0] < W + 20 && xy[1] > 40 && xy[1] < H - 20;
        if (!ic) op = 0;
        if (op <= 0) { if (el.style.opacity !== '0') el.style.opacity = 0; continue; }
        var ew = el.offsetWidth, eh = el.offsetHeight;
        yer.push({ el: el, op: op, x: Math.min(Math.max(xy[0] - 9, 8), W - ew - 8), y: xy[1] - eh / 2, w: ew, h: eh });
      }
      // Aynı anda birkaç etiket varsa üst üste binmesin: çakışanı aşağı kaydır
      yer.sort(function (a, b) { return a.y - b.y; });
      for (var i = 0; i < yer.length; i++) {
        var a = yer[i];
        for (var t = 0; t < i; t++) {
          var b = yer[t];
          if (a.x < b.x + b.w + 4 && b.x < a.x + a.w + 4 && a.y < b.y + b.h + 4 && b.y < a.y + a.h + 4) a.y = b.y + b.h + 4;
        }
        a.el.style.transform = 'translate3d(' + a.x.toFixed(1) + 'px,' + a.y.toFixed(1) + 'px,0)';
        a.el.style.opacity = a.op.toFixed(3);
      }
      // Alt gösterge: 4 aşama, biten dolu, şimdiki vurgulu
      var ai = -1;
      for (var g = 0; g < GRUP.length; g++) if (p > GRUP[g][2] + 0.0005) ai = g;
      if (ai !== sonAktif) {
        sonAktif = ai;
        lejant.forEach(function (l, li) {
          l.classList.toggle('on', li === ai);
          l.classList.toggle('bitti', li < ai);
        });
        if (lejantAd) lejantAd.textContent = ai >= 0 ? adlar[GRUP[ai][0]] : '';
      }
      lejantKutu.style.opacity = kenet((p - GRUP[0][2] + 0.01) / 0.02);
    }

    var durum = { p: 0 };
    // Yazılar ve giriş metni duraklı bir zaman çizelgesinde; kaydırmaya bağlı değil
    var tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    tl.to({}, { duration: 1 }, 0);
    tl.to('.giris', { autoAlpha: 0, y: -28, duration: 0.03 }, 0.012);
    // Her aşamanın yazısı o aşamada durulurken ekranda kalır, bir sonrakine geçerken çekilir
    GRUP.forEach(function (gr, gi) {
      var k = gr[0], g0 = gr[2], g1 = gr[3], el = '.evre[data-evre="' + k + '"] .evre-metin';
      var gir = gi === 0 ? g0 + 0.01 : g0 + 0.022;
      tl.fromTo(el, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.03, immediateRender: false }, gir);
      if (k !== 'villa') tl.to(el, { autoAlpha: 0, y: -24, duration: 0.02 }, g1 + 0.002);
    });
    function goster() { tl.progress(durum.p); ciz(durum.p); }

    /* ---- Kısa, kilitsiz sahne: normal kaydırmaya bağlı, 3 aşama ----
       Sahne bölümü telefonda 2,5, masaüstünde 2,4 ekran boyu; yapışkan kısım ekranda kalırken
       kaydırma ev yapımını ilerletir. Kaydırma hiç tutulmaz; hızlı kaydırmada sahne kısa bir
       yumuşatmayla yetişir (atlama yok). Kaydırmanın son %12'sinde bitmiş villa durur. */
    var DUR = [0].concat(GRUP.map(function (g) { return g[3]; }));
    var BITIS = 0.88;
    var kutu = document.getElementById('sahne');
    var yetis = gsap.quickTo(durum, 'p', { duration: 0.4, ease: 'power2.out', onUpdate: function () { goster(); isaretle(); } });
    function isaretle() {
      var a = 0;
      for (var i = 1; i < DUR.length; i++) if (durum.p >= DUR[i] - 0.002) a = i;
      kutu.setAttribute('data-adim', a); kutu.setAttribute('data-p', durum.p.toFixed(3));
    }
    function hedefP() {
      var r = kutu.getBoundingClientRect(), yol = kutu.offsetHeight - window.innerHeight;
      if (yol <= 0) return r.top < 0 ? 1 : 0;
      return kenet(kenet(-r.top / yol) / BITIS);
    }
    function kaydi() { yetis(hedefP()); }
    window.addEventListener('scroll', kaydi, { passive: true });

    window.addEventListener('resize', boyutla);
    window.addEventListener('resize', kaydi);
    sonW = 0; boyutla();
    durum.p = hedefP(); goster(); isaretle();
  }
})();
