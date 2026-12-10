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

function saveAndRender() {
  localStorage.setItem("shriora_products", JSON.stringify(products));
  renderDashboard();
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

    // Trigger 7-day and same-day reminder alerts
    if (daysLeft === 7 || daysLeft === 0) {
      reminderMessages.push(
        `Reminder (${item.email || "No email"}): "${item.name}" ${daysLeft === 0 ? "expires TODAY!" : "expires in 7 days!"}`
      );
    }

    // Apply active filter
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

  // Update summary numbers
  document.getElementById("total-count").textContent = total;
  document.getElementById("soon-count").textContent = soonCount;
  document.getElementById("expired-count").textContent = expiredCount;

  // Show active 7-day / expiry-day banner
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

// Initial render
renderDashboard();
