document.addEventListener("DOMContentLoaded", function () {
  setupNavScroll();
  setupMobileNav();
  setupTheme();
  setupActiveNav();
  setupNami();
});

function setupNavScroll() {
  var nav = document.querySelector("nav");
  window.addEventListener("scroll", function () {
    nav.classList.toggle("nav-scrolled", window.scrollY > 20);
  }, { passive: true });
}

function setupMobileNav() {
  var btn = document.querySelector(".nav-toggle");
  var links = document.querySelector(".nav-links");

  btn.addEventListener("click", function () {
    var open = links.classList.toggle("nav-expanded");
    btn.setAttribute("aria-expanded", open);
  });

  function close() {
    links.classList.remove("nav-expanded");
    btn.setAttribute("aria-expanded", false);
  }

  links.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", close);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && links.classList.contains("nav-expanded")) {
      close();
      btn.focus();
    }
  });
}

function setupTheme() {
  var btn = document.getElementById("theme-toggle");
  if (!btn) return;

  // The initial class is set by the inline script in index.html before
  // first paint. CSS swaps the moon/sun icon; this keeps screen readers in sync.
  btn.setAttribute("aria-pressed", document.body.classList.contains("dark-mode"));

  btn.addEventListener("click", function () {
    var isDark = document.body.classList.toggle("dark-mode");
    btn.setAttribute("aria-pressed", isDark);
    try { localStorage.setItem("theme", isDark ? "dark" : "light"); } catch (e) {}
  });
}

function setupActiveNav() {
  var navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
  var sections = [];

  navLinks.forEach(function (link) {
    var section = document.getElementById(link.getAttribute("href").substring(1));
    if (section) sections.push({ el: section, link: link });
  });

  if (!sections.length || !("IntersectionObserver" in window)) return;

  var activeIndex = -1;

  function setActive(i) {
    activeIndex = i;
    sections.forEach(function (s, j) { s.link.classList.toggle("nav-active", j === i); });
  }

  // Watch a thin band about a third of the way down the viewport (same
  // "active" point as before). The observer reports crossings without
  // reading layout on every scroll event, which kept the main thread busy.
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var i = sections.findIndex(function (s) { return s.el === entry.target; });
      if (entry.isIntersecting) {
        setActive(i);
      } else if (i === activeIndex && entry.boundingClientRect.top > entry.rootBounds.top) {
        // Scrolled back up past this section's top: the previous one is active again.
        setActive(i - 1);
      }
    });
  }, { rootMargin: "-33% 0px -66% 0px" });

  sections.forEach(function (s) { observer.observe(s.el); });
}

// Nami, my cat, strolls along the bottom of the page every now and then.
// Purely decorative: hidden from screen readers, ignores the pointer, and
// never shows up for visitors who prefer reduced motion.
function setupNami() {
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!window.CSS || !CSS.supports("translate", "1px")) return;

  function between(min, max) { return min + Math.random() * (max - min); }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function stroll() {
    var track = document.createElement("div");
    var cat = document.createElement("div");
    track.className = "nami-track";
    track.setAttribute("aria-hidden", "true");
    cat.className = "nami";
    track.appendChild(cat);
    document.body.appendChild(track);

    var goingRight = Math.random() < 0.5;
    var width = cat.offsetWidth;
    var fps = 24; // one walk cycle a second
    var step = width * 0.4375 / 24; // px per drawing, matched to the walk cycle so her paws don't slide
    var left = -width;
    var right = track.offsetWidth;
    var start = goingRight ? left : right;
    var end = goingRight ? right : left;
    cat.classList.toggle("nami-right", goingRight);

    function walk(from, to) {
      var total = Math.ceil(Math.abs(to - from) / step);
      var direction = to > from ? 1 : -1;
      cat.classList.remove("nami-sitting");

      // She moves only when the drawing changes. Gliding between drawings
      // makes her planted paws shake.
      return new Promise(function (resolve) {
        var began = null;
        requestAnimationFrame(function draw(now) {
          if (began === null) began = now;
          var n = Math.min(Math.floor((now - began) * fps / 1000), total);
          cat.style.translate = (from + direction * n * step) + "px";
          cat.style.backgroundPositionX = (n % 24) / 23 * 100 + "%";
          if (n < total) requestAnimationFrame(draw);
          else resolve(from + direction * total * step);
        });
      });
    }

    function sit(at) {
      cat.classList.add("nami-sitting");
      return wait(5000).then(function () { return at; });
    }

    var stop = start + (end - start) * between(0.25, 0.75);
    var trip = Math.random() < 0.6
      ? walk(start, stop).then(sit).then(function (at) { return walk(at, end); })
      : walk(start, end);

    return trip.then(function () { track.remove(); });
  }

  function next(delay) {
    wait(delay).then(function () {
      if (calm.matches || document.hidden) return;
      return stroll();
    }).then(function () { next(between(45000, 90000)); });
  }

  next(6000);
}
