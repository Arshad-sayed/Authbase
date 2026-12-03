(function () {
  "use strict";

  const DESKTOP_MEDIA_QUERY = "(min-width: 768px)";
  const AUTH_STATES = Object.freeze({
    LOGGED_IN: "logged-in",
    LOGGED_OUT: "logged-out",
  });

  /**
   * Initialize Authbase frontend navbar and landing page interactions.
   */
  function initAuthbaseUI() {
    const header = document.querySelector("[data-navbar]");
    const menuToggle = document.getElementById("mobile-menu-toggle");
    const mobileMenu = document.getElementById("mobile-nav-menu");
    const openIcon = document.querySelector('[data-menu-icon="open"]');
    const closeIcon = document.querySelector('[data-menu-icon="close"]');

    if (!header) {
      return;
    }

    let isMenuOpen = false;
    let isAuthenticated = resolveInitialAuthState(header);

    function resolveInitialAuthState(root) {
      try {
        const params = new URLSearchParams(window.location.search);
        const queryState = params.get("auth");
        if (queryState === AUTH_STATES.LOGGED_IN || queryState === "true") {
          return true;
        }
        if (queryState === AUTH_STATES.LOGGED_OUT || queryState === "false") {
          return false;
        }
      } catch (_err) {
        // Ignore malformed URL search params and fall back to DOM attribute
      }

      return root.getAttribute("data-auth-state") === AUTH_STATES.LOGGED_IN;
    }

    /**
     * Synchronize navbar visibility for logged-in vs logged-out states.
     * Kept isolated so real authentication state can hook into this directly.
     * @param {boolean} authenticated
     */
    function setAuthState(authenticated) {
      isAuthenticated = Boolean(authenticated);
      const stateValue = isAuthenticated ? AUTH_STATES.LOGGED_IN : AUTH_STATES.LOGGED_OUT;

      header.setAttribute("data-auth-state", stateValue);

      const guestOnlyElements = document.querySelectorAll('[data-auth-only="logged-out"]');
      guestOnlyElements.forEach((el) => {
        if (isAuthenticated) {
          el.hidden = true;
          el.setAttribute("aria-hidden", "true");
        } else {
          el.hidden = false;
          el.removeAttribute("aria-hidden");
        }
      });

      document.dispatchEvent(
        new CustomEvent("authbase:auth-state-change", {
          detail: { isAuthenticated },
        })
      );
    }

    function getAuthState() {
      return isAuthenticated;
    }

    function setElementHidden(el, shouldHide) {
      if (!el) return;
      if (shouldHide) {
        el.setAttribute("hidden", "");
        el.classList.add("hidden");
      } else {
        el.removeAttribute("hidden");
        el.classList.remove("hidden");
      }
    }

    function syncMenuUI() {
      if (!menuToggle || !mobileMenu) {
        return;
      }

      menuToggle.setAttribute("aria-expanded", String(isMenuOpen));
      menuToggle.setAttribute(
        "aria-label",
        isMenuOpen ? "Close navigation menu" : "Open navigation menu"
      );

      if (isMenuOpen) {
        setElementHidden(mobileMenu, false);
        menuToggle.classList.remove("bg-canvas");
        menuToggle.classList.add("bg-accent");
        setElementHidden(openIcon, true);
        setElementHidden(closeIcon, false);
      } else {
        setElementHidden(mobileMenu, true);
        menuToggle.classList.remove("bg-accent");
        menuToggle.classList.add("bg-canvas");
        setElementHidden(openIcon, false);
        setElementHidden(closeIcon, true);
      }
    }

    function openMobileMenu(focusFirstItem) {
      if (!menuToggle || !mobileMenu || isMenuOpen) {
        return;
      }
      isMenuOpen = true;
      syncMenuUI();

      if (focusFirstItem) {
        const firstLink = mobileMenu.querySelector("a:not([hidden]), button:not([hidden])");
        if (firstLink) {
          firstLink.focus();
        }
      }
    }

    function closeMobileMenu(restoreFocus) {
      if (!menuToggle || !mobileMenu || !isMenuOpen) {
        return;
      }
      isMenuOpen = false;
      syncMenuUI();

      if (restoreFocus) {
        menuToggle.focus();
      }
    }

    function toggleMobileMenu(event) {
      if (isMenuOpen) {
        closeMobileMenu(false);
      } else {
        const triggeredByKeyboard = event && event.detail === 0;
        openMobileMenu(Boolean(triggeredByKeyboard));
      }
    }

    function updateScrollState() {
      const scrolled = window.scrollY > 8;
      header.setAttribute("data-scrolled", scrolled ? "true" : "false");
    }

    // Initialize state
    setAuthState(isAuthenticated);
    syncMenuUI();
    updateScrollState();

    // Mobile menu button click
    if (menuToggle) {
      menuToggle.addEventListener("click", toggleMobileMenu);
    }

    // Close mobile menu when selecting any mobile nav link
    if (mobileMenu) {
      mobileMenu.addEventListener("click", (event) => {
        const target = event.target.closest("a[href]");
        if (target) {
          closeMobileMenu(false);
        }
      });
    }

    // Close mobile menu on Escape and return focus to toggle button
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isMenuOpen) {
        event.preventDefault();
        closeMobileMenu(true);
      }
    });

    // Close mobile menu when clicking outside the header
    document.addEventListener("click", (event) => {
      if (isMenuOpen && !header.contains(event.target)) {
        closeMobileMenu(false);
      }
    });

    // Ensure mobile menu closes cleanly when resizing up to desktop/tablet
    const desktopQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const handleViewportChange = (e) => {
      if (e.matches && isMenuOpen) {
        closeMobileMenu(false);
      }
    };

    if (typeof desktopQuery.addEventListener === "function") {
      desktopQuery.addEventListener("change", handleViewportChange);
    } else if (typeof desktopQuery.addListener === "function") {
      desktopQuery.addListener(handleViewportChange);
    }

    window.addEventListener("scroll", updateScrollState, { passive: true });

    // Expose clean isolated frontend API for future auth integration
    window.AuthbaseUI = Object.freeze({
      setAuthState,
      getAuthState,
      openMobileMenu: () => openMobileMenu(false),
      closeMobileMenu: () => closeMobileMenu(false),
      toggleMobileMenu: () => toggleMobileMenu(),
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAuthbaseUI);
  } else {
    initAuthbaseUI();
  }
})();
