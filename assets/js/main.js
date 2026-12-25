// Motion Mania site — the skill's motion layer, implemented with no dependencies.
// Hero entrance and hover are CSS. This file adds the two dealt type moments:
// counter-rolls (proof figures) and word-highlight (statement).
(function () {
  'use strict';

  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  document.querySelectorAll('a[href^="http"]').forEach(function (a) {
    if (a.hostname && a.hostname !== location.hostname) {
      a.setAttribute('rel', 'noopener noreferrer');
      if (!a.hasAttribute('target')) a.setAttribute('target', '_blank');
    }
  });

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- moment 1: counter-rolls -------------------------------------------
  var facts = document.querySelector('[data-counters]');
  if (facts && !reduce && 'IntersectionObserver' in window) {
    var nums = facts.querySelectorAll('[data-count-to]');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.disconnect();
        nums.forEach(function (el) {
          var to = parseFloat(el.getAttribute('data-count-to'));
          var dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
          var start = performance.now();
          var dur = 1100;
          function tick(now) {
            var t = Math.min(1, (now - start) / dur);
            var eased = 1 - Math.pow(1 - t, 3);
            el.textContent = (to * eased).toFixed(dec);
            if (t < 1) requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        });
      });
    }, { threshold: 0.35 });
    io.observe(facts);
  }

  // ---- moment 2: word-highlight ------------------------------------------
  var statement = document.querySelector('[data-highlight]');
  if (statement) {
    var words = Array.prototype.slice.call(statement.querySelectorAll('.w'));
    if (reduce) {
      words.forEach(function (w) { w.classList.add('on'); });
    } else {
      var update = function () {
        var rect = statement.getBoundingClientRect();
        var vh = window.innerHeight;
        var from = vh * 0.86;
        var to = vh * 0.18;
        var p = (from - rect.top) / (from - to);
        if (p < 0) p = 0;
        if (p > 1) p = 1;
        var n = Math.round(p * words.length);
        words.forEach(function (w, i) { w.classList.toggle('on', i < n); });
      };
      update();
      window.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update);
    }
  }

  // ---- Holiday deal: one fixed end date for everyone; after it, the normal price shows.
  var deals = document.querySelectorAll('[data-deal-end]');
  if (deals.length) {
    var end = Date.parse(deals[0].getAttribute('data-deal-end'));
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var tick = function () {
      var left = end - Date.now();
      if (!(left > 0)) {
        document.documentElement.classList.add('deal-over');
        document.querySelectorAll('[data-deal-timer]').forEach(function (el) { el.textContent = 'ended'; });
        return false;
      }
      var total = Math.floor(left / 1000);
      var d = Math.floor(total / 86400);
      var h = Math.floor((total % 86400) / 3600);
      var m = Math.floor((total % 3600) / 60);
      var sec = total % 60;
      var text = (d > 0 ? d + 'd ' : '') + pad(h) + 'h ' + pad(m) + 'm ' + pad(sec) + 's';
      document.querySelectorAll('[data-deal-timer]').forEach(function (el) { el.textContent = text; });
      return true;
    };
    if (tick()) var dealTimer = setInterval(function () { if (!tick()) clearInterval(dealTimer); }, 1000);
  }
  // ---- Sale code: tap to copy.
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var label = btn.querySelector('span');
      var done = function (text) {
        label.textContent = text;
        setTimeout(function () { label.textContent = 'Copy'; }, 2000);
      };
      var code = btn.getAttribute('data-copy');
      var oldWay = function () { // for browsers that block the clipboard API
        var box = document.createElement('textarea');
        box.value = code;
        document.body.appendChild(box);
        box.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) {}
        box.remove();
        done(ok ? 'Copied ✓' : 'Type it');
      };
      if (!navigator.clipboard) return oldWay();
      navigator.clipboard.writeText(code).then(function () { done('Copied ✓'); }, oldWay);
    });
  });

  // ---- Holiday snow: a light canvas layer, only while the deal is on, never blocks clicks.
  var SNOW_END = Date.parse('2027-01-08T08:00:00Z');
  if (!reduce && Date.now() < SNOW_END) {
    var canvas = document.createElement('canvas');
    canvas.className = 'snow';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var flake = document.createElement('canvas'); // one soft dot, drawn once and reused
    flake.width = flake.height = 32;
    var fx = flake.getContext('2d');
    var glow = fx.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.45, 'rgba(235,244,255,.85)');
    glow.addColorStop(1, 'rgba(235,244,255,0)');
    fx.fillStyle = glow;
    fx.fillRect(0, 0, 32, 32);

    var crystal = document.createElement('canvas');
    crystal.width = crystal.height = 48;
    var cx = crystal.getContext('2d');
    cx.translate(24, 24);
    cx.strokeStyle = '#eef6ff';
    cx.lineWidth = 2.5;
    cx.lineCap = 'round';
    for (var a = 0; a < 6; a++) {
      cx.rotate(Math.PI / 3);
      cx.beginPath();
      cx.moveTo(0, 0); cx.lineTo(0, -21);
      cx.moveTo(0, -12); cx.lineTo(-6, -18);
      cx.moveTo(0, -12); cx.lineTo(6, -18);
      cx.stroke();
    }

    var w = 0, h = 0, flakes = [], last = 0;
    var make = function (y) {
      var depth = Math.random(); // far flakes are small, slow and faint
      return {
        x: Math.random() * w, y: y, size: 2 + depth * depth * 9,
        speed: 18 + depth * 55, alpha: 0.25 + depth * 0.6,
        swing: 8 + Math.random() * 22, phase: Math.random() * 6.28
      };
    };
    var size = function () {
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * ratio; canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      var want = Math.min(150, Math.round(w / 9));
      while (flakes.length < want) flakes.push(make(Math.random() * h));
      flakes.length = want;
    };
    var draw = function (now) {
      var dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      ctx.clearRect(0, 0, w, h);
      var wind = Math.sin(now / 7000) * 14;
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.speed * dt;
        f.x += wind * dt * (f.size / 8);
        var x = f.x + Math.sin(now / 1400 + f.phase) * f.swing;
        if (f.y > h + 12) { flakes[i] = f = make(-12); }
        if (f.x > w + 30) f.x = -30; else if (f.x < -30) f.x = w + 30;
        ctx.globalAlpha = f.alpha;
        if (i % 9 === 0) {
          var s = f.size + 7;
          ctx.save();
          ctx.translate(x, f.y);
          ctx.rotate(now / 2600 + f.phase);
          ctx.drawImage(crystal, -s / 2, -s / 2, s, s);
          ctx.restore();
        } else {
          ctx.drawImage(flake, x - f.size / 2, f.y - f.size / 2, f.size, f.size);
        }
      }
      requestAnimationFrame(draw); // browsers pause this in hidden tabs
    };
    size();
    window.addEventListener('resize', size);
    requestAnimationFrame(draw);
  }

})();

// 3D clip ring: a gentle turn as the section crosses the viewport.
(function () {
  var ring = document.querySelector('[data-ring]');
  if (!ring) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var stage = ring.querySelector('[data-ring-stage]');
  var update = function () {
    var r = ring.getBoundingClientRect();
    var p = (window.innerHeight - r.top) / (window.innerHeight + r.height);
    p = Math.max(0, Math.min(1, p));
    stage.style.setProperty('--spin', (-18 - p * 96) + 'deg');
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
