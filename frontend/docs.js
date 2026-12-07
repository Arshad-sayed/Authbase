(() => {
  "use strict";

  /* Mobile menu */
  const menuToggle = document.getElementById("menu-toggle");
  const menu = document.getElementById("mobile-menu");

  const isMenuOpen = () => menuToggle.getAttribute("aria-expanded") === "true";

  const setMenuOpen = (open) => {
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");

    if (open) {
      menu.removeAttribute("hidden");
    } else {
      menu.setAttribute("hidden", "");
    }
  };

  if (menuToggle && menu) {
    menuToggle.addEventListener("click", () => {
      setMenuOpen(!isMenuOpen());
    });

    menu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        setMenuOpen(false);
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isMenuOpen()) {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });

    document.addEventListener("pointerdown", (event) => {
      if (!isMenuOpen()) {
        return;
      }

      if (menu.contains(event.target) || menuToggle.contains(event.target)) {
        return;
      }

      setMenuOpen(false);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth >= 1024 && isMenuOpen()) {
        setMenuOpen(false);
      }
    });
  }

  /* Copy buttons */
  const copyStatus = document.getElementById("copy-status");

  document.querySelectorAll(".code-block").forEach((block) => {
    const button = block.querySelector(".copy-btn");
    const code = block.querySelector("code");

    if (!button || !code) {
      return;
    }

    button.addEventListener("click", async () => {
      const text = code.textContent;
      let copied = false;

      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        try {
          await navigator.clipboard.writeText(text);
          copied = true;
        } catch (error) {
          copied = false;
        }
      }

      if (!copied) {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.top = "0";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();

        try {
          copied = document.execCommand("copy");
        } catch (error) {
          copied = false;
        }

        document.body.removeChild(textarea);
      }

      if (!copied) {
        return;
      }

      if (copyStatus) {
        copyStatus.textContent = "";
        copyStatus.textContent = "Code copied";
        window.clearTimeout(copyStatus._resetTimer);
        copyStatus._resetTimer = window.setTimeout(() => {
          copyStatus.textContent = "";
        }, 1500);
      }

      button.textContent = "Copied";
      window.clearTimeout(button._resetTimer);
      button._resetTimer = window.setTimeout(() => {
        button.textContent = "Copy";
      }, 1500);
    });
  });

  /* Sidebar highlighting */
  const sidebarLinks = Array.from(document.querySelectorAll('.sidebar a[href^="#"]'));

  if (sidebarLinks.length === 0) {
    return;
  }

  const headingById = new Map();
  sidebarLinks.forEach((link) => {
    const id = link.getAttribute("href").slice(1);
    const heading = document.getElementById(id);
    if (heading) {
      headingById.set(id, heading);
    }
  });

  const headings = Array.from(headingById.values());

  const setActiveLink = (id) => {
    sidebarLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("is-active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  if (!("IntersectionObserver" in window) || headings.length === 0) {
    setActiveLink(sidebarLinks[0].getAttribute("href").slice(1));
    return;
  }

  const visibleHeadings = new Set();

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          visibleHeadings.add(entry.target.id);
        } else {
          visibleHeadings.delete(entry.target.id);
        }
      });

      const firstVisible = headings.find((heading) => visibleHeadings.has(heading.id));
      if (firstVisible) {
        setActiveLink(firstVisible.id);
      }
    },
    {
      rootMargin: "-88px 0px -60% 0px",
      threshold: 0,
    },
  );

  headings.forEach((heading) => observer.observe(heading));
  setActiveLink(sidebarLinks[0].getAttribute("href").slice(1));
})();
