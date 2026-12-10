const EMAILJS_PUBLIC_KEY = "YSAWIjUFE2PzvgN9E";
const EMAILJS_SERVICE_ID = "service_21zeuw8";
const EMAILJS_TEMPLATE_ID = "template_ehs3hiu";

if (window.emailjs) {
  emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
}

const ACCOUNTS_STORAGE_KEY = "shriora_accounts_v1";
const SESSION_STORAGE_KEY = "shriora_active_session_v1";

function loadAccounts() {
  return JSON.parse(localStorage.getItem(ACCOUNTS_STORAGE_KEY)) || {};
}

function saveAccounts(accounts) {
  localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
}

function getUserProductsKey(username) {
  return `shriora_user_products_${username.toLowerCase()}`;
}

function loadUserProducts(username) {
  return JSON.parse(localStorage.getItem(getUserProductsKey(username))) || [];
}

function saveUserProducts(username, items) {
  localStorage.setItem(getUserProductsKey(username), JSON.stringify(items));
}

let activeUser = null;
let products = [];
let currentFilter = "all";
let authMode = "login"; // "login" or "signup"

const lockScreen = document.getElementById("lock-screen");
const homeScreen = document.getElementById("home-screen");

const tabLogin = document.getElementById("tab-login");
const tabSignup = document.getElementById("tab-signup");
const lockTitle = document.getElementById("lock-title");
const lockSubtitle = document.getElementById("lock-subtitle");
const lockForm = document.getElementById("lock-form");
const lockUsernameInput = document.getElementById("lock-username");
const lockPasswordInput = document.getElementById("lock-password");
const lockSubmitBtn = document.getElementById("lock-submit-btn");
const lockError = document.getElementById("lock-error");

const accountStatus = document.getElementById("account-status");
const logoutBtn = document.getElementById("logout-btn");

const form = document.getElementById("product-form");
const productList = document.getElementById("product-list");
const alertBanner = document.getElementById("alert-banner");
const filterButtons = document.querySelectorAll(".filters .filter-btn");

function setAuthMode(mode, message = "") {
  authMode = mode;
  lockError.textContent = message;
  lockForm.reset();

  if (mode === "signup") {
    if (tabSignup) tabSignup.classList.add("active");
    if (tabLogin) tabLogin.classList.remove("active");
    if (lockTitle) lockTitle.textContent = "Sign Up for SHRIORA";
    if (lockSubtitle) {
      lockSubtitle.textContent =
        "Create a new account name and password to start your separate product list.";
    }
    if (lockSubmitBtn) lockSubmitBtn.textContent = "Sign Up & Unlock";
    if (lockPasswordInput) lockPasswordInput.setAttribute("autocomplete", "new-password");
  } else {
    if (tabLogin) tabLogin.classList.add("active");
    if (tabSignup) tabSignup.classList.remove("active");
    if (lockTitle) lockTitle.textContent = "Log In to SHRIORA";
    if (lockSubtitle) {
      lockSubtitle.textContent =
        "Enter your account name and password to unlock your homepage.";
    }
    if (lockSubmitBtn) lockSubmitBtn.textContent = "Log In & Unlock";
    if (lockPasswordInput) lockPasswordInput.setAttribute("autocomplete", "current-password");
  }
}

function showLockPage(mode = "login", message = "") {
  activeUser = null;
  products = [];
  sessionStorage.removeItem(SESSION_STORAGE_KEY);

  if (homeScreen) homeScreen.classList.add("hidden");
  if (lockScreen) lockScreen.classList.remove("hidden");

  setAuthMode(mode, message);
}

function showHomePage(username) {
  activeUser = username;
  sessionStorage.setItem(SESSION_STORAGE_KEY, username);
  products = loadUserProducts(username);
  currentFilter = "all";

  filterButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.filter === "all");
  });

  if (lockScreen) lockScreen.classList.add("hidden");
  if (homeScreen) homeScreen.classList.remove("hidden");

  if (accountStatus) accountStatus.textContent = `Logged in as: ${activeUser}`;
  renderDashboard();
}

if (tabLogin) {
  tabLogin.addEventListener("click", (e) => {
    e.preventDefault();
    setAuthMode("login");
  });
}

if (tabSignup) {
  tabSignup.addEventListener("click", (e) => {
    e.preventDefault();
    setAuthMode("signup");
  });
}

if (lockForm) {
  lockForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (lockError) lockError.textContent = "";

    const username = lockUsernameInput ? lockUsernameInput.value.trim().toLowerCase() : "";
    const password = lockPasswordInput ? lockPasswordInput.value : "";

    if (!username || password.length < 4) {
      if (lockError) {
        lockError.textContent =
          "Please enter an account name and a password (at least 4 characters).";
      }
      return;
    }

    const accounts = loadAccounts();

    if (authMode === "signup") {
      if (accounts[username]) {
        if (lockError) {
          lockError.textContent = `Account "${username}" already exists. Switch to Log In.`;
        }
        return;
      }
      accounts[username] = { password, createdAt: Date.now() };
      saveAccounts(accounts);
      saveUserProducts(username, []);
      showHomePage(username);
    } else {
      if (!accounts[username] || accounts[username].password !== password) {
        if (lockError) {
          lockError.textContent = "Invalid account name or password.";
        }
        return;
      }
      showHomePage(username);
    }
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    showLockPage("login");
  });
}

function getDaysRemaining(expiryDateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDateStr + "T00:00:00");
  return Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
}

function getStatus(daysLeft) {
  if (daysLeft < 0) {
    return { key: "expired", label: `Expired ${Math.abs(daysLeft)} day(s) ago` };
  }
  if (daysLeft === 0) {
    return { key: "soon", label: "Expires Today!" };
  }
  if (daysLeft <= 7) {
    return { key: "soon", label: `Expiring in ${daysLeft} day(s)` };
  }
  return { key: "fresh", label: `Fresh (${daysLeft} days left)` };
}

function persistAndRender() {
  if (!activeUser) return;
  saveUserProducts(activeUser, products);
  renderDashboard();
}

async function sendExpiryEmail(item, daysLeft) {
  if (!item.email || !window.emailjs || !activeUser) return;

  const statusText = daysLeft === 0 ? "Expires Today!" : "Expiring in 7 days";
  const templateParams = {
    to_email: item.email,
    email: item.email,
    name: item.email.split("@")[0],
    product_name: item.name,
    category: item.category,
    expiry_date: item.expiryDate,
    expiry_status: statusText,
  };

  try {
    await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, templateParams);
    item.sentReminders = item.sentReminders || [];
    if (!item.sentReminders.includes(daysLeft)) {
      item.sentReminders.push(daysLeft);
      if (activeUser) saveUserProducts(activeUser, products);
    }
  } catch (err) {
    console.error("Failed to send reminder email:", err);
  }
}

function renderDashboard() {
  if (!activeUser || !productList) return;

  let total = products.length;
  let soonCount = 0;
  let expiredCount = 0;
  let reminderMessages = [];

  productList.innerHTML = "";

  products.forEach((item) => {
    const daysLeft = getDaysRemaining(item.expiryDate);
    const status = getStatus(daysLeft);

    if (status.key === "soon") soonCount++;
    if (status.key === "expired") expiredCount++;

    if (daysLeft === 7 || daysLeft === 0) {
      reminderMessages.push(
        `Reminder (${item.email || "No email"}): "${item.name}" ${
          daysLeft === 0 ? "expires TODAY!" : "expires in 7 days!"
        }`
      );
      item.sentReminders = item.sentReminders || [];
      if (item.email && !item.sentReminders.includes(daysLeft)) {
        sendExpiryEmail(item, daysLeft);
      }
    }

    if (currentFilter !== "all" && status.key !== currentFilter) return;

    const div = document.createElement("div");
    div.className = "product-item";
    div.innerHTML = `
      <div class="product-info">
        <h4>${item.name} <span class="badge ${status.key}">${status.label}</span></h4>
        <div class="product-meta">
          Category: ${item.category} • Expiry: ${item.expiryDate}
          ${item.email ? ` • Alert Email: ${item.email}` : ""}
        </div>
      </div>
      <div class="item-actions">
        <button type="button" class="delete-btn" data-id="${item.id}">Remove</button>
      </div>
    `;
    const removeBtn = div.querySelector(".delete-btn");
    if (removeBtn) {
      removeBtn.addEventListener("click", () => deleteProduct(item.id));
    }
    productList.appendChild(div);
  });

  if (productList.innerHTML === "") {
    productList.innerHTML = `<p style="color:#64748b; text-align:center; padding:16px;">No products found in this view.</p>`;
  }

  const totalEl = document.getElementById("total-count");
  const soonEl = document.getElementById("soon-count");
  const expiredEl = document.getElementById("expired-count");
  if (totalEl) totalEl.textContent = total;
  if (soonEl) soonEl.textContent = soonCount;
  if (expiredEl) expiredEl.textContent = expiredCount;

  if (alertBanner) {
    if (reminderMessages.length > 0) {
      alertBanner.classList.remove("hidden");
      alertBanner.innerHTML = reminderMessages.join("<br>");
    } else {
      alertBanner.classList.add("hidden");
    }
  }
}

if (form) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!activeUser) return;

    const newProduct = {
      id: Date.now(),
      name: document.getElementById("product-name").value.trim(),
      category: document.getElementById("product-category").value,
      expiryDate: document.getElementById("expiry-date").value,
      email: document.getElementById("user-email").value.trim(),
      sentReminders: [],
    };

    products.push(newProduct);
    products.sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));
    form.reset();
    persistAndRender();
  });
}

function deleteProduct(id) {
  if (!activeUser) return;
  products = products.filter((p) => p.id !== id);
  persistAndRender();
}

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderDashboard();
  });
});

// Always start on Lock Page unless already logged in during this browser session
const savedSessionUser = sessionStorage.getItem(SESSION_STORAGE_KEY);
const existingAccounts = loadAccounts();
if (savedSessionUser && existingAccounts[savedSessionUser]) {
  showHomePage(savedSessionUser);
} else {
  showLockPage("login");
}
