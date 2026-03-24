(function () {
  "use strict";

  const cfg = window.SITE_CONTENT || {};
  const projects = window.PORTFOLIO_PROJECTS || [];

  function esc(s) {
    const d = document.createElement("div");
    d.textContent = s == null ? "" : String(s);
    return d.innerHTML;
  }

  /** Safe for double-quoted HTML attributes (URLs, etc.). */
  function escAttr(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  }

  /**
   * Encode each path segment (handles spaces, parentheses in WhatsApp file names, etc.).
   * Do not wrap in encodeURI() — that can break already-encoded % sequences on some browsers.
   */
  function assetUrl(path) {
    if (!path) return "";
    return path
      .replace(/\\/g, "/")
      .split("/")
      .filter(function (s) {
        return s.length;
      })
      .map(encodeURIComponent)
      .join("/");
  }

  /**
   * Resolve a site-relative path against the current page URL (fixes file:// and subfolder hosting).
   */
  function assetSrc(path) {
    var rel = assetUrl(path);
    if (!rel) return "";
    try {
      return new URL(rel, window.location.href).href;
    } catch (e) {
      return "./" + rel;
    }
  }

  /** All image filenames for a project (supports legacy data with only `image`). */
  function getProjectImages(p) {
    if (!p) return [];
    if (Array.isArray(p.images) && p.images.length) return p.images;
    if (typeof p.images === "string" && p.images) return [p.images];
    if (p.image) return [p.image];
    return [];
  }

  /** PDF filenames in the project folder (from generate-projects.ps1). */
  function getProjectPdfs(p) {
    if (!p || !Array.isArray(p.pdfs)) return [];
    return p.pdfs;
  }

  var THUMB_PDF_ONLY =
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400"><rect fill="#1a1f2e" width="640" height="400"/><text x="320" y="200" text-anchor="middle" fill="#7dd3fc" font-family="system-ui,sans-serif" font-size="15" font-weight="600">PDF</text></svg>'
    );

  var gallery = {
    modalOpen: false,
    lightboxOpen: false,
    projectIndex: 0,
    imageIndex: 0,
    lastFocus: null,
  };

  function initNav() {
    const header = document.querySelector(".site-header");
    const toggle = document.querySelector(".nav-toggle");
    const menu = document.querySelector(".nav-menu");
    const links = menu ? menu.querySelectorAll("a[href^='#']") : [];

    if (toggle && menu) {
      toggle.addEventListener("click", function () {
        const open = menu.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
      links.forEach(function (a) {
        a.addEventListener("click", function () {
          menu.classList.remove("is-open");
          toggle.setAttribute("aria-expanded", "false");
        });
      });
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!header) return;
        header.classList.toggle("is-scrolled", window.scrollY > 24);
      },
      { passive: true }
    );
  }

  function fillContent() {
    document.querySelectorAll("[data-bind='name']").forEach(function (el) {
      el.textContent = cfg.name || "";
    });
    document.querySelectorAll("[data-bind='role']").forEach(function (el) {
      el.textContent = cfg.role || "";
    });
    var tag = document.querySelector("[data-bind='heroTagline']");
    if (tag) tag.textContent = cfg.heroTagline || "";
    var intro = document.querySelector("[data-bind='heroIntro']");
    if (intro) intro.textContent = cfg.heroIntro || "";
    var about = document.querySelector("[data-bind='about']");
    if (about) about.textContent = cfg.about || "";

    var aboutLogoImg = document.querySelector("[data-bind='aboutLogo']");
    var aboutVisual = document.querySelector(".about__visual");
    if (aboutLogoImg) {
      if (cfg.aboutLogo) {
        aboutLogoImg.src = assetSrc(cfg.aboutLogo);
        aboutLogoImg.alt = (cfg.name || "Portfolio") + " — brand logo";
        if (aboutVisual) aboutVisual.hidden = false;
      } else {
        if (aboutVisual) aboutVisual.hidden = true;
      }
    }

    document.querySelectorAll("[data-bind='email']").forEach(function (el) {
      if (cfg.email) el.textContent = cfg.email;
    });
    var mailLink = document.getElementById("contact-email-link");
    if (mailLink && cfg.email) mailLink.href = "mailto:" + cfg.email;

    var phoneLink = document.getElementById("contact-phone-link");
    if (phoneLink) {
      if (cfg.phoneDial) {
        phoneLink.href = "tel:" + String(cfg.phoneDial).replace(/\s/g, "");
      } else if (cfg.phone) {
        phoneLink.href = "tel:" + String(cfg.phone).replace(/\s/g, "");
      }
    }
    document.querySelectorAll("[data-bind='phone']").forEach(function (el) {
      if (cfg.phone) el.textContent = cfg.phone;
    });

    var cv = document.querySelector("[data-bind='cvDownload']");
    if (cv && cfg.cvFile) {
      cv.href = assetSrc(cfg.cvFile);
      cv.setAttribute("download", "");
    }

    var certRoot = document.querySelector("[data-bind='certificates']");
    if (certRoot) {
      var certs = cfg.certificates || [];
      if (certs.length) {
        certRoot.innerHTML = certs
          .map(function (c) {
            var href = c.file ? assetSrc(c.file) : "";
            var desc = c.description
              ? '<p class="cert-card__desc">' + esc(c.description) + "</p>"
              : "";
            var fname = (c.file || "").toLowerCase();
            var badge = "FILE";
            if (fname.endsWith(".pdf")) badge = "PDF";
            else if (fname.match(/\.(heic|jpg|jpeg|png|webp)$/)) badge = "IMG";
            var btnLabel = fname.endsWith(".pdf") ? "Download PDF" : "Download file";
            return (
              '<article class="cert-card reveal">' +
              '<div class="cert-card__badge" aria-hidden="true">' +
              badge +
              "</div>" +
              '<h3 class="cert-card__title">' +
              esc(c.title) +
              "</h3>" +
              desc +
              (href
                ? '<a class="btn btn--primary cert-card__btn" href="' +
                  escAttr(href) +
                  '" download>' +
                  esc(btnLabel) +
                  "</a>"
                : "")
              + "</article>"
            );
          })
          .join("");
      } else {
        certRoot.innerHTML =
          '<p class="certificates-empty">No certificates listed. Add entries in <code>js/content.js</code> (<code>certificates</code>).</p>';
      }
    }

    var skillsRoot = document.querySelector("[data-bind='skills']");
    if (skillsRoot && cfg.skills && cfg.skills.length) {
      skillsRoot.innerHTML = cfg.skills
        .map(function (s) {
          return (
            '<article class="skill-card reveal">' +
            '<span class="skill-card__icon" aria-hidden="true">' +
            esc(s.icon) +
            "</span>" +
            '<h3 class="skill-card__title">' +
            esc(s.name) +
            "</h3>" +
            "</article>"
          );
        })
        .join("");
    }
  }

  function renderProjects() {
    var grid = document.querySelector("[data-bind='projects']");
    if (!grid) return;

    if (!projects.length) {
      grid.innerHTML =
        '<p class="projects-empty">No projects found. Add image folders in the workspace and run <code>scripts/generate-projects.ps1</code>.</p>';
      return;
    }

    grid.innerHTML = projects
      .map(function (p, idx) {
        var imgs = getProjectImages(p);
        var pdfs = getProjectPdfs(p);
        var thumbFile = imgs[0] || p.image || "";
        var imgSrc = thumbFile
          ? assetSrc(p.folder + "/" + thumbFile)
          : pdfs.length
            ? THUMB_PDF_ONLY
            : "";
        var n = imgs.length;
        var countParts = [];
        if (n === 1) countParts.push("1 image");
        else if (n > 1) countParts.push(n + " images");
        if (pdfs.length === 1) countParts.push("1 PDF");
        else if (pdfs.length > 1) countParts.push(pdfs.length + " PDFs");
        var countLabel = countParts.join(" · ");
        var ctaText =
          !n && pdfs.length
            ? "View PDF"
            : n && pdfs.length
              ? "View gallery & PDF"
              : "View all images";
        var hasLive = p.liveUrl && String(p.liveUrl).trim();
        var hasGh = p.githubUrl && String(p.githubUrl).trim();
        var actions =
          '<div class="project-card__actions">' +
          (hasLive
            ? '<a class="btn btn--ghost btn--sm project-card__external" href="' +
              esc(p.liveUrl) +
              '" target="_blank" rel="noopener noreferrer">Live Demo</a>'
            : "") +
          (hasGh
            ? '<a class="btn btn--ghost btn--sm project-card__external" href="' +
              esc(p.githubUrl) +
              '" target="_blank" rel="noopener noreferrer">GitHub</a>'
            : "") +
          (!hasLive && !hasGh
            ? '<span class="project-card__note">Concept / coursework</span>'
            : "") +
          "</div>";

        return (
          '<article class="project-card project-card--interactive reveal" data-project-index="' +
          idx +
          '" tabindex="0" aria-label="' +
          escAttr("Open gallery: " + p.title) +
          '">' +
          '<div class="project-card__media">' +
          (n > 1 ? '<span class="project-card__count" aria-hidden="true">' + n + " photos</span>" : "") +
          (pdfs.length
            ? '<span class="project-card__pdf-badge" aria-hidden="true">PDF</span>'
            : "") +
          '<img class="project-card__img" src="' +
          escAttr(imgSrc) +
          '" alt="' +
          escAttr(p.title + " — preview") +
          '" loading="lazy" width="640" height="400" />' +
          "</div>" +
          '<div class="project-card__body">' +
          '<h3 class="project-card__title">' +
          esc(p.title) +
          "</h3>" +
          '<p class="project-card__desc">' +
          esc(p.description) +
          "</p>" +
          '<p class="project-card__cta"><span class="project-card__cta-text">' +
          esc(ctaText) +
          '</span> · <span class="project-card__cta-meta">' +
          esc(countLabel) +
          "</span></p>" +
          actions +
          "</div>" +
          "</article>"
        );
      })
      .join("");

    var PLACEHOLDER_IMG =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400"><rect fill="#141821" width="640" height="400"/><text x="320" y="205" text-anchor="middle" fill="#64748b" font-family="system-ui,sans-serif" font-size="14">Could not load image</text></svg>'
      );
    grid.addEventListener(
      "error",
      function (e) {
        var t = e.target;
        if (t.tagName !== "IMG" || !t.classList.contains("project-card__img")) return;
        if (t.getAttribute("data-replaced")) return;
        t.setAttribute("data-replaced", "1");
        t.removeAttribute("srcset");
        t.src = PLACEHOLDER_IMG;
      },
      true
    );
  }

  function setBodyScrollLock(locked) {
    document.body.style.overflow = locked ? "hidden" : "";
  }

  function openProjectModal(projectIndex) {
    var p = projects[projectIndex];
    if (!p) return;
    var imgs = getProjectImages(p);
    var pdfs = getProjectPdfs(p);
    if (!imgs.length && !pdfs.length) return;

    var modal = document.getElementById("project-modal");
    var titleEl = document.getElementById("project-modal-title");
    var descEl = document.getElementById("project-modal-desc");
    var gridEl = document.getElementById("project-modal-grid");
    var pdfsEl = document.getElementById("project-modal-pdfs");
    var hintEl = document.getElementById("project-modal-hint");
    if (!modal || !titleEl || !descEl || !gridEl) return;

    gallery.lastFocus = document.activeElement;
    gallery.projectIndex = projectIndex;

    titleEl.textContent = p.title;
    descEl.textContent = p.description || "";

    if (imgs.length) {
      gridEl.innerHTML = imgs
        .map(function (file, i) {
          var url = assetSrc(p.folder + "/" + file);
          return (
            '<button type="button" class="project-modal__thumb" data-img-index="' +
            i +
            '" aria-label="' +
            escAttr("View image " + (i + 1) + " of " + imgs.length) +
            '">' +
            '<img src="' +
            escAttr(url) +
            '" alt="" loading="lazy" width="400" height="260" />' +
            "</button>"
          );
        })
        .join("");
    } else {
      gridEl.innerHTML =
        '<p class="project-modal__no-images">No images in this folder — see PDF documents below.</p>';
    }

    if (pdfsEl) {
      if (pdfs.length) {
        pdfsEl.hidden = false;
        pdfsEl.innerHTML =
          '<p class="project-modal__docs-label">PDF documents</p><ul class="project-modal__doc-list">' +
          pdfs
            .map(function (file) {
              var href = assetSrc(p.folder + "/" + file);
              var label = file.replace(/\.pdf$/i, "").replace(/_/g, " ");
              return (
                '<li><a class="project-modal__link" href="' +
                escAttr(href) +
                '" target="_blank" rel="noopener noreferrer">Open — ' +
                esc(label) +
                "</a></li>"
              );
            })
            .join("") +
          "</ul>";
      } else {
        pdfsEl.hidden = true;
        pdfsEl.innerHTML = "";
      }
    }

    if (hintEl) {
      if (imgs.length && pdfs.length) {
        hintEl.textContent =
          "Click a thumbnail for a full-screen view. PDF files open in a new tab below.";
      } else if (!imgs.length && pdfs.length) {
        hintEl.textContent = "Open the PDF below (opens in a new tab).";
      } else {
        hintEl.textContent =
          "Click any thumbnail for a full-screen view. Use arrow keys or the on-screen buttons to move between images.";
      }
    }

    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    gallery.modalOpen = true;
    setBodyScrollLock(true);

    var closeBtn = document.getElementById("project-modal-close");
    if (closeBtn) closeBtn.focus();
  }

  function closeProjectModal() {
    var modal = document.getElementById("project-modal");
    if (!modal) return;
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    gallery.modalOpen = false;
    if (!gallery.lightboxOpen) setBodyScrollLock(false);
    if (gallery.lastFocus && typeof gallery.lastFocus.focus === "function") {
      try {
        gallery.lastFocus.focus();
      } catch (e) {}
    }
  }

  function openLightbox(imageIndex) {
    var p = projects[gallery.projectIndex];
    if (!p) return;
    var imgs = getProjectImages(p);
    if (!imgs.length) return;

    gallery.imageIndex = Math.max(0, Math.min(imageIndex, imgs.length - 1));

    var lb = document.getElementById("lightbox");
    var imgEl = document.getElementById("lightbox-img");
    var counter = document.getElementById("lightbox-counter");
    if (!lb || !imgEl) return;

    var file = imgs[gallery.imageIndex];
    imgEl.src = assetSrc(p.folder + "/" + file);
    imgEl.alt = (p.title || "Project") + " — image " + (gallery.imageIndex + 1);
    if (counter) counter.textContent = gallery.imageIndex + 1 + " / " + imgs.length;

    lb.hidden = false;
    lb.setAttribute("aria-hidden", "false");
    gallery.lightboxOpen = true;
    setBodyScrollLock(true);

    var prev = document.getElementById("lightbox-prev");
    var next = document.getElementById("lightbox-next");
    if (prev) prev.disabled = imgs.length <= 1;
    if (next) next.disabled = imgs.length <= 1;
  }

  function closeLightbox() {
    var lb = document.getElementById("lightbox");
    if (!lb) return;
    lb.hidden = true;
    lb.setAttribute("aria-hidden", "true");
    gallery.lightboxOpen = false;
    var imgEl = document.getElementById("lightbox-img");
    if (imgEl) imgEl.removeAttribute("src");

    if (gallery.modalOpen) {
      setBodyScrollLock(true);
      var closeBtn = document.getElementById("project-modal-close");
      if (closeBtn) closeBtn.focus();
    } else {
      setBodyScrollLock(false);
    }
  }

  function stepLightbox(delta) {
    var p = projects[gallery.projectIndex];
    if (!p) return;
    var imgs = getProjectImages(p);
    if (!imgs.length) return;
    var next = gallery.imageIndex + delta;
    if (next < 0) next = imgs.length - 1;
    if (next >= imgs.length) next = 0;
    openLightbox(next);
  }

  function initProjectGallery() {
    var grid = document.querySelector("[data-bind='projects']");
    if (!grid) return;

    grid.addEventListener("click", function (e) {
      if (e.target.closest("a.project-card__external")) return;
      var card = e.target.closest(".project-card--interactive");
      if (!card) return;
      var idx = parseInt(card.getAttribute("data-project-index"), 10);
      if (isNaN(idx)) return;
      openProjectModal(idx);
    });

    grid.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var card = e.target.closest(".project-card--interactive");
      if (!card || !grid.contains(card)) return;
      if (e.key === " ") e.preventDefault();
      var idx = parseInt(card.getAttribute("data-project-index"), 10);
      if (!isNaN(idx)) openProjectModal(idx);
    });

    var modalGrid = document.getElementById("project-modal-grid");
    if (modalGrid) {
      modalGrid.addEventListener("click", function (e) {
        var btn = e.target.closest(".project-modal__thumb");
        if (!btn) return;
        var i = parseInt(btn.getAttribute("data-img-index"), 10);
        if (!isNaN(i)) openLightbox(i);
      });
    }

    var closeM = document.getElementById("project-modal-close");
    var backdrop = document.querySelector("[data-modal-backdrop]");
    if (closeM) closeM.addEventListener("click", closeProjectModal);
    if (backdrop) backdrop.addEventListener("click", closeProjectModal);

    document.getElementById("lightbox-close") &&
      document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
    document.getElementById("lightbox-prev") &&
      document.getElementById("lightbox-prev").addEventListener("click", function () {
        stepLightbox(-1);
      });
    document.getElementById("lightbox-next") &&
      document.getElementById("lightbox-next").addEventListener("click", function () {
        stepLightbox(1);
      });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (gallery.lightboxOpen) closeLightbox();
        else if (gallery.modalOpen) closeProjectModal();
        return;
      }
      if (!gallery.lightboxOpen) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepLightbox(-1);
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        stepLightbox(1);
      }
    });
  }

  function initReveal() {
    var els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("is-visible");
            io.unobserve(en.target);
          }
        });
      },
      { root: null, rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );
    els.forEach(function (el) {
      io.observe(el);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    fillContent();
    renderProjects();
    initProjectGallery();
    initNav();
    initReveal();
  });
})();
