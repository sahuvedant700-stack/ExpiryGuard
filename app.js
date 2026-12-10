const EMAILJS_PUBLIC_KEY = "YSAWIjUFE2PzvgN9E";
const EMAILJS_SERVICE_ID = "service_21zeuw8";
const EMAILJS_TEMPLATE_ID = "template_ehs3hiu";

if (window.emailjs) {
  emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
}

let products = JSON.parse(localStorage.getItem("shriora_products")) || [];
let currentFilter = "all";

const form = document.getElementById("product-form");
const productList = document.getElementById("product-list");
const alertBanner = document.getElementById("alert-banner");
const filterButtons = document.querySelectorAll(".filter-btn");

function getDaysRemaining(expiryDateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDateStr + "T00:00:00");
  const diffTime = expiry - today;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

function getStatus(daysLeft) {
  if (daysLeft < 0) return { key: "expired", label: `Expired ${Math.abs(daysLeft)} day(s) ago` };
  if (daysLeft === 0) return { key: "soon", label: "Expires Today!" };
  if (daysLeft <= 7) return { key: "soon", label: `Expiring in ${daysLeft} day(s)` };
  return { key: "fresh", label: `Fresh (${daysLeft} days left)` };
}

function saveProducts() {
  localStorage.setItem("shriora_products", JSON.stringify(products));
}

function saveAndRender() {
  saveProducts();
  renderDashboard();
}

async function sendExpiryEmail(item, daysLeft) {
  if (!item.email || !window.emailjs) return;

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
      saveProducts();
    }
  } catch (err) {
    console.error("Failed to send reminder email:", err);
  }
}

function renderDashboard() {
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

    // Trigger 7-day and same-day reminder alerts + real email
    if (daysLeft === 7 || daysLeft === 0) {
      reminderMessages.push(
        `Reminder (${item.email || "No email"}): "${item.name}" ${daysLeft === 0 ? "expires TODAY!" : "expires in 7 days!"}`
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
      <button class="delete-btn" onclick="deleteProduct(${item.id})">Remove</button>
    `;
    productList.appendChild(div);
  });

  if (productList.innerHTML === "") {
    productList.innerHTML = `<p style="color:#64748b; text-align:center; padding:16px;">No products found in this view.</p>`;
  }

  document.getElementById("total-count").textContent = total;
  document.getElementById("soon-count").textContent = soonCount;
  document.getElementById("expired-count").textContent = expiredCount;

  if (reminderMessages.length > 0) {
    alertBanner.classList.remove("hidden");
    alertBanner.innerHTML = reminderMessages.join("<br>");
  } else {
    alertBanner.classList.add("hidden");
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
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
  saveAndRender();
});

function deleteProduct(id) {
  products = products.filter((p) => p.id !== id);
  saveAndRender();
}

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderDashboard();
  });
});

renderDashboard();
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
};

const EMAILJS_PUBLIC_KEY = "YSAWIjUFE2PzvgN9E";
const EMAILJS_SERVICE_ID = "service_21zeuw8";
const EMAILJS_TEMPLATE_ID = "template_ehs3hiu";

if (window.emailjs) {
  emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let currentUser = null;
let products = [];
let unsubscribeProducts = null;
let currentFilter = "all";
let isSignUpMode = false;

const authSection = document.getElementById("auth-section");
const appSection = document.getElementById("app-section");
const authForm = document.getElementById("auth-form");
const authTitle = document.getElementById("auth-title");
const authSubmitBtn = document.getElementById("auth-submit-btn");
const toggleAuthModeBtn = document.getElementById("toggle-auth-mode");
const authError = document.getElementById("auth-error");
const currentUserLabel = document.getElementById("current-user-label");
const logoutBtn = document.getElementById("logout-btn");

const form = document.getElementById("product-form");
const productList = document.getElementById("product-list");
const alertBanner = document.getElementById("alert-banner");
const filterButtons = document.querySelectorAll(".filter-btn");

toggleAuthModeBtn.addEventListener("click", () => {
  isSignUpMode = !isSignUpMode;
  authError.textContent = "";
  authTitle.textContent = isSignUpMode ? "Create a SHRIORA Account" : "Log In to SHRIORA";
  authSubmitBtn.textContent = isSignUpMode ? "Sign Up" : "Log In";
  toggleAuthModeBtn.textContent = isSignUpMode
    ? "Already have an account? Log In"
    : "Need an account? Sign Up";
});

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authError.textContent = "";
  const email = document.getElementById("auth-email").value.trim();
  const password = document.getElementById("auth-password").value;

  try {
    if (isSignUpMode) {
      await createUserWithEmailAndPassword(auth, email, password);
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }
    authForm.reset();
  } catch (err) {
    authError.textContent = err.message;
  }
});

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
});

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  if (unsubscribeProducts) {
    unsubscribeProducts();
    unsubscribeProducts = null;
  }

  if (user) {
    authSection.classList.add("hidden");
    appSection.classList.remove("hidden");
    currentUserLabel.textContent = `Signed in as ${user.email}`;

    const userEmailInput = document.getElementById("user-email");
    if (userEmailInput && !userEmailInput.value) {
      userEmailInput.value = user.email || "";
    }

    const userProductsRef = collection(db, "users", user.uid, "products");
    const q = query(userProductsRef, orderBy("expiryDate", "asc"));
    unsubscribeProducts = onSnapshot(q, (snapshot) => {
      products = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderDashboard();
    });
  } else {
    products = [];
    appSection.classList.add("hidden");
    authSection.classList.remove("hidden");
    currentUserLabel.textContent = "";
  }
});

function getDaysRemaining(expiryDateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDateStr + "T00:00:00");
  return Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
}

function getStatus(daysLeft) {
  if (daysLeft < 0) return { key: "expired", label: `Expired ${Math.abs(daysLeft)} day(s) ago` };
  if (daysLeft === 0) return { key: "soon", label: "Expires Today!" };
  if (daysLeft <= 7) return { key: "soon", label: `Expiring in ${daysLeft} day(s)` };
  return { key: "fresh", label: `Fresh (${daysLeft} days left)` };
}

async function sendExpiryEmail(item, daysLeft) {
  if (!item.email || !window.emailjs || !currentUser) return;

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
    const updatedReminders = Array.from(new Set([...(item.sentReminders || []), daysLeft]));
    await updateDoc(doc(db, "users", currentUser.uid, "products", item.id), {
      sentReminders: updatedReminders,
    });
  } catch (err) {
    console.error("Failed to send reminder email:", err);
  }
}

function renderDashboard() {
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
        `Reminder (${item.email || "No email"}): "${item.name}" ${daysLeft === 0 ? "expires TODAY!" : "expires in 7 days!"}`
      );
      const sent = item.sentReminders || [];
      if (item.email && !sent.includes(daysLeft)) {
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
      <button type="button" class="delete-btn" data-id="${item.id}">Remove</button>
    `;
    div.querySelector(".delete-btn").addEventListener("click", () => deleteProduct(item.id));
    productList.appendChild(div);
  });

  if (productList.innerHTML === "") {
    productList.innerHTML = `<p style="color:#64748b; text-align:center; padding:16px;">No products found in this view.</p>`;
  }

  document.getElementById("total-count").textContent = total;
  document.getElementById("soon-count").textContent = soonCount;
  document.getElementById("expired-count").textContent = expiredCount;

  if (reminderMessages.length > 0) {
    alertBanner.classList.remove("hidden");
    alertBanner.innerHTML = reminderMessages.join("<br>");
  } else {
    alertBanner.classList.add("hidden");
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return;

  const newProduct = {
    name: document.getElementById("product-name").value.trim(),
    category: document.getElementById("product-category").value,
    expiryDate: document.getElementById("expiry-date").value,
    email: document.getElementById("user-email").value.trim(),
    sentReminders: [],
  };

  await addDoc(collection(db, "users", currentUser.uid, "products"), newProduct);
  form.reset();
});

async function deleteProduct(id) {
  if (!currentUser) return;
  await deleteDoc(doc(db, "users", currentUser.uid, "products", id));
}

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderDashboard();
  });
});
const EMAILJS_PUBLIC_KEY = "YSAWIjUFE2PzvgN9E";
const EMAILJS_SERVICE_ID = "service_21zeuw8";
const EMAILJS_TEMPLATE_ID = "template_ehs3hiu";

if (window.emailjs) {
  emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
}

const USERS_KEY = "shriora_users";
const CURRENT_USER_KEY = "shriora_current_account";

function getUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY)) || {};
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getStorageKeyForAccount(accountName) {
  return `shriora_products_${accountName.toLowerCase()}`;
}

function ensureDefaultAccount() {
  const users = getUsers();
  let active = localStorage.getItem(CURRENT_USER_KEY);

  if (!active || !users[active]) {
    const existingNames = Object.keys(users);
    if (existingNames.length > 0) {
      active = existingNames[0];
    } else {
      active = "guest";
      users[active] = { password: "", createdAt: Date.now() };
      saveUsers(users);
    }
    localStorage.setItem(CURRENT_USER_KEY, active);
  }
  return active;
}

let currentAccount = ensureDefaultAccount();
let products = JSON.parse(localStorage.getItem(getStorageKeyForAccount(currentAccount))) || [];
let currentFilter = "all";
let authMode = "login"; // "login" or "signup"

const homeSection = document.getElementById("home-section");
const authSection = document.getElementById("auth-section");
const activeAccountBadge = document.getElementById("active-account-badge");
const logoutBtn = document.getElementById("logout-btn");

const showSignupBtn = document.getElementById("show-signup-btn");
const showLoginBtn = document.getElementById("show-login-btn");
const authHeading = document.getElementById("auth-heading");
const authSubtext = document.getElementById("auth-subtext");
const authForm = document.getElementById("auth-form");
const accountNameInput = document.getElementById("account-name");
const accountPasswordInput = document.getElementById("account-password");
const authSubmitBtn = document.getElementById("auth-submit-btn");
const authMessage = document.getElementById("auth-message");

const form = document.getElementById("product-form");
const productList = document.getElementById("product-list");
const alertBanner = document.getElementById("alert-banner");
const filterButtons = document.querySelectorAll(".filter-btn");

function setAuthMode(mode) {
  authMode = mode;
  authMessage.textContent = "";
  authForm.reset();

  if (mode === "signup") {
    showSignupBtn.classList.add("active");
    showLoginBtn.classList.remove("active");
    authHeading.textContent = "Create New Account (Sign Up)";
    authSubtext.textContent = "Choose a new account name and password to create your separate space, then go to the homepage.";
    authSubmitBtn.textContent = "Sign Up & Go to Homepage";
  } else {
    showLoginBtn.classList.add("active");
    showSignupBtn.classList.remove("active");
    authHeading.textContent = "Log In to Existing Account";
    authSubtext.textContent = "Enter your already created account name and password to open your homepage.";
    authSubmitBtn.textContent = "Log In & Go to Homepage";
  }
}

function openHomeForAccount(accountName) {
  currentAccount = accountName;
  localStorage.setItem(CURRENT_USER_KEY, accountName);
  products = JSON.parse(localStorage.getItem(getStorageKeyForAccount(accountName))) || [];
  currentFilter = "all";

  authSection.classList.add("hidden");
  homeSection.classList.remove("hidden");
  updateAccountBadge();
  renderDashboard();
}

function openAuthScreen() {
  homeSection.classList.add("hidden");
  authSection.classList.remove("hidden");
  setAuthMode("login");
}

function updateAccountBadge() {
  activeAccountBadge.textContent = `Account: ${currentAccount}`;
}

logoutBtn.addEventListener("click", () => {
  openAuthScreen();
});

showSignupBtn.addEventListener("click", () => setAuthMode("signup"));
showLoginBtn.addEventListener("click", () => setAuthMode("login"));

authForm.addEventListener("submit", (e) => {
  e.preventDefault();
  authMessage.textContent = "";

  const name = accountNameInput.value.trim().toLowerCase();
  const password = accountPasswordInput.value;

  if (!name || password.length < 4) {
    authMessage.textContent = "Enter an account name and a password of at least 4 characters.";
    return;
  }

  const users = getUsers();

  if (authMode === "signup") {
    if (users[name]) {
      authMessage.textContent = `Account "${name}" already exists. Switch to Log In.`;
      return;
    }
    users[name] = { password, createdAt: Date.now() };
    saveUsers(users);
    localStorage.setItem(getStorageKeyForAccount(name), JSON.stringify([]));
    openHomeForAccount(name);
  } else {
    if (!users[name] || users[name].password !== password) {
      authMessage.textContent = "Invalid account name or password.";
      return;
    }
    openHomeForAccount(name);
  }
});

function getDaysRemaining(expiryDateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDateStr + "T00:00:00");
  const diffTime = expiry - today;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

function getStatus(daysLeft) {
  if (daysLeft < 0) return { key: "expired", label: `Expired ${Math.abs(daysLeft)} day(s) ago` };
  if (daysLeft === 0) return { key: "soon", label: "Expires Today!" };
  if (daysLeft <= 7) return { key: "soon", label: `Expiring in ${daysLeft} day(s)` };
  return { key: "fresh", label: `Fresh (${daysLeft} days left)` };
}

function saveProducts() {
  localStorage.setItem(getStorageKeyForAccount(currentAccount), JSON.stringify(products));
}

function saveAndRender() {
  saveProducts();
  renderDashboard();
}

async function sendExpiryEmail(item, daysLeft) {
  if (!item.email || !window.emailjs) return;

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
      saveProducts();
    }
  } catch (err) {
    console.error("Failed to send reminder email:", err);
  }
}

function renderDashboard() {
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
        `Reminder (${item.email || "No email"}): "${item.name}" ${daysLeft === 0 ? "expires TODAY!" : "expires in 7 days!"}`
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
      <button type="button" class="delete-btn" onclick="deleteProduct(${item.id})">Remove</button>
    `;
    productList.appendChild(div);
  });

  if (productList.innerHTML === "") {
    productList.innerHTML = `<p style="color:#64748b; text-align:center; padding:16px;">No products found in this view.</p>`;
  }

  document.getElementById("total-count").textContent = total;
  document.getElementById("soon-count").textContent = soonCount;
  document.getElementById("expired-count").textContent = expiredCount;

  if (reminderMessages.length > 0) {
    alertBanner.classList.remove("hidden");
    alertBanner.innerHTML = reminderMessages.join("<br>");
  } else {
    alertBanner.classList.add("hidden");
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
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
  saveAndRender();
});

function deleteProduct(id) {
  products = products.filter((p) => p.id !== id);
  saveAndRender();
}

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderDashboard();
  });
});

updateAccountBadge();
renderDashboard();
