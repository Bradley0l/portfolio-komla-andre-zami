// Portfolio — Komla André ZAMI
// Interactions et animations, sans dépendance.
// Principe : le HTML contient toujours l'état final. Le JS ne masque un élément
// que juste avant de l'animer, et jamais si l'utilisateur préfère réduire les animations.
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  var animate = hasIO && !reduce;
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  // Textes de l'interface selon la langue de la page (<html lang="fr|en">)
  var T = (root.lang || 'fr').indexOf('en') === 0 ? {
    openMenu: 'Open menu', closeMenu: 'Close menu',
    copy: 'Copy', copied: 'Copied', copyOk: 'Email address copied to the clipboard.',
    copyFail: 'Copying is not available in this browser. Address: ',
    shotDialog: 'Enlarged screenshot', shotClose: 'Close the screenshot',
    pause: 'Pause', play: 'Play',
    pdfDialog: 'Certificate', pdfClose: 'Close the certificate',
    introTitle: 'Cybersecurity engineering student',
    more: 'More details', less: 'Fewer details',
    certsMore: 'View all {n} certificates', certsCount: '{n} certificates', pickerClose: 'Close the certificate list'
  } : {
    openMenu: 'Ouvrir le menu', closeMenu: 'Fermer le menu',
    copy: 'Copier', copied: 'Copié', copyOk: 'Adresse e-mail copiée dans le presse-papiers.',
    copyFail: 'Copie impossible depuis ce navigateur. Adresse : ',
    shotDialog: 'Capture agrandie', shotClose: 'Fermer la capture',
    pause: 'Pause', play: 'Lecture',
    pdfDialog: 'Certificat', pdfClose: 'Fermer le certificat',
    introTitle: 'Élève ingénieur en cybersécurité',
    more: 'Plus de détails', less: 'Moins de détails',
    certsMore: 'Voir les {n} certificats', certsCount: '{n} certificats', pickerClose: 'Fermer la liste des certificats'
  };

  // ---------- Animation d'ouverture : le nom, puis le titre (une fois par visite) ----------
  // Le <head> des pages d'accueil pose la classe intro-pending (voile) avant le premier affichage.
  // Les animations du haut de page (terminal, compteurs, apparitions) attendent la fin du voile
  // via afterIntro(), sinon elles se joueraient dessous sans être vues.
  var introQueue = [];
  var afterIntro = function (fn) { if (introQueue) introQueue.push(fn); else fn(); };
  var introEnd = function () {
    var q = introQueue;
    introQueue = null;
    if (q) q.forEach(function (fn) { fn(); });
  };
  // Une visite qui commence par une page de lab ne rejoue pas l'animation en arrivant sur l'accueil
  try { sessionStorage.setItem('intro-vue', '1'); } catch (e) {}

  (function openingIntro() {
    // Pas d'animation si le voile est déjà affiché depuis plus de 3 s (réseau très lent) : on ne fait pas
    // attendre davantage. Mesuré depuis boot.js, pas depuis le début de la navigation : le temps de connexion
    // passé avant l'arrivée de la page (souvent plus de 1 s sur mobile) ne compte pas.
    var t0 = parseFloat(root.getAttribute('data-intro-t0')) || 0;
    root.removeAttribute('data-intro-t0');
    var late = window.performance && performance.now() - t0 > 3000;
    if (!root.classList.contains('intro-pending') || reduce || late) {
      root.classList.remove('intro-pending');
      return introEnd();
    }
    var box = document.createElement('div');
    box.className = 'intro';
    box.setAttribute('aria-hidden', 'true');
    var words = 'Komla André ZAMI'.split(' ').map(function (w) {
      return '<span class="intro-word">' + w.split('').map(function (c) {
        return '<span>' + c + '</span>';
      }).join('') + '</span>';
    });
    box.innerHTML = '<div class="intro-inner"><p class="intro-name">' + words.join(' ') + '</p>' +
      '<span class="intro-line"></span><p class="intro-title">' + T.introTitle + '</p></div>';
    // Rang de chaque lettre (décalage de l'animation), posé en CSSOM : la CSP bloque les attributs style
    each(box.querySelectorAll('.intro-word > span'), function (s, i) { s.style.setProperty('--i', i); });
    document.body.appendChild(box);
    root.classList.add('intro-playing');
    root.classList.remove('intro-pending');

    var events = ['pointerdown', 'keydown', 'wheel'];
    var left = false, timer = null, started = false;
    var leave = function () {
      if (left) return;
      left = true;
      clearTimeout(timer);
      events.forEach(function (t) { window.removeEventListener(t, leave); });
      box.classList.add('is-leaving');
      root.classList.remove('intro-playing'); // la séquence du hero démarre pendant que le voile se lève
      introEnd();
      setTimeout(function () { box.remove(); }, 900);
    };
    // Un clic, une touche ou la molette passent l'animation
    events.forEach(function (t) { window.addEventListener(t, leave, { passive: true }); });
    var start = function () {
      if (started || left) return;
      started = true;
      box.classList.add('is-on');
      timer = setTimeout(leave, 1700);
    };
    // On attend la police des titres (600 ms au plus) pour que le nom ne change pas de forme en route
    if (document.fonts && document.fonts.load) document.fonts.load('700 1em "Space Grotesk"').then(start, start);
    setTimeout(start, 600);
  })();

  // ---------- Fond : réseau animé (nœuds, liens, paquets, alertes) ----------
  // Dessiné dans un canvas fixe derrière le contenu. Couleurs lues dans les variables CSS.
  (function networkBackground() {
    var canvas = document.createElement('canvas');
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;
    canvas.className = 'net-bg';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(canvas, document.body.firstChild);

    var css = getComputedStyle(root);
    var C = {
      line: css.getPropertyValue('--net-line').trim(),
      node: css.getPropertyValue('--net-node').trim(),
      accent: css.getPropertyValue('--accent').trim()
    };
    var LINK = 150, MOUSE = 170;
    var W = 0, H = 0, nodes = [], packets = [], pings = [], traces = [];
    var mouse = { x: -1e4, y: -1e4 };
    var nextPacket = 0, nextPing = 0, nextTrace = 2500, last = 0, lastScroll = window.scrollY;

    var makeNode = function () {
      return {
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.016, vy: (Math.random() - 0.5) * 0.016,
        hub: Math.random() < 0.12,
        phase: Math.random() * 6.283
      };
    };
    var resize = function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round(Math.min(95, Math.max(28, (W * H) / 17000)));
      while (nodes.length < count) nodes.push(makeNode());
      nodes.length = count;
      nodes.forEach(function (n) { if (n.x > W || n.y > H) { n.x = Math.random() * W; n.y = Math.random() * H; } });
    };
    var near = function (a, b, max) {
      var dx = a.x - b.x, dy = a.y - b.y;
      return dx * dx + dy * dy < max * max;
    };
    var neighbourOf = function (a) {
      var list = nodes.filter(function (n) { return n !== a && near(a, n, LINK); });
      return list.length ? list[Math.floor(Math.random() * list.length)] : null;
    };

    var update = function (dt, t) {
      var sy = window.scrollY, shift = (sy - lastScroll) * 0.3;
      lastScroll = sy;
      nodes.forEach(function (n) {
        n.x += n.vx * dt; n.y += n.vy * dt - shift;
        // Bouclage modulo : même après un grand saut de défilement, les nœuds restent répartis
        var sx = W + 40, sy2 = H + 40;
        n.x = ((n.x + 20) % sx + sx) % sx - 20;
        n.y = ((n.y + 20) % sy2 + sy2) % sy2 - 20;
      });
      // Un paquet part d'un nœud vers un voisin ; à l'arrivée, il est routé plus loin ou s'arrête
      if (t > nextPacket && packets.length < 12) {
        var a = nodes[Math.floor(Math.random() * nodes.length)], b = a && neighbourOf(a);
        if (b) packets.push({ a: a, b: b, p: 0, hops: 0 });
        nextPacket = t + 250 + Math.random() * 450;
      }
      // Chemin d'attaque : une suite de sauts s'illumine, comme un chemin repéré dans un graphe d'attaque
      if (t > nextTrace) {
        var start = nodes[Math.floor(Math.random() * nodes.length)], path = [start], cur = start;
        for (var h = 0; h < 6; h++) {
          var nb = nodes.filter(function (n) { return path.indexOf(n) < 0 && near(cur, n, LINK); });
          if (!nb.length) break;
          cur = nb[Math.floor(Math.random() * nb.length)];
          path.push(cur);
        }
        if (path.length > 3) traces.push({ path: path, p: 0 });
        nextTrace = t + 4500 + Math.random() * 3500;
      }
      traces = traces.filter(function (r) { r.p += dt / 3200; return r.p < 1; });
      packets = packets.filter(function (k) {
        k.p += dt / 1100;
        if (!near(k.a, k.b, LINK + 20)) return false;
        if (k.p < 1) return true;
        var next = k.hops < 4 && Math.random() < 0.65 ? neighbourOf(k.b) : null;
        if (next && next !== k.a) { k.a = k.b; k.b = next; k.p = 0; k.hops++; return true; }
        if (k.b.hub) pings.push({ n: k.b, p: 0, big: false }); // arrivée sur un serveur : petite alerte
        return false;
      });
      // De temps en temps, un « scan » sur un serveur
      if (t > nextPing) {
        var hubs = nodes.filter(function (n) { return n.hub; });
        if (hubs.length) pings.push({ n: hubs[Math.floor(Math.random() * hubs.length)], p: 0, big: true });
        nextPing = t + 1800 + Math.random() * 1800;
      }
      pings = pings.filter(function (g) { g.p += dt / 1800; return g.p < 1; });
    };

    var draw = function (t) {
      t = t || 0;
      ctx.clearRect(0, 0, W, H);
      var i, j, a, b, dx, dy, d;
      ctx.lineWidth = 1;
      ctx.strokeStyle = C.line;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        for (j = i + 1; j < nodes.length; j++) {
          b = nodes[j];
          dx = a.x - b.x; dy = a.y - b.y;
          if (dx * dx + dy * dy > LINK * LINK) continue;
          d = Math.sqrt(dx * dx + dy * dy);
          ctx.globalAlpha = (1 - d / LINK) * 0.75;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        // Liens vers le curseur
        dx = a.x - mouse.x; dy = a.y - mouse.y;
        if (dx * dx + dy * dy < MOUSE * MOUSE) {
          d = Math.sqrt(dx * dx + dy * dy);
          ctx.strokeStyle = C.accent;
          ctx.globalAlpha = (1 - d / MOUSE) * 0.35;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
          ctx.strokeStyle = C.line;
        }
      }
      // Chemins d'attaque : les segments s'allument l'un après l'autre, puis s'éteignent
      ctx.strokeStyle = C.accent;
      ctx.lineWidth = 1.5;
      traces.forEach(function (r) {
        var lit = Math.min(r.path.length - 1, r.p * 1.6 * (r.path.length - 1));
        var fade = r.p < 0.65 ? 1 : (1 - r.p) / 0.35;
        for (var s2 = 0; s2 < Math.floor(lit) + 1 && s2 < r.path.length - 1; s2++) {
          var a2 = r.path[s2], b2 = r.path[s2 + 1], part = Math.min(1, lit - s2);
          if (part <= 0) break;
          ctx.globalAlpha = 0.55 * fade;
          ctx.beginPath(); ctx.moveTo(a2.x, a2.y);
          ctx.lineTo(a2.x + (b2.x - a2.x) * part, a2.y + (b2.y - a2.y) * part); ctx.stroke();
        }
      });
      ctx.lineWidth = 1;
      nodes.forEach(function (n) {
        ctx.globalAlpha = (n.hub ? 0.55 : 0.9) * (0.65 + 0.35 * Math.sin(t * 0.0015 + n.phase));
        ctx.fillStyle = n.hub ? C.accent : C.node;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.hub ? 2.2 : 1.6, 0, 6.283); ctx.fill();
      });
      ctx.fillStyle = C.accent;
      packets.forEach(function (k) {
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(k.a.x + (k.b.x - k.a.x) * k.p, k.a.y + (k.b.y - k.a.y) * k.p, 1.8, 0, 6.283);
        ctx.fill();
      });
      ctx.strokeStyle = C.accent;
      pings.forEach(function (g) {
        ctx.globalAlpha = (1 - g.p) * (g.big ? 0.45 : 0.5);
        ctx.beginPath(); ctx.arc(g.n.x, g.n.y, 3 + g.p * (g.big ? 46 : 22), 0, 6.283); ctx.stroke();
      });
      ctx.globalAlpha = 1;
    };

    // Économie : rien n'est dessiné sous une fenêtre ouverte (son fond flouté serait recalculé à chaque image),
    // et 30 images par seconde suffisent sur écran tactile (mouvement lent, batterie du téléphone).
    var coarse = window.matchMedia('(pointer: coarse)').matches;
    var frame = function (t) {
      requestAnimationFrame(frame);
      if (coarse && last && t - last < 30) return;
      var dt = Math.min(t - (last || t), 50);
      last = t;
      if (document.querySelector('dialog[open]')) return;
      update(dt, t);
      draw(t);
    };

    resize();
    if (reduce) {
      // Animations réduites : une seule image fixe du réseau
      draw();
      window.addEventListener('resize', function () { resize(); draw(); });
      return;
    }
    window.addEventListener('resize', resize);
    if (window.matchMedia('(pointer: fine)').matches) {
      window.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
      document.addEventListener('pointerleave', function () { mouse.x = mouse.y = -1e4; });
    }
    requestAnimationFrame(frame);
  })();

  // ---------- Défilement fluide à la molette ----------
  // La molette fixe une cible ; la page la rejoint en douceur (interpolation à chaque image).
  // Clavier, barre de défilement, liens d'ancre et écrans tactiles gardent leur comportement natif.
  (function smoothWheel() {
    if (reduce || !window.matchMedia('(pointer: fine)').matches) return;
    var target = window.scrollY, current = target, running = false;
    var maxScroll = function () { return root.scrollHeight - window.innerHeight; };
    var nestedScroll = function (el, dy) {
      for (; el && el !== document.body && el !== root; el = el.parentElement) {
        var oy = getComputedStyle(el).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
          if ((dy < 0 && el.scrollTop > 0) || (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1)) return true;
        }
      }
      return false;
    };
    var stop = function () { if (running) { running = false; root.style.scrollBehavior = ''; } };
    var step = function () {
      if (!running) return;
      current += (target - current) * 0.12;
      if (Math.abs(target - current) < 0.6) current = target;
      window.scrollTo(0, current);
      if (current === target) stop(); else requestAnimationFrame(step);
    };
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || e.defaultPrevented || document.querySelector('dialog[open]')) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (nestedScroll(e.target, e.deltaY)) return;
      e.preventDefault();
      var dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1);
      if (!running) { target = current = window.scrollY; }
      target = Math.max(0, Math.min(maxScroll(), target + dy));
      if (!running) { running = true; root.style.scrollBehavior = 'auto'; requestAnimationFrame(step); }
    }, { passive: false });
    ['mousedown', 'keydown', 'touchstart'].forEach(function (type) { window.addEventListener(type, stop, { passive: true }); });
  })();

  // ---------- Sélecteur de langue : le curseur glisse, puis la page change ----------
  each(document.querySelectorAll('.lang-switch a.lang-opt'), function (a) {
    a.addEventListener('click', function (e) {
      if (reduce || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      a.closest('.lang-switch').classList.add('is-switching');
      setTimeout(function () { root.classList.add('is-leaving'); }, 200);
      setTimeout(function () { window.location.href = a.href; }, 480);
    });
  });
  // Retour arrière depuis le cache du navigateur : on réaffiche la page
  window.addEventListener('pageshow', function () {
    root.classList.remove('is-leaving');
    each(document.querySelectorAll('.lang-switch.is-switching'), function (el) { el.classList.remove('is-switching'); });
  });

  // ---------- Année du footer ----------
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // ---------- Menu mobile ----------
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.nav-toggle');
  var links = document.getElementById('nav-links');
  var setMenu = function (open) {
    links.classList.toggle('open', open);
    header.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? T.closeMenu : T.openMenu);
  };
  if (toggle && links && header) {
    toggle.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
    links.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); toggle.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (links.classList.contains('open') && !header.contains(e.target)) setMenu(false);
    });
  }

  // ---------- Terminal du hero : la commande se tape, puis la sortie s'affiche ----------
  var term = document.querySelector('.term');
  var cmd = document.getElementById('term-cmd');
  if (term && cmd && animate) {
    var full = cmd.textContent;
    var rows = term.querySelectorAll('.term-out > div');
    var flag = term.querySelector('.term-true');
    var started = Date.now();
    term.classList.add('is-running');
    cmd.textContent = '';
    var i = 0;
    var type = function () {
      i++;
      cmd.textContent = full.slice(0, i);
      if (i < full.length) return setTimeout(type, 28 + Math.random() * 46);
      setTimeout(function () {
        each(rows, function (row, k) {
          setTimeout(function () {
            row.classList.add('is-on');
            if (k === rows.length - 1) {
              if (flag) flag.classList.add('is-flash');
              setTimeout(function () { term.classList.remove('is-running'); }, 350);
            }
          }, 110 * k);
        });
      }, 380);
    };
    // On tape quand la carte est visible (sur mobile, elle est sous la ligne de flottaison),
    // et jamais avant la fin de son animation d'entrée.
    var to = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      to.disconnect();
      setTimeout(type, Math.max(1300 - (Date.now() - started), 250));
    }, { threshold: 0.6 });
    afterIntro(function () { started = Date.now(); to.observe(term); });
  }

  // ---------- Apparition au défilement (avec décalage entre éléments voisins) ----------
  var reveals = document.querySelectorAll('.reveal');
  if (animate) {
    var ro = new IntersectionObserver(function (entries) {
      var k = 0;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        ro.unobserve(el);
        el.style.transitionDelay = (k++ * 90) + 'ms';
        el.classList.add('is-visible');
        // Une fois apparu, on rend la main aux transitions propres à l'élément (survol…)
        var done = function (e) {
          if (e.target !== el || e.propertyName !== 'opacity') return;
          el.removeEventListener('transitionend', done);
          el.classList.remove('reveal', 'is-visible');
          el.style.transitionDelay = '';
        };
        el.addEventListener('transitionend', done);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    afterIntro(function () { each(reveals, function (el) { ro.observe(el); }); });
  } else {
    each(reveals, function (el) { el.classList.remove('reveal'); });
  }

  // ---------- Lab phare : séquence identité → collecte → détection → remédiation ----------
  var flow = document.getElementById('flow');
  if (flow && animate) {
    var nodes = flow.querySelectorAll('.flow-node');
    var incidents = flow.querySelectorAll('.incident');
    var replay = document.getElementById('flow-replay');
    var timers = [];
    var at = function (ms, fn) { timers.push(setTimeout(fn, ms)); };
    var reset = function () {
      timers.forEach(clearTimeout);
      timers = [];
      flow.classList.add('is-pending');
      each(nodes, function (n) { n.classList.remove('is-on'); });
      each(incidents, function (r) { r.classList.remove('is-alert', 'is-fixed'); });
    };
    var play = function () {
      reset();
      if (replay) replay.disabled = true;
      var t = 250;
      each(nodes, function (n) { at(t, function () { n.classList.add('is-on'); }); t += 600; });
      t += 250;
      each(incidents, function (r) { at(t, function () { r.classList.add('is-alert'); }); t += 450; });
      t += 700;
      each(incidents, function (r) { at(t, function () { r.classList.add('is-fixed'); }); t += 650; });
      at(t, function () {
        flow.classList.remove('is-pending');
        if (replay) { replay.hidden = false; replay.disabled = false; }
      });
    };
    reset();
    var fo = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { fo.disconnect(); play(); }
    }, { threshold: 0.4 });
    fo.observe(flow);
    if (replay) replay.addEventListener('click', play);
  }

  // ---------- Défilement : en-tête, barre de progression, frises ----------
  var timelines = document.querySelectorAll('.timeline');
  if (animate) each(timelines, function (tl) { tl.classList.add('is-tracking'); });
  var ticking = false;
  var onScroll = function () {
    ticking = false;
    var y = window.scrollY || window.pageYOffset;
    var vh = window.innerHeight;
    var max = root.scrollHeight - vh;
    if (header) {
      header.classList.toggle('scrolled', y > 8);
      header.style.setProperty('--scroll', max > 0 ? Math.min(y / max, 1).toFixed(4) : '0');
    }
    if (!animate) return;
    var line = vh * 0.62;
    each(timelines, function (tl) {
      var r = tl.getBoundingClientRect();
      var p = Math.min(Math.max((line - r.top) / r.height, 0), 1);
      tl.style.setProperty('--p', p.toFixed(4));
      each(tl.querySelectorAll('.tl-item'), function (item) {
        item.classList.toggle('is-passed', item.getBoundingClientRect().top + 14 < line);
      });
    });
  };
  var requestTick = function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', function () {
    if (links && links.classList.contains('open') && window.innerWidth > 1120) setMenu(false);
    requestTick();
  });
  onScroll();

  // ---------- Lien actif dans la navigation ----------
  var navAnchors = document.querySelectorAll('.nav-links a[href^="#"]');
  if (hasIO) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        each(navAnchors, function (a) {
          var on = a.getAttribute('href') === '#' + en.target.id;
          a.classList.toggle('active', on);
          if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    each(navAnchors, function (a) {
      var s = document.querySelector(a.getAttribute('href'));
      if (s) so.observe(s);
    });
  }

  // ---------- Pages de lab : sommaire qui suit la lecture ----------
  var tocLinks = document.querySelectorAll('.lab-toc a[href^="#"]');
  if (tocLinks.length && hasIO) {
    var to2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        each(tocLinks, function (a) {
          var on = a.getAttribute('href') === '#' + en.target.id;
          a.classList.toggle('active', on);
          if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-25% 0px -65% 0px' });
    each(tocLinks, function (a) {
      var s = document.querySelector(a.getAttribute('href'));
      if (s) to2.observe(s);
    });
  }

  // ---------- Cartes longues repliées sur mobile, « Plus de détails » les déplie ----------
  // Lab phare et projets. Le repli n'existe qu'en CSS sous 760 px : sur ordinateur (et sans JS), tout
  // reste affiché. parts : les blocs masqués tant que la carte est repliée.
  var foldCard = function (card, parts, prefix) {
    parts = parts.filter(Boolean);
    if (!parts.length) return;
    each(parts, function (el, i) { if (!el.id) el.id = prefix + '-' + (i + 1); });
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'card-toggle';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', parts.map(function (el) { return el.id; }).join(' '));
    btn.innerHTML = '<span>' + T.more + '</span><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
    var label = btn.firstChild;
    card.appendChild(btn);
    card.classList.add('is-collapsible');
    btn.addEventListener('click', function () {
      var open = !card.classList.contains('is-open');
      // Ouvrir : le haut de la carte ne bouge pas et le texte s'affiche sous les yeux.
      // Refermer : le bouton reste sous le doigt, sinon la page remonterait d'un coup.
      var ref = open ? card : btn;
      var before = ref.getBoundingClientRect().top;
      card.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      label.textContent = open ? T.less : T.more;
      var shift = ref.getBoundingClientRect().top - before;
      if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: 'instant' });
    });
  };
  var featured = document.querySelector('.featured');
  if (featured) {
    foldCard(featured, [featured.querySelector(':scope > .flow'), featured.querySelector(':scope > .bullets'),
      featured.querySelector(':scope > .tags')], 'lab-phare');
  }
  each(document.querySelectorAll('.site-card'), function (card, n) {
    foldCard(card, [card.querySelector('.bullets'), card.querySelector('.site-gallery'),
      card.querySelector('.private-note')], 'projet-' + (n + 1));
  });

  // ---------- Visionneuse des captures (sans JS : le lien ouvre l'image) ----------
  var shots = document.querySelectorAll('a.shot-link');
  if (shots.length && typeof HTMLDialogElement === 'function') {
    var dlg = document.createElement('dialog');
    dlg.className = 'lightbox';
    dlg.setAttribute('aria-label', T.shotDialog);
    dlg.innerHTML =
      '<button class="lightbox-close" type="button" aria-label="' + T.shotClose + '">' +
      '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>' +
      '</button><figure><img alt=""><figcaption></figcaption></figure>';
    document.body.appendChild(dlg);
    var lbImg = dlg.querySelector('img');
    var lbCap = dlg.querySelector('figcaption');
    var opener = null;
    each(shots, function (a) {
      a.addEventListener('click', function (e) {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        var img = a.querySelector('img');
        var fig = a.closest('figure');
        var cap = fig ? fig.querySelector('figcaption') : null;
        lbImg.src = a.getAttribute('href');
        lbImg.alt = img ? img.alt : '';
        lbCap.textContent = cap ? cap.textContent : '';
        lbCap.hidden = !cap;
        opener = a;
        dlg.showModal();
      });
    });
    // Fermer : bouton, clic sur l'image ou en dehors, touche Échap (native)
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || e.target === lbImg || e.target.closest('.lightbox-close')) dlg.close();
    });
    dlg.addEventListener('close', function () {
      lbImg.removeAttribute('src');
      if (opener) opener.focus();
    });
  }

  // ---------- Barre de navigation : indicateur qui glisse vers la section active (et suit le survol) ----------
  (function navIndicator() {
    var nav = document.querySelector('.nav');
    if (!nav || !links) return;
    var ind = document.createElement('span');
    ind.className = 'nav-indicator';
    ind.setAttribute('aria-hidden', 'true');
    nav.appendChild(ind);
    nav.classList.add('has-indicator');
    var active = function () { return links.querySelector('a.active:not(.nav-cta)'); };
    var moveTo = function (a) {
      if (!a || window.innerWidth <= 1120) { ind.classList.remove('is-on'); return; }
      var nr = nav.getBoundingClientRect(), r = a.getBoundingClientRect();
      ind.style.width = r.width + 'px';
      ind.style.transform = 'translate(' + (r.left - nr.left) + 'px,' + (r.bottom - nr.top - 7) + 'px)';
      ind.classList.add('is-on');
    };
    each(links.querySelectorAll('a:not(.nav-cta)'), function (a) {
      a.addEventListener('mouseenter', function () { moveTo(a); });
      a.addEventListener('focus', function () { moveTo(a); });
    });
    links.addEventListener('mouseleave', function () { moveTo(active()); });
    new MutationObserver(function () { moveTo(active()); }).observe(links, { attributes: true, subtree: true, attributeFilter: ['class'] });
    window.addEventListener('resize', function () { moveTo(active()); });
    if (header) header.addEventListener('transitionend', function () { moveTo(active()); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { moveTo(active()); });
    moveTo(active());
  })();

  // ---------- Liens d'ancre : défilement animé (accélère puis freine) ----------
  if (!reduce) {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var id = a.getAttribute('href').slice(1);
      var target = id && document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      var start = window.scrollY;
      var end = id === 'top' ? 0 : target.getBoundingClientRect().top + start - 72;
      end = Math.max(0, Math.min(end, root.scrollHeight - window.innerHeight));
      var dist = end - start, dur = Math.min(1100, 420 + Math.abs(dist) * 0.22), t0 = null;
      root.style.scrollBehavior = 'auto';
      var step = function (t) {
        if (t0 === null) t0 = t;
        var p = Math.min((t - t0) / dur, 1);
        var k = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        window.scrollTo(0, start + dist * k);
        if (p < 1) { requestAnimationFrame(step); return; }
        root.style.scrollBehavior = '';
        if (history.pushState) history.pushState(null, '', '#' + id);
        if (!target.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      };
      requestAnimationFrame(step);
    });
  }

  // ---------- Certifications à plusieurs certificats (CCNA, Fortinet) : préparation des cartes ----------
  // La liste des certificats reste dans le HTML (sans JS, elle s'affiche dans la carte). Avec JS, elle est
  // masquée et un bouton ouvre une fenêtre qui les montre en vignettes : la carte garde la hauteur des autres.
  // Fait avant la bande ci-dessous, pour que ses copies reçoivent aussi le bouton.
  var hasDialog = typeof HTMLDialogElement === 'function';
  if (hasDialog) each(document.querySelectorAll('.cert-card'), function (card) {
    var list = card.querySelector('.cert-modules');
    if (!list) return;
    var actions = document.createElement('div');
    actions.className = 'cert-actions';
    actions.innerHTML = '<button class="btn btn-xs btn-primary cert-more" type="button" aria-haspopup="dialog">' +
      '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M4 16V5a2 2 0 0 1 2-2h10"/></svg>' +
      T.certsMore.replace('{n}', list.querySelectorAll('.cert-open').length) + '</button>';
    list.parentNode.insertBefore(actions, list);
    card.classList.add('has-picker');
  });

  // ---------- Bandes des labs et des certifications : défilement automatique en boucle ----------
  // La piste se déplace par transform (translate3d), pas par scrollLeft : sur iPhone, un conteneur défilant
  // piloté à chaque image finit par s'afficher vide et y casse les gestes. Deux copies de la série suivent
  // l'originale ; la position est prise modulo la largeur d'une série, la boucle est donc sans fin dans les
  // deux sens. Doigt et souris : glisser avec élan ; molette horizontale ; boutons ; pause.
  // Sans animation (réglage du système) ou sans JS : défilement natif, sans copie.
  each(document.querySelectorAll('[data-marquee]'), function (box) {
    var track = box.querySelector('.lab-track');
    var controls = box.nextElementSibling && box.nextElementSibling.classList.contains('marquee-controls') ? box.nextElementSibling : null;
    var toggle = controls && controls.querySelector('.marquee-toggle');
    var label = toggle && toggle.querySelector('span');
    var originals = Array.prototype.slice.call(track.children);
    var stepNative = function () { return originals.length > 1 ? originals[1].offsetLeft - originals[0].offsetLeft : 320; };
    if (reduce || originals.length < 2) {
      if (controls) each(controls.querySelectorAll('[data-step]'), function (btn) {
        btn.addEventListener('click', function () { box.scrollBy({ left: +btn.getAttribute('data-step') * stepNative() }); });
      });
      return;
    }
    // Copies masquées aux lecteurs d'écran et au clavier
    for (var k = 0; k < 2; k++) originals.forEach(function (card) {
      var c = card.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.classList.add('is-clone');
      each(c.querySelectorAll('[id]'), function (el) { el.removeAttribute('id'); });
      each(c.querySelectorAll('a, button'), function (el) { el.setAttribute('tabindex', '-1'); });
      track.appendChild(c);
    });
    box.classList.add('is-looping');
    if (toggle) toggle.hidden = false;

    var lw = 1, sw = 1; // largeur d'une série, pas d'une carte (mesurés une fois, puis au redimensionnement)
    var measure = function () {
      lw = Math.max(1, track.children[originals.length].offsetLeft - track.children[0].offsetLeft);
      sw = Math.max(1, originals[1].offsetLeft - originals[0].offsetLeft);
    };
    var mod = function (a, n) { return ((a % n) + n) % n; };
    var pos = 0, vel = 0, tween = null, drag = null, moved = false;
    var hover = false, focused = false, userPaused = false, inView = true, resumeAt = 0;
    var running = false, last = 0, speed = 0.04; // pixels par milliseconde
    var render = function () { track.style.setProperty('transform', 'translate3d(' + (-mod(pos, lw)).toFixed(2) + 'px,0,0)'); };
    var hold = function (ms) { resumeAt = Math.max(resumeAt, performance.now() + ms); };
    var autoOn = function (t) { return inView && !userPaused && !hover && !focused && !drag && t > resumeAt && !document.hidden; };
    var frame = function (t) {
      var dt = Math.min(t - (last || t), 50), busy = false;
      last = t;
      if (drag && drag.on) busy = true; // le doigt ou la souris mène
      else if (tween) {
        var p = Math.min(1, (t - tween.t0) / 480), e = 1 - Math.pow(1 - p, 3);
        pos = tween.from + (tween.to - tween.from) * e; render(); busy = true;
        if (p >= 1) tween = null;
      } else if (Math.abs(vel) > 0.01) { // élan après un glissé
        pos += vel * dt; vel *= Math.pow(0.95, dt / 16); render(); busy = true;
      } else {
        vel = 0;
        if (autoOn(t)) { pos = mod(pos + speed * dt, lw); render(); busy = true; }
      }
      // La boucle s'arrête quand la bande est hors de l'écran et immobile (relancée par wake)
      if (busy || (inView && !document.hidden)) requestAnimationFrame(frame);
      else { running = false; last = 0; }
    };
    var wake = function () { if (!running) { running = true; last = 0; requestAnimationFrame(frame); } };
    var tweenTo = function (to) { vel = 0; tween = { from: pos, to: to, t0: performance.now() }; wake(); };

    measure(); render(); wake();
    window.addEventListener('resize', function () { measure(); render(); });
    document.addEventListener('visibilitychange', wake);
    if (hasIO) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView) wake(); }).observe(box);
    box.addEventListener('mouseenter', function () { hover = true; });
    box.addEventListener('mouseleave', function () { hover = false; });
    // Pause au focus clavier (pas au focus rendu par une fenêtre fermée à la souris) ; la carte qui reçoit
    // le focus est amenée à l'écran, et le défilement que le navigateur tente de lui-même est annulé.
    box.addEventListener('focusin', function (e) {
      try { focused = e.target.matches(':focus-visible'); } catch (_) { focused = true; }
      box.scrollLeft = 0;
      if (!focused) return;
      var i = originals.indexOf(e.target.closest('.lab-track > *'));
      if (i < 0) return;
      var r = originals[i].getBoundingClientRect(), b = box.getBoundingClientRect(), padL = parseFloat(getComputedStyle(box).paddingLeft) || 0;
      if (r.left < b.left + padL || r.right > b.right - padL) tweenTo(pos + r.left - (b.left + padL));
    });
    box.addEventListener('focusout', function () { focused = false; });
    box.addEventListener('scroll', function () { if (box.scrollLeft) box.scrollLeft = 0; }, { passive: true });

    // Glisser au doigt ou à la souris (touch-action: pan-y laisse le défilement vertical à la page)
    box.addEventListener('dragstart', function (e) { e.preventDefault(); });
    box.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      tween = null; vel = 0; moved = false;
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, p0: pos, lx: e.clientX, lt: e.timeStamp, v: 0, on: false };
    });
    box.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x0;
      if (!drag.on) {
        if (Math.abs(dx) < 6) return;
        if (Math.abs(e.clientY - drag.y0) > Math.abs(dx)) { drag = null; return; } // geste vertical : la page défile
        drag.on = true; moved = true; box.classList.add('is-dragging');
        try { box.setPointerCapture(e.pointerId); } catch (_) {}
        wake();
      }
      var dt = Math.max(1, e.timeStamp - drag.lt);
      drag.v = 0.7 * ((drag.lx - e.clientX) / dt) + 0.3 * drag.v;
      drag.lx = e.clientX; drag.lt = e.timeStamp;
      pos = drag.p0 - dx; render();
    });
    var endDrag = function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.on) {
        vel = e.timeStamp - drag.lt > 90 ? 0 : Math.max(-3, Math.min(3, drag.v)); // doigt arrêté avant de lever : pas d'élan
        hold(2500); wake();
        setTimeout(function () { box.classList.remove('is-dragging'); }, 0);
      } else hold(800); // simple appui : la carte ne file pas sous le doigt
      drag = null;
    };
    box.addEventListener('pointerup', endDrag);
    box.addEventListener('pointercancel', endDrag);
    // Un glissé ne doit pas ouvrir le lien ou le certificat sous le doigt
    box.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    box.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); tween = null; vel = 0; pos += e.deltaX; render(); hold(2500); wake();
    }, { passive: false });

    // Boutons précédent / suivant (calés sur une carte) et pause
    if (controls) {
      each(controls.querySelectorAll('[data-step]'), function (btn) {
        btn.addEventListener('click', function () {
          hold(4000);
          var base = tween ? tween.to : pos;
          tweenTo((Math.round(base / sw) + +btn.getAttribute('data-step')) * sw);
        });
      });
      if (toggle) toggle.addEventListener('click', function () {
        userPaused = !userPaused;
        toggle.setAttribute('aria-pressed', String(userPaused));
        if (label) label.textContent = userPaused ? T.play : T.pause;
        wake();
      });
    }
  });

  // ---------- Certifications : effet 3D au survol, fenêtre des certificats et visionneuse ----------
  if (!reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    each(document.querySelectorAll('.cert-visual'), function (v) {
      var img = v.querySelector('.cert-preview');
      v.addEventListener('pointermove', function (e) {
        var r = v.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        img.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg');
        img.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg');
      });
      v.addEventListener('pointerleave', function () { img.style.removeProperty('--rx'); img.style.removeProperty('--ry'); });
    });
  }
  if (hasDialog && document.querySelector('a.cert-open')) {
    var closeSvg = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    // Élément équivalent dans la carte d'origine quand el est dans une copie de la bande (pour y rendre le focus)
    var twin = function (el) {
      var card = el.closest('.is-clone');
      if (!card) return el;
      var kids = Array.prototype.slice.call(card.parentNode.children);
      var orig = kids[kids.indexOf(card) % card.parentNode.querySelectorAll(':scope > :not(.is-clone)').length];
      var sel = el.classList.contains('cert-more') ? '.cert-more' : '.cert-open';
      return orig.querySelectorAll(sel)[Array.prototype.indexOf.call(card.querySelectorAll(sel), el)] || orig;
    };
    var plain = function (e) { return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.defaultPrevented; };

    // Visionneuse : le certificat en image nette (assets/img/certs/hd/), dans le site, fond flouté visible.
    // Les liens gardent le PDF : sans JS, ou avec Ctrl / Cmd, il s'ouvre normalement.
    var vdlg = document.createElement('dialog');
    vdlg.className = 'lightbox cert-lightbox';
    vdlg.setAttribute('aria-label', T.pdfDialog);
    vdlg.innerHTML = '<button class="lightbox-close" type="button" aria-label="' + T.pdfClose + '">' + closeSvg + '</button>' +
      '<figure><img alt="" decoding="async"><figcaption></figcaption></figure>';
    document.body.appendChild(vdlg);
    var vImg = vdlg.querySelector('img'), vCap = vdlg.querySelector('figcaption'), vOpener = null, vFar = false, vToken = 0;
    var openCert = function (a) {
      var href = a.getAttribute('href');
      var hd = href.replace('assets/certs/', 'assets/img/certs/hd/').replace(/\.pdf$/, '.webp');
      var card = a.closest('.cert-card');
      // Aperçu déjà chargé affiché tout de suite, remplacé par l'image nette dès qu'elle arrive
      var low = a.querySelector('.cm-thumb') || (card && !card.querySelector('.cert-modules') && card.querySelector('.cert-preview'));
      var token = ++vToken;
      // Rapport largeur / hauteur fixé d'avance : pas de saut de taille quand l'image nette remplace l'aperçu
      var w = low ? +low.getAttribute('width') : 0, h = low ? +low.getAttribute('height') : 0;
      vImg.style.setProperty('--ar', w && h ? (w / h).toFixed(4) : '1.4');
      vImg.src = low ? low.currentSrc || low.src : hd;
      if (low) { var pre = new Image(); pre.onload = function () { if (token === vToken) vImg.src = hd; }; pre.src = hd; }
      var title = a.getAttribute('data-title') || '';
      vImg.alt = title;
      vCap.textContent = title;
      var back = twin(a), bcard = back.closest('.cert-card');
      if (bcard && back.getAttribute('aria-hidden') === 'true') back = bcard.querySelector('.cert-open:not([aria-hidden])') || bcard.querySelector('.cert-more');
      vOpener = back; vFar = back !== a;
      vdlg.showModal(); // au-dessus de la fenêtre des certificats si elle est ouverte
    };
    vdlg.addEventListener('click', function (e) { if (e.target === vdlg || e.target === vImg || e.target.closest('.lightbox-close')) vdlg.close(); });
    // preventScroll pour une copie : la carte d'origine est ailleurs dans la bande, inutile de la faire sauter
    vdlg.addEventListener('close', function () { vToken++; vImg.removeAttribute('src'); if (vOpener) vOpener.focus({ preventScroll: vFar }); });

    // Fenêtre des certificats d'une carte (CCNA, Fortinet) : vignettes, chacune ouvre la visionneuse
    var mdlg = document.createElement('dialog');
    mdlg.className = 'cert-picker';
    mdlg.setAttribute('aria-labelledby', 'cert-picker-title');
    mdlg.innerHTML =
      '<div class="pdf-bar"><div class="picker-head"><p class="picker-meta"></p><h2 class="picker-title" id="cert-picker-title"></h2></div>' +
      '<button class="pdf-close" type="button" aria-label="' + T.pickerClose + '">' + closeSvg + '</button></div>' +
      '<div class="picker-body"></div>';
    document.body.appendChild(mdlg);
    var pickerBody = mdlg.querySelector('.picker-body'), pickerOpener = null, pickerFar = false;
    var openPicker = function (from) {
      var back = twin(from), card = back.closest('.cert-card');
      var list = card.querySelector('.cert-modules').cloneNode(true);
      var issuer = card.querySelector('.card-meta span');
      mdlg.querySelector('.picker-meta').textContent = (issuer ? issuer.textContent + ' · ' : '') +
        T.certsCount.replace('{n}', list.querySelectorAll('.cert-open').length);
      mdlg.querySelector('.picker-title').textContent = card.querySelector('h3').textContent;
      pickerBody.innerHTML = '';
      pickerBody.appendChild(list);
      each(list.querySelectorAll('a.cert-open'), function (a) {
        a.addEventListener('click', function (e) { if (!plain(e)) return; e.preventDefault(); openCert(a); });
      });
      pickerOpener = back.classList.contains('cert-more') ? back : card.querySelector('.cert-more');
      pickerFar = back !== from;
      mdlg.showModal();
      pickerBody.scrollTop = 0;
    };
    mdlg.addEventListener('click', function (e) { if (e.target === mdlg || e.target.closest('.pdf-close')) mdlg.close(); });
    mdlg.addEventListener('close', function () { pickerBody.innerHTML = ''; if (pickerOpener) pickerOpener.focus({ preventScroll: pickerFar }); });

    // Écouteurs posés directement sur chaque élément (cartes d'origine et copies de la bande)
    each(document.querySelectorAll('.cert-card'), function (card) {
      var more = card.querySelector('.cert-more');
      each(card.querySelectorAll('.cert-more, a.cert-open'), function (el) {
        el.addEventListener('click', function (e) {
          if (!plain(e)) return;
          e.preventDefault();
          if (more && (el === more || el.classList.contains('cert-visual'))) openPicker(el);
          else openCert(el);
        });
      });
    });
  }

  // ---------- Copier l'e-mail ----------
  var copyBtn = document.getElementById('copy-email');
  var status = document.getElementById('copy-status');
  if (copyBtn) {
    var label = copyBtn.querySelector('.copy-label');
    var resetTimer;
    copyBtn.addEventListener('click', function () {
      var email = copyBtn.getAttribute('data-email');
      var ok = function () {
        copyBtn.classList.add('is-copied');
        if (label) label.textContent = T.copied;
        if (status) status.textContent = T.copyOk;
        clearTimeout(resetTimer);
        resetTimer = setTimeout(function () {
          copyBtn.classList.remove('is-copied');
          if (label) label.textContent = T.copy;
          if (status) status.textContent = '';
        }, 2600);
      };
      var fail = function () {
        if (status) status.textContent = T.copyFail + email;
      };
      // Méthode de secours (navigateurs intégrés aux applis, contexte non sécurisé)
      var legacy = function () {
        var ta = document.createElement('textarea');
        ta.value = email;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var done = false;
        try { done = document.execCommand('copy'); } catch (err) { done = false; }
        document.body.removeChild(ta);
        copyBtn.focus();
        if (done) ok(); else fail();
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(email).then(ok, legacy);
      else legacy();
    });
  }
})();
