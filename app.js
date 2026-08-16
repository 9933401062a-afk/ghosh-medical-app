/**
 * GHOSH MEDICAL - COMPREHENSIVE WEB APPLICATION & SECURE MULTI-STAFF ADMIN ENGINE
 * Regent Place / Azadgarh, Kolkata 700040
 * Contact Hotline: +91 85974 20471
 */

// Initial Seed Orders for Pharmacist Demo
const DEFAULT_ORDERS = [
  {
    id: "GM-2026-1048",
    createdAt: new Date(Date.now() - 25 * 60000).toISOString(),
    customerName: "Subhashis Roy",
    phone: "98302 44119",
    address: "24/1 Azadgarh, Near Post Office",
    landmark: "Azadgarh (Near Post Office)",
    orderType: "Express Home Delivery",
    paymentMethod: "UPI / PhonePe on Delivery",
    status: "Out for Delivery",
    items: [
      { id: "dev-01", name: "Accu-Chek Active Blood Glucose Monitor Kit", price: 1399, qty: 1 },
      { id: "dev-02", name: "Accu-Chek Active 50 Glucose Test Strips Box", price: 975, qty: 1 }
    ],
    subtotal: 2374,
    deliveryFee: 0,
    grandTotal: 2374,
    notes: "Please deliver before 7 PM."
  },
  {
    id: "GM-2026-1047",
    createdAt: new Date(Date.now() - 75 * 60000).toISOString(),
    customerName: "Mousumi Banerjee",
    phone: "98311 87234",
    address: "88 Regent Place, 1st Floor",
    landmark: "Regent Place / NSC Bose Rd",
    orderType: "Store Pickup",
    paymentMethod: "Cash on Delivery",
    status: "Packed",
    items: [
      { id: "med-03", name: "Thyronorm 50mcg Tablet (120 Tablets)", price: 180, qty: 2 },
      { id: "otc-01", name: "Dolo 650mg Tablet", price: 32, qty: 2 }
    ],
    subtotal: 424,
    deliveryFee: 0,
    grandTotal: 424,
    notes: "Keep packed, will pickup on way back from Garia Metro."
  }
];

// Initial Seed Registered Staff Accounts
const DEFAULT_STAFF_LIST = [
  {
    phone: "8597420471",
    password: "Ghosh@2026",
    fullName: "Debanjan Ghosh",
    role: "Chief Pharmacist & Owner",
    registeredAt: "2018-05-12T09:00:00.000Z"
  }
];

const STORE_SECURITY_PIN = "1234"; // Store Authorization Key for new staff registration

// Master Application State
const state = {
  products: loadCatalog(),
  filteredProducts: [],
  activeCategory: "all",
  searchQuery: "",
  sortBy: "featured",
  cart: JSON.parse(localStorage.getItem("gm_cart") || "[]"),
  orders: JSON.parse(localStorage.getItem("gm_orders_v2") || JSON.stringify(DEFAULT_ORDERS)),
  staffList: JSON.parse(localStorage.getItem("gm_staff_list") || JSON.stringify(DEFAULT_STAFF_LIST)),
  currentStaff: JSON.parse(sessionStorage.getItem("gm_active_staff") || localStorage.getItem("gm_active_staff") || "null"),
  isAdminLoggedIn: !!(sessionStorage.getItem("gm_active_staff") || localStorage.getItem("gm_active_staff")),
  currentView: "customer", // 'customer' | 'admin'
  adminTab: "orders", // 'orders' | 'inventory' | 'analytics'
  authTab: "login", // 'login' | 'register'
  editingProductId: null,
  activeTrackingOrder: null,
  activeInvoiceOrder: null
};

// Register Service Worker for PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then(reg => console.log('Ghosh Medical ServiceWorker registered:', reg.scope))
      .catch(err => console.log('ServiceWorker registration error:', err));
  });
}

// DOM Initializer
document.addEventListener("DOMContentLoaded", () => {
  initStoreStatus();
  renderProducts();
  updateCartUI();
  setupEventListeners();
  setupDragAndDrop();
  checkSavedRefills();
  updateAdminAuthHeader();
  renderAdminDashboard();
});

/* ==========================================================================
   1. SECURE ADMIN & PHARMACIST REGISTRATION / AUTHENTICATION ENGINE
   ========================================================================== */
function openAdminLoginModal(initialTab = "login") {
  closeAllModals();
  const modal = document.getElementById("adminLoginModal");
  if (modal) {
    switchAuthTab(initialTab);
    modal.classList.add("active");
  }
}

function switchAuthTab(tab) {
  state.authTab = tab;
  const loginFormWrap = document.getElementById("authLoginFormWrap");
  const registerFormWrap = document.getElementById("authRegisterFormWrap");
  const tabBtns = document.querySelectorAll(".auth-tab-btn");

  tabBtns.forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });

  if (tab === "register") {
    if (loginFormWrap) loginFormWrap.style.display = "none";
    if (registerFormWrap) registerFormWrap.style.display = "block";
  } else {
    if (loginFormWrap) loginFormWrap.style.display = "block";
    if (registerFormWrap) registerFormWrap.style.display = "none";
  }
}

function handleAdminLogin(event) {
  event.preventDefault();
  const enteredPhoneRaw = document.getElementById("adminPhoneInput").value.trim();
  const enteredPass = document.getElementById("adminPassInput").value.trim();
  const rememberMe = document.getElementById("adminRememberMe")?.checked;

  const cleanedPhone = enteredPhoneRaw.replace(/[^0-9]/g, '').slice(-10);

  const matchedStaff = state.staffList.find(s => {
    const sPhone = s.phone.replace(/[^0-9]/g, '').slice(-10);
    return sPhone === cleanedPhone && s.password === enteredPass;
  });

  if (matchedStaff) {
    state.isAdminLoggedIn = true;
    state.currentStaff = matchedStaff;

    const staffDataStr = JSON.stringify(matchedStaff);
    sessionStorage.setItem("gm_active_staff", staffDataStr);
    if (rememberMe) {
      localStorage.setItem("gm_active_staff", staffDataStr);
    }

    closeAllModals();
    updateAdminAuthHeader();
    switchView("admin");
    showToast(`Welcome back, ${matchedStaff.fullName} (${matchedStaff.role})! 🔐`);
  } else {
    showToast("❌ Invalid Mobile Number or Password. Please try again or Register.");
    const passInput = document.getElementById("adminPassInput");
    if (passInput) {
      passInput.value = "";
      passInput.focus();
    }
  }
}

function handleAdminRegister(event) {
  event.preventDefault();
  const name = document.getElementById("regFullName").value.trim();
  const phoneRaw = document.getElementById("regPhone").value.trim();
  const role = document.getElementById("regRole").value;
  const pin = document.getElementById("regStorePin").value.trim();
  const password = document.getElementById("regPassword").value.trim();
  const confirmPass = document.getElementById("regConfirmPassword").value.trim();

  const cleanedPhone = phoneRaw.replace(/[^0-9]/g, '').slice(-10);

  if (cleanedPhone.length !== 10) {
    showToast("❌ Please enter a valid 10-digit mobile number.");
    return;
  }

  // Check store security PIN (protects registration from unauthorized public users)
  if (pin !== STORE_SECURITY_PIN) {
    showToast("❌ Invalid Store Security PIN. Please contact Ghosh Medical management.");
    return;
  }

  // Check if mobile number is already registered
  const existingStaff = state.staffList.find(s => s.phone.replace(/[^0-9]/g, '').slice(-10) === cleanedPhone);
  if (existingStaff) {
    showToast("⚠️ This mobile number is already registered! Please Sign In.");
    switchAuthTab("login");
    document.getElementById("adminPhoneInput").value = cleanedPhone;
    return;
  }

  if (password.length < 6) {
    showToast("❌ Password must be at least 6 characters long.");
    return;
  }

  if (password !== confirmPass) {
    showToast("❌ Passwords do not match.");
    return;
  }

  const newStaff = {
    phone: cleanedPhone,
    password,
    fullName: name,
    role,
    registeredAt: new Date().toISOString()
  };

  state.staffList.push(newStaff);
  localStorage.setItem("gm_staff_list", JSON.stringify(state.staffList));

  // Auto-login the newly registered staff
  state.isAdminLoggedIn = true;
  state.currentStaff = newStaff;
  sessionStorage.setItem("gm_active_staff", JSON.stringify(newStaff));

  closeAllModals();
  updateAdminAuthHeader();
  switchView("admin");
  showToast(`🎉 Registration Successful! Welcome aboard, ${name} (${role})`);
}

function handleAdminLogout() {
  state.isAdminLoggedIn = false;
  state.currentStaff = null;
  sessionStorage.removeItem("gm_active_staff");
  localStorage.removeItem("gm_active_staff");
  updateAdminAuthHeader();
  switchView("customer");
  showToast("Logged out of Pharmacist Desk successfully. 🔒");
}

function updateAdminAuthHeader() {
  const authBar = document.getElementById("adminAuthStatusBar");
  if (authBar) {
    if (state.isAdminLoggedIn && state.currentStaff) {
      authBar.innerHTML = `
        <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          <span class="admin-auth-badge">● ${state.currentStaff.fullName} (${state.currentStaff.role})</span>
          <button class="mode-pill" style="padding:0.2rem 0.6rem; font-size:0.725rem;" onclick="openChangePasswordModal()">🔑 Change Password</button>
          <button class="mode-pill" style="padding:0.2rem 0.6rem; font-size:0.725rem; background:rgba(239, 68, 68, 0.2); color:#fca5a5;" onclick="handleAdminLogout()">🚪 Logout</button>
        </div>
      `;
    } else {
      authBar.innerHTML = `
        <div style="display:flex; gap:0.4rem;">
          <button class="mode-pill" style="padding:0.25rem 0.65rem; font-size:0.75rem;" onclick="openAdminLoginModal('login')">
            🔒 Sign In
          </button>
          <button class="mode-pill" style="padding:0.25rem 0.65rem; font-size:0.75rem; background:rgba(56, 189, 248, 0.15); color:#38bdf8;" onclick="openAdminLoginModal('register')">
            ➕ Register Staff
          </button>
        </div>
      `;
    }
  }
}

function openChangePasswordModal() {
  if (!state.isAdminLoggedIn) {
    openAdminLoginModal();
    return;
  }
  closeAllModals();
  const modal = document.getElementById("changePasswordModal");
  if (modal) {
    document.getElementById("changePassForm").reset();
    modal.classList.add("active");
  }
}

function handleChangePasswordSubmit(event) {
  event.preventDefault();
  const currentPass = document.getElementById("currPassword").value.trim();
  const newPass = document.getElementById("newPassword").value.trim();
  const confirmPass = document.getElementById("confirmNewPassword").value.trim();

  if (currentPass !== state.currentStaff.password) {
    showToast("❌ Current password is incorrect.");
    return;
  }

  if (newPass.length < 6) {
    showToast("❌ New password must be at least 6 characters long.");
    return;
  }

  if (newPass !== confirmPass) {
    showToast("❌ New passwords do not match.");
    return;
  }

  state.currentStaff.password = newPass;
  const staffIdx = state.staffList.findIndex(s => s.phone === state.currentStaff.phone);
  if (staffIdx !== -1) {
    state.staffList[staffIdx].password = newPass;
    localStorage.setItem("gm_staff_list", JSON.stringify(state.staffList));
  }
  sessionStorage.setItem("gm_active_staff", JSON.stringify(state.currentStaff));
  
  closeAllModals();
  showToast("Password updated successfully! 🔑");
}

function togglePasswordVisibility(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  if (input.type === "password") {
    input.type = "text";
    btn.textContent = "🙈";
  } else {
    input.type = "password";
    btn.textContent = "👁️";
  }
}

function simulateWhatsAppPasswordReset() {
  const phone = document.getElementById("adminPhoneInput")?.value.trim() || state.staffList[0].phone;
  const otp = Math.floor(100000 + Math.random() * 900000);
  
  showToast(`Security OTP sent to +91 ${phone} on WhatsApp! 📱`);
  
  setTimeout(() => {
    const promptOtp = prompt(`[SIMULATED WHATSAPP OTP RECEIVED]\n\nPIN: ${otp}\n\nEnter the 6-digit OTP to reset your password for +91 ${phone}:`);
    if (promptOtp === String(otp)) {
      const newPwd = prompt("Enter your new password (min 6 characters):");
      if (newPwd && newPwd.length >= 6) {
        const staff = state.staffList.find(s => s.phone.replace(/[^0-9]/g, '').slice(-10) === phone.replace(/[^0-9]/g, '').slice(-10)) || state.staffList[0];
        staff.password = newPwd;
        localStorage.setItem("gm_staff_list", JSON.stringify(state.staffList));
        showToast("Password reset successfully! You can now log in. ✅");
        const passInput = document.getElementById("adminPassInput");
        if (passInput) passInput.value = newPwd;
      } else {
        alert("Password must be at least 6 characters.");
      }
    } else if (promptOtp !== null) {
      alert("Invalid OTP entered.");
    }
  }, 600);
}

/* ==========================================================================
   2. VIEW SWITCHING LOGIC (PROTECTED ADMIN ROUTE)
   ========================================================================== */
function switchView(mode) {
  if (mode === "admin" && !state.isAdminLoggedIn) {
    openAdminLoginModal("login");
    return;
  }

  state.currentView = mode;
  const customerView = document.getElementById("customerView");
  const adminView = document.getElementById("adminView");
  const modePills = document.querySelectorAll(".mode-pill[data-mode]");

  modePills.forEach(pill => {
    if (pill.dataset.mode === mode) pill.classList.add("active");
    else pill.classList.remove("active");
  });

  if (mode === "admin") {
    customerView.style.display = "none";
    adminView.style.display = "block";
    renderAdminDashboard();
    window.scrollTo({ top: 0, behavior: "smooth" });
  } else {
    customerView.style.display = "block";
    adminView.style.display = "none";
    renderProducts();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

/* ==========================================================================
   3. CATALOG DATA MANAGEMENT (PERSISTENCE & CRUD)
   ========================================================================== */
function loadCatalog() {
  const saved = localStorage.getItem("gm_catalog_v2");
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.error("Error reading saved catalog", e);
    }
  }
  return [...PRODUCTS_DATA];
}

function saveCatalog() {
  localStorage.setItem("gm_catalog_v2", JSON.stringify(state.products));
}

function resetToDefaultCatalog() {
  if (!state.isAdminLoggedIn) {
    openAdminLoginModal();
    return;
  }

  if (confirm("Reset catalog to Ghosh Medical original inventory? Any custom added items will be restored to defaults.")) {
    state.products = [...PRODUCTS_DATA];
    saveCatalog();
    renderProducts();
    renderAdminInventoryTable();
    showToast("Catalog reset to default items.");
  }
}

function handleProductFormSubmit(event) {
  event.preventDefault();
  if (!state.isAdminLoggedIn) {
    openAdminLoginModal();
    return;
  }
  
  const id = state.editingProductId || ("prod-" + Date.now());
  const name = document.getElementById("prodName").value.trim();
  const category = document.getElementById("prodCategory").value;
  const brand = document.getElementById("prodBrand").value.trim();
  const price = parseFloat(document.getElementById("prodPrice").value) || 0;
  const mrp = parseFloat(document.getElementById("prodMrp").value) || price;
  const inStock = document.getElementById("prodInStock").value === "true";
  const prescriptionRequired = document.getElementById("prodRxRequired").checked;
  const tag = document.getElementById("prodTag").value.trim();
  const specifications = document.getElementById("prodSpecs").value.trim();
  const description = document.getElementById("prodDesc").value.trim();
  let image = document.getElementById("prodImage").value.trim();

  if (!image) {
    if (category === "devices") image = "https://images.unsplash.com/photo-1631549916768-4119b2e5f926?auto=format&fit=crop&w=600&q=80";
    else if (category === "skincare") image = "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80";
    else image = "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=80";
  }

  const categoryLabels = {
    medicines: "Prescription Medicines",
    devices: "Medical Devices",
    otc: "OTC & First Aid",
    skincare: "L'Oréal & Skincare",
    wellness: "Personal & Wellness"
  };

  const discountPercent = mrp > price ? Math.round(((mrp - price) / mrp) * 100) + "% OFF" : "";

  const productData = {
    id,
    name,
    category,
    categoryLabel: categoryLabels[category] || "General Health",
    brand: brand || "Ghosh Medical Verified",
    price,
    mrp,
    discount: discountPercent,
    rating: 4.8,
    reviewsCount: 15,
    inStock,
    prescriptionRequired,
    tag: tag || (inStock ? "Available" : "Out of Stock"),
    description: description || name,
    specifications: specifications || "Verified Quality",
    image
  };

  if (state.editingProductId) {
    const idx = state.products.findIndex(p => p.id === state.editingProductId);
    if (idx !== -1) {
      state.products[idx] = { ...state.products[idx], ...productData };
      showToast(`Updated "${name}" successfully! ✅`);
    }
  } else {
    state.products.unshift(productData);
    showToast(`Added new product "${name}" to store! 📦`);
  }

  saveCatalog();
  renderProducts();
  renderAdminInventoryTable();
  renderAdminStats();
  closeAllModals();
}

function openAddProductModal() {
  if (!state.isAdminLoggedIn) {
    openAdminLoginModal();
    return;
  }
  state.editingProductId = null;
  document.getElementById("productModalTitle").textContent = "Add New Medicine / Product";
  document.getElementById("productForm").reset();
  document.getElementById("prodInStock").value = "true";
  document.getElementById("prodRxRequired").checked = false;
  
  closeAllModals();
  document.getElementById("productEditModal").classList.add("active");
}

function openEditProductModal(productId) {
  if (!state.isAdminLoggedIn) {
    openAdminLoginModal();
    return;
  }
  const prod = state.products.find(p => p.id === productId);
  if (!prod) return;

  state.editingProductId = productId;
  document.getElementById("productModalTitle").textContent = "Edit Product Details";
  
  document.getElementById("prodName").value = prod.name;
  document.getElementById("prodCategory").value = prod.category;
  document.getElementById("prodBrand").value = prod.brand;
  document.getElementById("prodPrice").value = prod.price;
  document.getElementById("prodMrp").value = prod.mrp;
  document.getElementById("prodInStock").value = prod.inStock ? "true" : "false";
  document.getElementById("prodRxRequired").checked = prod.prescriptionRequired;
  document.getElementById("prodTag").value = prod.tag || "";
  document.getElementById("prodSpecs").value = prod.specifications || "";
  document.getElementById("prodDesc").value = prod.description || "";
  document.getElementById("prodImage").value = prod.image || "";

  closeAllModals();
  document.getElementById("productEditModal").classList.add("active");
}

function toggleProductStock(productId) {
  if (!state.isAdminLoggedIn) {
    openAdminLoginModal();
    return;
  }
  const prod = state.products.find(p => p.id === productId);
  if (!prod) return;

  prod.inStock = !prod.inStock;
  saveCatalog();
  renderProducts();
  renderAdminInventoryTable();
  showToast(`Stock updated: ${prod.name.substring(0, 20)} is now ${prod.inStock ? 'In Stock' : 'Out of Stock'}`);
}

function deleteProduct(productId) {
  if (!state.isAdminLoggedIn) {
    openAdminLoginModal();
    return;
  }
  const prod = state.products.find(p => p.id === productId);
  if (!prod) return;

  if (confirm(`Are you sure you want to remove "${prod.name}" from Ghosh Medical catalog?`)) {
    state.products = state.products.filter(p => p.id !== productId);
    state.cart = state.cart.filter(item => item.id !== productId);
    saveCart();
    saveCatalog();
    renderProducts();
    updateCartUI();
    renderAdminInventoryTable();
    renderAdminStats();
    showToast("Product deleted from catalog.");
  }
}

/* ==========================================================================
   4. STORE STATUS & REAL-TIME HOURS
   ========================================================================== */
function initStoreStatus() {
  const updateStatus = () => {
    const now = new Date();
    const currentHourDec = now.getHours() + (now.getMinutes() / 60);
    const isOpen = currentHourDec >= STORE_CONFIG.openingHour && currentHourDec < STORE_CONFIG.closingHour;

    const statusBadge = document.getElementById("storeLiveStatus");
    const bannerStatus = document.getElementById("bannerLiveStatus");

    if (statusBadge) {
      if (isOpen) {
        statusBadge.className = "live-indicator open";
        statusBadge.innerHTML = `<span class="pulse-dot"></span> Open Now • Closes 11:00 PM`;
      } else {
        statusBadge.className = "live-indicator closed";
        statusBadge.innerHTML = `<span class="pulse-dot"></span> Closed • Opens 8:45 AM`;
      }
    }

    if (bannerStatus) {
      bannerStatus.textContent = isOpen ? "Open Now (Delivery active in Regent Place & Garia)" : "Next opening: 8:45 AM tomorrow";
    }
  };

  updateStatus();
  setInterval(updateStatus, 60000);
}

/* ==========================================================================
   5. PRODUCT CATALOG RENDERING & SEARCH
   ========================================================================== */
function renderProducts() {
  const grid = document.getElementById("productsGrid");
  const countEl = document.getElementById("resultsCount");
  if (!grid) return;

  let list = state.products.filter(item => {
    const matchCat = state.activeCategory === "all" || item.category === state.activeCategory;
    const q = state.searchQuery.toLowerCase().trim();
    const matchSearch = !q || 
      item.name.toLowerCase().includes(q) || 
      item.brand.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.specifications.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  if (state.sortBy === "price-low") {
    list.sort((a, b) => a.price - b.price);
  } else if (state.sortBy === "price-high") {
    list.sort((a, b) => b.price - a.price);
  } else if (state.sortBy === "rating") {
    list.sort((a, b) => b.rating - a.rating);
  }

  state.filteredProducts = list;
  if (countEl) {
    countEl.textContent = `Showing ${list.length} product${list.length === 1 ? '' : 's'}`;
  }

  if (list.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 4rem 1rem; background: #ffffff; border-radius: var(--radius-lg); border: 1px dashed var(--border-subtle);">
        <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">🔍</div>
        <h3 style="font-size: 1.2rem; font-weight: 700; margin-bottom: 0.5rem;">No exact match found in current filters</h3>
        <p style="color: var(--text-muted); font-size: 0.9rem; max-width: 420px; margin: 0 auto 1.5rem;">
          Don't worry! We stock thousands of unlisted medicines & wellness items at our Regent Place counter.
        </p>
        <button class="btn btn-whatsapp btn-pill" onclick="openPrescriptionModal('Query: ' + encodeURIComponent('${state.searchQuery}'))">
          Ask Pharmacist on WhatsApp 💬
        </button>
      </div>
    `;
    return;
  }

  grid.innerHTML = list.map(product => {
    const cartItem = state.cart.find(ci => ci.id === product.id);
    const qty = cartItem ? cartItem.qty : 0;

    return `
      <div class="product-card" data-id="${product.id}">
        <div class="card-image-wrap">
          <img src="${product.image}" alt="${product.name}" loading="lazy" />
          <div class="card-badges">
            ${!product.inStock ? `<span class="badge-tag out-stock">Out of Stock</span>` : ''}
            ${product.prescriptionRequired ? `<span class="badge-tag rx">Rx Required</span>` : ''}
            ${product.tag && product.inStock ? `<span class="badge-tag">${product.tag}</span>` : ''}
            ${product.discount && product.inStock ? `<span class="badge-tag discount">${product.discount}</span>` : ''}
          </div>
        </div>
        <div class="card-body">
          <span class="card-category">${product.categoryLabel}</span>
          <h4 class="card-title" title="${product.name}">${product.name}</h4>
          <div class="card-specs" title="${product.specifications}">${product.specifications}</div>
          
          <div class="card-rating-row">
            ★ ${product.rating} <span>(${product.reviewsCount} verified reviews)</span>
          </div>

          <div class="card-footer">
            <div class="price-group">
              <span class="price-current">₹${product.price}</span>
              ${product.mrp > product.price ? `<span class="price-mrp">MRP ₹${product.mrp}</span>` : ''}
            </div>

            <div class="card-action-slot">
              ${!product.inStock ? `
                <button class="btn btn-outline" style="font-size:0.75rem; padding:0.4rem 0.6rem;" onclick="openPrescriptionModal('Enquiry about out of stock item: ' + encodeURIComponent('${product.name}'))">
                  Notify Me
                </button>
              ` : qty > 0 ? `
                <div class="btn-qty-control">
                  <button onclick="updateItemQuantity('${product.id}', -1)" aria-label="Decrease quantity">−</button>
                  <span>${qty}</span>
                  <button onclick="updateItemQuantity('${product.id}', 1)" aria-label="Increase quantity">+</button>
                </div>
              ` : `
                <button class="btn-add-cart" onclick="addToCart('${product.id}')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>
                  Add
                </button>
              `}
            </div>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

/* ==========================================================================
   6. SHOPPING CART LOGIC
   ========================================================================== */
function addToCart(productId) {
  const product = state.products.find(p => p.id === productId);
  if (!product) return;

  if (!product.inStock) {
    showToast("This item is currently out of stock.");
    return;
  }

  const existing = state.cart.find(item => item.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({ ...product, qty: 1 });
  }

  saveCart();
  updateCartUI();
  renderProducts();
  showToast(`Added ${product.name.substring(0, 24)}... to bag`);
}

function updateItemQuantity(productId, delta) {
  const index = state.cart.findIndex(item => item.id === productId);
  if (index === -1) return;

  state.cart[index].qty += delta;
  if (state.cart[index].qty <= 0) {
    state.cart.splice(index, 1);
    showToast("Item removed from bag");
  }

  saveCart();
  updateCartUI();
  renderProducts();
}

function saveCart() {
  localStorage.setItem("gm_cart", JSON.stringify(state.cart));
}

function updateCartUI() {
  const totalCount = state.cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  
  const headerCartBadges = document.querySelectorAll(".cart-count");
  headerCartBadges.forEach(badge => {
    badge.textContent = totalCount;
    badge.style.display = totalCount > 0 ? "flex" : "none";
  });

  const drawerBody = document.getElementById("cartDrawerBody");
  const drawerFooter = document.getElementById("cartDrawerFooter");
  
  if (!drawerBody) return;

  if (state.cart.length === 0) {
    drawerBody.innerHTML = `
      <div class="cart-empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>
        <h4 style="font-weight: 700; margin-bottom: 0.35rem;">Your bag is empty</h4>
        <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1.5rem;">Explore medicines, glucometers or skincare items.</p>
        <button class="btn btn-primary btn-pill" onclick="closeCartDrawer(); scrollToCatalog();">Browse Catalog</button>
      </div>
    `;
    if (drawerFooter) drawerFooter.style.display = "none";
    return;
  }

  if (drawerFooter) drawerFooter.style.display = "block";

  const isFreeDelivery = subtotal >= STORE_CONFIG.freeDeliveryThreshold;
  const deliveryCost = isFreeDelivery ? 0 : STORE_CONFIG.standardDeliveryFee;
  const progressPercent = Math.min(100, (subtotal / STORE_CONFIG.freeDeliveryThreshold) * 100);

  drawerBody.innerHTML = `
    <div class="cart-delivery-progress">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span>${isFreeDelivery ? '🎉 <strong>Free Express Delivery Unlocked!</strong>' : `Add <strong>₹${STORE_CONFIG.freeDeliveryThreshold - subtotal}</strong> more for Free Delivery`}</span>
        <span style="font-size: 0.75rem; font-weight:700;">₹${subtotal} / ₹${STORE_CONFIG.freeDeliveryThreshold}</span>
      </div>
      <div class="progress-bar-track">
        <div class="progress-bar-fill" style="width: ${progressPercent}%"></div>
      </div>
    </div>

    <div class="cart-items-list">
      ${state.cart.map(item => `
        <div class="cart-item">
          <img src="${item.image}" alt="${item.name}" class="cart-item-img" />
          <div class="cart-item-info">
            <h5 class="cart-item-title">${item.name}</h5>
            <div class="cart-item-price">₹${item.price * item.qty} <span style="font-size:0.75rem; font-weight:400; color:var(--text-light);">(₹${item.price} each)</span></div>
          </div>
          <div class="btn-qty-control">
            <button onclick="updateItemQuantity('${item.id}', -1)">−</button>
            <span>${item.qty}</span>
            <button onclick="updateItemQuantity('${item.id}', 1)">+</button>
          </div>
        </div>
      `).join("")}
    </div>
  `;

  if (drawerFooter) {
    drawerFooter.innerHTML = `
      <div class="cart-bill-row">
        <span>Item Total</span>
        <span>₹${subtotal}</span>
      </div>
      <div class="cart-bill-row">
        <span>Delivery Fee (Azadgarh/Garia)</span>
        <span>${isFreeDelivery ? '<span style="color:var(--brand-primary); font-weight:700;">FREE</span>' : '₹' + deliveryCost}</span>
      </div>
      <div class="cart-bill-row total">
        <span>Total Payable</span>
        <span>₹${subtotal + deliveryCost}</span>
      </div>
      
      <button class="btn btn-primary" style="width:100%; margin-top:1rem; padding:0.85rem;" onclick="openCheckoutModal()">
        Proceed to Checkout (₹${subtotal + deliveryCost})
      </button>

      <button class="btn btn-whatsapp" style="width:100%; margin-top:0.6rem; padding:0.75rem;" onclick="sendCartViaWhatsApp()">
        Order Directly on WhatsApp 💬
      </button>
    `;
  }
}

/* ==========================================================================
   7. WHATSAPP ENGINE & DIRECT DISPATCH (TO +91 85974 20471)
   ========================================================================== */
function sendCartViaWhatsApp() {
  if (state.cart.length === 0) return;

  const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const isFreeDelivery = subtotal >= STORE_CONFIG.freeDeliveryThreshold;
  const deliveryCost = isFreeDelivery ? 0 : STORE_CONFIG.standardDeliveryFee;
  const grandTotal = subtotal + deliveryCost;

  let msg = `🏥 *NEW ORDER - GHOSH MEDICAL*\n`;
  msg += `📍 *Regent Place, Kolkata 700040*\n`;
  msg += `------------------------------------\n`;
  msg += `📦 *ITEMS ORDERED:*\n`;
  state.cart.forEach((item, i) => {
    msg += `${i+1}. ${item.name}\n   Qty: ${item.qty} × ₹${item.price} = ₹${item.price * item.qty}\n`;
  });
  msg += `------------------------------------\n`;
  msg += `💵 Item Subtotal: ₹${subtotal}\n`;
  msg += `🚚 Delivery: ${isFreeDelivery ? 'FREE' : '₹' + deliveryCost}\n`;
  msg += `💰 *Grand Total: ₹${grandTotal}*\n`;
  msg += `------------------------------------\n`;
  msg += `Please confirm availability & dispatch time.`;

  const waUrl = `https://wa.me/${STORE_CONFIG.phoneRaw}?text=${encodeURIComponent(msg)}`;
  window.open(waUrl, "_blank");
}

function handlePrescriptionSubmit(event) {
  event.preventDefault();
  const name = document.getElementById("rxPatientName").value.trim();
  const phone = document.getElementById("rxPatientPhone").value.trim();
  const address = document.getElementById("rxAddress").value.trim();
  const landmark = document.getElementById("rxLandmark").value;
  const orderType = document.querySelector('input[name="rxOrderType"]:checked')?.value || "Home Delivery";
  const notes = document.getElementById("rxNotes").value.trim();

  const newOrder = {
    id: "GM-2026-" + Math.floor(1000 + Math.random() * 9000),
    createdAt: new Date().toISOString(),
    customerName: name,
    phone,
    address,
    landmark,
    orderType,
    paymentMethod: "Payment upon Verification (WhatsApp / COD)",
    status: "Pending Verification",
    items: [
      { id: "rx-photo", name: "Prescription Slip (Photo Attached)", price: 0, qty: 1 }
    ],
    subtotal: 0,
    deliveryFee: 0,
    grandTotal: 0,
    notes: notes || "Prescription uploaded by patient via Web App."
  };

  state.orders.unshift(newOrder);
  localStorage.setItem("gm_orders_v2", JSON.stringify(state.orders));
  renderAdminDashboard();

  let msg = `🏥 *PRESCRIPTION ORDER - GHOSH MEDICAL*\n`;
  msg += `------------------------------------\n`;
  msg += `🆔 *Order Reference:* ${newOrder.id}\n`;
  msg += `👤 *Patient Name:* ${name}\n`;
  msg += `📞 *Phone:* ${phone}\n`;
  msg += `📍 *Address:* ${address} (${landmark})\n`;
  msg += `🚚 *Preference:* ${orderType}\n`;
  if (notes) {
    msg += `📝 *Notes/Requirements:* ${notes}\n`;
  }
  msg += `------------------------------------\n`;
  msg += `📸 *Prescription:* (Attached on WhatsApp chat)\n`;
  msg += `Please verify dosage, share final bill, and dispatch.`;

  closeAllModals();

  showConfirmationDialog({
    title: `Order ${newOrder.id} Registered!`,
    desc: `Redirecting you to Ghosh Medical's verified WhatsApp desk (+91 85974 20471). Please send the prescription photo directly in the chat.`,
    actionText: "Open WhatsApp Now",
    actionCallback: () => {
      const waUrl = `https://wa.me/${STORE_CONFIG.phoneRaw}?text=${encodeURIComponent(msg)}`;
      window.open(waUrl, "_blank");
    },
    trackingOrderId: newOrder.id
  });
}

function handleCheckoutSubmit(event) {
  event.preventDefault();
  const name = document.getElementById("checkoutName").value.trim();
  const phone = document.getElementById("checkoutPhone").value.trim();
  const address = document.getElementById("checkoutAddress").value.trim();
  const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value || "Cash on Delivery";
  
  const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const isFreeDelivery = subtotal >= STORE_CONFIG.freeDeliveryThreshold;
  const deliveryCost = isFreeDelivery ? 0 : STORE_CONFIG.standardDeliveryFee;
  const grandTotal = subtotal + deliveryCost;

  const newOrder = {
    id: "GM-2026-" + Math.floor(1000 + Math.random() * 9000),
    createdAt: new Date().toISOString(),
    customerName: name,
    phone,
    address,
    landmark: "Regent Place / Azadgarh Area",
    orderType: "Express Home Delivery",
    paymentMethod,
    status: "Order Confirmed",
    items: [...state.cart],
    subtotal,
    deliveryFee: deliveryCost,
    grandTotal,
    notes: "Ordered via Ghosh Medical Web Store"
  };

  state.orders.unshift(newOrder);
  localStorage.setItem("gm_orders_v2", JSON.stringify(state.orders));

  let msg = `🏥 *CONFIRMED STORE ORDER - GHOSH MEDICAL*\n`;
  msg += `------------------------------------\n`;
  msg += `🆔 *Order No:* ${newOrder.id}\n`;
  msg += `👤 *Customer:* ${name}\n`;
  msg += `📞 *Contact:* ${phone}\n`;
  msg += `📍 *Delivery Address:* ${address}\n`;
  msg += `💳 *Payment Mode:* ${paymentMethod}\n`;
  msg += `------------------------------------\n`;
  msg += `📦 *Cart Details:*\n`;
  state.cart.forEach((item, i) => {
    msg += `• ${item.name} (Qty: ${item.qty}) - ₹${item.price * item.qty}\n`;
  });
  msg += `------------------------------------\n`;
  msg += `💰 *Total Amount: ₹${grandTotal}*\n`;
  msg += `GSTIN: ${STORE_CONFIG.gstin}\n`;

  // Reset cart
  state.cart = [];
  saveCart();
  updateCartUI();
  renderProducts();
  renderAdminDashboard();
  closeAllModals();

  showConfirmationDialog({
    title: `Order Placed Successfully! (${newOrder.id}) 🎉`,
    desc: `Thank you ${name}! Your order is being packed at Ghosh Medical counter (Regent Place). Estimated delivery: 25-40 minutes.`,
    actionText: "Send Order Copy to WhatsApp",
    actionCallback: () => {
      const waUrl = `https://wa.me/${STORE_CONFIG.phoneRaw}?text=${encodeURIComponent(msg)}`;
      window.open(waUrl, "_blank");
    },
    trackingOrderId: newOrder.id,
    showInvoiceBtn: true
  });
}

/* ==========================================================================
   8. PHARMACIST / ADMIN PORTAL CONTROLLER
   ========================================================================== */
function switchAdminTab(tab) {
  state.adminTab = tab;
  document.querySelectorAll(".admin-tab-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.tab === tab);
  });

  document.getElementById("adminOrdersSection").style.display = tab === "orders" ? "block" : "none";
  document.getElementById("adminInventorySection").style.display = tab === "inventory" ? "block" : "none";
  document.getElementById("adminAnalyticsSection").style.display = tab === "analytics" ? "block" : "none";

  if (tab === "orders") renderAdminOrdersTable();
  if (tab === "inventory") renderAdminInventoryTable();
  if (tab === "analytics") renderAdminStats();
}

function renderAdminDashboard() {
  renderAdminStats();
  renderAdminOrdersTable();
  renderAdminInventoryTable();
}

function renderAdminStats() {
  const totalRev = state.orders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
  const totalOrders = state.orders.length;
  const totalProducts = state.products.length;
  const inStockProducts = state.products.filter(p => p.inStock).length;

  const revEl = document.getElementById("adminTotalRevenue");
  const ordersEl = document.getElementById("adminTotalOrders");
  const productsEl = document.getElementById("adminTotalProducts");
  const stockEl = document.getElementById("adminInStockCount");

  if (revEl) revEl.textContent = "₹" + totalRev.toLocaleString("en-IN");
  if (ordersEl) ordersEl.textContent = totalOrders;
  if (productsEl) productsEl.textContent = totalProducts;
  if (stockEl) stockEl.textContent = `${inStockProducts} / ${totalProducts} Active`;

  // Render staff roster in analytics tab
  const rosterContainer = document.getElementById("adminStaffRosterList");
  if (rosterContainer) {
    rosterContainer.innerHTML = state.staffList.map(s => `
      <div style="display:flex; justify-content:space-between; align-items:center; padding:0.5rem 0; border-bottom:1px solid var(--border-subtle); font-size:0.85rem;">
        <div>
          <strong>${s.fullName}</strong>
          <span style="font-size:0.75rem; color:var(--text-muted); display:block;">${s.role} • 📱 +91 ${s.phone}</span>
        </div>
        <span class="admin-auth-badge" style="font-size:0.7rem;">Verified Staff</span>
      </div>
    `).join("");
  }
}

function renderAdminOrdersTable() {
  const tbody = document.getElementById("adminOrdersTableBody");
  if (!tbody) return;

  if (state.orders.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:2rem; color:var(--text-muted);">No orders recorded yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = state.orders.map(order => {
    let statusClass = "pending";
    if (order.status.includes("Dispatched") || order.status.includes("Out")) statusClass = "dispatched";
    if (order.status.includes("Delivered") || order.status.includes("Packed")) statusClass = "delivered";

    const itemsSummary = order.items.map(it => `${it.name} (x${it.qty})`).join(", ");

    return `
      <tr>
        <td><strong>${order.id}</strong></td>
        <td>
          <div style="font-weight:700;">${order.customerName}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">${order.phone}</div>
        </td>
        <td style="max-width:240px;">
          <div style="font-size:0.8rem; line-height:1.3;">${itemsSummary}</div>
          ${order.notes ? `<div style="font-size:0.725rem; color:#b45309; font-style:italic; margin-top:2px;">Note: ${order.notes}</div>` : ''}
        </td>
        <td><strong>₹${order.grandTotal}</strong></td>
        <td><span class="status-pill ${statusClass}">${order.status}</span></td>
        <td>
          <select style="font-size:0.75rem; padding:0.25rem; border-radius:var(--radius-sm); border:1px solid var(--border-subtle);" onchange="updateOrderStatus('${order.id}', this.value)">
            <option value="Pending Verification" ${order.status === "Pending Verification" ? "selected" : ""}>Pending</option>
            <option value="Packed" ${order.status === "Packed" ? "selected" : ""}>Packed</option>
            <option value="Out for Delivery" ${order.status === "Out for Delivery" ? "selected" : ""}>Out for Delivery</option>
            <option value="Delivered" ${order.status === "Delivered" ? "selected" : ""}>Delivered</option>
          </select>
        </td>
        <td>
          <div style="display:flex; gap:0.35rem;">
            <button class="btn btn-outline" style="font-size:0.75rem; padding:0.3rem 0.5rem;" onclick="viewOrderInvoice('${order.id}')" title="Print GST Invoice">🧾</button>
            <button class="btn btn-outline" style="font-size:0.75rem; padding:0.3rem 0.5rem;" onclick="openOrderTracking('${order.id}')" title="Track Live">🚚</button>
            <a href="https://wa.me/91${order.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent('Hello ' + order.customerName + ', this is Ghosh Medical (+91 85974 20471) regarding your order ' + order.id)}" target="_blank" class="btn btn-whatsapp" style="font-size:0.75rem; padding:0.3rem 0.5rem;" title="WhatsApp Customer">💬</a>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

function updateOrderStatus(orderId, newStatus) {
  if (!state.isAdminLoggedIn) {
    openAdminLoginModal();
    return;
  }
  const order = state.orders.find(o => o.id === orderId);
  if (order) {
    order.status = newStatus;
    localStorage.setItem("gm_orders_v2", JSON.stringify(state.orders));
    renderAdminOrdersTable();
    showToast(`Order ${orderId} marked as "${newStatus}"`);
  }
}

function renderAdminInventoryTable() {
  const tbody = document.getElementById("adminInventoryTableBody");
  if (!tbody) return;

  tbody.innerHTML = state.products.map(prod => {
    return `
      <tr>
        <td><img src="${prod.image}" alt="${prod.name}" class="admin-thumb" /></td>
        <td>
          <div style="font-weight:700; max-width:280px;">${prod.name}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">${prod.brand} • ${prod.specifications}</div>
        </td>
        <td><span style="font-size:0.75rem; background:var(--bg-surface-secondary); padding:0.2rem 0.5rem; border-radius:var(--radius-sm); font-weight:600;">${prod.categoryLabel}</span></td>
        <td>
          <strong>₹${prod.price}</strong>
          ${prod.mrp > prod.price ? `<span style="font-size:0.75rem; color:var(--text-light); text-decoration:line-through; margin-left:4px;">₹${prod.mrp}</span>` : ''}
        </td>
        <td>
          <button class="status-pill ${prod.inStock ? 'instock' : 'outstock'}" style="cursor:pointer; border:none;" onclick="toggleProductStock('${prod.id}')" title="Click to toggle stock status">
            ${prod.inStock ? '● In Stock' : '○ Out of Stock'}
          </button>
        </td>
        <td>${prod.prescriptionRequired ? '<span style="color:#dc2626; font-weight:700;">Rx Yes</span>' : '<span style="color:#059669;">OTC</span>'}</td>
        <td>
          <div style="display:flex; gap:0.4rem;">
            <button class="btn btn-outline" style="font-size:0.75rem; padding:0.35rem 0.65rem;" onclick="openEditProductModal('${prod.id}')">✏️ Edit</button>
            <button class="btn btn-danger" style="font-size:0.75rem; padding:0.35rem 0.65rem;" onclick="deleteProduct('${prod.id}')">🗑️</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

/* ==========================================================================
   9. PRINTABLE GST TAX INVOICE GENERATOR
   ========================================================================== */
function viewOrderInvoice(orderId) {
  const order = state.orders.find(o => o.id === orderId);
  if (!order) return;

  state.activeInvoiceOrder = order;
  const modal = document.getElementById("invoiceModal");
  const container = document.getElementById("invoiceModalContent");

  const invoiceNo = "INV/" + order.id.replace("GM-", "");
  const invoiceDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
  });

  const taxableVal = Math.round(order.subtotal / 1.12);
  const totalGst = order.subtotal - taxableVal;
  const cgst = (totalGst / 2).toFixed(2);
  const sgst = (totalGst / 2).toFixed(2);

  container.innerHTML = `
    <div class="invoice-container printable-invoice-area">
      <div class="invoice-header">
        <div>
          <h2 style="font-family:var(--font-heading); color:#059669; font-size:1.6rem; font-weight:800;">GHOSH MEDICAL</h2>
          <p style="font-size:0.8rem; color:#475569; margin-top:2px;">
            140, 1/110, Netaji Subhash Chandra Bose Road, Regent Place, Kolkata 700040<br />
            (Near Azadgarh Post Office, Garia Link) • Phone: +91 85974 20471
          </p>
          <div style="margin-top:0.4rem; font-size:0.825rem;">
            <strong>GSTIN: 19BGDPM5497H1ZV</strong> | PAN: BGDPM5497H
          </div>
        </div>
        <div style="text-align:right;">
          <h3 style="font-size:1.1rem; font-weight:800; color:#0f172a;">TAX INVOICE</h3>
          <p style="font-size:0.8rem; color:#475569;"><strong>Invoice No:</strong> ${invoiceNo}</p>
          <p style="font-size:0.8rem; color:#475569;"><strong>Date:</strong> ${invoiceDate}</p>
        </div>
      </div>

      <div class="invoice-meta-grid">
        <div style="background:#f8fafc; padding:0.85rem; border-radius:var(--radius-md); border:1px solid #e2e8f0;">
          <strong style="color:#0f172a; display:block; margin-bottom:0.25rem;">Billed To (Patient / Customer):</strong>
          <div style="font-size:0.85rem;"><strong>${order.customerName}</strong></div>
          <div style="font-size:0.8rem; color:#475569;">Phone: ${order.phone}</div>
          <div style="font-size:0.8rem; color:#475569;">Address: ${order.address}</div>
        </div>

        <div style="background:#f8fafc; padding:0.85rem; border-radius:var(--radius-md); border:1px solid #e2e8f0;">
          <strong style="color:#0f172a; display:block; margin-bottom:0.25rem;">Dispatch Details:</strong>
          <div style="font-size:0.8rem;">Delivery Mode: <strong>${order.orderType}</strong></div>
          <div style="font-size:0.8rem;">Payment: <strong>${order.paymentMethod}</strong></div>
          <div style="font-size:0.8rem;">Status: <span style="font-weight:700; color:#059669;">${order.status}</span></div>
        </div>
      </div>

      <table class="invoice-table">
        <thead>
          <tr>
            <th style="width:40px;">#</th>
            <th>Item Description</th>
            <th style="width:70px;">HSN</th>
            <th style="width:50px;">Qty</th>
            <th style="width:80px;">Rate</th>
            <th style="width:90px; text-align:right;">Amount (₹)</th>
          </tr>
        </thead>
        <tbody>
          ${order.items.map((it, i) => `
            <tr>
              <td>${i+1}</td>
              <td><strong>${it.name}</strong></td>
              <td>3004</td>
              <td>${it.qty}</td>
              <td>₹${it.price}</td>
              <td style="text-align:right;">₹${it.price * it.qty}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>

      <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-top:1rem;">
        <div style="font-size:0.775rem; color:#64748b; max-width:360px;">
          <strong>Terms & Conditions:</strong><br />
          1. Goods once sold can be returned within 48 hours with intact original seal.<br />
          2. Prescription drugs are dispensed by registered pharmacist under D&C Act.<br />
          3. Computer generated invoice — authorized signature not required.
        </div>

        <div style="width:240px; font-size:0.85rem;">
          <div style="display:flex; justify-content:space-between; margin-bottom:0.25rem;">
            <span>Taxable Value:</span>
            <span>₹${taxableVal}</span>
          </div>
          <div style="display:flex; justify-content:space-between; margin-bottom:0.25rem;">
            <span>CGST (6%):</span>
            <span>₹${cgst}</span>
          </div>
          <div style="display:flex; justify-content:space-between; margin-bottom:0.25rem;">
            <span>SGST (6%):</span>
            <span>₹${sgst}</span>
          </div>
          <div style="display:flex; justify-content:space-between; margin-bottom:0.25rem;">
            <span>Delivery Charges:</span>
            <span>${order.deliveryFee === 0 ? 'FREE' : '₹' + order.deliveryFee}</span>
          </div>
          <div style="display:flex; justify-content:space-between; font-weight:800; font-size:1.1rem; border-top:2px solid #0f172a; padding-top:0.4rem; margin-top:0.4rem; color:#0f172a;">
            <span>Total:</span>
            <span>₹${order.grandTotal}</span>
          </div>
        </div>
      </div>
    </div>
  `;

  closeAllModals();
  modal.classList.add("active");
}

/* ==========================================================================
   10. LIVE 30-MIN ORDER TRACKING MODAL
   ========================================================================== */
function openOrderTracking(orderId) {
  const order = state.orders.find(o => o.id === orderId) || state.orders[0];
  if (!order) return;

  state.activeTrackingOrder = order;
  const modal = document.getElementById("trackingModal");
  const container = document.getElementById("trackingModalContent");

  const steps = [
    { title: "Order Placed", desc: "Received at Regent Place Desk" },
    { title: "Pharmacist Verified", desc: "Prescription checked & packed" },
    { title: "Out for Delivery", desc: "Dispatched via Express Rider" },
    { title: "Delivered", desc: "Delivered to customer" }
  ];

  let currentStepIdx = 1;
  if (order.status.includes("Packed")) currentStepIdx = 2;
  if (order.status.includes("Out for Delivery") || order.status.includes("Dispatched")) currentStepIdx = 3;
  if (order.status.includes("Delivered")) currentStepIdx = 4;

  container.innerHTML = `
    <div style="text-align:center; margin-bottom:1.5rem;">
      <span style="font-size:0.75rem; background:var(--brand-primary-light); color:#065f46; padding:0.25rem 0.75rem; border-radius:var(--radius-full); font-weight:700;">
        LIVE TRACKING • ${order.id}
      </span>
      <h3 style="font-family:var(--font-heading); font-size:1.35rem; font-weight:800; margin-top:0.5rem;">
        Estimated Arrival: 20–35 Mins
      </h3>
      <p style="font-size:0.85rem; color:var(--text-muted);">
        Destination: ${order.address} (${order.landmark || 'Regent Place / Azadgarh'})
      </p>
    </div>

    <div class="tracking-stepper">
      ${steps.map((st, i) => {
        const stepNum = i + 1;
        const isDone = stepNum < currentStepIdx;
        const isActive = stepNum === currentStepIdx;
        return `
          <div class="tracking-step ${isDone ? 'done' : ''} ${isActive ? 'active' : ''}">
            <div class="step-node">${isDone ? '✓' : stepNum}</div>
            <div class="step-name">${st.title}</div>
          </div>
        `;
      }).join("")}
    </div>

    <div style="background:var(--bg-surface-secondary); padding:1rem; border-radius:var(--radius-lg); margin-top:1.5rem; font-size:0.85rem;">
      <div style="display:flex; justify-content:space-between; margin-bottom:0.35rem;">
        <span style="color:var(--text-muted);">Courier / Dispatch Desk:</span>
        <strong>Ghosh Medical Express Rider</strong>
      </div>
      <div style="display:flex; justify-content:space-between; margin-bottom:0.35rem;">
        <span style="color:var(--text-muted);">Store Hotline:</span>
        <a href="tel:+918597420471" style="font-weight:700; color:var(--brand-primary);">+91 85974 20471</a>
      </div>
      <div style="display:flex; justify-content:space-between;">
        <span style="color:var(--text-muted);">Total Payable:</span>
        <strong>₹${order.grandTotal} (${order.paymentMethod})</strong>
      </div>
    </div>
  `;

  closeAllModals();
  modal.classList.add("active");
}

/* ==========================================================================
   11. MODAL MANAGEMENT & OCR SIMULATION
   ========================================================================== */
function openPrescriptionModal(prefillNote = "") {
  closeAllModals();
  const modal = document.getElementById("prescriptionModal");
  if (modal) {
    modal.classList.add("active");
    if (prefillNote) {
      const notesField = document.getElementById("rxNotes");
      if (notesField) notesField.value = decodeURIComponent(prefillNote);
    }
  }
}

function openCheckoutModal() {
  if (state.cart.length === 0) return;
  closeCartDrawer();
  const modal = document.getElementById("checkoutModal");
  if (modal) {
    const summaryContainer = document.getElementById("checkoutSummary");
    const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const isFree = subtotal >= STORE_CONFIG.freeDeliveryThreshold;
    const fee = isFree ? 0 : STORE_CONFIG.standardDeliveryFee;
    
    if (summaryContainer) {
      summaryContainer.innerHTML = `
        <div style="background: var(--bg-surface-secondary); padding: 0.85rem; border-radius: var(--radius-md); font-size: 0.85rem; margin-bottom: 1rem;">
          <div style="display:flex; justify-content:space-between; margin-bottom:0.25rem;">
            <span>${state.cart.length} item(s) in bag</span>
            <strong>₹${subtotal}</strong>
          </div>
          <div style="display:flex; justify-content:space-between; margin-bottom:0.25rem;">
            <span>Express Delivery (Regent Place)</span>
            <strong>${isFree ? '<span style="color:var(--brand-primary);">FREE</span>' : '₹' + fee}</strong>
          </div>
          <div style="display:flex; justify-content:space-between; font-weight:800; font-size:1rem; border-top:1px solid var(--border-subtle); padding-top:0.4rem; margin-top:0.4rem;">
            <span>Total Payable</span>
            <span>₹${subtotal + fee}</span>
          </div>
        </div>
      `;
    }
    modal.classList.add("active");
  }
}

function openRefillModal() {
  closeAllModals();
  const modal = document.getElementById("refillModal");
  if (modal) modal.classList.add("active");
}

function openReviewsModal() {
  closeAllModals();
  const modal = document.getElementById("reviewsModal");
  if (modal) modal.classList.add("active");
}

function showConfirmationDialog({ title, desc, actionText, actionCallback, trackingOrderId, showInvoiceBtn }) {
  const modal = document.getElementById("confirmationModal");
  if (!modal) return;

  document.getElementById("confirmModalTitle").textContent = title;
  document.getElementById("confirmModalDesc").textContent = desc;
  
  const actionBtn = document.getElementById("confirmModalActionBtn");
  actionBtn.textContent = actionText;
  actionBtn.onclick = () => {
    if (actionCallback) actionCallback();
    closeAllModals();
  };

  const trackBtn = document.getElementById("confirmModalTrackBtn");
  if (trackBtn) {
    if (trackingOrderId) {
      trackBtn.style.display = "inline-flex";
      trackBtn.onclick = () => openOrderTracking(trackingOrderId);
    } else {
      trackBtn.style.display = "none";
    }
  }

  const invoiceBtn = document.getElementById("confirmModalInvoiceBtn");
  if (invoiceBtn) {
    if (showInvoiceBtn && trackingOrderId) {
      invoiceBtn.style.display = "inline-flex";
      invoiceBtn.onclick = () => viewOrderInvoice(trackingOrderId);
    } else {
      invoiceBtn.style.display = "none";
    }
  }

  modal.classList.add("active");
}

function closeAllModals() {
  document.querySelectorAll(".modal-overlay").forEach(el => el.classList.remove("active"));
}

function toggleCartDrawer() {
  const overlay = document.getElementById("cartDrawerOverlay");
  if (overlay) overlay.classList.toggle("active");
}

function closeCartDrawer() {
  const overlay = document.getElementById("cartDrawerOverlay");
  if (overlay) overlay.classList.remove("active");
}

/* ==========================================================================
   12. REFILL REMINDER STORAGE
   ========================================================================== */
function handleRefillSubmit(event) {
  event.preventDefault();
  const medName = document.getElementById("refillMedName").value.trim();
  const patient = document.getElementById("refillPatient").value.trim();
  const phone = document.getElementById("refillPhone").value.trim();
  const intervalDays = document.getElementById("refillDays").value;

  const refills = JSON.parse(localStorage.getItem("gm_refills") || "[]");
  const newRefill = {
    id: Date.now(),
    medName,
    patient,
    phone,
    intervalDays,
    createdAt: new Date().toISOString()
  };
  refills.push(newRefill);
  localStorage.setItem("gm_refills", JSON.stringify(refills));

  closeAllModals();
  showToast(`Auto-Refill alert activated for ${medName}! 🔔`);
  checkSavedRefills();
}

function checkSavedRefills() {
  const refills = JSON.parse(localStorage.getItem("gm_refills") || "[]");
  const banner = document.getElementById("activeRefillsBanner");
  if (banner) {
    if (refills.length > 0) {
      banner.style.display = "block";
      banner.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; background:#faf5ff; border:1px solid #e9d5ff; padding:0.6rem 1rem; border-radius:var(--radius-md); font-size:0.825rem; color:#6b21a8;">
          <span>🔔 <strong>${refills.length} Active Medication Refill Reminder(s)</strong> set for ${refills[0].medName}</span>
          <button style="background:transparent; border:none; color:#6b21a8; font-weight:700; cursor:pointer; text-decoration:underline;" onclick="openRefillModal()">Manage</button>
        </div>
      `;
    } else {
      banner.style.display = "none";
    }
  }
}

/* ==========================================================================
   13. DRAG & DROP & OCR PRESCRIPTION SIMULATION
   ========================================================================== */
function setupDragAndDrop() {
  const dropzone = document.getElementById("rxDropzone");
  const fileInput = document.getElementById("rxFileInput");
  const preview = document.getElementById("rxPreview");
  const previewImg = document.getElementById("rxPreviewImg");

  if (!dropzone || !fileInput) return;

  dropzone.addEventListener("click", () => fileInput.click());

  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.style.borderColor = "var(--brand-primary)";
    dropzone.style.backgroundColor = "var(--brand-primary-light)";
  });

  dropzone.addEventListener("dragleave", () => {
    dropzone.style.borderColor = "#93c5fd";
    dropzone.style.backgroundColor = "#eff6ff";
  });

  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.style.borderColor = "#93c5fd";
    dropzone.style.backgroundColor = "#eff6ff";
    if (e.dataTransfer.files.length > 0) {
      fileInput.files = e.dataTransfer.files;
      handleFileChange(e.dataTransfer.files[0]);
    }
  });

  fileInput.addEventListener("change", (e) => {
    if (e.target.files.length > 0) {
      handleFileChange(e.target.files[0]);
    }
  });

  function handleFileChange(file) {
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (previewImg) previewImg.src = e.target.result;
        if (preview) preview.style.display = "block";
        showToast("Prescription loaded! Running Ghosh Medical OCR Scanner... 🔍");

        setTimeout(() => {
          const notesField = document.getElementById("rxNotes");
          if (notesField && !notesField.value) {
            notesField.value = "Prescription OCR Scan: Doctor recommended 1-month supply. Please verify generic equivalents.";
          }
          showToast("OCR Scan complete: Medical Slip verified! ✅");
        }, 1000);
      };
      reader.readAsDataURL(file);
    }
  }
}

/* ==========================================================================
   14. EVENT LISTENERS & GENERAL UTILITIES
   ========================================================================== */
function setupEventListeners() {
  const searchInputs = document.querySelectorAll(".live-search-input");
  searchInputs.forEach(input => {
    input.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderProducts();
    });
  });

  const categoryButtons = document.querySelectorAll(".cat-pill");
  categoryButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      categoryButtons.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.activeCategory = btn.dataset.category || "all";
      renderProducts();
    });
  });

  const sortSelect = document.getElementById("sortProductsSelect");
  if (sortSelect) {
    sortSelect.addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      renderProducts();
    });
  }

  document.querySelectorAll(".modal-overlay").forEach(overlay => {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) {
        closeAllModals();
      }
    });
  });
}

function scrollToCatalog() {
  const el = document.getElementById("catalogSection");
  if (el) el.scrollIntoView({ behavior: "smooth" });
}

function showToast(msg) {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = `<span>💊</span><span>${msg}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 2800);
}
