(function () {
  "use strict";

  const BACKEND_URL = "https://authbase-7erq.onrender.com";

  function getAuthLinks() {
    return document.querySelectorAll("[data-auth-href]");
  }

  function saveOriginals() {
    getAuthLinks().forEach(function (link) {
      if (!link.hasAttribute("data-original-text")) {
        link.setAttribute("data-original-text", link.textContent);
      }
      if (!link.hasAttribute("data-original-href")) {
        link.setAttribute("data-original-href", link.getAttribute("href") || "");
      }
    });
  }

  function applyAuthState(isSignedIn) {
    getAuthLinks().forEach(function (link) {
      if (isSignedIn) {
        link.setAttribute("href", link.getAttribute("data-auth-href"));
        link.textContent = link.getAttribute("data-auth-text");
      } else {
        link.setAttribute("href", link.getAttribute("data-original-href"));
        link.textContent = link.getAttribute("data-original-text");
      }
    });
  }

  function checkAuth() {
    saveOriginals();

    fetch(BACKEND_URL + "/admin/refresh", {
      method: "POST",
      credentials: "include",
    })
      .then(function (response) {
        applyAuthState(response.ok);
      })
      .catch(function () {
        applyAuthState(false);
      });
  }

  document.addEventListener("DOMContentLoaded", checkAuth);

  window.addEventListener("pageshow", function (event) {
    if (event.persisted) {
      checkAuth();
    }
  });
})();
