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
})();
