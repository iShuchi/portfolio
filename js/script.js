/* ============================================================
   Shuchi Saxena — Portfolio interactions
   ============================================================ */
(function () {
  "use strict";

  /* ---- Intro splash (home page) ----
     Frost the page for 2s while a bar fills, then — the instant the bar completes —
     faintly fade the whole splash away and reveal the page. Whether it shows at all
     was decided pre-paint in the page <head> (intro-skip vs intro-lock) so there's
     no flash on repeat visits or deep links. */
  (function () {
    var intro = document.getElementById("intro");
    if (!intro) return;                                   // not the home page
    var root = document.documentElement;
    if (root.classList.contains("intro-skip")) {          // marked skip before paint
      if (intro.parentNode) intro.parentNode.removeChild(intro);
      return;
    }
    try { sessionStorage.setItem("introShown", "1"); } catch (e) {}

    var fill = intro.querySelector(".intro__bar-fill");
    var revealed = false;

    var reveal = function () {
      if (revealed) return;
      revealed = true;
      intro.classList.add("is-done");                     // faint disappear + bar thickens
      root.classList.remove("intro-lock");                // hand scrolling back
      var remove = function () {
        intro.classList.add("is-gone");
        if (intro.parentNode) intro.parentNode.removeChild(intro);
      };
      intro.addEventListener("transitionend", function te(e) {
        if (e.target === intro && e.propertyName === "opacity") {
          intro.removeEventListener("transitionend", te);
          remove();
        }
      });
      window.setTimeout(remove, 1100);                    // fallback if transitionend misfires
    };

    // Reveal exactly when the bar finishes filling.
    if (fill) fill.addEventListener("transitionend", function (e) {
      if (e.propertyName === "width") reveal();
    });
    window.setTimeout(reveal, 2300);                      // fallback in case the fill event is missed

    requestAnimationFrame(function () { intro.classList.add("is-filling"); });
  })();

  /* ---- Warm ⇄ cool theme cross-fades between the home page and inner pages ----
     Inner pages (/pages/*) wear the warm palette; the home page stays cool. A
     sessionStorage flag remembers which side we were on, so the colours cross-fade
     on each crossing: cool→warm the first time you enter an inner page, warm→cool
     when you return home. The home page's <head> pre-applies .theme-warm before the
     first paint when we arrive warm, so the warm→cool fade starts without a flash. */
  (function () {
    var root = document.documentElement;
    var isInner = location.pathname.indexOf("/pages/") !== -1;
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var warmNow = function () {
      try { return sessionStorage.getItem("themeWarm") === "1"; } catch (e) { return false; }
    };
    var remember = function (on) {
      try { on ? sessionStorage.setItem("themeWarm", "1") : sessionStorage.removeItem("themeWarm"); } catch (e) {}
    };

    // Arm the transition, flip the palette on the next frame (so the current one paints
    // first and the change animates), then disarm once the fade has run.
    var fade = function (toWarm) {
      root.classList.add("theme-animating");
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { root.classList.toggle("theme-warm", toWarm); });
      });
      window.setTimeout(function () { root.classList.remove("theme-animating"); }, 1000);
    };

    if (isInner) {
      if (warmNow() || reduced) root.classList.add("theme-warm");  // already warm → no re-fade
      else fade(true);                                             // cool → warm
      remember(true);
    } else if (root.classList.contains("theme-warm")) {            // home, arrived warm
      if (reduced) root.classList.remove("theme-warm");
      else fade(false);                                            // warm → cool
      remember(false);
    } else {
      remember(false);                                             // home, already cool
    }
  })();

  /* ---- Nav border + back-to-top visibility on scroll ---- */
  var nav = document.getElementById("nav");
  var toTop = document.getElementById("toTop");
  var onScroll = function () {
    nav.classList.toggle("is-scrolled", window.scrollY > 12);
    toTop.classList.toggle("is-visible", window.scrollY > 400);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  toTop.addEventListener("click", function () {
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  });

  /* ---- Mobile menu toggle ---- */
  var burger = document.getElementById("burger");
  var menu = document.getElementById("mobileMenu");
  var closeMenu = function () {
    burger.classList.remove("is-open");
    menu.classList.remove("is-open");
    burger.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-hidden", "true");
  };
  burger.addEventListener("click", function () {
    var open = burger.classList.toggle("is-open");
    menu.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-hidden", String(!open));
  });
  menu.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", closeMenu);
  });

  /* ---- Availability pill: reveal the CV button on hover, keep it out until
         the user clicks elsewhere (instead of hiding the moment the cursor leaves) ---- */
  var avail = document.querySelector(".avail");
  if (avail) {
    var openAvail = function () { avail.classList.add("is-open"); };
    avail.addEventListener("mouseenter", openAvail);
    avail.addEventListener("focusin", openAvail);
    document.addEventListener("click", function (e) {
      if (!avail.contains(e.target)) avail.classList.remove("is-open");
    });
  }

  /* ---- Skill graphs: nudge other focus-area tags out of the way of an open tree ----
     When a skill's graph opens it can overlap neighbouring tags. On hover we measure the
     graph's box and slide any intersecting tag out along its shortest exit, restoring on leave. */
  var skillsFloat = document.querySelector(".skills-float");
  if (skillsFloat) {
    var skillNodes = skillsFloat.querySelectorAll(".skill-node");
    var skillTags = Array.prototype.slice.call(skillsFloat.querySelectorAll("li"));

    var clearShoves = function () {
      skillTags.forEach(function (li) { li.style.transform = ""; });
    };

    var shoveAround = function (node) {
      var tree = node.querySelector(".skill-tree, .navtree");
      if (!tree) return;
      // Reset instantly (transitions off) so we measure true base positions, not mid-slide ones.
      skillTags.forEach(function (li) { li.style.transition = "none"; li.style.transform = ""; });
      void skillsFloat.offsetWidth;                    // force reflow
      var g = tree.getBoundingClientRect();
      var pad = 8;
      var vw = document.documentElement.clientWidth;

      var items = [];
      skillTags.forEach(function (li) {
        if (li === node) return;
        var r = li.getBoundingClientRect();
        items.push({ li: li, x0: r.left, y0: r.top, x: r.left, y: r.top, w: r.width, h: r.height });
      });

      var hitsGraph = function (it) {
        return it.x < g.right && it.x + it.w > g.left && it.y < g.bottom && it.y + it.h > g.top;
      };
      // Push a tag out of the graph along its shortest side. Graphs open upward → never push DOWN.
      var eject = function (it) {
        if (!hitsGraph(it)) return;
        var up = (it.y + it.h) - g.top + pad;
        var left = (it.x + it.w) - g.left + pad;
        var right = g.right - it.x + pad;
        var m = Math.min(up, left, right);
        if (m === up) it.y -= up;
        else if (m === left) it.x -= left;
        else it.x += right;
      };

      items.forEach(eject);

      // Relaxation: separate every overlapping pair, then re-eject from the graph. Repeat until settled,
      // so no two tags (and no tag + graph) end up on top of each other.
      for (var iter = 0; iter < 40; iter++) {
        var moved = false;
        for (var i = 0; i < items.length; i++) {
          for (var j = i + 1; j < items.length; j++) {
            var a = items[i], b = items[j];
            var ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
            var oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
            if (ox <= 0 || oy <= 0) continue;         // not overlapping
            moved = true;
            if (ox < oy) {                            // separate along the smaller overlap
              var sx = ox / 2 + 0.5;
              if (a.x < b.x) { a.x -= sx; b.x += sx; } else { a.x += sx; b.x -= sx; }
            } else {
              var sy = oy / 2 + 0.5;
              if (a.y < b.y) { a.y -= sy; b.y += sy; } else { a.y += sy; b.y -= sy; }
            }
          }
        }
        items.forEach(function (it) {                 // keep out of the graph and on-screen
          eject(it);
          if (it.x < 4) it.x = 4;
          else if (it.x + it.w > vw - 4) it.x = vw - 4 - it.w;
        });
        if (!moved) break;
      }

      skillTags.forEach(function (li) { li.style.transition = ""; });   // restore the slide transition
      void skillsFloat.offsetWidth;
      items.forEach(function (it) {                    // bob uses `translate`, so this transform composes
        var dx = Math.round(it.x - it.x0), dy = Math.round(it.y - it.y0);
        if (dx || dy) it.li.style.transform = "translate(" + dx + "px," + dy + "px)";
      });
    };

    var closeAllTrees = function () {
      skillNodes.forEach(function (n) { n.classList.remove("is-open"); });
    };

    skillNodes.forEach(function (node) {
      var open = function () {
        closeAllTrees();                 // never leave another tree open
        node.classList.add("is-open");
        shoveAround(node);
      };
      var close = function () {
        node.classList.remove("is-open");
        clearShoves();
      };
      node.addEventListener("mouseenter", open);
      node.addEventListener("focusin", open);
      node.addEventListener("mouseleave", close);
      node.addEventListener("focusout", close);
    });
  }

  /* ---- Reveal on scroll ---- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        // Toggle (instead of add + unobserve) so the slide-up replays
        // every time the element re-enters the viewport, not just once.
        entry.target.classList.toggle("is-visible", entry.isIntersecting);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---- Featured showcase: auto-scroll + arrow controls ---- */
  var vp = document.getElementById("showcaseViewport");
  var track = document.getElementById("showcaseTrack");
  if (vp && track) {
    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var stepSize = function () {
      var card = track.querySelector(".showcase__card");
      if (!card) return vp.clientWidth;
      var cs = window.getComputedStyle(track);
      var gap = parseFloat(cs.columnGap || cs.gap || "0") || 0;
      return card.getBoundingClientRect().width + gap;
    };
    var atEnd = function () { return vp.scrollLeft + vp.clientWidth >= track.scrollWidth - 4; };
    var atStart = function () { return vp.scrollLeft <= 4; };
    var behavior = reducedMotion ? "auto" : "smooth";
    var goNext = function () {
      if (atEnd()) { vp.scrollTo({ left: 0, behavior: behavior }); }
      else { vp.scrollBy({ left: stepSize(), behavior: behavior }); }
    };
    var goPrev = function () {
      if (atStart()) { vp.scrollTo({ left: track.scrollWidth, behavior: behavior }); }
      else { vp.scrollBy({ left: -stepSize(), behavior: behavior }); }
    };

    var prevBtn = document.getElementById("showPrev");
    var nextBtn = document.getElementById("showNext");
    if (prevBtn) prevBtn.addEventListener("click", goPrev);
    if (nextBtn) nextBtn.addEventListener("click", goNext);

    var timer = null;
    var DELAY = 3800;
    var start = function () { if (!timer && !reducedMotion) timer = window.setInterval(goNext, DELAY); };
    var stop = function () { if (timer) { window.clearInterval(timer); timer = null; } };
    // Restart the clock after a manual interaction so it doesn't jump immediately.
    var bump = function () { stop(); start(); };
    if (prevBtn) prevBtn.addEventListener("click", bump);
    if (nextBtn) nextBtn.addEventListener("click", bump);

    vp.addEventListener("mouseenter", stop);
    vp.addEventListener("mouseleave", start);
    vp.addEventListener("focusin", stop);
    vp.addEventListener("focusout", start);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else start();
    });

    start();
  }
})();
