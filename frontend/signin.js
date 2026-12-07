const BACKEND_URL = "https://authbase-7erq.onrender.com";

document.addEventListener("DOMContentLoaded", () => {
  const clientId = new URLSearchParams(window.location.search).get("client_id");
  if (clientId) {
    const signUpLink = document.querySelector('a[href="/signup.html"]');
    if (signUpLink) {
      signUpLink.href = `/signup.html?client_id=${encodeURIComponent(clientId)}`;
    }
  }
  const isOidcFlow = Boolean(clientId);
  const POPUP_THEME = { bg: "#0E1A24", tagBg: "#00B4F0", tagText: "#05080B" };
  const AUTO_HIDE_MS = 5000;
  const FADE_MS = 150;

  const form = document.getElementById("signin-form");
  const submitBtn = document.getElementById("register-btn");
  const loaderSlot = document.getElementById("register-loader");
  const registerStatus = document.getElementById("register-status");
  const popupRoot = document.getElementById("popup-root");
  const fields = {
    email: document.getElementById("email"),
    password: document.getElementById("password"),
  };

  if (
    !form ||
    !submitBtn ||
    !loaderSlot ||
    !registerStatus ||
    !popupRoot ||
    !fields.email ||
    !fields.password
  ) {
    return;
  }

  injectPopupStyles();

  let hideTimer = null;
  let removeTimer = null;
  let activePopup = null;
  let isSubmitting = false;

  function injectPopupStyles() {
    const style = document.createElement("style");
    style.textContent = `
      .ab-popup {
        background-color: ${POPUP_THEME.bg};
        color: #FFFFFF;
        font-family: "Inter", sans-serif;
        font-size: 13px;
        line-height: 1.5;
        padding: 10px 12px;
        border-radius: 8px;
        border: 2px solid #05080B;
        border-right-width: 4px;
        border-bottom-width: 4px;
        margin-top: 64px;
        opacity: 0;
        transform: translateY(6px);
        transition: opacity ${FADE_MS}ms ease, transform ${FADE_MS}ms ease;
      }
      .ab-popup.is-visible {
        opacity: 1;
        transform: translateY(0);
      }
      .ab-popup.is-leaving {
        opacity: 0;
        transform: translateY(6px);
      }
      .ab-popup-tag {
        display: inline-block;
        font-family: "JetBrains Mono", monospace;
        font-size: 11px;
        text-transform: uppercase;
        background-color: ${POPUP_THEME.tagBg};
        color: ${POPUP_THEME.tagText};
        border: 2px solid #05080B;
        border-radius: 6px;
        padding: 0 6px;
        margin-bottom: 4px;
      }
      .ab-popup-msg {
        margin: 0;
      }
      .ab-popup-field {
        font-weight: 500;
      }
      .ab-input-invalid {
        border-color: #FF5A4D !important;
      }
      @media (max-width: 520px) {
        .ab-popup {
          margin-top: 60px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .ab-popup {
          transition: none !important;
          transform: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function prefersReducedMotion() {
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function validate(values) {
    const email = values.email.trim();
    const password = values.password;

    const emailValid =
      email.length > 0 &&
      email.length <= 254 &&
      !email.includes("..") &&
      /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

    const passwordValid =
      password.length > 0 && password.length <= 64 && !/\s/.test(password);

    if (!emailValid || !passwordValid) {
      return { message: "Invalid email or password." };
    }

    return null;
  }

  function clearTimers() {
    if (hideTimer !== null) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
    if (removeTimer !== null) {
      clearTimeout(removeTimer);
      removeTimer = null;
    }
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      hidePopup();
    }, AUTO_HIDE_MS);
  }

  function buildMessageNode(label, rest) {
    const p = document.createElement("p");
    p.className = "ab-popup-msg";

    if (label) {
      const strong = document.createElement("span");
      strong.className = "ab-popup-field";
      strong.textContent = label;
      p.appendChild(strong);
    }
    p.appendChild(document.createTextNode(rest));
    return p;
  }

  function showPopup(type, tag, label, rest) {
    clearTimers();
    if (activePopup) {
      activePopup.remove();
      activePopup = null;
    }

    const box = document.createElement("div");
    box.className = "ab-popup";
    box.setAttribute("role", type === "error" ? "alert" : "status");

    const tagEl = document.createElement("span");
    tagEl.className = "ab-popup-tag";
    tagEl.textContent = tag;

    box.appendChild(tagEl);
    box.appendChild(buildMessageNode(label, rest));

    box.addEventListener("mouseenter", () => {
      clearTimeout(hideTimer);
      hideTimer = null;
    });
    box.addEventListener("mouseleave", () => {
      if (activePopup === box && !box.classList.contains("is-leaving")) {
        scheduleHide();
      }
    });

    popupRoot.appendChild(box);
    box.scrollIntoView({
      block: "nearest",
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
    activePopup = box;

    if (prefersReducedMotion()) {
      box.classList.add("is-visible");
    } else {
      requestAnimationFrame(() => {
        if (activePopup === box) {
          box.classList.add("is-visible");
        }
      });
    }

    scheduleHide();
  }

  function hidePopup() {
    clearTimers();
    if (!activePopup) {
      clearInvalid();
      return;
    }

    const target = activePopup;
    const finishRemove = () => {
      if (target.parentNode) {
        target.remove();
      }
      if (activePopup === target) {
        activePopup = null;
      }
      clearInvalid();
    };

    if (prefersReducedMotion()) {
      finishRemove();
      return;
    }

    target.classList.remove("is-visible");
    target.classList.add("is-leaving");
    removeTimer = setTimeout(finishRemove, FADE_MS);
  }

  function clearInvalid() {
    Object.values(fields).forEach((input) => {
      input.classList.remove("ab-input-invalid");
      input.removeAttribute("aria-invalid");
    });
  }

  function markInvalidAll() {
    [fields.email, fields.password].forEach((input) => {
      input.classList.add("ab-input-invalid");
      input.setAttribute("aria-invalid", "true");
    });
    fields.email.focus();
  }

  function setLoading(isLoading) {
    isSubmitting = isLoading;
    if (isLoading) {
      submitBtn.setAttribute("aria-disabled", "true");
      submitBtn.focus();
    } else {
      submitBtn.removeAttribute("aria-disabled");
    }
    form.setAttribute("aria-busy", String(isLoading));
    registerStatus.textContent = isLoading ? "Signing you in…" : "";
    loaderSlot.classList.toggle("is-active", isLoading);
  }

  Object.values(fields).forEach((input) => {
    input.addEventListener("input", () => {
      clearInvalid();
    });
  });

  // Whitespace stripping for email and password
  ["email", "password"].forEach((id) => {
    const input = fields[id];
    if (!input) return;
    input.addEventListener("input", () => {
      const cleaned = input.value.replace(/\s/g, "");
      if (input.value !== cleaned) {
        input.value = cleaned;
      }
    });
    input.addEventListener("beforeinput", (e) => {
      if (typeof e.data === "string" && /\s/.test(e.data)) {
        e.preventDefault();
        const cleaned = e.data.replace(/\s/g, "");
        if (cleaned) {
          document.execCommand("insertText", false, cleaned);
        }
      }
    });
  });

  const EYE_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0" /><path d="M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6" /></svg>`;
  const EYE_OFF_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.585 10.587a2 2 0 0 0 2.829 2.828" /><path d="M16.681 16.673a8.717 8.717 0 0 1 -4.681 1.327c-3.6 0 -6.6 -2 -9 -6c1.272 -2.12 3.012 -3.788 5.08 -4.869m2.63 -1.131c.428 -.048 .865 -.078 1.29 -.078c3.6 0 6.6 2 9 6c-.365 .608 -.78 1.189 -1.24 1.734" /><path d="M3 3l18 18" /></svg>`;

  function togglePassword(inputId, buttonId) {
    const input = document.getElementById(inputId);
    const btn = document.getElementById(buttonId);
    if (!input || !btn) return;

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const isPassword = input.type === "password";
      input.type = isPassword ? "text" : "password";
      btn.setAttribute("aria-pressed", String(isPassword));
      btn.innerHTML = isPassword ? EYE_OFF_SVG : EYE_SVG;
    });
  }

  togglePassword("password", "toggle-password");

  async function handleSubmit(event) {
    if (event) {
      event.preventDefault();
    }
    if (isSubmitting) {
      return;
    }

    const values = {
      email: fields.email.value,
      password: fields.password.value,
    };

    const error = validate(values);
    if (error) {
      markInvalidAll();
      showPopup("error", "Invalid", "", error.message);
      return;
    }

    clearInvalid();
    hidePopup();
    setLoading(true);

    const payload = {
      email: values.email.trim().toLowerCase(),
      password: values.password,
    };
    if (isOidcFlow) {
      payload.client_id = clientId;
    }

    const endpoint = isOidcFlow
      ? `${BACKEND_URL}/o/authenticate/sign-in`
      : `${BACKEND_URL}/admin/sign-in`;

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.message?.toLowerCase() === "invalid email or password") {
          showPopup("error", "Invalid", "", "Invalid email or password.");
        } else {
          showPopup(
            "error",
            "Error",
            "",
            "Unable to sign in. Please try again.",
          );
        }
        return;
      }

      window.location.href = isOidcFlow ? data.redirect : "adminpanel.html";
    } catch (_error) {
      showPopup(
        "error",
        "Error",
        "",
        "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  form.addEventListener("submit", handleSubmit);
});
