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
})();
