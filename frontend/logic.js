const BACKEND_URL = "https://authbase-7erq.onrender.com";

document.addEventListener("DOMContentLoaded", () => {
  const POPUP_THEME = { bg: "#0E1A24", tagBg: "#00B4F0", tagText: "#05080B" };
  const AUTO_HIDE_MS = 5000;
  const FADE_MS = 150;
  const LOADING_DEMO_MS = 1500;

  const form = document.getElementById("register-form");
  const submitBtn = document.getElementById("register-btn");
  const loaderSlot = document.getElementById("register-loader");
  const registerStatus = document.getElementById("register-status");
  const popupRoot = document.getElementById("popup-root");
  const fields = {
    name: document.getElementById("name"),
    url: document.getElementById("url"),
    redirect: document.getElementById("redirect"),
  };

  if (
    !form ||
    !submitBtn ||
    !loaderSlot ||
    !registerStatus ||
    !popupRoot ||
    !fields.name ||
    !fields.url ||
    !fields.redirect
  ) {
    return;
  }

  injectPopupStyles();

  let hideTimer = null;
  let removeTimer = null;
  let activePopup = null;
  let isSubmitting = false;
  let accessToken = null;

  async function refreshAccessToken() {
    const response = await fetch(`${BACKEND_URL}/admin/refresh`, {
      method: "POST",
      credentials: "include",
    });

    if (!response.ok) {
      accessToken = null;
      return false;
    }
    const data = await response.json();
    accessToken = data.access_token;

    return true;
  }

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

  function isValidUrl(value, allowLocalHttp) {
    try {
      const parsed = new URL(value);
      if (parsed.protocol === "https:") {
        return true;
      }
      if (
        allowLocalHttp &&
        parsed.protocol === "http:" &&
        (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
      ) {
        return true;
      }
      return !allowLocalHttp && parsed.protocol === "http:";
    } catch (_err) {
      return false;
    }
  }

  /**
   * Validate trimmed form values in fixed order and return the first error or null.
   */
  function validate(values) {
    const name = values.name.trim();
    const url = values.url.trim();
    const redirectUri = values.redirect_uri.trim();

    if (!name) {
      return {
        field: "name",
        code: "missing",
        label: "Application name",
        rest: " is missing. Enter a name for your app.",
      };
    }
    if (name.length < 2 || name.length > 60) {
      return {
        field: "name",
        code: "length",
        label: "Application name",
        rest: " must be between 2 and 60 characters.",
      };
    }

    if (!url) {
      return {
        field: "url",
        code: "missing",
        label: "Application URL",
        rest: " is missing. Enter your app's URL.",
      };
    }
    if (!isValidUrl(url, false)) {
      return {
        field: "url",
        code: "invalid",
        label: "Application URL",
        rest: " isn't a valid URL. It should start with http:// or https://",
      };
    }

    if (!redirectUri) {
      return {
        field: "redirect",
        code: "missing",
        label: "Redirect URI",
        rest: " is missing. Enter where users return after login.",
      };
    }
    if (!isValidUrl(redirectUri, true)) {
      return {
        field: "redirect",
        code: "invalid",
        label: "Redirect URI",
        rest: " must use https:// (http:// is allowed only for localhost).",
      };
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

  function markInvalid(input) {
    clearInvalid();
    input.classList.add("ab-input-invalid");
    input.setAttribute("aria-invalid", "true");
    input.focus();
  }

  function setLoading(isLoading) {
    isSubmitting = isLoading;
    if (isLoading) {
      submitBtn.setAttribute("aria-disabled", "true");
    } else {
      submitBtn.removeAttribute("aria-disabled");
    }
    form.setAttribute("aria-busy", String(isLoading));
    registerStatus.textContent = isLoading ? "Registering application…" : "";
    loaderSlot.classList.toggle("is-active", isLoading);
  }

  Object.values(fields).forEach((input) => {
    input.addEventListener("input", () => {
      if (input.classList.contains("ab-input-invalid")) {
        input.classList.remove("ab-input-invalid");
        input.removeAttribute("aria-invalid");
      }
    });
  });

  async function handleSubmit(event) {
    if (event) {
      event.preventDefault();
    }
    if (isSubmitting) {
      return;
    }

    if (!accessToken) {
      const refreshed = await refreshAccessToken();

      if (!refreshed) {
        showPopup(
          "error",
          "Authentication",
          "",
          "Your session has expired. Please sign in again.",
        );
        return;
      }
    }

    const values = {
      name: fields.name.value,
      url: fields.url.value,
      redirect_uri: fields.redirect.value,
    };

    const error = validate(values);
    if (error) {
      const tag = error.code === "missing" ? "Missing field" : "Invalid";
      markInvalid(fields[error.field]);
      showPopup("error", tag, error.label, error.rest);
      return;
    }

    clearInvalid();
    hidePopup();
    setLoading(true);

    const payload = {
      displayName: values.name.trim(),
      applicationUrl: values.url.trim(),
      redirectUri: values.redirect_uri.trim(),
    };

    try {
      const response = await fetch(`${BACKEND_URL}/admin/applications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },

        credentials: "include",
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Application registration failed ");
      }



      sessionStorage.setItem(
        "ab_new_app",
        JSON.stringify({
          name: payload.displayName,
          clientId: data.clientId,
          clientSecret: data.clientSecret,
        }),
      );

      form.reset();
      showPopup(
        "success",
        "Success",
        "Application registered",
        " Taking you to your admin panel…",
      );

      setTimeout(() => {
        window.location.href = "adminpanel.html";
      }, 1500);


    } catch (error) {
      showPopup(
        "error",
        "Error",
        "",
        error.message || "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }
  refreshAccessToken();
  form.addEventListener("submit", handleSubmit);
});
