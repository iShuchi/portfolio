/* ============================================================
   Shuchi Saxena — Portfolio interactions
   ============================================================ */
(function () {
  "use strict";

  /* ---- Typed greeting (Experience page) ----
     Type the welcome line, then the summary underneath it, hold, then let the block
     collapse so the line glides from the centre of the page to the top — shrinking a
     little as it settles into being the page title, with the summary following it up
     and staying under it — while the equation field fades out and the cards come in.
     "Skip intro" jumps straight to the glide.
     It runs once per visit: the page's <head> sets .tw-run pre-paint, and adds .tw-skip
     with the settled classes if the greeting has already been typed this session. */
  (function () {
    var typed = document.getElementById("twText");
    if (!typed) return;                                   // not the Experience page
    var summaryEl = document.getElementById("twSummary");
    var skipBtn = document.getElementById("skipIntro");
    var root = document.documentElement;
    /* Both sentences live in the markup, on the aria-label of the heading and of the
       paragraph — edit them there and the typing follows. (Screen readers read those
       labels; the typed spans are aria-hidden.) */
    var labelOf = function (el, fallback) {
      var owner = el && el.parentNode;
      var text = owner && owner.getAttribute ? owner.getAttribute("aria-label") : "";
      return (text || fallback).replace(/\s+/g, " ").trim();
    };
    var line = labelOf(typed, "Welcome to My Life");
    var summary = labelOf(summaryEl, "");

    /* Phrases to type in bold, listed on the paragraph's data-bold (| separated).
       Ranges are resolved once, then each keystroke re-renders what has been typed
       so far with <strong> around whichever part of a phrase is already out. */
    var boldRanges = (function (el, text) {
      var attr = el && el.getAttribute ? el.getAttribute("data-bold") : "";
      if (!attr) return [];
      var ranges = [];
      attr.split("|").forEach(function (phrase) {
        phrase = phrase.trim();
        if (!phrase) return;
        var at = text.indexOf(phrase);
        while (at !== -1) {
          ranges.push([at, at + phrase.length]);
          at = text.indexOf(phrase, at + phrase.length);
        }
      });
      return ranges.sort(function (a, b) { return a[0] - b[0]; });
    })(summaryEl && summaryEl.parentNode, summary);

    var escapeHtml = function (s) {
      return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    };
    // Render the first `count` characters, bolding the parts inside a range.
    var render = function (el, text, count, ranges) {
      if (!ranges.length) { el.textContent = text.slice(0, count); return; }
      var html = "", at = 0;
      ranges.forEach(function (r) {
        if (at >= count) return;
        html += escapeHtml(text.slice(at, Math.min(r[0], count)));
        if (count > r[0]) html += "<strong>" + escapeHtml(text.slice(r[0], Math.min(r[1], count))) + "</strong>";
        at = Math.max(at, Math.min(r[1], count));
      });
      if (at < count) html += escapeHtml(text.slice(at, count));
      el.innerHTML = html;
    };

    /* Typed already, earlier in this session — the settled layout was set pre-paint, so
       all that is left is to stand the finished sentences up in it. No typing, no wait. */
    if (root.classList.contains("tw-skip")) {
      typed.textContent = line;
      if (summaryEl) render(summaryEl, summary, summary.length, boldRanges);
      root.classList.add("tw-sum", "tw-lift", "tw-done", "tw-set");
      return;
    }

    var timer = null;                                     // the pending keystroke
    var lifted = false;

    var section = document.getElementById("tw");
    var stack = section && section.querySelector(".tw__stack");

    var lift = function () {
      if (lifted) return;
      lifted = true;
      window.clearTimeout(timer);
      if (skipBtn) skipBtn.classList.remove("is-visible");
      // Glide to exactly the height the line + summary need, so nothing is clipped
      // on the way down and nothing jumps when the block is handed back to the flow.
      if (stack) section.style.height = Math.ceil(stack.getBoundingClientRect().height) + "px";
      root.classList.add("tw-lift");                      // the line rises to the top
      window.setTimeout(function () {
        root.classList.add("tw-done");                    // cards follow it in
      }, 620);
      window.setTimeout(function () {
        root.classList.add("tw-set");                     // glide over — height back to content
        if (section) section.style.height = "";
      }, 1300);
    };

    /* Skip: finish both lines instantly and go straight to the glide. */
    var skip = function () {
      if (lifted) return;
      typed.textContent = line;
      if (summaryEl) render(summaryEl, summary, summary.length, boldRanges);
      root.classList.add("tw-sum");
      lift();
    };
    if (skipBtn) skipBtn.addEventListener("click", skip);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      typed.textContent = line;
      if (summaryEl) render(summaryEl, summary, summary.length, boldRanges);
      root.classList.add("tw-lift", "tw-done", "tw-set");
      return;
    }

    /* ---- Typewriter sound ----
       Synthesised rather than loaded: a band-passed noise burst per keystroke, a
       duller one for the space bar, and the carriage bell when a line finishes.
       Browsers keep audio muted until the visitor interacts with the page, so the
       context is unlocked on the first gesture we see — until then the typing is
       simply silent. */
    var sound = (function () {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      var noop = { key: function () {}, bell: function () {} };
      if (!Ctx) return noop;
      var ctx = null, master = null, noise = null, last = 0;

      var ready = function () {
        if (!ctx) {
          try { ctx = new Ctx(); } catch (e) { return null; }
          master = ctx.createGain();
          master.gain.value = 0.55;
          master.connect(ctx.destination);
          var len = Math.floor(ctx.sampleRate * 0.2);
          noise = ctx.createBuffer(1, len, ctx.sampleRate);
          var data = noise.getChannelData(0);
          for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
          var unlock = function () { if (ctx.state === "suspended") ctx.resume().catch(function () {}); };
          ["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
            document.addEventListener(ev, unlock, { once: true, passive: true });
          });
        }
        if (ctx.state === "suspended") { ctx.resume().catch(function () {}); return null; }
        return ctx;
      };

      return {
        key: function (ch) {
          var c = ready();
          if (!c) return;
          var t = c.currentTime;
          if (t - last < 0.04) return;                    // no machine-gun on fast runs
          last = t;
          var space = ch === " ";
          var src = c.createBufferSource();
          src.buffer = noise;
          var bp = c.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.value = space ? 780 : 1750 + Math.random() * 850;
          bp.Q.value = space ? 0.9 : 1.7;
          var g = c.createGain();
          var peak = space ? 0.17 : 0.09 + Math.random() * 0.05;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(peak, t + 0.002);
          g.gain.exponentialRampToValueAtTime(0.0001, t + (space ? 0.055 : 0.032));
          src.connect(bp); bp.connect(g); g.connect(master);
          src.start(t); src.stop(t + 0.1);
        },
        bell: function () {
          var c = ready();
          if (!c) return;
          var t = c.currentTime;
          var osc = c.createOscillator();
          osc.type = "sine";
          osc.frequency.value = 1760;
          var g = c.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.08, t + 0.005);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
          osc.connect(g); g.connect(master);
          osc.start(t); osc.stop(t + 0.6);
        }
      };
    })();

    var typeInto = function (el, text, base, jitter, done, ranges) {
      var i = 0;
      var step = function () {
        if (lifted) return;                               // skipped out from under us
        var ch = text.charAt(i);
        render(el, text, ++i, ranges || []);
        sound.key(ch);
        if (i < text.length) timer = window.setTimeout(step, base + Math.random() * jitter);
        else timer = window.setTimeout(done, 0);
      };
      step();
    };

    if (skipBtn) skipBtn.classList.add("is-visible");
    timer = window.setTimeout(function () {               // a beat before the first key
      typeInto(typed, line, 62, 55, function () {
        sound.bell();                                     // carriage return
        if (!summaryEl || !summary) { timer = window.setTimeout(lift, 2000); return; }
        timer = window.setTimeout(function () {
          root.classList.add("tw-sum");                   // caret hands over to the summary
          typeInto(summaryEl, summary, 22, 30, function () {
            timer = window.setTimeout(lift, 1800);        // hold both finished lines
          }, boldRanges);
        }, 620);
      });
    }, 340);
  })();

  (function () {
    var root = document.documentElement;
    // Inner pages (/pages/*) own their warm palette + cool→warm fade in their <head>
    // script. Here we only handle the home page's warm→cool return so the two never
    // fight over the class (which was collapsing the fade into an instant snap).
    if (location.pathname.indexOf("/pages/") !== -1) return;

    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (root.classList.contains("theme-warm")) {          // home, arrived warm from an inner page
      if (reduced) {
        root.classList.remove("theme-warm");
      } else {
        root.classList.add("theme-animating");
        requestAnimationFrame(function () {
          requestAnimationFrame(function () { root.classList.remove("theme-warm"); });
        });
        window.setTimeout(function () { root.classList.remove("theme-animating"); }, 1000);
      }
    }
    try { sessionStorage.removeItem("themeWarm"); } catch (e) {}   // home is cool now
  })();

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


  var avail = document.querySelector(".avail");
  if (avail) {
    var openAvail = function () { avail.classList.add("is-open"); };
    avail.addEventListener("mouseenter", openAvail);
    avail.addEventListener("focusin", openAvail);
    document.addEventListener("click", function (e) {
      if (!avail.contains(e.target)) avail.classList.remove("is-open");
    });
  }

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

    var setOpen = function (node, on) {
      node.classList.toggle("is-open", on);
      node.setAttribute("aria-expanded", String(on));
    };
    var closeAllTrees = function () {
      skillNodes.forEach(function (n) { setOpen(n, false); });
    };
    var openTree = function (node) {
      closeAllTrees();                   // never leave another tree open
      setOpen(node, true);
      shoveAround(node);
    };
    var closeTree = function (node) {
      setOpen(node, false);
      clearShoves();
    };

    var demoTimer = null;
    var stopDemo = function () { window.clearTimeout(demoTimer); demoTimer = null; };
    // Touch has no hover: there, a tap opens and a second tap (or a tap outside) closes.
    var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    skillNodes.forEach(function (node) {
      var open = function () { stopDemo(); openTree(node); };
      var close = function () { closeTree(node); };
      var toggle = function () {
        stopDemo();
        if (node.classList.contains("is-open")) close(); else openTree(node);
      };
      if (canHover) {
        node.addEventListener("mouseenter", open);
        node.addEventListener("mouseleave", close);
        node.addEventListener("focusin", open);   // tabbing through opens, as hovering does
        node.addEventListener("click", open);     // a click on an open tree keeps it open
      } else {
        node.addEventListener("click", toggle);
      }
      node.addEventListener("focusout", close);
      node.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
      });
    });
    document.addEventListener("click", function (e) {      // tap anywhere else closes
      if (!skillsFloat.contains(e.target)) { stopDemo(); closeAllTrees(); clearShoves(); }
    });

    /* Nobody hovers a tag that doesn't look like it does anything. The first time the
       cluster scrolls into view, one tree unfolds on its own and folds back — after
       that the caret on each tag is enough. Once a session, and any interaction with
       the cluster cancels it. */
    (function () {
      var seen = false;
      try { seen = sessionStorage.getItem("skillDemo") === "1"; } catch (e) {}
      if (seen || !skillNodes.length || !("IntersectionObserver" in window)) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      var io = new IntersectionObserver(function (entries) {
        if (!entries.some(function (en) { return en.isIntersecting; })) return;
        io.disconnect();
        try { sessionStorage.setItem("skillDemo", "1"); } catch (e) {}
        demoTimer = window.setTimeout(function () {
          if (skillsFloat.querySelector(".skill-node.is-open")) return;   // already exploring
          openTree(skillNodes[0]);
          demoTimer = window.setTimeout(function () { closeTree(skillNodes[0]); }, 2600);
        }, 700);
      }, { threshold: 0.55 });
      io.observe(skillsFloat);
    })();
  }

  /* ---- Reveal on scroll ---- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {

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

  /* ---- Interactive cards: click a card to expand it into a modal on the same screen ---- */
  var cardModal = document.getElementById("cardModal");
  if (cardModal) {
    var modalBody = cardModal.querySelector(".cardmodal__body");
    var closeBtn = cardModal.querySelector(".cardmodal__close");
    var lastCard = null;

    var openCard = function (card) {
      lastCard = card;
      var q = function (sel) { var el = card.querySelector(sel); return el ? el.innerHTML : ""; };
      var media = card.querySelector(".card__media");
      var detail = card.querySelector(".card__detail");
      var eyebrow = q(".card__eyebrow");
      var title = q(".card__title");
      var org = q(".card__org");
      var desc = q(".card__desc");
      var more = q(".card__more");
      var tags = q(".card__tags");
      var skills = card.querySelector(".card__skills");
      var tools = card.querySelector(".card__tools");
      var featured = card.querySelector(".card__featured");
      var profile = card.querySelector(".card__profile");

      var html = '<div class="expanded">';
      if (media) html += '<div class="expanded__banner">' + media.innerHTML + "</div>";
      html += '<div class="expanded__head">';
      html += '<div class="expanded__headText">';
      if (title) html += '<h2 class="expanded__title">' + title + "</h2>";
      if (org) html += '<p class="expanded__org">' + org + "</p>";
      html += "</div>";
      if (eyebrow) html += '<span class="expanded__dur">' + eyebrow + "</span>";
      html += "</div>";
      // Problem statement + description on the left; the detail photo (if any) at the right.
      html += '<div class="expanded__main">';
      html += '<div class="expanded__text">';
      if (desc) html += '<p class="expanded__lead">' + desc + "</p>";
      if (more) html += '<div class="expanded__body">' + more + "</div>";
      if (profile) html += profile.innerHTML;
      html += "</div>";
      if (detail) html += '<figure class="expanded__figure">' + detail.innerHTML + "</figure>";
      html += "</div>";
      // Skills + Tools sections after the description (fall back to the tag capsule otherwise).
      if (skills || tools || featured) {
        html += '<div class="expanded__meta">';
        if (skills) html += '<section class="expanded__group"><h3 class="expanded__grouptitle">Knowledge Base</h3><ul class="expanded__pills">' + skills.innerHTML + "</ul></section>";
        if (tools) html += '<section class="expanded__group"><h3 class="expanded__grouptitle">Skills</h3><div class="expanded__tools">' + tools.innerHTML + "</div></section>";
        if (featured) html += '<section class="expanded__group expanded__group--featured"><h3 class="expanded__grouptitle">Featured<span class="expanded__dot">.</span></h3><div class="expanded__featured">' + featured.innerHTML + "</div></section>";
        html += "</div>";
      } else if (tags) {
        html += '<ul class="expanded__tags">' + tags + "</ul>";
      }
      html += "</div>";

      modalBody.innerHTML = html;
      cardModal.classList.add("is-open");
      cardModal.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      if (closeBtn) closeBtn.focus();
    };
    var closeCard = function () {
      cardModal.classList.remove("is-open");
      cardModal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("modal-open");
      if (lastCard) { lastCard.focus(); lastCard = null; }
    };

    document.querySelectorAll(".cardrow .card").forEach(function (card) {
      card.addEventListener("click", function () { openCard(card); });
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openCard(card); }
      });
    });
    cardModal.querySelectorAll("[data-close]").forEach(function (el) {
      el.addEventListener("click", closeCard);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && cardModal.classList.contains("is-open")) closeCard();
    });
  }

  /* ---- Home timeline: one card at a time ----
     Experience cards show above the line, achievements below it. Between two cards the
     current one fades out; if the next one lives on the other side, the line slides
     (down for experience, up for achievements) before the new card fades in.
     Hovering or focusing the visible card pauses the cycle; clicking a dot jumps to that card. */
  var xpRoot = document.querySelector(".xp");
  var xpStages = Array.prototype.slice.call(document.querySelectorAll(".xp__stage"));
  if (xpRoot && xpStages.length) {
    var xpCards = Array.prototype.slice.call(document.querySelectorAll(".xp__stage .xpc"))
      .sort(function (a, b) { return (+a.getAttribute("data-i")) - (+b.getAttribute("data-i")); });
    var xpItems = Array.prototype.slice.call(document.querySelectorAll(".xp__line .xp__item"));
    var xpTicks = Array.prototype.slice.call(document.querySelectorAll(".xp__ticks li"));
    var HOLD = 4200;            // how long a card stays up
    var FADE = 480;             // card fade-out before anything moves
    var SLIDE = 720;            // the line sliding to the other side (matches the CSS transition)
    var current = -1, holdTimer = null, swapTimer = null, paused = false;

    var isAch = function (n) { return n >= 0 && xpCards[n].classList.contains("xpc--ach"); };

    var setActive = function (n) {
      xpCards.forEach(function (card, k) {
        var on = k === n;
        card.classList.toggle("is-active", on);
        card.setAttribute("aria-hidden", on ? "false" : "true");
        var link = card.querySelector("a");
        if (link) link.tabIndex = on ? 0 : -1;
      });
      xpItems.forEach(function (item, k) {
        item.classList.toggle("is-active", k === n);
        var dot = item.querySelector(".xp__dot");
        if (dot) dot.setAttribute("aria-pressed", k === n ? "true" : "false");
      });
      xpTicks.forEach(function (tick, k) { tick.classList.toggle("is-active", k === n); });
    };

    var advance = function () {
      if (paused || document.hidden) { holdTimer = window.setTimeout(advance, 600); return; }
      go(current + 1);
    };
    var show = function (n) {
      setActive(n);
      window.clearTimeout(holdTimer);
      holdTimer = window.setTimeout(advance, HOLD);    // each card gets its full time on screen
    };

    var go = function (n) {
      n = (n + xpCards.length) % xpCards.length;
      window.clearTimeout(swapTimer);
      window.clearTimeout(holdTimer);
      current = n;
      setActive(-1);                                    // fade the current card out
      swapTimer = window.setTimeout(function () {
        var ach = isAch(n);
        if (ach === xpRoot.classList.contains("xp--ach")) { show(n); return; }
        xpRoot.classList.toggle("xp--ach", ach);        // slide the line to make room
        swapTimer = window.setTimeout(function () { show(n); }, SLIDE);
      }, FADE);
    };

    // The first card is already up in the markup (so it shows even without JS) — adopt it.
    current = 0;
    xpRoot.classList.toggle("xp--ach", isAch(0));
    setActive(0);
    holdTimer = window.setTimeout(advance, HOLD + 1200); // a little longer: it arrives with the page

    // Pause only while the pointer (or keyboard focus) is on the card that's showing —
    // not anywhere over the stages, which cover big empty areas around the line.
    xpCards.forEach(function (card) {
      var box = card.querySelector(".xpc__card") || card;
      box.addEventListener("mouseenter", function () { if (card.classList.contains("is-active")) paused = true; });
      box.addEventListener("mouseleave", function () { paused = false; });
      box.addEventListener("focusin", function () { paused = true; });
      box.addEventListener("focusout", function () { paused = false; });
    });

    xpItems.forEach(function (item, k) {
      var dot = item.querySelector(".xp__dot");
      if (!dot) return;
      dot.addEventListener("click", function () {
        if (k === current) return;
        go(k);
      });
    });
  }
})();
