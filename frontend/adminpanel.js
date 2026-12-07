"use strict";

const BACKEND_URL = "https://authbase-7erq.onrender.com";
let accessToken = null;
let issuerUrl = BACKEND_URL;

async function requireDeveloper() {
  try {
    const response = await fetch(`${BACKEND_URL}/admin/refresh`, {
      method: "POST",
      credentials: "include",
    });

    if (!response.ok) {
      return false;
    }

    const data = await response.json();
    accessToken = data.access_token;
    return true;
  } catch (error) {
    return false;
  }
}

async function fetchApplications() {
  const response = await fetch(`${BACKEND_URL}/admin/applications`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (response.status === 401) {
    window.location.replace("signin.html");
    throw new Error("Unauthorized");
  }

  if (!response.ok) {
    throw new Error("Failed to load applications");
  }

  const data = await response.json();
  return (data.applications || []).map((item) => ({
    name: item.displayName,
    appUrl: item.applicationUrl,
    redirectUri: item.redirectUri,
    clientId: item.clientId,
    createdAt: item.createdAt,
  }));
}

async function loadIssuer() {
  try {
    const response = await fetch(
      `${BACKEND_URL}/.well-known/openid-configuration`,
    );
    if (!response.ok) {
      return BACKEND_URL;
    }
    const data = await response.json();
    return data.issuer || BACKEND_URL;
  } catch (error) {
    return BACKEND_URL;
  }
}

const MASKED_SECRET = "\u2022".repeat(22);

const ICONS = {
  copy: `
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M7 7m0 2.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667z" />
      <path d="M4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1" />
    </svg>`,
  eye: `
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0" />
      <path d="M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6" />
    </svg>`,
  "eye-off": `
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 3l18 18" />
      <path d="M10.584 10.587a2 2 0 0 0 2.828 2.83" />
      <path d="M9.363 5.365a9.466 9.466 0 0 1 2.637 -.365c3.6 0 6.6 2 9 6c-.487 .812 -1.03 1.548 -1.62 2.21m-2.13 1.96a9.36 9.36 0 0 1 -5.25 1.83c-3.6 0 -6.6 -2 -9 -6c.531 -.886 1.14 -1.677 1.816 -2.36" />
    </svg>`,
  check: `
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M5 12l5 5l10 -10" />
    </svg>`,
  plus: `
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 5l0 14" />
      <path d="M5 12l14 0" />
    </svg>`,
};

const liveRegion = document.getElementById("copy-live-region");
let announceTimer;

function iconElement(name) {
  const template = document.createElement("template");
  template.innerHTML = ICONS[name].trim();
  return template.content.firstElementChild;
}

function setIcon(button, name) {
  button.replaceChildren(iconElement(name));
}

function announce(message) {
  liveRegion.textContent = "";
  window.clearTimeout(announceTimer);
  announceTimer = window.setTimeout(() => {
    liveRegion.textContent = message;
  }, 30);
}

// Clipboard API first, with a textarea fallback for older or insecure contexts.
async function copyText(text) {
  if (
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the legacy path.
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "-9999px";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, textarea.value.length);

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }

  textarea.remove();
  return copied;
}

function createRegisterLink() {
  const link = document.createElement("a");
  link.href = "admin.html";
  link.className = "register-btn";
  const label = document.createElement("span");
  label.textContent = "Register application";
  link.append(iconElement("plus"), label);
  return link;
}

function createInfoItem(labelText, valueText) {
  const item = document.createElement("div");
  item.className = "info-item";

  const label = document.createElement("div");
  label.className = "field-label";
  label.textContent = labelText;

  const value = document.createElement("div");
  value.className = "info-value";
  value.textContent = valueText;

  item.append(label, value);
  return item;
}

function createCopyButton(app, field, getValue) {
  const button = document.createElement("button");
  const fieldLabels = {
    clientId: "Client ID",
    clientSecret: "Client secret",
    issuer: "Issuer URL",
  };
  const ariaNames = {
    clientId: "client ID",
    clientSecret: "client secret",
    issuer: "issuer URL",
  };

  button.type = "button";
  button.className = "icon-btn";
  button.setAttribute("aria-label", `Copy ${ariaNames[field]} for ${app.name}`);
  setIcon(button, "copy");

  let resetTimer;
  button.addEventListener("click", async () => {
    const copied = await copyText(getValue());
    if (!copied) {
      return;
    }

    setIcon(button, "check");
    window.clearTimeout(resetTimer);
    resetTimer = window.setTimeout(() => {
      setIcon(button, "copy");
    }, 1500);
    announce(`${fieldLabels[field]} copied`);
  });

  return button;
}

function createSecretToggle(app, valueBox, secret) {
  const button = document.createElement("button");
  let visible = false;

  button.type = "button";
  button.className = "icon-btn";
  button.setAttribute("aria-pressed", "false");
  button.setAttribute("aria-label", `Show client secret for ${app.name}`);
  setIcon(button, "eye");

  // The real secret stays in this closure and is only placed in the DOM when shown.
  button.addEventListener("click", () => {
    visible = !visible;
    valueBox.textContent = visible ? secret : MASKED_SECRET;
    button.setAttribute("aria-pressed", String(visible));
    button.setAttribute(
      "aria-label",
      `${visible ? "Hide" : "Show"} client secret for ${app.name}`,
    );
    setIcon(button, visible ? "eye-off" : "eye");
  });

  return button;
}

function createCredential(labelText, valueText, labelId, createButtons) {
  const credential = document.createElement("div");
  credential.className = "credential";

  const label = document.createElement("div");
  label.className = "field-label";
  label.id = labelId;
  label.textContent = labelText;

  const row = document.createElement("div");
  row.className = "credential-row";

  const value = document.createElement("div");
  value.className = "value-box";
  value.setAttribute("aria-labelledby", labelId);
  value.textContent = valueText;

  row.append(value, ...createButtons(value));
  credential.append(label, row);

  return { credential, value };
}

function createAppCard(app, index, clientSecret) {
  const card = document.createElement("section");
  const titleId = `app-title-${index}`;
  card.className = "app-card";
  card.setAttribute("aria-labelledby", titleId);

  const title = document.createElement("h2");
  title.className = "app-name";
  title.id = titleId;
  title.textContent = app.name;

  const infoStack = document.createElement("div");
  infoStack.className = "info-stack";
  infoStack.append(
    createInfoItem("Application URL", app.appUrl),
    createInfoItem("Redirect URI", app.redirectUri),
  );

  const divider = document.createElement("div");
  divider.className = "card-divider";
  divider.setAttribute("aria-hidden", "true");

  const credentials = document.createElement("div");
  credentials.className = "credentials";

  const clientId = createCredential(
    "Client ID",
    app.clientId,
    `client-id-label-${index}`,
    () => [createCopyButton(app, "clientId", () => app.clientId)],
  );

  credentials.append(clientId.credential);

  if (clientSecret) {
    const clientSecretField = createCredential(
      "Client secret",
      MASKED_SECRET,
      `client-secret-label-${index}`,
      (valueBox) => [
        createSecretToggle(app, valueBox, clientSecret),
        createCopyButton(app, "clientSecret", () => clientSecret),
      ],
    );

    const secretNote = document.createElement("p");
    secretNote.className = "field-label";
    secretNote.textContent =
      "Copy your client secret now. It is shown only once.";

    const secretWrapper = document.createElement("div");
    secretWrapper.append(clientSecretField.credential, secretNote);

    credentials.append(secretWrapper);
  }

  const issuer = createCredential(
    "Issuer URL",
    issuerUrl,
    `issuer-label-${index}`,
    () => [createCopyButton(app, "issuer", () => issuerUrl)],
  );

  credentials.append(issuer.credential);

  card.append(title, infoStack, divider, credentials);
  return card;
}

function createEmptyState() {
  const card = document.createElement("section");
  card.className = "app-card";

  const message = document.createElement("p");
  message.className = "empty-text";
  message.textContent = "No application registered";

  card.append(message, createRegisterLink());
  return card;
}

function createErrorState() {
  const card = document.createElement("section");
  card.className = "app-card";

  const message = document.createElement("p");
  message.className = "empty-text";
  message.textContent = "Unable to load applications. Please refresh the page.";

  card.append(message);
  return card;
}

async function renderApplications() {
  const grid = document.getElementById("apps-grid");

  const loading = document.createElement("p");
  loading.className = "empty-text";
  loading.textContent = "Loading applications…";
  grid.replaceChildren(loading);

  let newApp = null;
  try {
    const raw = sessionStorage.getItem("ab_new_app");
    sessionStorage.removeItem("ab_new_app");
    newApp = raw ? JSON.parse(raw) : null;
  } catch (error) {
    newApp = null;
  }

  let applications;
  try {
    [applications, issuerUrl] = await Promise.all([
      fetchApplications(),
      loadIssuer(),
    ]);
  } catch (error) {
    grid.replaceChildren(createErrorState());
    return;
  }

  grid.replaceChildren();

  if (applications.length === 0) {
    grid.append(createEmptyState());
    return;
  }

  applications.forEach((app, index) => {
    const clientSecret =
      newApp && app.clientId === newApp.clientId
        ? newApp.clientSecret
        : undefined;
    grid.append(createAppCard(app, index, clientSecret));
  });
}

async function init() {
  if (!(await requireDeveloper())) {
    window.location.replace("signin.html");
    return;
  }

  await renderApplications();
}

window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    renderApplications();
  }
});

init();
