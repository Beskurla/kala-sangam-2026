/* app.js — React app (plain JavaScript, no build step).
   All text and photos come from config.js. */
(function () {
  "use strict";

  var React = window.React;
  var ReactDOM = window.ReactDOM;
  var h = React.createElement;
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useRef = React.useRef;
  var C = window.SITE_CONFIG || {};

  document.title = C.pageTitle || document.title;

  /* ---------------- helpers ---------------- */

  // Accepts "path.jpg" or { src, caption } and always returns { src, caption }
  function normalize(list) {
    return (list || []).map(function (item) {
      return typeof item === "string" ? { src: item, caption: "" } : item;
    });
  }

  // Image with a friendly placeholder if the file is missing
  function Img(props) {
    var failed = useState(false);
    var hasFailed = failed[0];
    var setFailed = failed[1];
    if (!props.src || hasFailed) {
      return h(
        "div",
        { className: "img-placeholder " + (props.className || ""), role: "img", "aria-label": props.alt || "Photo" },
        h("span", null, "📷"),
        h("small", null, props.label || "Add photo in config.js")
      );
    }
    return h("img", {
      src: props.src,
      alt: props.alt || "",
      className: props.className || "",
      loading: props.eager ? "eager" : "lazy",
      draggable: false,
      onError: function () {
        setFailed(true);
      },
    });
  }

  // Fades content in when scrolled into view
  function Reveal(props) {
    var ref = useRef(null);
    var st = useState(false);
    var shown = st[0];
    var setShown = st[1];
    useEffect(function () {
      var el = ref.current;
      if (!el) return;
      if (!("IntersectionObserver" in window)) {
        setShown(true);
        return;
      }
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) {
              setShown(true);
              io.disconnect();
            }
          });
        },
        { threshold: 0.12 }
      );
      io.observe(el);
      return function () {
        io.disconnect();
      };
    }, []);
    return h(
      props.tag || "div",
      { ref: ref, className: "reveal" + (shown ? " in" : "") + (props.className ? " " + props.className : "") },
      props.children
    );
  }

  /* ---------------- Cover ("Tap to open") ---------------- */

  function Cover(props) {
    var c = C.cover || {};
    return h(
      "div",
      { className: "cover" + (props.open ? " open" : ""), onClick: props.onOpen, role: "button", tabIndex: props.open ? -1 : 0,
        onKeyDown: function (e) { if (e.key === "Enter" || e.key === " ") props.onOpen(); } },
      h(
        "div",
        { className: "cover-frame" },
        h("p", { className: "cover-small" }, c.presentedBy),
        h("h2", { className: "cover-school" }, c.school),
        h("div", { className: "ornament" }, h("span", null, "✦")),
        h("h1", { className: "cover-title" }, c.title),
        h("p", { className: "cover-city" }, c.city),
        h("p", { className: "cover-invited" }, c.invitedText),
        h("button", { className: "tap-btn", type: "button" }, c.buttonText)
      )
    );
  }

  /* ---------------- Hero ---------------- */

  function Hero() {
    var c = C.hero || {};
    return h(
      "header",
      { className: "hero" },
      h(Img, { src: c.image, className: "hero-bg", alt: "", label: "Add hero photo in config.js", eager: true }),
      h("div", { className: "hero-shade" }),
      h(
        "div",
        { className: "hero-content" },
        h("p", { className: "eyebrow light" }, c.eyebrow),
        h("h1", { className: "hero-title" }, c.title),
        h("div", { className: "ornament light" }, h("span", null, "✦"))
      ),
      h("div", { className: "scroll-hint" }, h("span", null, c.scrollText), h("i", null))
    );
  }

  /* ---------------- Scratch card ---------------- */

  function ScratchCard() {
    var s = C.scratch || {};
    var wrapRef = useRef(null);
    var canvasRef = useRef(null);
    var st = useState(false);
    var revealed = st[0];
    var setRevealed = st[1];

    useEffect(function () {
      var cv = canvasRef.current;
      var box = wrapRef.current;
      var ctx = cv.getContext("2d", { willReadFrequently: true });
      var drawing = false;
      var done = false;
      var last = null;
      var moves = 0;
      var lastWidth = 0;
      var BRUSH = 46;

      function paint() {
        var r = box.getBoundingClientRect();
        var dpr = window.devicePixelRatio || 1;
        cv.width = Math.round(r.width * dpr);
        cv.height = Math.round(r.height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalCompositeOperation = "source-over";

        var g = ctx.createLinearGradient(0, 0, r.width, r.height);
        g.addColorStop(0, "#9a6b17");
        g.addColorStop(0.25, "#e6c25a");
        g.addColorStop(0.5, "#f7e3a1");
        g.addColorStop(0.75, "#d4a63a");
        g.addColorStop(1, "#8a5d10");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, r.width, r.height);

        for (var i = 0; i < 320; i++) {
          ctx.fillStyle = "rgba(255,255,255," + (Math.random() * 0.4).toFixed(2) + ")";
          ctx.fillRect(Math.random() * r.width, Math.random() * r.height, 1.6, 1.6);
        }
        for (var j = 0; j < 140; j++) {
          ctx.fillStyle = "rgba(90,55,0," + (Math.random() * 0.18).toFixed(2) + ")";
          ctx.fillRect(Math.random() * r.width, Math.random() * r.height, 1.6, 1.6);
        }

        ctx.fillStyle = "rgba(70,40,0,0.78)";
        ctx.font = "600 17px Poppins, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("✦  SCRATCH HERE  ✦", r.width / 2, r.height / 2);
        lastWidth = r.width;
      }

      function point(e) {
        var r = cv.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      }

      function clearedFraction() {
        var data;
        try {
          data = ctx.getImageData(0, 0, cv.width, cv.height).data;
        } catch (err) {
          return 0;
        }
        var total = 0;
        var clear = 0;
        for (var i = 3; i < data.length; i += 4 * 12) {
          total++;
          if (data[i] < 40) clear++;
        }
        return total ? clear / total : 0;
      }

      function finish() {
        done = true;
        setRevealed(true);
      }

      function down(e) {
        if (done) return;
        drawing = true;
        last = point(e);
        try { cv.setPointerCapture(e.pointerId); } catch (err) {}
        move(e);
        e.preventDefault();
      }

      function move(e) {
        if (!drawing || done) return;
        var p = point(e);
        ctx.globalCompositeOperation = "destination-out";
        ctx.lineWidth = BRUSH;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(p.x + 0.01, p.y + 0.01);
        ctx.stroke();
        last = p;
        moves++;
        if (moves % 8 === 0 && clearedFraction() > 0.5) finish();
      }

      function up() {
        if (!drawing) return;
        drawing = false;
        if (!done && clearedFraction() > 0.5) finish();
      }

      function onResize() {
        var w = box.getBoundingClientRect().width;
        if (!done && Math.abs(w - lastWidth) > 1) paint();
      }

      paint();
      cv.addEventListener("pointerdown", down);
      cv.addEventListener("pointermove", move);
      cv.addEventListener("pointerup", up);
      cv.addEventListener("pointercancel", up);
      window.addEventListener("resize", onResize);
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { if (!done && !drawing) paint(); });
      }

      return function () {
        cv.removeEventListener("pointerdown", down);
        cv.removeEventListener("pointermove", move);
        cv.removeEventListener("pointerup", up);
        cv.removeEventListener("pointercancel", up);
        window.removeEventListener("resize", onResize);
      };
    }, []);

    return h(
      "div",
      { className: "scratch-block" },
      h("h3", { className: "scratch-title" }, s.title),
      h(
        "div",
        { className: "scratch-card" + (revealed ? " revealed" : ""), ref: wrapRef },
        h(
          "div",
          { className: "scratch-under" },
          h("div", { className: "scratch-dates" }, s.dates),
          h("div", { className: "scratch-month" }, s.monthYear),
          s.timeNote ? h("div", { className: "scratch-time" }, s.timeNote) : null
        ),
        h("canvas", { ref: canvasRef, className: "scratch-canvas" })
      ),
      h("p", { className: "scratch-hint" }, revealed ? "🎉 Save the dates!" : s.hint)
    );
  }

  /* ---------------- Countdown ---------------- */

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function Countdown() {
    var c = C.countdown || {};
    var target = new Date(c.target).getTime();
    var st = useState(Date.now());
    var now = st[0];
    var setNow = st[1];
    useEffect(function () {
      var id = setInterval(function () {
        setNow(Date.now());
      }, 1000);
      return function () {
        clearInterval(id);
      };
    }, []);

    var diff = target - now;
    var body;
    if (isNaN(target) || diff <= 0) {
      body = h("p", { className: "count-ended" }, c.endedText);
    } else {
      var d = Math.floor(diff / 86400000);
      var hr = Math.floor((diff % 86400000) / 3600000);
      var m = Math.floor((diff % 3600000) / 60000);
      var sec = Math.floor((diff % 60000) / 1000);
      var cell = function (n, label) {
        return h("div", { className: "count-cell", key: label }, h("strong", null, pad(n)), h("span", null, label));
      };
      body = h("div", { className: "count-grid" }, cell(d, "Days"), cell(hr, "Hours"), cell(m, "Minutes"), cell(sec, "Seconds"));
    }
    return h("div", { className: "countdown" }, h("h3", { className: "count-title" }, c.title), body);
  }

  /* ---------------- Carousel ---------------- */

  function Carousel(props) {
    var slides = normalize(props.slides);
    var st = useState(0);
    var idx = st[0];
    var setIdx = st[1];
    var pausedRef = useRef(false);
    var startX = useRef(null);
    var count = slides.length;

    function go(n) {
      setIdx(((n % count) + count) % count);
    }

    useEffect(
      function () {
        if (!props.autoplayMs || count < 2) return;
        var id = setInterval(function () {
          if (!pausedRef.current) setIdx(function (i) { return (i + 1) % count; });
        }, props.autoplayMs);
        return function () {
          clearInterval(id);
        };
      },
      [props.autoplayMs, count]
    );

    if (!count) return null;

    return h(
      "div",
      {
        className: "carousel",
        onMouseEnter: function () { pausedRef.current = true; },
        onMouseLeave: function () { pausedRef.current = false; },
        onKeyDown: function (e) {
          if (e.key === "ArrowLeft") go(idx - 1);
          if (e.key === "ArrowRight") go(idx + 1);
        },
        tabIndex: 0,
        "aria-roledescription": "carousel",
      },
      h(
        "div",
        {
          className: "carousel-viewport",
          onPointerDown: function (e) { startX.current = e.clientX; pausedRef.current = true; },
          onPointerUp: function (e) {
            if (startX.current !== null) {
              var dx = e.clientX - startX.current;
              if (Math.abs(dx) > 40) go(dx < 0 ? idx + 1 : idx - 1);
            }
            startX.current = null;
            pausedRef.current = false;
          },
          onPointerCancel: function () { startX.current = null; pausedRef.current = false; },
        },
        h(
          "div",
          { className: "carousel-track", style: { transform: "translateX(-" + idx * 100 + "%)" } },
          slides.map(function (sl, i) {
            return h(
              "figure",
              { className: "carousel-slide", key: i, "aria-hidden": i !== idx },
              h(Img, { src: sl.src, alt: sl.caption || "Talent Show 2025 photo " + (i + 1), label: "Carousel photo " + (i + 1) }),
              sl.caption ? h("figcaption", null, sl.caption) : null
            );
          })
        )
      ),
      count > 1
        ? h(
            React.Fragment,
            null,
            h("button", { className: "car-btn prev", type: "button", "aria-label": "Previous photo", onClick: function () { go(idx - 1); } }, "‹"),
            h("button", { className: "car-btn next", type: "button", "aria-label": "Next photo", onClick: function () { go(idx + 1); } }, "›"),
            h(
              "div",
              { className: "car-dots" },
              slides.map(function (_, i) {
                return h("button", {
                  key: i,
                  type: "button",
                  className: i === idx ? "on" : "",
                  "aria-label": "Go to photo " + (i + 1),
                  onClick: function () { go(i); },
                });
              })
            )
          )
        : null
    );
  }

  /* ---------------- Gallery + lightbox ---------------- */

  function Gallery(props) {
    var photos = normalize(props.photos);
    var st = useState(null);
    var open = st[0];
    var setOpen = st[1];

    useEffect(
      function () {
        if (open === null) return;
        function key(e) {
          if (e.key === "Escape") setOpen(null);
          if (e.key === "ArrowLeft") setOpen(function (i) { return (i + photos.length - 1) % photos.length; });
          if (e.key === "ArrowRight") setOpen(function (i) { return (i + 1) % photos.length; });
        }
        window.addEventListener("keydown", key);
        return function () {
          window.removeEventListener("keydown", key);
        };
      },
      [open, photos.length]
    );

    if (!photos.length) return null;

    return h(
      "div",
      null,
      h(
        "div",
        { className: "gallery-grid" },
        photos.map(function (p, i) {
          return h(
            "button",
            { className: "gallery-item", type: "button", key: i, onClick: function () { setOpen(i); }, "aria-label": "Open photo " + (i + 1) },
            h(Img, { src: p.src, alt: p.caption || "Talent Show 2025 moment " + (i + 1), label: "Photo " + (i + 1) })
          );
        })
      ),
      open !== null
        ? h(
            "div",
            { className: "lightbox", onClick: function () { setOpen(null); } },
            h("button", { className: "lb-close", type: "button", "aria-label": "Close", onClick: function () { setOpen(null); } }, "×"),
            photos.length > 1
              ? h("button", { className: "lb-nav prev", type: "button", "aria-label": "Previous", onClick: function (e) { e.stopPropagation(); setOpen((open + photos.length - 1) % photos.length); } }, "‹")
              : null,
            h("div", { className: "lb-img", onClick: function (e) { e.stopPropagation(); } }, h(Img, { src: photos[open].src, alt: photos[open].caption || "", label: "Photo " + (open + 1), eager: true })),
            photos.length > 1
              ? h("button", { className: "lb-nav next", type: "button", "aria-label": "Next", onClick: function (e) { e.stopPropagation(); setOpen((open + 1) % photos.length); } }, "›")
              : null
          )
        : null
    );
  }

  /* ---------------- Sections ---------------- */

  function Invitation() {
    var c = C.invitation || {};
    return h(
      "section",
      { className: "section cream" },
      h(
        "div",
        { className: "container narrow center" },
        h(Reveal, null,
          h("p", { className: "eyebrow" }, c.eyebrow),
          h("h2", { className: "headline" }, c.headline),
          h("div", { className: "ornament" }, h("span", null, "✦")),
          h("p", { className: "lead" }, c.about)
        ),
        c.image
          ? h(Reveal, { className: "photo-frame" }, h(Img, { src: c.image, alt: c.imageAlt, label: "Add school photo in config.js" }))
          : null,
        h(Reveal, null, h(ScratchCard)),
        h(Reveal, null, h(Countdown))
      )
    );
  }

  function Highlights() {
    var items = C.highlights || [];
    return h(
      "section",
      { className: "section navy" },
      h(
        "div",
        { className: "container center" },
        h(
          Reveal,
          { className: "tiles" },
          items.map(function (it, i) {
            return h("div", { className: "tile", key: i }, h("span", { className: "tile-icon" }, it.icon), h("p", null, it.text));
          })
        ),
        h(Reveal, null, h("blockquote", { className: "quote" }, "“" + (C.quote || "") + "”"))
      )
    );
  }

  function TalentShow2025() {
    var t = C.talentShow2025 || {};
    return h(
      "section",
      { className: "section cream", id: "talent-2025" },
      h(
        "div",
        { className: "container center" },
        h(Reveal, null,
          h("p", { className: "eyebrow" }, t.subtitle),
          h("h2", { className: "headline" }, t.title),
          h("div", { className: "ornament" }, h("span", null, "✦")),
          t.description ? h("p", { className: "lead narrow-text" }, t.description) : null
        ),
        (t.carousel || []).length
          ? h(Reveal, null, h("h3", { className: "sub-title" }, t.carouselTitle), h(Carousel, { slides: t.carousel, autoplayMs: t.carouselAutoplayMs }))
          : null,
        (t.gallery || []).length
          ? h(Reveal, null, h("h3", { className: "sub-title" }, t.galleryTitle), h(Gallery, { photos: t.gallery }))
          : null
      )
    );
  }

  function Venue() {
    var v = C.venue || {};
    return h(
      "section",
      { className: "section navy" },
      h(
        "div",
        { className: "container narrow center" },
        h(Reveal, null,
          h("h4", { className: "venue-title" }, v.title),
          h("div", { className: "ornament light" }, h("span", null, "✦")),
          h("p", { className: "venue-name" }, v.name),
          h("address", { className: "venue-address" },
            (v.addressLines || []).map(function (line, i) {
              return h("span", { key: i }, line, h("br"));
            })
          ),
          h("a", { className: "maps-btn", href: v.mapsLink, target: "_blank", rel: "noopener noreferrer" }, "📍 " + v.mapsButtonText)
        )
      )
    );
  }

  /* ---------------- App ---------------- */

  function App() {
    var st = useState(false);
    var open = st[0];
    var setOpen = st[1];
    var audioRef = useRef(null);
    var ms = useState(false);
    var playing = ms[0];
    var setPlaying = ms[1];

    function openInvite() {
      if (open) return;
      setOpen(true);
      document.body.classList.remove("locked");
      window.scrollTo(0, 0);
      if (C.music && audioRef.current) {
        var p = audioRef.current.play();
        if (p && p.then) p.then(function () { setPlaying(true); }).catch(function () {});
      }
    }

    function toggleMusic() {
      var a = audioRef.current;
      if (!a) return;
      if (a.paused) { a.play(); setPlaying(true); } else { a.pause(); setPlaying(false); }
    }

    return h(
      React.Fragment,
      null,
      C.music ? h("audio", { ref: audioRef, src: C.music, loop: true, preload: "auto" }) : null,
      h(Cover, { open: open, onOpen: openInvite }),
      C.music && open
        ? h("button", { className: "music-btn", type: "button", onClick: toggleMusic, "aria-label": playing ? "Pause music" : "Play music" }, playing ? "♪" : "♪̸")
        : null,
      h(
        "main",
        { className: "page" },
        h(Hero),
        h(Invitation),
        h(Highlights),
        h(TalentShow2025),
        h(Venue),
        h("footer", { className: "footer" }, C.footer)
      )
    );
  }

  ReactDOM.createRoot(document.getElementById("root")).render(h(App));
})();
