# 🏪 Ghosh Medical — Progressive Web App & Pharmacist Management System

A production-ready, mobile-first **Progressive Web App (PWA)** built for **Ghosh Medical**, a trusted neighborhood pharmacy and medical equipment hub located at **140, 1/110, Netaji Subhash Chandra Bose Rd, Regent Place (Near Azadgarh Post Office), Kolkata 700040**.

---

## 🌟 Key Application Features

### 🛒 1. Customer Storefront
* **Dynamic Operating Hours Engine**: Real-time status indicator tracking store hours (8:45 AM – 11:00 PM IST) with live open/closed countdown.
* **1-Click WhatsApp Prescription Dispatch**: Drag & drop / camera OCR scanner tool for doctor's prescription slips, formatted and sent directly to **`+91 85974 20471`**.
* **Curated Inventory & Instant Search**:
  * **Prescription & Chronic Care (Rx)**: Metformin, Telmisartan, Thyronorm, Pan-D, Azithromycin.
  * **Medical Devices & Diagnostics**: Accu-Chek Active Glucometer & Strips, Omron BP Monitors, Dr. Morepen Mesh Nebulisers, Pulse Oximeters.
  * **L'Oréal Paris & Skincare Counter**: Hyaluronic Acid Serum, Total Repair 5, Cetaphil Cleanser, La Shield SPF 50+.
  * **OTC, First Aid & Wellness**: Dolo 650, Volini Spray, Electral ORS, Ensure Diabetes Care, Adult Diapers.
* **Interactive Shopping Bag & Local Delivery Calculation**: Free delivery progress bar (threshold: ₹300 for Regent Place / Azadgarh / Garia). Supports Cash on Delivery, UPI (GPay/PhonePe), and POS Card Swipe.
* **Live 30-Min Order Tracking**: 4-stage visual timeline (*Order Placed → Verified & Packed → Out for Delivery → Delivered*).
* **Monthly Pill Refill Scheduler**: Recurring automated reminder system for chronic medication.
* **Store Credentials & Reputation**: GSTIN (`19BGDPM5497H1ZV`), Est. 2018 credentials, and aggregated Google/Justdial review integration.

---

### ⚙️ 2. Pharmacist & Staff Admin Desk (Protected Portal)
* **🔒 Secure Authentication & Staff Registration**:
  * **Master Staff Account**: Phone `8597420471` | Password `Ghosh@2026`
  * **➕ Multi-Staff Registration**: Add team members (*Chief Pharmacist, Registered Counter Pharmacist, Inventory Manager, Delivery Dispatcher*) with Store Security PIN protection (`1234`).
  * **Reset via WhatsApp OTP**: 6-digit verification code simulation sent to registered staff WhatsApp.
* **💊 Live Inventory & Product CRUD**:
  * **➕ Add New Medicine / Product**: Add products with generic salt, brand, selling price, MRP, Rx requirements, specs, and custom images.
  * **✏️ Edit Existing Products**: Real-time price and composition updates with immediate persistence.
  * **● Stock Availability Toggle**: 1-click flipping between `"● In Stock"` and `"○ Out of Stock"`.
  * **🗑️ Delete & Reset**: Delete products or restore default stock with 1 click.
* **📦 Live Orders Dispatch Queue**: Manage incoming orders, update dispatch states, and contact patients on WhatsApp with 1 click.
* **🧾 Official GST Tax Invoice Generator**: Itemized HSN breakdown, Taxable Value, CGST (6%), SGST (6%), and clean `@media print` layout.

---

## 📱 Progressive Web App (PWA)
* Fully installable on **Android**, **iOS**, and **Windows / Desktop**.
* Offline caching via `sw.js` Service Worker and Web App Manifest `manifest.json`.

---

## 🚀 How to Run Locally

### Option 1: Native PowerShell Web Server (Recommended on Windows)
Run the included HTTP listener server script:
```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```
Open **[http://localhost:8080](http://localhost:8080)** in your web browser.

### Option 2: Python HTTP Server
```bash
python -m http.server 8080
```

### Option 3: Direct Browser Launch
Open `index.html` directly in any web browser.

---

## 📁 Repository Structure

```
ghosh-medical-app/
├── index.html       # Customer storefront, Pharmacist Desk portal, and modal dialogs
├── styles.css       # Complete design system, responsive grid, auth styles & print CSS
├── app.js           # Master controller: Auth, Product CRUD, Order Queue, GST Invoices & PWA
├── products.js      # Curated catalog dataset & store business profile configuration
├── manifest.json    # Progressive Web App manifest
├── sw.js            # Offline service worker cache engine
├── serve.ps1        # Native Windows PowerShell HTTP server script
└── README.md        # Comprehensive documentation
```

---

## 📜 Business & Legal Information
* **Trade Name**: Ghosh Medical
* **GSTIN**: `19BGDPM5497H1ZV`
* **Address**: 140, 1/110, Netaji Subhash Chandra Bose Road, Regent Place, Kolkata 700040
* **Hotline / WhatsApp**: `+91 85974 20471`
* **Operating Hours**: 8:45 AM – 11:00 PM Daily
