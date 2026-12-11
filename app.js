const EMAILJS_PUBLIC_KEY = "YSAWIjUFE2PzvgN9E";
const EMAILJS_SERVICE_ID = "service_21zeuw8";
const EMAILJS_TEMPLATE_ID = "template_ehs3hiu";

if (window.emailjs) {
  emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
}

const ACCOUNTS_STORAGE_KEY = "shriora_accounts_v1";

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

function formatDateISO(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

let activeUser = null;
let products = [];
let currentFilter = "all";
let authMode = "login";
let calendarViewDate = new Date();
calendarViewDate.setDate(1);
let selectedCalendarDateStr = formatDateISO(new Date());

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
const presetProductSelect = document.getElementById("preset-product");
const customProductInput = document.getElementById("custom-product-name");
const quantityInput = document.getElementById("product-quantity");
const purchaseDateInput = document.getElementById("purchase-date");
const expiryDateInput = document.getElementById("expiry-date");

const calPrevBtn = document.getElementById("cal-prev-btn");
const calNextBtn = document.getElementById("cal-next-btn");
const calMonthLabel = document.getElementById("cal-month-label");
const calendarGrid = document.getElementById("calendar-grid");
const calendarSelectedDetails = document.getElementById("calendar-selected-details");

const productList = document.getElementById("product-list");
const alertBanner = document.getElementById("alert-banner");
const filterButtons = document.querySelectorAll(".filters .filter-btn");

function syncCustomProductField() {
  if (!presetProductSelect || !customProductInput) return;
  const isCustom = presetProductSelect.value === "__custom__";
  customProductInput.classList.toggle("hidden", !isCustom);
  customProductInput.required = isCustom;
  if (!isCustom) customProductInput.value = "";
}

if (presetProductSelect) {
  presetProductSelect.addEventListener("change", syncCustomProductField);
}

function setDefaultFormDates() {
  const todayStr = formatDateISO(new Date());
  if (purchaseDateInput && !purchaseDateInput.value) {
    purchaseDateInput.value = todayStr;
  }
  if (quantityInput && (!quantityInput.value || Number(quantityInput.value) < 1)) {
    quantityInput.value = "1";
  }
}

function setAuthMode(mode, message = "") {
  authMode = mode;
  if (lockError) lockError.textContent = message;
  if (lockForm) lockForm.reset();

  if (mode === "signup") {
    if (tabSignup) tabSignup.classList.add("active");
    if (tabLogin) tabLogin.classList.remove("active");
    if (lockTitle) lockTitle.textContent = "Sign Up for SHRIORA";
    if (lockSubtitle) {
      lockSubtitle.textContent =
        "Create a new account name and password to unlock your separate homepage.";
    }
    if (lockSubmitBtn) lockSubmitBtn.textContent = "Sign Up & Open Homepage";
    if (lockPasswordInput) lockPasswordInput.setAttribute("autocomplete", "new-password");
  } else {
    if (tabLogin) tabLogin.classList.add("active");
    if (tabSignup) tabSignup.classList.remove("active");
    if (lockTitle) lockTitle.textContent = "Log In to SHRIORA";
    if (lockSubtitle) {
      lockSubtitle.textContent =
        "Enter your account name and password to unlock your homepage.";
    }
    if (lockSubmitBtn) lockSubmitBtn.textContent = "Log In & Open Homepage";
    if (lockPasswordInput) lockPasswordInput.setAttribute("autocomplete", "current-password");
  }
}

function showLockPage(mode = "login", message = "") {
  activeUser = null;
  products = [];

  if (homeScreen) homeScreen.classList.add("hidden");
  if (lockScreen) lockScreen.classList.remove("hidden");

  setAuthMode(mode, message);
}

function showHomePage(username) {
  activeUser = username;
  products = loadUserProducts(username);
  currentFilter = "all";
  calendarViewDate = new Date();
  calendarViewDate.setDate(1);
  selectedCalendarDateStr = formatDateISO(new Date());

  filterButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.filter === "all");
  });

  if (lockScreen) lockScreen.classList.add("hidden");
  if (homeScreen) homeScreen.classList.remove("hidden");

  if (accountStatus) accountStatus.textContent = `Logged in as: ${activeUser}`;
  setDefaultFormDates();
  syncCustomProductField();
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

if (calPrevBtn) {
  calPrevBtn.addEventListener("click", () => {
    calendarViewDate.setMonth(calendarViewDate.getMonth() - 1);
    renderCalendar();
  });
}

if (calNextBtn) {
  calNextBtn.addEventListener("click", () => {
    calendarViewDate.setMonth(calendarViewDate.getMonth() + 1);
    renderCalendar();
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
    product_name: `${item.name} (Qty: ${item.quantity || 1})`,
    category: item.category,
    purchase_date: item.purchaseDate || "N/A",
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

function renderCalendarDetailsForDate(dateStr) {
  if (!calendarSelectedDetails) return;
  const matching = products.filter((p) => p.expiryDate === dateStr);
  if (matching.length === 0) {
    calendarSelectedDetails.textContent = `No products expire on ${dateStr}.`;
    return;
  }

  const lines = matching.map((item) => {
    const qty = item.quantity || 1;
    const bought = item.purchaseDate ? ` • Bought: ${item.purchaseDate}` : "";
    return `• <strong>${item.name}</strong> (Qty: ${qty}, ${item.category}${bought})`;
  });
  calendarSelectedDetails.innerHTML = `<strong>Expiring on ${dateStr}:</strong><br>${lines.join("<br>")}`;
}

function renderCalendar() {
  if (!calendarGrid || !calMonthLabel) return;

  const year = calendarViewDate.getFullYear();
  const month = calendarViewDate.getMonth();
  calMonthLabel.textContent = calendarViewDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const expiryMap = {};
  products.forEach((item) => {
    if (!item.expiryDate) return;
    if (!expiryMap[item.expiryDate]) expiryMap[item.expiryDate] = [];
    expiryMap[item.expiryDate].push(item);
  });

  calendarGrid.innerHTML = "";

  for (let i = 0; i < firstDayOfWeek; i++) {
    const emptyCell = document.createElement("div");
    emptyCell.className = "cal-day empty";
    calendarGrid.appendChild(emptyCell);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const itemsOnDay = expiryMap[dateStr] || [];
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "cal-day";

    if (dateStr === selectedCalendarDateStr) {
      cell.classList.add("selected");
    }

    if (itemsOnDay.length > 0) {
      const hasExpired = itemsOnDay.some((it) => getDaysRemaining(it.expiryDate) < 0);
      const hasSoon = itemsOnDay.some((it) => {
        const d = getDaysRemaining(it.expiryDate);
        return d >= 0 && d <= 7;
      });
      if (hasExpired) cell.classList.add("has-expired");
      else if (hasSoon) cell.classList.add("has-soon");
    }

    cell.innerHTML = `
      <span>${day}</span>
      ${itemsOnDay.length > 0 ? `<span class="cal-pill">${itemsOnDay.length} item(s)</span>` : ""}
    `;

    cell.addEventListener("click", () => {
      selectedCalendarDateStr = dateStr;
      renderCalendar();
      renderCalendarDetailsForDate(dateStr);
    });

    calendarGrid.appendChild(cell);
  }

  renderCalendarDetailsForDate(selectedCalendarDateStr);
}

function renderDashboard() {
  if (!activeUser || !productList) return;

  let total = 0;
  let soonCount = 0;
  let expiredCount = 0;
  let reminderMessages = [];

  productList.innerHTML = "";

  products.forEach((item) => {
    const qty = Number(item.quantity) > 0 ? Number(item.quantity) : 1;
    total += qty;

    const daysLeft = getDaysRemaining(item.expiryDate);
    const status = getStatus(daysLeft);

    if (status.key === "soon") soonCount += qty;
    if (status.key === "expired") expiredCount += qty;

    if (daysLeft === 7 || daysLeft === 0) {
      reminderMessages.push(
        `Reminder (${item.email || "No email"}): "${item.name}" x${qty} ${
          daysLeft === 0 ? "expires TODAY!" : "expires in 7 days!"
        }`
      );
      item.sentReminders = item.sentReminders || [];
      if (item.email && !item.sentReminders.includes(daysLeft)) {
        sendExpiryEmail(item, daysLeft);
      }
    }

    if (currentFilter !== "all" && status.key !== currentFilter) return;

    const purchaseInfo = item.purchaseDate ? ` • Bought: ${item.purchaseDate}` : "";
    const div = document.createElement("div");
    div.className = "product-item";
    div.innerHTML = `
      <div class="product-info">
        <h4>${item.name} (Qty: ${qty}) <span class="badge ${status.key}">${status.label}</span></h4>
        <div class="product-meta">
          Category: ${item.category}${purchaseInfo} • Expiry: ${item.expiryDate}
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
    productList.innerHTML = `<p style="color:#4b6b88; text-align:center; padding:16px;">No products found in this view.</p>`;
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

  renderCalendar();
}

if (form) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!activeUser) return;

    const selectedPreset = presetProductSelect ? presetProductSelect.value : "";
    const productName =
      selectedPreset === "__custom__"
        ? (customProductInput ? customProductInput.value.trim() : "")
        : selectedPreset;

    const quantity = Math.max(1, parseInt(quantityInput ? quantityInput.value : "1", 10) || 1);
    const purchaseDate = purchaseDateInput ? purchaseDateInput.value : formatDateISO(new Date());
    const expiryDate = expiryDateInput ? expiryDateInput.value : "";

    if (!productName || !expiryDate) return;

    const newProduct = {
      id: Date.now(),
      name: productName,
      category: document.getElementById("product-category").value,
      quantity,
      purchaseDate,
      expiryDate,
      email: document.getElementById("user-email").value.trim(),
      sentReminders: [],
    };

    products.push(newProduct);
    products.sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));
    selectedCalendarDateStr = expiryDate;

    form.reset();
    setDefaultFormDates();
    syncCustomProductField();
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

// Always start on Lock Page when the website opens
showLockPage("login");
