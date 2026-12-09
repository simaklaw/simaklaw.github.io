/* Меню, появление карточек, подсветка активного пункта. Без библиотек. */
(function () {
  "use strict";

  var btn = document.querySelector(".menu-btn");
  var panel = document.getElementById("site-menu");

  function setOpen(open) {
    if (!btn || !panel) return;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    panel.classList.toggle("is-open", open);
  }

  if (btn && panel) {
    btn.addEventListener("click", function () {
      setOpen(btn.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        btn.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".pill")) setOpen(false);
    });
    panel.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
  }

  /* Появление карточек справа */
  var reveals = document.querySelectorAll(".reveal,.rise,.bz-joy");
  if ("IntersectionObserver" in window && reveals.length) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* Игрушки на странице приложения: кнопки нажимаются, пупырки лопаются (только украшение, без звука) */
  document.addEventListener("pointerdown", function (e) {
    var j = e.target.closest && e.target.closest(".jelly");
    if (j) {
      j.classList.add("is-pressed");
      setTimeout(function () { j.classList.remove("is-pressed"); }, 160);
      return;
    }
    var b = e.target.closest && e.target.closest(".bubble");
    if (b && !b.classList.contains("is-popped")) {
      b.classList.add("is-popped");
      setTimeout(function () { b.classList.remove("is-popped"); }, 2500);
    }
  });


  /* Карусель приложений: родной скролл со snap (на телефоне инерция системная),
     мышью тянется 1:1, после отпускания продолжает по инерции и притягивается к карточке,
     у краёв упруго сопротивляется. Всё через transform и scrollLeft. */
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  Array.prototype.forEach.call(document.querySelectorAll("[data-carousel]"), function (root) {
    var sc = root.querySelector(".carousel__scroll");
    var track = root.querySelector(".carousel__track");
    var slides = Array.prototype.slice.call(track.querySelectorAll(".slide"));
    var bar = root.querySelector(".carousel__bar span");
    var scope = root.parentElement;
    var prev = scope.querySelector('[data-dir="-1"]');
    var next = scope.querySelector('[data-dir="1"]');
    var raf = 0;

    function max() { return sc.scrollWidth - sc.clientWidth; }
    function update() {
      raf = 0;
      var m = max(), x = sc.scrollLeft, w = sc.clientWidth;
      root.setAttribute("data-fit", m <= 2 ? "true" : "false");
      if (prev) prev.disabled = x <= 2;
      if (next) next.disabled = x >= m - 2;
      if (bar) bar.style.transform = "scaleX(" + (m > 0 ? Math.min(1, (x + w) / sc.scrollWidth) : 1).toFixed(3) + ")";
      if (reduce) return;
      var vc = sc.getBoundingClientRect().left + w / 2;
      slides.forEach(function (el) {
        var r = el.getBoundingClientRect();
        var o = ((r.left + r.width / 2) - vc) / w;
        el.style.setProperty("--o", o.toFixed(3));
        el.style.setProperty("--d", Math.min(1, Math.abs(o) * 1.2).toFixed(3));
      });
    }
    function sched() { if (!raf) raf = requestAnimationFrame(update); }
    sc.addEventListener("scroll", sched, { passive: true });
    window.addEventListener("resize", sched);
    update();

    function step() {
      var a = slides[0], b = slides[1];
      return b ? b.offsetLeft - a.offsetLeft : a.offsetWidth;
    }
    function go(dir) { sc.scrollBy({ left: dir * step(), behavior: reduce ? "auto" : "smooth" }); }
    if (prev) prev.addEventListener("click", function () { go(-1); });
    if (next) next.addEventListener("click", function () { go(1); });
    sc.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    });

    /* Перетаскивание мышью */
    var drag = null, moved = false;
    sc.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0 || max() <= 2) return;
      if (momentum) { cancelAnimationFrame(momentum); momentum = 0; }
      drag = { x: e.clientX, left: sc.scrollLeft, pts: [{ t: e.timeStamp, x: e.clientX }] };
      moved = false;
      track.style.transition = "none";
      sc.setPointerCapture(e.pointerId);
    });
    sc.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) > 5) { moved = true; sc.classList.add("is-dragging"); }
      if (!moved) return;
      var want = drag.left - dx, m = max();
      var clamped = Math.max(0, Math.min(m, want));
      sc.scrollLeft = clamped;
      track.style.transform = want === clamped ? "" : "translate3d(" + (-(want - clamped) * 0.3).toFixed(1) + "px,0,0)";
      drag.pts.push({ t: e.timeStamp, x: e.clientX });
      while (drag.pts.length > 2 && e.timeStamp - drag.pts[0].t > 100) drag.pts.shift();
    });
    var momentum = 0;
    function snap() {
      var pad = parseFloat(getComputedStyle(sc).scrollPaddingLeft) || 0;
      var x = sc.scrollLeft, best = 0, bd = 1e9;
      slides.forEach(function (el) {
        var t = el.offsetLeft - pad, d = Math.abs(t - x);
        if (d < bd) { bd = d; best = t; }
      });
      sc.classList.remove("is-dragging");
      sc.scrollTo({ left: Math.max(0, Math.min(max(), best)), behavior: reduce ? "auto" : "smooth" });
    }
    function end(e) {
      if (!drag) return;
      var d = drag; drag = null;
      try { sc.releasePointerCapture(e.pointerId); } catch (_) {}
      track.style.transition = "transform .5s cubic-bezier(.32,.72,0,1)";
      track.style.transform = "";
      if (!moved) return;
      var a = d.pts[0], b = d.pts[d.pts.length - 1];
      var v = b.t > a.t ? -(b.x - a.x) / (b.t - a.t) : 0; /* px/мс, знак — направление скролла */
      if (reduce || Math.abs(v) < 0.1) { snap(); return; }
      var last = performance.now();
      (function tick(now) {
        var dt = Math.min(32, now - last); last = now;
        v *= Math.pow(0.94, dt / 16);
        var nx = sc.scrollLeft + v * dt, m = max();
        sc.scrollLeft = Math.max(0, Math.min(m, nx));
        if (Math.abs(v) < 0.05 || nx < 0 || nx > m) { momentum = 0; snap(); return; }
        momentum = requestAnimationFrame(tick);
      })(last);
    }
    sc.addEventListener("pointerup", end);
    sc.addEventListener("pointercancel", end);
    sc.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    sc.addEventListener("dragstart", function (e) { e.preventDefault(); });
  });

  /* Подсветка пункта меню для раздела на экране (только якоря этой страницы) */
  var links = Array.prototype.slice.call(
    document.querySelectorAll('.nav-panel a[href^="#"]')
  );
  if ("IntersectionObserver" in window && links.length) {
    var map = {};
    links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var so = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          var a = map[entry.target.id];
          if (!a) return;
          if (entry.isIntersecting) {
            links.forEach(function (l) { l.removeAttribute("aria-current"); });
            a.setAttribute("aria-current", "true");
          }
        });
      },
      { rootMargin: "-40% 0px -50% 0px" }
    );
    Object.keys(map).forEach(function (id) {
      var sec = document.getElementById(id);
      if (sec) so.observe(sec);
    });
  }

  /* Кнопка «Версия для печати» */
  var printBtn = document.querySelector("[data-print]");
  if (printBtn) {
    printBtn.addEventListener("click", function () { window.print(); });
  }

  /* Параллакс композиции вверху главной и наклон 3D-значков RuStore */
  var fine = window.matchMedia && matchMedia("(hover:hover) and (pointer:fine)").matches;
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches;
  var hero = document.querySelector(".hero");
  var art = document.querySelector(".hero__art");
  var mark = document.querySelector(".mark");
  if (hero && art && mark && fine && !calm) {
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      var px = ((e.clientX - r.left) / r.width - 0.5) * 2;
      var py = ((e.clientY - r.top) / r.height - 0.5) * 2;
      art.style.setProperty("--px", px.toFixed(3));
      art.style.setProperty("--py", py.toFixed(3));
      mark.style.setProperty("--ry", (px * 16).toFixed(1) + "deg");
      mark.style.setProperty("--rx", (-py * 12).toFixed(1) + "deg");
    });
    hero.addEventListener("pointerleave", function () {
      art.style.setProperty("--px", 0); art.style.setProperty("--py", 0);
      mark.style.setProperty("--ry", "0deg"); mark.style.setProperty("--rx", "0deg");
    });
  }
  if (fine && !calm) {
    document.querySelectorAll(".btn--store").forEach(function (btn) {
      var ic = btn.querySelector(".rs3d");
      if (!ic) return;
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.2;
        var y = (e.clientY - r.top) / r.height - 0.5;
        ic.style.setProperty("--ry", (x * 50).toFixed(1) + "deg");
        ic.style.setProperty("--rx", (-y * 40).toFixed(1) + "deg");
      });
      btn.addEventListener("pointerleave", function () {
        ic.style.setProperty("--ry", "0deg"); ic.style.setProperty("--rx", "0deg");
      });
    });
  }

  /* Счётчики «в цифрах»: считают от нуля, когда блок виден */
  var counters = document.querySelectorAll(".stats [data-count]");
  if (counters.length && "IntersectionObserver" in window && !calm) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        co.unobserve(en.target);
        var el = en.target, to = +el.getAttribute("data-count"), t0 = null;
        el.textContent = "0";
        function step(t) {
          if (t0 === null) t0 = t;
          var k = Math.min((t - t0) / 900, 1);
          el.textContent = String(Math.round(to * (1 - Math.pow(1 - k, 3))));
          if (k < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { co.observe(el); });
  }
})();
