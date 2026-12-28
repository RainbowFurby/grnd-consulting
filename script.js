/* GRND Consulting: page examples, navigation, anchor scrolling and the contact form */

(function () {
  'use strict';

  // ============================================================
  // CONTACT FORM DELIVERY — Web3Forms access key.
  // Submissions are emailed to notification@staygrnd.xyz.
  // This key is public by design (it ships in client-side JS to every
  // visitor). Rotate it at https://web3forms.com if it ever gets abused.
  // ============================================================
  var WEB3FORMS_ACCESS_KEY = 'df93e9c5-16ce-4ac6-b250-0b9e73d2c847';

  var CONTACT_EMAIL = 'notification@staygrnd.xyz';

  // --- Respect prefers-reduced-motion ---
  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- Dynamic footer year ---
  var yearEl = document.getElementById('footerYear');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // --- Nav scroll effect ---
  var nav = document.getElementById('nav');

  function onScroll() {
    nav.classList.toggle('nav--scrolled', window.scrollY > 8);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // --- 3D hero: only with WebGL and motion allowed; otherwise the drawn example stays ---
  var hero = document.getElementById('hero');
  var sceneCanvas = document.getElementById('sceneCanvas');

  function hasWebGL() {
    try { return !!document.createElement('canvas').getContext('webgl2'); } catch (err) { return false; }
  }

  function clamp01(n) { return Math.min(1, Math.max(0, n)); }

  if (sceneCanvas && !prefersReducedMotion && hasWebGL() && !(navigator.connection && navigator.connection.saveData)) {
    hero.classList.add('has-scene');
    var beats = hero.querySelectorAll('.beat');
    var intro = hero.querySelector('.hero__inner');
    var fadeRange = [[0.3, 0.36, 0.52, 0.58], [0.74, 0.82, 2, 3]];

    var updateBeats = function () {
      if (!hero.classList.contains('has-scene')) return;
      var p = clamp01(window.scrollY / Math.max(1, hero.offsetHeight - window.innerHeight + 64));
      var show = 1 - clamp01((p - 0.14) / 0.1);
      intro.style.opacity = show;
      intro.style.visibility = show ? 'visible' : 'hidden';
      beats.forEach(function (beat, i) {
        var f = fadeRange[i];
        var o = clamp01((p - f[0]) / (f[1] - f[0])) * (1 - clamp01((p - f[2]) / (f[3] - f[2])));
        beat.style.opacity = o;
        beat.style.transform = 'translateY(' + (1 - o) * 24 + 'px)';
      });
    };
    window.addEventListener('scroll', updateBeats, { passive: true });
    updateBeats();

    var dropScene = function () {
      hero.classList.remove('has-scene');
      intro.style.opacity = intro.style.visibility = '';
    };
    var sceneScript = document.createElement('script');
    sceneScript.src = 'scene.js';
    sceneScript.onerror = dropScene;
    sceneScript.onload = function () {
      Promise.all(['500 40px Besley', '400 30px "IBM Plex Sans"', '500 30px "IBM Plex Sans"', '400 30px "IBM Plex Mono"'].map(function (font) {
        return document.fonts.load(font);
      })).catch(function () {}).then(function () {
        try {
          var scene = window.GRNDScene.start(sceneCanvas, hero, function () { hero.classList.add('scene-ready'); });
          var pause = document.getElementById('scenePause');
          pause.addEventListener('click', function () {
            var paused = pause.getAttribute('aria-pressed') !== 'true';
            pause.setAttribute('aria-pressed', String(paused));
            scene.setPlaying(!paused);
          });
        } catch (err) { dropScene(); }
      });
    };
    document.body.appendChild(sceneScript);
  }

  // --- Results: three days shrink to fifteen minutes as you scroll ---
  var scale = document.getElementById('scale');

  if (scale && !prefersReducedMotion) {
    scale.classList.add('is-scrubbed');
    scale.removeAttribute('data-reveal');
    var block = document.createElement('div');
    block.className = 'collapse';
    block.setAttribute('aria-hidden', 'true');
    block.innerHTML = '<span class="collapse__label"></span><div class="collapse__fill"><span class="collapse__label"></span></div>';
    document.getElementById('collapse').appendChild(block);
    var fill = block.querySelector('.collapse__fill');
    var labels = block.querySelectorAll('.collapse__label');
    var FINAL = 0.25 / 24;

    var updateScale = function () {
      var box = scale.getBoundingClientRect();
      var p = clamp01((-box.top + 64) / Math.max(1, box.height - window.innerHeight));
      p = clamp01((p - 0.05) / 0.8);
      var left = Math.max(FINAL, Math.pow(1 - p, 1.6));
      var hours = left * 24;
      var text = hours > 8 ? Math.ceil(hours / 8) + ' days'
        : hours > 1 ? Math.ceil(hours) + ' hours'
        : Math.max(15, Math.ceil(hours * 4) * 15) + ' min';
      fill.style.clipPath = 'inset(0 ' + (1 - left) * 100 + '% 0 0)';
      block.classList.toggle('is-final', left === FINAL);
      labels.forEach(function (label) { if (label.textContent !== text) label.textContent = text; });
    };
    window.addEventListener('scroll', updateScale, { passive: true });
    window.addEventListener('resize', updateScale);
    updateScale();
  }

  // --- Service examples stand up off the page and follow the pointer ---
  if (!prefersReducedMotion) {
    var panels = [].slice.call(document.querySelectorAll('.panel'));
    var updatePanels = function () {
      panels.forEach(function (panel) {
        var box = panel.parentNode.getBoundingClientRect();
        if (box.bottom < -200 || box.top > window.innerHeight + 200) return;
        var gone = clamp01((box.top + box.height / 2 - window.innerHeight * 0.5) / (window.innerHeight * 0.6));
        panel.style.setProperty('--in', gone.toFixed(3));
      });
    };
    document.documentElement.classList.add('has-depth');
    window.addEventListener('scroll', updatePanels, { passive: true });
    updatePanels();
    if (window.matchMedia('(hover: hover)').matches) {
      panels.forEach(function (panel) {
        panel.addEventListener('pointermove', function (e) {
          var box = panel.parentNode.getBoundingClientRect();
          panel.style.setProperty('--px', ((e.clientX - box.left) / box.width - 0.5).toFixed(3));
          panel.style.setProperty('--py', ((e.clientY - box.top) / box.height - 0.5).toFixed(3));
        });
        panel.addEventListener('pointerleave', function () {
          panel.style.setProperty('--px', 0);
          panel.style.setProperty('--py', 0);
        });
      });
    }
  }

  // --- Hero example: the invoice details move into the ledger, once ---
  function wait(ms) { return new Promise(function (done) { setTimeout(done, ms); }); }

  function money(cents) {
    return (cents / 100).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function whenSeen(el, amount, run) {
    var seen = new IntersectionObserver(function (entries) {
      if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
      seen.disconnect();
      run();
    }, { threshold: amount });
    seen.observe(el);
  }

  var canAnimate = !prefersReducedMotion && 'IntersectionObserver' in window && 'animate' in document.body;
  var demo = document.getElementById('demo');

  function moveDetail(from) {
    var to = demo.querySelector('[data-to="' + from.dataset.from + '"]');
    from.classList.add('is-read');
    if (!to.offsetParent) return Promise.resolve();
    var a = from.getBoundingClientRect();
    var b = to.getBoundingClientRect();
    var chip = document.createElement('span');
    chip.className = 'flying';
    chip.setAttribute('aria-hidden', 'true');
    chip.textContent = to.textContent;
    chip.style.fontFamily = getComputedStyle(to).fontFamily;
    document.body.appendChild(chip);
    function at(box) {
      return 'translate(' + (box.left + window.scrollX - 4) + 'px,' + (box.top + window.scrollY - 2) + 'px)';
    }
    return chip.animate(
      [{ transform: at(a) }, { transform: at(b) }],
      { duration: 800, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'both' }
    ).finished.catch(function () {}).then(function () {
      to.classList.add('is-in');
      chip.remove();
    });
  }

  function countTotal(el, start, end) {
    var began = performance.now();
    (function tick(now) {
      var t = Math.min(1, Math.max(0, (now - began) / 600));
      el.textContent = money(Math.round(start + (end - start) * (1 - Math.pow(1 - t, 3))));
      if (t < 1) requestAnimationFrame(tick);
    })(began);
  }

  if (demo && canAnimate && demo.offsetParent) {
    var total = document.getElementById('demoTotal');
    demo.classList.add('is-waiting');
    total.textContent = money(50915);
    whenSeen(demo, 0.5, function () {
      wait(600).then(function () {
        return Promise.all([].map.call(demo.querySelectorAll('[data-from]'), function (from, i) {
          return wait(i * 220).then(function () { return moveDetail(from); });
        }));
      }).then(function () {
        demo.classList.remove('is-waiting');
        demo.classList.add('is-done');
        countTotal(total, 50915, 172415);
      });
    });
  }

  // --- Bars grow when they scroll into view ---
  if (canAnimate) {
    document.querySelectorAll('[data-reveal]').forEach(function (el) {
      el.classList.add('will-reveal');
      whenSeen(el, 0.3, function () { el.classList.remove('will-reveal'); });
    });
  }

  // --- Example quotation tool ---
  var quote = document.getElementById('quote');

  if (quote) {
    quote.addEventListener('click', function (e) {
      var button = e.target.closest('[data-step]');
      if (!button) return;
      var qty = button.parentNode.querySelector('.stepper__qty');
      qty.textContent = Math.min(99, Math.max(0, Number(qty.textContent) + Number(button.dataset.step)));
      var sum = 0;
      quote.querySelectorAll('li').forEach(function (line) {
        var count = Number(line.querySelector('.stepper__qty').textContent);
        var amount = count * Number(line.dataset.price);
        line.querySelector('.quote__amount').textContent = money(amount);
        sum += amount;
      });
      document.getElementById('quoteTotal').textContent = money(sum);
    });
  }

  // --- Mobile menu ---
  var burger     = document.getElementById('burger');
  var mobileMenu = document.getElementById('mobileMenu');

  function setMenu(open) {
    mobileMenu.classList.toggle('open', open);
    nav.classList.toggle('nav--open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  burger.addEventListener('click', function () {
    setMenu(!mobileMenu.classList.contains('open'));
  });

  mobileMenu.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () { setMenu(false); });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
      setMenu(false);
      burger.focus();
    }
  });

  // --- Smooth scroll for anchor links ---
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      var href = this.getAttribute('href');
      if (href === '#') return;
      var target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        var offsetTop = target.getBoundingClientRect().top + window.scrollY - 80;
        if (prefersReducedMotion) {
          window.scrollTo({ top: offsetTop });
        } else {
          window.scrollTo({ top: offsetTop, behavior: 'smooth' });
        }
        // Move focus to section for keyboard/screen-reader users
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    });
  });

  // --- Contact form — inline validation ---
  var form = document.getElementById('contactForm');
  if (!form) return;

  var formStatus = document.getElementById('formStatus');

  var fields = {
    name:    { el: document.getElementById('name'),    error: document.getElementById('name-error') },
    email:   { el: document.getElementById('email'),   error: document.getElementById('email-error') },
    message: { el: document.getElementById('message'), error: document.getElementById('message-error') }
  };

  // Validate on blur (not on each keystroke)
  Object.values(fields).forEach(function (field) {
    field.el.addEventListener('blur', function () {
      // Leaving an empty field isn't a mistake yet; submit reports those
      if (field.el.value.trim() !== '') validateField(field);
    });

    // Clear error once user starts typing again
    field.el.addEventListener('input', function () {
      if (field.el.classList.contains('invalid')) {
        field.el.classList.remove('invalid');
        field.el.removeAttribute('aria-invalid');
        field.error.textContent = '';
      }
    });
  });

  function validateField(field) {
    var el  = field.el;
    var err = field.error;
    var val = el.value.trim();

    if (el.type === 'email') {
      if (!val) {
        setInvalid(el, err, 'Enter your email address');
        return false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
        setInvalid(el, err, 'Enter a full email address, like you@company.com');
        return false;
      }
    } else {
      if (!val) {
        setInvalid(el, err, el.id === 'name' ? 'Enter your name' : 'Tell us a little about the work');
        return false;
      }
    }

    setValid(el, err);
    return true;
  }

  function setInvalid(el, err, msg) {
    el.classList.add('invalid');
    el.setAttribute('aria-invalid', 'true');
    err.textContent = msg;
  }

  function setValid(el, err) {
    el.classList.remove('invalid');
    el.setAttribute('aria-invalid', 'false');
    err.textContent = '';
  }

  function validateAll() {
    return Object.values(fields).reduce(function (allValid, field) {
      return validateField(field) && allValid;
    }, true);
  }

  function resetFields() {
    form.reset();
    Object.values(fields).forEach(function (field) {
      field.el.classList.remove('invalid');
      field.el.removeAttribute('aria-invalid');
      field.error.textContent = '';
    });
  }

  function showStatus(kind, message) {
    formStatus.className = 'form-status ' + kind;
    formStatus.textContent = message;
    formStatus.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'nearest'
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    formStatus.className = 'form-status';
    formStatus.textContent = '';

    if (!validateAll()) {
      // Focus first invalid field
      var firstInvalid = form.querySelector('.invalid');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    // Honeypot tripped — silently accept so the bot doesn't retry.
    var honeypot = document.getElementById('botcheck');
    if (honeypot && honeypot.checked) {
      showStatus('success', "Message sent! I'll be in touch within one business day.");
      resetFields();
      return;
    }

    var btn = form.querySelector('button[type="submit"]');
    var originalText = btn.textContent;

    // No key configured yet — don't pretend the message was sent.
    if (!WEB3FORMS_ACCESS_KEY || WEB3FORMS_ACCESS_KEY === 'YOUR-ACCESS-KEY-HERE') {
      showStatus('error',
        'The contact form isn\u2019t connected yet. Please WhatsApp me at ' +
        '+60 12-627 4178 or email ' + CONTACT_EMAIL + '. I\u2019ll reply the same day.');
      return;
    }

    btn.textContent = 'Sending\u2026';
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');

    // Give up after 15s so a hung connection can't leave the button
    // stuck on "Sending…" with no way forward.
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timeout = window.setTimeout(function () {
      if (controller) controller.abort();
    }, 15000);

    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      signal: controller ? controller.signal : undefined,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        access_key: WEB3FORMS_ACCESS_KEY,
        subject: 'New enquiry from staygrnd.xyz',
        from_name: 'GRND Consulting website',
        name: fields.name.el.value.trim(),
        email: fields.email.el.value.trim(),
        message: fields.message.el.value.trim(),
        // Replies go straight to the person who filled the form in
        replyto: fields.email.el.value.trim()
      })
    })
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok, data: data };
        });
      })
      .then(function (result) {
        if (!result.ok || !result.data.success) {
          throw new Error(result.data && result.data.message || 'Submission failed');
        }
        showStatus('success', "Message sent! I'll be in touch within one business day.");
        resetFields();
      })
      .catch(function () {
        showStatus('error',
          'Something went wrong sending that. Please WhatsApp me at ' +
          '+60 12-627 4178 or email ' + CONTACT_EMAIL + ' instead.');
      })
      .then(function () {
        window.clearTimeout(timeout);
        btn.textContent = originalText;
        btn.disabled = false;
        btn.removeAttribute('aria-busy');
      });
  });

})();
