(() => {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const THEME_KEY = "kavya-theme";

  /* -----------------------------
     Theme toggle
  ----------------------------- */

  const themeButtons = document.querySelectorAll("[data-theme-toggle]");

  function getTheme() {
    return root.dataset.theme === "dark" ? "dark" : "light";
  }

  function applyTheme(theme, persist = true) {
    const nextTheme = theme === "dark" ? "dark" : "light";
    root.dataset.theme = nextTheme;

    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, nextTheme);
      } catch (error) {
        /* Local storage may be unavailable in private or file contexts. */
      }
    }

    themeButtons.forEach((button) => {
      const label = nextTheme === "dark" ? "Switch to light theme" : "Switch to dark theme";
      button.setAttribute("aria-label", label);
      button.setAttribute("title", label);
      button.setAttribute("aria-pressed", String(nextTheme === "dark"));
    });
  }

  applyTheme(getTheme(), false);

  themeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      applyTheme(getTheme() === "dark" ? "light" : "dark");
    });
  });

  window.addEventListener("storage", (event) => {
    if (event.key === THEME_KEY) {
      applyTheme(event.newValue, false);
    }
  });

  /* -----------------------------
     Mobile navigation
  ----------------------------- */

  const header = document.querySelector(".site-header");
  const nav = document.getElementById("primary-nav");
  const navToggle = document.getElementById("navToggle");

  function setNavOpen(open) {
    if (!nav || !navToggle) return;
    nav.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  }

  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      setNavOpen(navToggle.getAttribute("aria-expanded") !== "true");
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setNavOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setNavOpen(false);
    });

    document.addEventListener("click", (event) => {
      if (header && !header.contains(event.target)) setNavOpen(false);
    });
  }

  /* -----------------------------
     Scroll progress
  ----------------------------- */

  const progressBar = document.querySelector(".scroll-progress span");
  let progressTicking = false;

  function updateProgress() {
    if (!progressBar) return;

    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? window.scrollY / scrollable : 0;
    const clamped = Math.min(1, Math.max(0, ratio));

    progressBar.style.transform = `scaleX(${clamped})`;
    progressTicking = false;
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!progressTicking) {
        requestAnimationFrame(updateProgress);
        progressTicking = true;
      }
    },
    { passive: true }
  );

  window.addEventListener("resize", updateProgress);
  updateProgress();

  /* -----------------------------
     Active navigation section
  ----------------------------- */

  const navLinks = nav ? Array.from(nav.querySelectorAll('a[href^="#"]')) : [];
  const sectionMap = new Map();

  navLinks.forEach((link) => {
    const target = document.querySelector(link.getAttribute("href"));
    if (target) sectionMap.set(target, link);
  });

  if ("IntersectionObserver" in window && sectionMap.size) {
    const activeSections = new Set();

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            activeSections.add(entry.target);
          } else {
            activeSections.delete(entry.target);
          }
        });

        const active = Array.from(sectionMap.keys()).find((section) => activeSections.has(section));

        sectionMap.forEach((link, section) => {
          if (section === active) {
            link.setAttribute("aria-current", "true");
          } else {
            link.removeAttribute("aria-current");
          }
        });
      },
      { rootMargin: "-25% 0px -60% 0px", threshold: [0, 0.15, 0.4, 0.75, 1] }
    );

    sectionMap.forEach((_link, section) => sectionObserver.observe(section));
  }

  /* -----------------------------
     Reveal on scroll
  ----------------------------- */

  const revealItems = document.querySelectorAll("[data-reveal]");

  if (reduceMotion.matches || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  }

  /* -----------------------------
     Subtle project card tilt
  ----------------------------- */

  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (finePointer && !reduceMotion.matches) {
    document.querySelectorAll("[data-tilt]").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;

        const rotateY = (x - 0.5) * 8;
        const rotateX = (0.5 - y) * 8;

        card.style.setProperty("--tilt-x", `${rotateX.toFixed(2)}deg`);
        card.style.setProperty("--tilt-y", `${rotateY.toFixed(2)}deg`);
      });

      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--tilt-x", "0deg");
        card.style.setProperty("--tilt-y", "0deg");
      });
    });
  }

  /* -----------------------------
     Toast + copy email
  ----------------------------- */

  const toast = document.getElementById("toast");
  let toastTimer;

  function showToast(message) {
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("is-visible");

    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2400);
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        /* Fall through to the legacy method below. */
      }
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }

    textarea.remove();
    return copied;
  }

  document.querySelectorAll("[data-copy-email]").forEach((button) => {
    button.addEventListener("click", async () => {
      const email = button.dataset.email || "";
      const copied = await copyText(email);
      showToast(copied ? "Email copied to clipboard." : "Copy manually: kavyachawande@gmail.com");
    });
  });

  /* -----------------------------
     Certificate modal
  ----------------------------- */

  const certModal = document.getElementById("certModal");

  if (certModal) {
    const certImage = document.getElementById("certModalImage");
    const certTitle = document.getElementById("certModalTitle");
    const certMeta = document.getElementById("certModalMeta");
    const certDetail = document.getElementById("certModalDetail");
    const certOpen = document.getElementById("certModalOpen");
    const certCloseButton = certModal.querySelector(".cert-modal__close");
    const certificates = {
      training: {
        title: "MERN Stack Vocational Training",
        meta: "Logixhunt · Certificate",
        detail: "Completed vocational training in MERN Stack development with a focus on full-stack web application concepts.",
        image: "vt%20certificate.jpeg",
        alt: "MERN Stack vocational training certificate from Logixhunt"
      },
      hackathon: {
        title: "Prayatna 3.0 Hackathon",
        meta: "Prayatna 3.0 · 2026",
        detail: "Participated in a team-based hackathon and gained experience in collaborative problem-solving and technical activities.",
        image: "prayatna%203.0%20hackathon.jpeg",
        alt: "Prayatna 3.0 hackathon certificate"
      }
    };

    let lastFocusedElement = null;
    let closeTimer;

    function getFocusableElements() {
      return Array.from(certModal.querySelectorAll("a[href], button:not([disabled])"));
    }

    function openCertificate(key, trigger) {
      const data = certificates[key];
      if (!data) return;

      window.clearTimeout(closeTimer);
      lastFocusedElement = trigger;

      certImage.src = data.image;
      certImage.alt = data.alt;
      certTitle.textContent = data.title;
      certMeta.textContent = data.meta;
      certDetail.textContent = data.detail;
      certOpen.href = data.image;

      certModal.hidden = false;
      document.body.classList.add("modal-open");

      requestAnimationFrame(() => {
        certModal.classList.add("is-open");
        certCloseButton.focus();
      });
    }

    function closeCertificate() {
      if (certModal.hidden) return;

      certModal.classList.remove("is-open");
      document.body.classList.remove("modal-open");

      closeTimer = window.setTimeout(() => {
        certModal.hidden = true;
        if (lastFocusedElement) lastFocusedElement.focus();
      }, reduceMotion.matches ? 0 : 220);
    }

    document.querySelectorAll("[data-certificate]").forEach((button) => {
      button.addEventListener("click", () => openCertificate(button.dataset.certificate, button));
    });

    certModal.querySelectorAll("[data-cert-close]").forEach((element) => {
      element.addEventListener("click", closeCertificate);
    });

    document.addEventListener("keydown", (event) => {
      if (certModal.hidden) return;

      if (event.key === "Escape") {
        closeCertificate();
        return;
      }

      if (event.key === "Tab") {
        const focusable = getFocusableElements();
        if (!focusable.length) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* -----------------------------
     Print resume
  ----------------------------- */

  document.querySelectorAll("[data-print-resume]").forEach((button) => {
    button.addEventListener("click", () => window.print());
  });

  /* -----------------------------
     Footer year (if ever needed)
  ----------------------------- */

  const yearTarget = document.querySelector("[data-year]");
  if (yearTarget) {
    yearTarget.textContent = String(new Date().getFullYear());
  }
})();
