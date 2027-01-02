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

  function clamp01(n) { return Math.min(1, Math.max(0, n)); }
  function between(p, from, to) { var x = clamp01((p - from) / (to - from)); return x * x * (3 - 2 * x); }

  var canMove = !prefersReducedMotion && !(navigator.connection && navigator.connection.saveData);

  // --- Opening film: frames rendered in Blender, drawn to match the scroll position.
  //     At the top of the page a second set of frames loops, so the papers keep drifting. Without it the first frame stays as a still picture. See film/README.md ---
  var hero = document.getElementById('hero');
  var filmCanvas = document.getElementById('film');

  if (filmCanvas && canMove && filmCanvas.getContext) {
    var FILMS = { desk: { count: 90, loop: 96, w: 1600, h: 900 }, phone: { count: 72, loop: 96, w: 800, h: 1200 } };
    var ctx = filmCanvas.getContext('2d', { alpha: false });
    var poster = document.getElementById('filmPoster');
    var intro = hero.querySelector('.hero__inner');
    var introText = hero.querySelector('.hero__text');
    var beats = hero.querySelectorAll('.beat');
    // on touch the page already moves smoothly, so the film follows the finger closely
    var follow = window.matchMedia && window.matchMedia('(pointer: coarse)').matches ? 20 : 9;
    var stage = hero.querySelector('.hero__stage'), wordsEnd = 0, stageHeight = 1;
    var beatTimes = [[0.2, 0.27, 0.54, 0.6], [0.72, 0.8, 2, 3]];
    var LOOP_FPS = 20;
    var pause = document.getElementById('filmPause');
    var film = null, frames = [], drift = [], shown = null, at = -1, ticking = 0, lastTick = 0;
    var phase = 0, driftReady = false, paused = false;

    hero.classList.add('has-film');

    // A few film frames first so early scrolling works, then the drifting papers, then the rest.
    var loadFilm = function (name, large) {
      film = FILMS[name]; film.name = name; film.large = large; frames = []; drift = []; shown = null; phase = 0; driftReady = false;
      var order = [], queued = {}, active = film, next = 0, coarse = 0, half = film.loop / 2;
      var add = function (folder, list, count, step) {
        for (var i = 0; i < count; i += step) {
          var url = 'film/' + folder + (large ? '-large' : '') + '/' + (i < 10 ? '0' : '') + i + '.webp';
          if (!queued[url]) { queued[url] = 1; order.push({ url: url, list: list, i: i }); }
        }
      };
      add(name, frames, film.count, 8);
      add(name + '-drift', drift, film.loop, 2);
      add(name + '-drift', drift, film.loop, 1);
      [4, 2, 1].forEach(function (step) { add(name, frames, film.count, step); });
      var loadNext = function () {
        if (film !== active || next >= order.length) return;
        var item = order[next++];
        var keep = function (picture) {
          if (film !== active) return;
          item.list[item.i] = picture;
          if (item.list === drift && item.i % 2 === 0 && ++coarse === half) driftReady = true;
          queue(); loadNext();
        };
        if (canUnpack) {
          fetch(item.url).then(function (res) { if (!res.ok) throw res.status; return res.blob(); }).then(keep).catch(loadNext);
        } else {
          loadImage(item.url, keep, loadNext);
        }
      };
      for (var n = 0; n < 6; n++) loadNext();
    };

    var loadImage = function (url, done, failed) {
      var img = new Image();
      img.decoding = 'async';
      img.onload = function () {
        var ready = function () { done(img); };
        if (img.decode) img.decode().then(ready, ready); else ready();
      };
      img.onerror = failed;
      img.src = url;
    };

    // Unpacking a large picture takes longer than drawing it, so the next few frames are unpacked in the
    // background and only a handful are kept in memory.
    var canUnpack = window.fetch && window.createImageBitmap && location.protocol.indexOf('http') === 0;
    var open = [], KEEP = 14;
    var unpack = function (list, i) {
      var blob = list[i];
      if (!blob || blob instanceof Image) return;
      for (var n = 0; n < open.length; n++) {
        if (open[n].blob === blob) { open.push(open.splice(n, 1)[0]); return; }
      }
      var entry = { blob: blob, list: list, i: i, picture: null };
      open.push(entry);
      while (open.length > KEEP) {
        var old = open.shift();
        if (old.picture) old.picture.close();
        old.gone = true;
      }
      createImageBitmap(blob).then(function (picture) {
        if (entry.gone) { picture.close(); return; }
        entry.picture = picture; queue();
      }, function () {
        // this browser can't unpack it in the background: let an ordinary image do it
        loadImage(URL.createObjectURL(blob), function (img) { if (list[i] === blob) list[i] = img; queue(); }, function () {});
      });
    };

    var nearest = function (list, i, count) {
      for (var d = 0; d < count; d++) {
        if (list[i - d]) return i - d;
        if (list[i + d]) return i + d;
      }
      return -1;
    };

    // The picture to show for frame i, while getting the ones after it ready. `step` is how far each new picture moves on.
    var pick = function (list, i, count, step) {
      var loaded = nearest(list, i, count);
      if (loaded < 0) return null;
      if (list[loaded] instanceof Image) return list[loaded];
      for (var n = 5; n >= 0; n--) {
        var ahead = i + Math.round(step * n);
        ahead = list === drift ? (ahead % count + count) % count : Math.max(0, Math.min(count - 1, ahead));
        unpack(list, nearest(list, ahead, count));
      }
      var best = null, gap = shown ? 9 : count;
      open.forEach(function (entry) {
        var d = Math.abs(entry.i - i);
        if (list === drift) d = Math.min(d, count - d);
        if (entry.picture && entry.list === list && d < gap) { gap = d; best = entry.picture; }
      });
      return best;
    };

    var drawFrame = function (img, p) {
      var w = filmCanvas.width, h = filmCanvas.height, k = Math.max(w / film.w, h / film.h);
      var dw = film.w * k, dh = film.h * k, phone = film.name === 'phone';
      var fx = phone ? 0.5 : 0.8 - 0.3 * between(p, 0.05, 0.35), fy = phone ? 0.6 : 0.9 - 0.3 * between(p, 0.3, 0.9);
      var x = (w - dw) * fx, y = (h - dh) * fy;
      if (phone) {
        // start with the pages just under the buttons, then lift them into view as the words leave
        var ratio = h / filmCanvas.clientHeight;
        var words = wordsEnd * ratio;
        y += Math.max(0, words - (y + dh * 0.5)) * (1 - between(p, 0.1, 0.25));
        if (y > 0) { // continue the empty backdrop above the frame as a mirror image
          ctx.save(); ctx.scale(1, -1); ctx.drawImage(img, x, -y - 1, dw, dh); ctx.restore();
        }
      }
      ctx.drawImage(img, x, y, dw, dh);
    };

    var drawFilm = function (now) {
      ticking = 0;
      var box = hero.getBoundingClientRect();
      var to = clamp01((64 - box.top) / Math.max(1, box.height - stageHeight));
      if (at === 1 && to === 1 && shown) return; // scrolled past
      var dt = Math.min(0.05, (now - lastTick) / 1000 || 0.016); lastTick = now;
      var drifting = to < 0.002 && at <= 0.002 && driftReady && !paused;
      if (drifting) {
        phase = (phase + dt * LOOP_FPS) % film.loop;
      } else if (phase && to >= 0.002) {
        // scrolling began mid-drift: hurry the papers back to the film's first frame by the shorter way round
        var ahead = phase > film.loop / 2, left = ahead ? film.loop - phase : phase;
        var step = Math.max(dt * LOOP_FPS * 3, left * (1 - Math.exp(-dt * 16)));
        phase = left <= step ? 0 : (phase + (ahead ? step : -step)) % film.loop;
      }
      at = at < 0 ? to : phase ? 0 : at + (to - at) * (1 - Math.exp(-dt * follow));
      if (!phase && Math.abs(to - at) < 0.0005) at = to;

      var gone = between(at, 0.04, 0.13);
      intro.style.opacity = 1 - gone;
      intro.style.visibility = gone < 1 ? 'visible' : 'hidden';
      beats.forEach(function (beat, i) {
        var t = beatTimes[i], o = between(at, t[0], t[1]) * (1 - between(at, t[2], t[3]));
        beat.style.opacity = o;
        beat.style.transform = 'translateY(' + (1 - o) * 24 + 'px)';
      });

      if (pause) pause.classList.toggle('is-shown', driftReady && at < 0.03);

      var last = film.count - 1, frame = function (p) { return Math.round(clamp01(p / 0.94) * last); };
      var here = frame(at), away = frame(to) - here;
      if (drifting || phase) unpack(frames, 0); // ready for the hand-over
      var img = phase
        ? pick(drift, Math.floor(phase), film.loop, to < 0.002 ? 1 : phase > film.loop / 2 ? 4 : -4)
        : pick(frames, here, film.count, away ? (away > 0 ? 1 : -1) * Math.max(1, Math.abs(away) / 6) : 0);
      if (!img && !shown && poster.complete && poster.naturalWidth && poster.currentSrc.indexOf(film.name) > 0) img = poster;
      if (img && (img !== shown || (at !== to && at < 0.36))) { drawFrame(img, at); shown = img; }
      if (at !== to || phase && to >= 0.002 || drifting && !document.hidden) queue();
    };
    var queue = function () { if (!ticking) ticking = requestAnimationFrame(drawFilm); };

    var fitFilm = function () {
      stageHeight = stage.offsetHeight;
      wordsEnd = introText.offsetTop + introText.offsetHeight + 12;
      var w = filmCanvas.clientWidth, h = filmCanvas.clientHeight;
      var ratio = window.devicePixelRatio || 1;
      var name = window.innerWidth <= window.innerHeight ? 'phone' : 'desk', size = FILMS[name];
      // sharp screens get the larger frames: only where the small ones would be visibly stretched
      var large = Math.max(w / size.w, h / size.h) * ratio > 1.1;
      var scale = Math.min(ratio, 2, (large ? 2560 : 1920) / w);
      filmCanvas.width = Math.round(w * scale); filmCanvas.height = Math.round(h * scale);
      if (!film || film.name !== name || large && !film.large) loadFilm(name, large);
      shown = null; queue();
    };
    var lastWidth = 0;
    window.addEventListener('resize', function () {
      // phones resize when the browser bars slide away; only a real change needs a redraw
      if (window.innerWidth === lastWidth && Math.abs(filmCanvas.clientHeight * (filmCanvas.width / filmCanvas.clientWidth) - filmCanvas.height) < 2) return;
      lastWidth = window.innerWidth; fitFilm();
    });
    window.addEventListener('scroll', queue, { passive: true });
    document.addEventListener('visibilitychange', queue);
    if (pause) pause.addEventListener('click', function () {
      paused = !paused;
      pause.setAttribute('aria-pressed', String(paused));
      queue();
    });
    poster.addEventListener('load', queue);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitFilm);
    fitFilm();
  }

  // --- Section hand-over: the next section slides over the last one once 30% of it would be in view ---
  if (canMove && window.CSS && CSS.supports('overflow', 'clip')) {
    [].forEach.call(document.querySelectorAll('.handover'), function (handover) {
      var leaving = handover.querySelector('.handover__out');
      var arriving = handover.querySelector('.handover__in > .container');
      var anchor = handover.querySelector('.handover__anchor');
      var tall = handover.classList.contains('handover--tall'); // scrolls on, so it needn't fit one screen
      var shown30 = function () {
        var seen = window.innerHeight - anchor.getBoundingClientRect().top >= (window.innerHeight - 64) * 0.3;
        handover.classList.toggle('is-in', seen);
        if (seen) handover.classList.remove('will-fade');
      };
      var stageHandover = function () {
        var room = window.innerHeight - 64;
        handover.classList.toggle('is-staged', window.innerWidth >= 900 && (tall || arriving.offsetHeight + 96 <= room));
        // a section taller than the screen is read to its end before it is held in place
        handover.style.setProperty('--out-top', Math.min(64, window.innerHeight - leaving.offsetHeight) + 'px');
        shown30();
      };
      handover.classList.add('will-fade');
      stageHandover();
      window.addEventListener('resize', stageHandover);
      window.addEventListener('scroll', shown30, { passive: true });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(stageHandover);
    });
  }

  // --- Client stories in 3D: only with WebGL and motion allowed; otherwise the drawings stay ---
  function hasWebGL() {
    try { return !!document.createElement('canvas').getContext('webgl2'); } catch (err) { return false; }
  }

  // Small screens have no room for words, scene and panel together, so they keep the drawings.
  var stories = [].slice.call(document.querySelectorAll('.story__track'));

  if (stories.length && canMove && window.innerHeight >= 600 && window.innerWidth >= 360 && hasWebGL()) {
    // Reserve the height now, so links and scroll position don't shift later.
    stories.forEach(function (el) { el.classList.add('is-story'); });
    var dropStories = function () { stories.forEach(function (el) { el.classList.remove('is-story'); }); };
    var sceneScript = document.createElement('script');
    sceneScript.src = 'scene.js';
    sceneScript.onerror = dropStories;
    sceneScript.onload = function () {
      Promise.all([document.fonts.load('500 30px "IBM Plex Sans"')]).catch(function () {}).then(function () {
        try {
          window.GRNDScene.startHome(document.getElementById('storyHome'));
          window.GRNDScene.startAudit(document.getElementById('storyAudit'));
        } catch (err) { dropStories(); }
      });
    };
    document.body.appendChild(sceneScript);
  }

  // --- Service examples stand up off the page and follow the pointer ---
  if (!prefersReducedMotion) {
    var panels = [].slice.call(document.querySelectorAll('.panel'));
    var updatePanels = function () {
      var boxes = panels.map(function (panel) { return panel.parentNode.getBoundingClientRect(); }); // measure all, then change all
      panels.forEach(function (panel, i) {
        var box = boxes[i];
        if (box.bottom < -200 || box.top > window.innerHeight + 200) return;
        var gone = clamp01((box.top + box.height / 2 - window.innerHeight * 0.5) / (window.innerHeight * 0.6));
        panel.style.setProperty('--in', gone.toFixed(3));
      });
    };
    document.documentElement.classList.add('has-depth');
    window.addEventListener('scroll', updatePanels, { passive: true });
    // the panels also move while their section slides in, with no scrolling
    var slideIn = document.querySelector('.handover--tall .handover__in');
    var sliding = 0;
    if (slideIn) slideIn.addEventListener('transitionrun', function (e) {
      if (e.target !== slideIn) return;
      cancelAnimationFrame(sliding);
      var until = performance.now() + 1000;
      (function follow() {
        updatePanels();
        if (performance.now() < until) sliding = requestAnimationFrame(follow);
      })();
    });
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

  // --- Shared helpers ---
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
      showStatus('success', "Message sent! We'll be in touch within one business day.");
      resetFields();
      return;
    }

    var btn = form.querySelector('button[type="submit"]');
    var originalText = btn.textContent;

    // No key configured yet — don't pretend the message was sent.
    if (!WEB3FORMS_ACCESS_KEY || WEB3FORMS_ACCESS_KEY === 'YOUR-ACCESS-KEY-HERE') {
      showStatus('error',
        'The contact form isn\u2019t connected yet. Please WhatsApp us at ' +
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
        showStatus('success', "Message sent! We'll be in touch within one business day.");
        resetFields();
      })
      .catch(function () {
        showStatus('error',
          'Something went wrong sending that. Please WhatsApp us at ' +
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
