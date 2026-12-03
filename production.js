
/* =========================================
   HEER GEMS
   PRODUCTION & ACCOUNTING MANAGEMENT
   PART 1 - FIREBASE + LOGIN + NAVIGATION
========================================= */

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js";


/* =========================================
   FIREBASE CONFIG
========================================= */

const firebaseConfig = {
  apiKey: "AIzaSyDQXjmdRbi50c5Jern_gnyPzY2sYwe23J8",
  authDomain: "heer-gems-accounting.firebaseapp.com",
  projectId: "heer-gems-accounting",
  storageBucket: "heer-gems-accounting.firebasestorage.app",
  messagingSenderId: "402585164284",
  appId: "1:402585164284:web:f84b1f138f2a15ef2f7a79"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);


/* =========================================
   FIRESTORE COLLECTIONS
   OLD COLLECTION NAMES PRESERVED
========================================= */

const COLLECTION = "heer_gems_production_daily";
const OUTSIDE_COLLECTION = "heer_gems_outside_company";
const RAW_COLLECTION = "heer_gems_raw_material_daily";
const MANAGER_COLLECTION = "heer_gems_managers";

const WORKER_COLLECTION = "heer_gems_accounting_workers";
const WORK_COLLECTION = "heer_gems_accounting_work";
const PAYMENT_COLLECTION = "heer_gems_accounting_payments";
const FINANCE_COLLECTION = "heer_gems_accounting_finance";


/* =========================================
   DEPARTMENTS
========================================= */

const DEPARTMENTS = [
  "Talia 1",
  "Talia 2",
  "Pel 1",
  "Mathala 1",
  "Mathala 2",
  "Table",
  "Russian"
];

const OUTDEPTS = [
  "Talia",
  "Pel",
  "Mathal",
  "Table",
  "Russian"
];

const DEPT = {
  Talia: "ତଳିଆ",
  Pel: "ପେଲ୍",
  Mathal: "ମଥାଳ",
  Table: "ଟେବୁଲ୍",
  Russian: "ରଶିଆନ୍"
};


/* =========================================
   GLOBAL VARIABLES
========================================= */

let currentUser = null;

let allRecords = [];
let outsideRecords = [];
let rawRecords = [];
let managers = [];

let workers = [];
let workRecords = [];
let paymentRecords = [];
let financeRecords = [];

let managerPhotoData = null;
let ledgerRows = [];

let currentLanguage = "or";


/* =========================================
   COMMON FUNCTIONS
========================================= */

const $ = id => document.getElementById(id);

const num = value => Math.max(0, Number(value) || 0);

const fmt = value =>
  num(value).toLocaleString("en-IN");

const money = value =>
  "₹" + num(value).toFixed(2);

function today() {
  const d = new Date();

  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0")
  ].join("-");
}

function monthNow() {
  return today().slice(0, 7);
}

function dateDisplay(value) {
  if (!value) return "";

  const p = String(value).split("-");

  return p.length === 3
    ? `${p[2]}/${p[1]}/${p[0]}`
    : value;
}

function toISO(value) {
  const m = String(value || "").match(
    /^(\d{2})\/(\d{2})\/(\d{4})$/
  );

  if (!m) return "";

  const d = new Date(
    Number(m[3]),
    Number(m[2]) - 1,
    Number(m[1])
  );

  if (
    d.getFullYear() !== Number(m[3]) ||
    d.getMonth() !== Number(m[2]) - 1 ||
    d.getDate() !== Number(m[1])
  ) {
    return "";
  }

  return `${m[3]}-${m[2]}-${m[1]}`;
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function sum(rows, key) {
  return rows.reduce(
    (total, row) => total + num(row[key]),
    0
  );
}

function setText(id, value) {
  const el = $(id);
  if (el) el.textContent = value;
}


/* =========================================
   PAGE NAVIGATION
========================================= */

const PAGE_TITLES = {
  dashboard: "Dashboard",
  entry: "Daily Entry",
  records: "Production Records",
  reports: "Monthly Reports",
  outside: "Outside Company",
  ledger: "Company Account Book",
  rawMaterial: "Raw Material",
  manager: "Manager",
  workers: "Worker Management",
  workEntry: "Work Entry",
  workerPayments: "Worker Payments",
  finance: "Income & Expenses",
  accountReports: "Accounting Reports"
};

function showPage(page) {

  document.querySelectorAll(".page").forEach(el => {
    el.classList.toggle("active", el.id === page);
  });

  document.querySelectorAll("[data-page]").forEach(el => {
    el.classList.toggle(
      "active",
      el.dataset.page === page
    );
  });

  setText("pageTitle", PAGE_TITLES[page] || page);

  const sidebar = $("sidebar");

  if (sidebar) {
    sidebar.classList.remove("open");
  }

  if (page === "ledger") {
    populateLedgerCompanies();
  }

  if (page === "workers") {
    renderWorkers();
  }

  if (page === "workEntry") {
    populateWorkWorkers();
  }

  if (page === "workerPayments") {
    populatePaymentWorkers();
  }

  if (page === "accountReports") {
    renderAccountingReports();
  }
}

window.showPage = showPage;


/* SIDEBAR MENU */

document.querySelectorAll("[data-page]").forEach(btn => {
  btn.addEventListener("click", () => {
    showPage(btn.dataset.page);
  });
});


/* HOME MENU */

document.querySelectorAll("[data-open]").forEach(btn => {
  btn.addEventListener("click", () => {
    showPage(btn.dataset.open);
  });
});


/* MOBILE MENU */

if ($("menuToggle")) {
  $("menuToggle").onclick = () => {
    $("sidebar").classList.toggle("open");
  };
}


/* =========================================
   LOGIN SYSTEM
========================================= */

if ($("loginBtn")) {

  $("loginBtn").addEventListener("click", async () => {

    const email = $("loginEmail").value.trim();
    const password = $("loginPassword").value;

    if (!email || !password) {
      $("loginMsg").textContent =
        "Email ଓ Password ଦିଅନ୍ତୁ।";
      return;
    }

    $("loginBtn").disabled = true;
    $("loginMsg").textContent = "Please wait...";

    try {

      await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      $("loginMsg").textContent = "";

    } catch (error) {

      console.error("Login Error:", error);

      $("loginMsg").textContent =
        "Login Failed: " + error.message;

    } finally {

      $("loginBtn").disabled = false;

    }

  });

}


/* ENTER KEY LOGIN */

if ($("loginPassword")) {

  $("loginPassword").addEventListener("keydown", e => {

    if (e.key === "Enter") {
      $("loginBtn").click();
    }

  });

}


/* LOGOUT */

if ($("logoutBtn")) {

  $("logoutBtn").onclick = async () => {

    if (!confirm("Are you sure you want to Logout?")) {
      return;
    }

    try {
      await signOut(auth);
    } catch (error) {
      alert(error.message);
    }

  };

}


/* =========================================
   LOAD PRODUCTION DATA
========================================= */

async function loadProduction() {

  const snap = await getDocs(
    collection(db, COLLECTION)
  );

  allRecords = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  allRecords.sort((a, b) =>
    String(b.date).localeCompare(String(a.date))
  );

  if (typeof renderProduction === "function") {
    renderProduction();
  }

}


/* =========================================
   LOAD OUTSIDE COMPANY DATA
========================================= */

async function loadOutside() {

  const snap = await getDocs(
    collection(db, OUTSIDE_COLLECTION)
  );

  outsideRecords = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  outsideRecords.sort((a, b) =>
    String(b.date).localeCompare(String(a.date))
  );

  if (typeof renderOutside === "function") {
    renderOutside();
  }

  if (typeof populateCompanyList === "function") {
    populateCompanyList();
  }

  if (typeof populateLedgerCompanies === "function") {
    populateLedgerCompanies();
  }

}


/* =========================================
   LOAD RAW MATERIAL DATA
========================================= */

async function loadRaw() {

  const snap = await getDocs(
    collection(db, RAW_COLLECTION)
  );

  rawRecords = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  rawRecords.sort((a, b) =>
    String(b.date).localeCompare(String(a.date))
  );

  if (typeof renderRaw === "function") {
    renderRaw();
  }

}


/* =========================================
   LOAD MANAGER DATA
========================================= */

async function loadManagers() {

  const snap = await getDocs(
    collection(db, MANAGER_COLLECTION)
  );

  managers = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  managers.sort((a, b) =>
    String(a.name).localeCompare(String(b.name))
  );

  if (typeof renderManagers === "function") {
    renderManagers();
  }

}


/* =========================================
   LOAD ACCOUNTING DATA
========================================= */

async function loadWorkers() {

  const snap = await getDocs(
    collection(db, WORKER_COLLECTION)
  );

  workers = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  workers.sort((a, b) =>
    String(a.name).localeCompare(String(b.name))
  );

  if (typeof renderWorkers === "function") {
    renderWorkers();
  }

}


async function loadWorkRecords() {

  const snap = await getDocs(
    collection(db, WORK_COLLECTION)
  );

  workRecords = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  workRecords.sort((a, b) =>
    String(b.date).localeCompare(String(a.date))
  );

  if (typeof renderWorkRecords === "function") {
    renderWorkRecords();
  }

}


async function loadPayments() {

  const snap = await getDocs(
    collection(db, PAYMENT_COLLECTION)
  );

  paymentRecords = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  paymentRecords.sort((a, b) =>
    String(b.date).localeCompare(String(a.date))
  );

  if (typeof renderPayments === "function") {
    renderPayments();
  }

}


async function loadFinance() {

  const snap = await getDocs(
    collection(db, FINANCE_COLLECTION)
  );

  financeRecords = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  financeRecords.sort((a, b) =>
    String(b.date).localeCompare(String(a.date))
  );

  if (typeof renderFinance === "function") {
    renderFinance();
  }

}


/* =========================================
   AUTH STATE
========================================= */

onAuthStateChanged(auth, async user => {

  currentUser = user;

  $("loginScreen").classList.toggle(
    "hidden",
    !!user
  );

  $("appScreen").classList.toggle(
    "hidden",
    !user
  );

  if (!user) return;

  setText("userEmail", user.email || "");

  try {

    await Promise.all([
      loadProduction(),
      loadOutside(),
      loadRaw(),
      loadManagers(),
      loadWorkers(),
      loadWorkRecords(),
      loadPayments(),
      loadFinance()
    ]);

    setText(
      "todayText",
      new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric"
      })
    );

    showPage("dashboard");

  } catch (error) {

    console.error("Data Loading Error:", error);

    alert(
      "Data Loading Error: " + error.message
    );

  }

});


/* =========================================
   ERROR DIAGNOSTICS
========================================= */

window.addEventListener("error", event => {

  console.error(
    "JavaScript Error:",
    event.message,
    event.filename,
    event.lineno
  );

});

window.addEventListener(
  "unhandledrejection",
  event => {

    console.error(
      "Unhandled Promise Error:",
      event.reason
    );

  }
);


/* =========================================
   END OF PART 1
   NEXT: PART 2 - DAILY PRODUCTION
========================================= */

/* =========================================
   PART 2 — DAILY PRODUCTION
   Dashboard + Entry + Records + Monthly
========================================= */

/* DAILY PRODUCTION ENTRY */

$("entryDate").value = dateDisplay(today());

$("entryForm").onsubmit = async e => {
  e.preventDefault();

  if (!currentUser) return;

  const id = $("editId").value;

  const data = {
    date: toISO($("entryDate").value),
    department: $("department").value,
    karigar: num($("karigar").value),
    production: num($("production").value),
    ripening: num($("ripening").value),
    cancel: num($("cancel").value),
    remarks: $("remarks").value.trim(),
    updatedAt: serverTimestamp(),
    updatedBy: currentUser.uid
  };

  if (!data.date || !data.department) {
    return alert("Date ଓ Department ଠିକ୍ ଭାବରେ ଦିଅନ୍ତୁ।");
  }

  try {
    if (id) {
      await updateDoc(doc(db, COLLECTION, id), data);
    } else {
      data.createdAt = serverTimestamp();
      data.createdBy = currentUser.uid;
      await addDoc(collection(db, COLLECTION), data);
    }

    clearProduction();
    await loadProduction();
    showPage("records");
    alert("Production Entry Saved.");
  } catch (e) {
    alert(e.message);
  }
};

function clearProduction() {
  $("entryForm").reset();
  $("editId").value = "";
  $("entryDate").value = dateDisplay(today());

  ["karigar", "production", "ripening", "cancel"].forEach(id => {
    $(id).value = 0;
  });
}

$("clearEntryBtn").onclick = clearProduction;


/* EDIT PRODUCTION RECORD */

window.editRecord = id => {
  const r = allRecords.find(x => x.id === id);
  if (!r) return;

  $("editId").value = id;
  $("entryDate").value = dateDisplay(r.date);
  $("department").value = r.department;
  $("karigar").value = r.karigar || 0;
  $("production").value = r.production || 0;
  $("ripening").value = r.ripening || 0;
  $("cancel").value = r.cancel || 0;
  $("remarks").value = r.remarks || "";

  showPage("entry");
};


/* DELETE PRODUCTION RECORD */

window.deleteRecord = async id => {
  if (!confirm("Delete this record?")) return;

  try {
    await deleteDoc(doc(db, COLLECTION, id));
    await loadProduction();
    alert("Record Deleted.");
  } catch (e) {
    alert(e.message);
  }
};


/* PRODUCTION DASHBOARD */

function renderProduction() {
  const rows = allRecords.filter(r => r.date === today());

  $("todayKarigar").textContent = fmt(sum(rows, "karigar"));
  $("todayProduction").textContent = fmt(sum(rows, "production"));
  $("todayRepairing").textContent = fmt(sum(rows, "ripening"));
  $("todayCancel").textContent = fmt(sum(rows, "cancel"));

  $("todayTable").innerHTML = DEPARTMENTS.map(department => {
    const list = rows.filter(r => r.department === department);

    return `
      <tr>
        <td>${esc(department)}</td>
        <td>${fmt(sum(list, "karigar"))}</td>
        <td>${fmt(sum(list, "production"))}</td>
        <td>${fmt(sum(list, "ripening"))}</td>
        <td>${fmt(sum(list, "cancel"))}</td>
      </tr>
    `;
  }).join("");

  renderRecords();
  renderMonthly();
}


/* PRODUCTION RECORDS */

function renderRecords() {
  const search = $("recordSearch").value.toLowerCase();
  const month = $("recordMonth").value;

  const rows = allRecords.filter(r =>
    (!month || String(r.date).startsWith(month)) &&
    (!search ||
      `${r.date} ${r.department} ${r.remarks || ""}`
        .toLowerCase().includes(search))
  );

  $("recordsTable").innerHTML = rows.length
    ? rows.map(r => `
      <tr>
        <td>${dateDisplay(r.date)}</td>
        <td>${esc(r.department)}</td>
        <td>${fmt(r.karigar)}</td>
        <td>${fmt(r.production)}</td>
        <td>${fmt(r.ripening)}</td>
        <td>${fmt(r.cancel)}</td>
        <td>${esc(r.remarks)}</td>
        <td>
          <button class="btn light"
            onclick="editRecord('${r.id}')">Edit</button>

          <button class="btn red"
            onclick="deleteRecord('${r.id}')">Delete</button>
        </td>
      </tr>
    `).join("")
    : `<tr><td colspan="8" class="empty">No Records</td></tr>`;
}

$("recordSearch").oninput = renderRecords;

$("recordMonth").value = monthNow();
$("recordMonth").onchange = renderRecords;


/* MONTHLY REPORT */

$("reportMonth").value = monthNow();

function renderMonthly() {
  const month = $("reportMonth").value || monthNow();

  const rows = allRecords.filter(r =>
    String(r.date).startsWith(month)
  );

  $("reportTitle").textContent = "Monthly Report — " + month;

  $("monthKarigar").textContent = fmt(sum(rows, "karigar"));
  $("monthProduction").textContent = fmt(sum(rows, "production"));
  $("monthRepairing").textContent = fmt(sum(rows, "ripening"));
  $("monthCancel").textContent = fmt(sum(rows, "cancel"));

  $("monthlyDeptTable").innerHTML = DEPARTMENTS.map(department => {
    const list = rows.filter(r => r.department === department);

    return `
      <tr>
        <td>${esc(department)}</td>
        <td>${fmt(sum(list, "karigar"))}</td>
        <td>${fmt(sum(list, "production"))}</td>
        <td>${fmt(sum(list, "ripening"))}</td>
        <td>${fmt(sum(list, "cancel"))}</td>
      </tr>
    `;
  }).join("");

  const daily = {};

  rows.forEach(r => {
    (daily[r.date] ||= []).push(r);
  });

  $("monthlyDailyTable").innerHTML =
    Object.keys(daily).sort().map(date => `
      <tr>
        <td>${dateDisplay(date)}</td>
        <td>${fmt(sum(daily[date], "karigar"))}</td>
        <td>${fmt(sum(daily[date], "production"))}</td>
        <td>${fmt(sum(daily[date], "ripening"))}</td>
        <td>${fmt(sum(daily[date], "cancel"))}</td>
      </tr>
    `).join("") ||
    `<tr><td colspan="5" class="empty">No Records</td></tr>`;
}

$("refreshReportBtn").onclick = renderMonthly;
$("reportMonth").onchange = renderMonthly;


/* DAILY PRINT */

window.printEntry = () => {
  window.print();
};

window.printDailyReport = () => {
  const selectedDate = $("dailyPrintDate").value;

  if (!selectedDate) {
    return alert("ଦୟାକରି Date Select କରନ୍ତୁ।");
  }

  const rows = allRecords.filter(r => r.date === selectedDate);

  if (!rows.length) {
    return alert("ଏହି Date ରେ Record ନାହିଁ।");
  }

  const html = `
    <html>
    <head>
      <title>Daily Production Report</title>
      <style>
        body { font-family: Arial; padding: 20px; }
        h2 { text-align: center; }
        table { width: 100%; border-collapse: collapse; }
        th, td {
          border: 1px solid #333;
          padding: 8px;
          text-align: center;
        }
      </style>
    </head>
    <body>
      <h2>HEER GEMS — Daily Production</h2>
      <h3>Date: ${dateDisplay(selectedDate)}</h3>
      <table>
        <thead>
          <tr>
            <th>Department</th>
            <th>Karigar</th>
            <th>Production</th>
            <th>Repairing</th>
            <th>Cancel</th>
            <th>Remarks</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(r => `
            <tr>
              <td>${esc(r.department)}</td>
              <td>${fmt(r.karigar)}</td>
              <td>${fmt(r.production)}</td>
              <td>${fmt(r.ripening)}</td>
              <td>${fmt(r.cancel)}</td>
              <td>${esc(r.remarks)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </body>
    </html>
  `;

  const w = window.open("", "_blank");
  if (!w) return alert("Popup Allow କରନ୍ତୁ।");

  w.document.write(html);
  w.document.close();
  w.onload = () => w.print();
};


/* DATE RANGE PRINT */

window.printDateRange = () => {
  const from = $("printFromDate").value;
  const to = $("printToDate").value;

  if (!from || !to) {
    return alert("From Date ଓ To Date Select କରନ୍ତୁ।");
  }

  if (from > to) {
    return alert("From Date, To Date ଠାରୁ ପୂର୍ବରୁ ହେବା ଦରକାର।");
  }

  const rows = allRecords.filter(r =>
    r.date >= from && r.date <= to
  );

  if (!rows.length) {
    return alert("ଏହି Date Range ରେ Record ନାହିଁ।");
  }

  const html = `
    <html>
    <head>
      <title>Production Date Range Report</title>
      <style>
        body { font-family: Arial; padding: 20px; }
        h2, p { text-align: center; }
        table { width: 100%; border-collapse: collapse; }
        th, td {
          border: 1px solid #333;
          padding: 7px;
          text-align: center;
        }
      </style>
    </head>
    <body>
      <h2>HEER GEMS — Production Report</h2>
      <p>${dateDisplay(from)} to ${dateDisplay(to)}</p>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Department</th>
            <th>Karigar</th>
            <th>Production</th>
            <th>Repairing</th>
            <th>Cancel</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(r => `
            <tr>
              <td>${dateDisplay(r.date)}</td>
              <td>${esc(r.department)}</td>
              <td>${fmt(r.karigar)}</td>
              <td>${fmt(r.production)}</td>
              <td>${fmt(r.ripening)}</td>
              <td>${fmt(r.cancel)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </body>
    </html>
  `;

  const w = window.open("", "_blank");
  if (!w) return alert("Popup Allow କରନ୍ତୁ।");

  w.document.write(html);
  w.document.close();
  w.onload = () => w.print();
};


/* PRINT BUTTON EVENTS */

$("dailyPrintBtn").onclick = printDailyReport;
$("dateRangePrintBtn").onclick = printDateRange;


/* END PART 2 */

/* =========================================
   PART 3 — OUTSIDE COMPANY + LEDGER
========================================= */

/* OUTSIDE COMPANY CALCULATION */

function calcOutside() {
  const total = num($("outsideTotal").value);
  const cancel = num($("outsideCancel").value);
  const paid = num($("outsidePaid").value);
  const rate = num($("outsideRate").value);

  const net = total - cancel;
  const amount = net * rate;
  const balance = amount - paid;

  $("outsideNet").textContent = fmt(net);
  $("outsideAmount").textContent = money(amount);
  $("outsidePaidView").textContent = money(paid);
  $("outsideBalance").textContent = money(balance);

  return { net, amount, balance };
}

[
  "outsideTotal",
  "outsideCancel",
  "outsideRate",
  "outsidePaid"
].forEach(id => {
  $(id).oninput = calcOutside;
});

$("outsideDate").value = today();


/* SAVE OUTSIDE COMPANY ENTRY */

$("outsideForm").onsubmit = async e => {
  e.preventDefault();

  if (!currentUser) return;

  const id = $("outsideEditId").value;
  const total = num($("outsideTotal").value);
  const cancel = num($("outsideCancel").value);
  const repairing = num($("outsideRepair").value);
  const rate = num($("outsideRate").value);
  const paid = num($("outsidePaid").value);

  const net = total - cancel;
  const amount = net * rate;

  if (
    !$("outsideDate").value ||
    !OUTDEPTS.includes($("outsideDepartment").value) ||
    !$("outsideCompany").value.trim()
  ) {
    return alert("Date, Department ଓ Company ଦିଅନ୍ତୁ।");
  }

  if (cancel > total || repairing > total) {
    return alert("Cancel / Repairing Total ଠାରୁ ଅଧିକ ହୋଇପାରିବ ନାହିଁ।");
  }

  if (paid > amount) {
    return alert("Paid Amount ଅଧିକ ହୋଇଛି।");
  }

  const data = {
    type: $("outsideType").value,
    date: $("outsideDate").value,
    department: $("outsideDepartment").value,
    company: $("outsideCompany").value.trim(),
    totalPiece: total,
    repairing,
    cancelPiece: cancel,
    netPiece: net,
    rate,
    totalAmount: amount,
    paidAmount: paid,
    balance: amount - paid,
    remarks: $("outsideRemarks").value.trim(),
    updatedAt: serverTimestamp(),
    updatedBy: currentUser.uid
  };

  try {
    if (id) {
      await updateDoc(doc(db, OUTSIDE_COLLECTION, id), data);
    } else {
      data.createdAt = serverTimestamp();
      data.createdBy = currentUser.uid;

      await addDoc(collection(db, OUTSIDE_COLLECTION), data);
    }

    clearOutside();
    await loadOutside();

    alert("Outside Entry Saved.");
  } catch (e) {
    alert("Save Error: " + e.message);
  }
};


/* CLEAR OUTSIDE FORM */

function clearOutside() {
  $("outsideForm").reset();
  $("outsideEditId").value = "";
  $("outsideDate").value = today();

  [
    "outsideTotal",
    "outsideRepair",
    "outsideCancel",
    "outsideRate",
    "outsidePaid"
  ].forEach(id => {
    $(id).value = 0;
  });

  calcOutside();
}

$("outsideClearBtn").onclick = clearOutside;


/* COMPANY SUGGESTION LIST */

function populateCompanyList() {
  const names = [
    ...new Set(
      outsideRecords
        .map(r => r.company)
        .filter(Boolean)
    )
  ].sort();

  $("companyList").innerHTML = names.map(n => `
    <option value="${esc(n)}"></option>
  `).join("");
}


/* OUTSIDE RECORDS TABLE */

function renderOutside() {
  const search = ($("outsideSearch").value || "").toLowerCase();
  const month = $("outsideMonth").value;

  const rows = outsideRecords.filter(r =>
    (!month || String(r.date).startsWith(month)) &&
    (!search ||
      String(r.company || "").toLowerCase().includes(search))
  );

  $("outsideRecords").innerHTML = rows.length
    ? `
      <div class="tablewrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Company</th>
              <th>Department</th>
              <th>Total</th>
              <th>Repairing</th>
              <th>Cancel</th>
              <th>Net</th>
              <th>Amount</th>
              <th>Paid</th>
              <th>Balance</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => `
              <tr>
                <td>${dateDisplay(r.date)}</td>
                <td>${r.type === "OUT" ? "Work Out" : "Work In"}</td>
                <td>${esc(r.company)}</td>
                <td>${esc(DEPT[r.department] || r.department)}</td>
                <td>${fmt(r.totalPiece)}</td>
                <td>${fmt(r.repairing)}</td>
                <td>${fmt(r.cancelPiece)}</td>
                <td>${fmt(r.netPiece)}</td>
                <td>${money(r.totalAmount)}</td>
                <td>${money(r.paidAmount)}</td>
                <td>${money(r.balance)}</td>
                <td>
                  <button class="btn light"
                    onclick="editOutside('${r.id}')">Edit</button>

                  <button class="btn red"
                    onclick="deleteOutside('${r.id}')">Delete</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `
    : `<p class="empty">No Outside Company Records</p>`;
}

$("outsideSearch").oninput = renderOutside;

$("outsideMonth").value = monthNow();
$("outsideMonth").onchange = renderOutside;


/* EDIT OUTSIDE ENTRY */

window.editOutside = id => {
  const r = outsideRecords.find(x => x.id === id);
  if (!r) return;

  $("outsideEditId").value = id;
  $("outsideType").value = r.type || "OUT";
  $("outsideDate").value = r.date || today();
  $("outsideDepartment").value = r.department || "";
  $("outsideCompany").value = r.company || "";
  $("outsideTotal").value = r.totalPiece || 0;
  $("outsideRepair").value = r.repairing || 0;
  $("outsideCancel").value = r.cancelPiece || 0;
  $("outsideRate").value = r.rate || 0;
  $("outsidePaid").value = r.paidAmount || 0;
  $("outsideRemarks").value = r.remarks || "";

  calcOutside();
  showPage("outside");
};


/* DELETE OUTSIDE ENTRY */

window.deleteOutside = async id => {
  if (!confirm("Delete Outside Entry?")) return;

  try {
    await deleteDoc(doc(db, OUTSIDE_COLLECTION, id));
    await loadOutside();

    alert("Outside Entry Deleted.");
  } catch (e) {
    alert(e.message);
  }
};


/* WHATSAPP SHARE */

window.shareOutsideWhatsApp = () => {
  const c = calcOutside();

  const message = `
HEER GEMS
Work: ${$("outsideType").value}
Company: ${$("outsideCompany").value}
Date: ${dateDisplay($("outsideDate").value)}
Department: ${$("outsideDepartment").value}
Total Piece: ${$("outsideTotal").value}
Repairing: ${$("outsideRepair").value}
Cancel: ${$("outsideCancel").value}
Net Piece: ${c.net}
Amount: ${money(c.amount)}
Paid: ${money($("outsidePaid").value)}
Balance: ${money(c.balance)}
  `.trim();

  window.open(
    "https://wa.me/?text=" + encodeURIComponent(message),
    "_blank"
  );
};


/* OUTSIDE PRINT */

window.printOutsideEntry = () => {
  window.print();
};


/* =========================================
   COMPANY LEDGER
========================================= */

function populateLedgerCompanies() {
  const type = $("ledgerType").value;
  const old = $("ledgerCompany").value;

  const names = [
    ...new Set(
      outsideRecords
        .filter(r => r.type === type)
        .map(r => r.company)
        .filter(Boolean)
    )
  ].sort();

  $("ledgerCompany").innerHTML =
    '<option value="">Select Company</option>' +
    names.map(n => `
      <option value="${esc(n)}">${esc(n)}</option>
    `).join("");

  if (names.includes(old)) {
    $("ledgerCompany").value = old;
  }
}

$("ledgerType").onchange = populateLedgerCompanies;

$("showLedgerBtn").onclick = renderLedger;

$("ledgerMonth").value = monthNow();


/* SHOW COMPANY LEDGER */

function renderLedger() {
  const company = $("ledgerCompany").value;
  const type = $("ledgerType").value;
  const month = $("ledgerMonth").value;

  if (!company) {
    return alert("Select Company.");
  }

  ledgerRows = outsideRecords.filter(r =>
    r.company === company &&
    r.type === type &&
    (!month || String(r.date).startsWith(month))
  );

  $("ledgerSubtitle").textContent =
    `${company} | ${type} | ${month}`;

  const total = sum(ledgerRows, "totalPiece");
  const cancel = sum(ledgerRows, "cancelPiece");
  const net = sum(ledgerRows, "netPiece");
  const amount = sum(ledgerRows, "totalAmount");
  const paid = sum(ledgerRows, "paidAmount");
  const balance = sum(ledgerRows, "balance");

  $("ledgerTotalPiece").textContent = fmt(total);
  $("ledgerCancel").textContent = fmt(cancel);
  $("ledgerNet").textContent = fmt(net);
  $("ledgerAmount").textContent = money(amount);
  $("ledgerPaid").textContent = money(paid);
  $("ledgerBalance").textContent = money(balance);

  $("ledgerTable").innerHTML = ledgerRows.map(r => `
    <tr>
      <td>${dateDisplay(r.date)}</td>
      <td>${esc(r.department)}</td>
      <td>${fmt(r.totalPiece)}</td>
      <td>${fmt(r.repairing)}</td>
      <td>${fmt(r.cancelPiece)}</td>
      <td>${fmt(r.netPiece)}</td>
      <td>${money(r.rate)}</td>
      <td>${money(r.totalAmount)}</td>
      <td>${money(r.paidAmount)}</td>
      <td>${money(r.balance)}</td>
    </tr>
  `).join("") ||
  `<tr><td colspan="10" class="empty">No Entries</td></tr>`;

  $("ledgerFoot").innerHTML = `
    <tr>
      <th colspan="2">TOTAL</th>
      <th>${fmt(total)}</th>
      <th>${fmt(sum(ledgerRows, "repairing"))}</th>
      <th>${fmt(cancel)}</th>
      <th>${fmt(net)}</th>
      <th></th>
      <th>${money(amount)}</th>
      <th>${money(paid)}</th>
      <th>${money(balance)}</th>
    </tr>
  `;
}


/* PRINT LEDGER */

window.printLedger = () => {
  renderLedger();
  window.print();
};


/* END PART 3 */

/* =========================================
   PART 4 — RAW MATERIAL + MANAGER
========================================= */

/* RAW MATERIAL CALCULATION */

function calcRaw() {
  const received = num($("rawReceived").value);
  const finished = num($("rawFinished").value);
  const receivedCarat = num($("rawReceivedCarat").value);
  const finishedCarat = num($("rawFinishedCarat").value);

  $("rawBalance").textContent = fmt(received - finished);

  $("rawCaratBalance").textContent =
    (receivedCarat - finishedCarat).toFixed(2);
}

[
  "rawReceived",
  "rawFinished",
  "rawReceivedCarat",
  "rawFinishedCarat"
].forEach(id => {
  $(id).oninput = calcRaw;
});

$("rawDate").value = today();


/* SAVE RAW MATERIAL */

$("rawForm").onsubmit = async e => {
  e.preventDefault();

  if (!currentUser) return;

  const id = $("rawEditId").value;

  const received = num($("rawReceived").value);
  const finished = num($("rawFinished").value);

  const receivedCarat = num($("rawReceivedCarat").value);
  const finishedCarat = num($("rawFinishedCarat").value);

  if (finished > received) {
    return alert(
      "ତିଆରି Piece ଆସିଥିବା Piece ଠାରୁ ଅଧିକ ହୋଇପାରିବ ନାହିଁ।"
    );
  }

  if (finishedCarat > receivedCarat) {
    return alert(
      "ତିଆରି Carat ଆସିଥିବା Carat ଠାରୁ ଅଧିକ ହୋଇପାରିବ ନାହିଁ।"
    );
  }

  const data = {
    date: $("rawDate").value,
    manager: $("rawManager").value.trim(),
    department: $("rawDepartment").value,

    receivedNumber: received,
    receivedCarat,

    finishedNumber: finished,
    finishedCarat,

    extraPiece: num($("rawExtra").value),

    balanceNumber: received - finished,

    balanceCarat: Number(
      (receivedCarat - finishedCarat).toFixed(2)
    ),

    remarks: $("rawRemarks").value.trim(),

    updatedAt: serverTimestamp(),
    updatedBy: currentUser.uid
  };

  if (!data.date || !data.manager || !data.department) {
    return alert("Date, Manager ଓ Department ଦିଅନ୍ତୁ।");
  }

  try {
    if (id) {
      await updateDoc(doc(db, RAW_COLLECTION, id), data);
    } else {
      data.createdAt = serverTimestamp();
      data.createdBy = currentUser.uid;

      await addDoc(collection(db, RAW_COLLECTION), data);
    }

    clearRaw();
    await loadRaw();

    alert("Raw Material Entry Saved.");
  } catch (e) {
    alert("Raw Material Save Error: " + e.message);
  }
};


/* CLEAR RAW MATERIAL */

function clearRaw() {
  $("rawForm").reset();
  $("rawEditId").value = "";
  $("rawDate").value = today();

  [
    "rawReceived",
    "rawReceivedCarat",
    "rawFinished",
    "rawFinishedCarat",
    "rawExtra"
  ].forEach(id => {
    $(id).value = 0;
  });

  calcRaw();
}

$("rawClearBtn").onclick = clearRaw;


/* RAW MATERIAL TABLE */

function renderRaw() {
  const month = $("rawMonth").value;

  const rows = rawRecords.filter(r =>
    !month || String(r.date).startsWith(month)
  );

  $("rawTable").innerHTML = rows.length
    ? rows.map(r => `
      <tr>
        <td>${dateDisplay(r.date)}</td>
        <td>${esc(r.manager)}</td>
        <td>${esc(r.department)}</td>
        <td>${fmt(r.receivedNumber)}</td>
        <td>${num(r.receivedCarat).toFixed(2)}</td>
        <td>${fmt(r.finishedNumber)}</td>
        <td>${num(r.finishedCarat).toFixed(2)}</td>
        <td>${fmt(r.extraPiece)}</td>
        <td>${fmt(r.balanceNumber)}</td>
        <td>${num(r.balanceCarat).toFixed(2)}</td>
        <td>
          <button class="btn light"
            onclick="editRaw('${r.id}')">Edit</button>

          <button class="btn red"
            onclick="deleteRaw('${r.id}')">Delete</button>
        </td>
      </tr>
    `).join("")
    : `<tr><td colspan="11" class="empty">No Raw Material Records</td></tr>`;
}

$("rawMonth").value = monthNow();
$("rawMonth").onchange = renderRaw;


/* EDIT RAW MATERIAL */

window.editRaw = id => {
  const r = rawRecords.find(x => x.id === id);
  if (!r) return;

  $("rawEditId").value = id;
  $("rawDate").value = r.date || today();
  $("rawManager").value = r.manager || "";
  $("rawDepartment").value = r.department || "";

  $("rawReceived").value = r.receivedNumber || 0;
  $("rawReceivedCarat").value = r.receivedCarat || 0;

  $("rawFinished").value = r.finishedNumber || 0;
  $("rawFinishedCarat").value = r.finishedCarat || 0;

  $("rawExtra").value = r.extraPiece || 0;
  $("rawRemarks").value = r.remarks || "";

  calcRaw();
  showPage("rawMaterial");
};


/* DELETE RAW MATERIAL */

window.deleteRaw = async id => {
  if (!confirm("Delete this Raw Material Entry?")) return;

  try {
    await deleteDoc(doc(db, RAW_COLLECTION, id));
    await loadRaw();

    alert("Raw Material Entry Deleted.");
  } catch (e) {
    alert(e.message);
  }
};


/* =========================================
   MANAGER PHOTO UPLOAD
========================================= */

$("managerPhoto").onchange = e => {
  const file = e.target.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Please select an image.");
    e.target.value = "";
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    alert("Photo size 5 MB ଠାରୁ କମ୍ ରଖନ୍ତୁ।");
    e.target.value = "";
    return;
  }

  managerPhotoData = file;

  const reader = new FileReader();

  reader.onload = () => {
    $("managerPhotoPreview").innerHTML =
      `<img src="${reader.result}" alt="Manager Photo">`;
  };

  reader.readAsDataURL(file);
};


/* UPLOAD MANAGER PHOTO */

async function uploadManagerPhoto(file, oldUrl = "") {
  if (!file) return oldUrl;

  const fileName =
    `manager_photos/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

  const storageRef = ref(storage, fileName);

  await uploadBytes(storageRef, file);

  return await getDownloadURL(storageRef);
}


/* SAVE MANAGER */

$("managerForm").onsubmit = async e => {
  e.preventDefault();

  if (!currentUser) return;

  const id = $("managerEditId").value;
  const old = managers.find(m => m.id === id);

  const name = $("managerName").value.trim();
  const department = $("managerDepartment").value;

  if (!name || !department) {
    return alert("Manager Name ଓ Department ଦିଅନ୍ତୁ।");
  }

  try {
    const photoURL = await uploadManagerPhoto(
      managerPhotoData,
      old?.photoURL || ""
    );

    const data = {
      name,
      department,
      photoURL,
      updatedAt: serverTimestamp(),
      updatedBy: currentUser.uid
    };

    if (id) {
      await updateDoc(doc(db, MANAGER_COLLECTION, id), data);
    } else {
      data.createdAt = serverTimestamp();
      data.createdBy = currentUser.uid;

      await addDoc(collection(db, MANAGER_COLLECTION), data);
    }

    clearManager();
    await loadManagers();

    alert("Manager Saved.");
  } catch (e) {
    alert("Manager Save Error: " + e.message);
  }
};


/* CLEAR MANAGER */

function clearManager() {
  $("managerForm").reset();
  $("managerEditId").value = "";
  $("managerPhotoPreview").innerHTML = "";
  managerPhotoData = "";
}

$("managerClearBtn").onclick = clearManager;


/* MANAGER LIST */

function renderManagers() {
  $("managerList").innerHTML = managers.length
    ? managers.map(m => `
      <div class="manager-card">
        ${
          m.photoURL
            ? `<img src="${esc(m.photoURL)}" alt="Manager">`
            : `<div class="manager-photo">👤</div>`
        }

        <div class="manager-info">
          <b>${esc(m.name)}</b>
          <p>${esc(m.department)}</p>

          <button class="btn light"
            onclick="editManager('${m.id}')">Edit</button>

          <button class="btn red"
            onclick="deleteManager('${m.id}')">Delete</button>
        </div>
      </div>
    `).join("")
    : `<p class="empty">No Managers Added</p>`;
}


/* EDIT MANAGER */

window.editManager = id => {
  const m = managers.find(x => x.id === id);
  if (!m) return;

  $("managerEditId").value = id;
  $("managerName").value = m.name || "";
  $("managerDepartment").value = m.department || "";

  $("managerPhotoPreview").innerHTML = m.photoURL
    ? `<img src="${esc(m.photoURL)}" alt="Manager Photo">`
    : "";

  managerPhotoData = "";

  showPage("manager");
};


/* DELETE MANAGER */

window.deleteManager = async id => {
  if (!confirm("Delete this Manager?")) return;

  try {
    await deleteDoc(doc(db, MANAGER_COLLECTION, id));
    await loadManagers();

    alert("Manager Deleted.");
  } catch (e) {
    alert(e.message);
  }
};


/* DATE DISPLAY */

$("todayText").textContent = new Date().toLocaleDateString("en-IN", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric"
});


/* END PART 4 */

/* =========================================
   PART 5 — ACCOUNTING MANAGEMENT
   Worker + Work + Payment + Finance
========================================= */

/*
  ଏହି Part 1 ରେ ଥିବା:
  WORKER_COLLECTION
  WORK_COLLECTION
  PAYMENT_COLLECTION
  FINANCE_COLLECTION
  workers, workRecords, paymentRecords, financeRecords
  ବ୍ୟବହାର କରୁଛି।
  ଏଠାରେ ପୁଣି ନୂଆ const / let ତିଆରି କରନ୍ତୁ ନାହିଁ।
*/


/* LOAD ACCOUNTING DATA */

async function loadWorkers() {
  const snap = await getDocs(collection(db, WORKER_COLLECTION));

  workers = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  workers.sort((a, b) =>
    String(a.name || "").localeCompare(String(b.name || ""))
  );

  renderWorkers();
  populateWorkWorkers();
  populatePaymentWorkers();
}

async function loadWorkRecords() {
  const snap = await getDocs(collection(db, WORK_COLLECTION));

  workRecords = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  workRecords.sort((a, b) =>
    String(b.date || "").localeCompare(String(a.date || ""))
  );

  renderWorkRecords();
}

async function loadPayments() {
  const snap = await getDocs(collection(db, PAYMENT_COLLECTION));

  paymentRecords = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  paymentRecords.sort((a, b) =>
    String(b.date || "").localeCompare(String(a.date || ""))
  );

  renderPaymentRecords();
}

async function loadFinance() {
  const snap = await getDocs(collection(db, FINANCE_COLLECTION));

  financeRecords = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  financeRecords.sort((a, b) =>
    String(b.date || "").localeCompare(String(a.date || ""))
  );

  renderFinanceRecords();
  renderAccountingReports();
}


/* LOAD ALL ACCOUNTING */

async function loadAccounting() {
  await Promise.all([
    loadWorkers(),
    loadWorkRecords(),
    loadPayments(),
    loadFinance()
  ]);

  populateWorkWorkers();
  populatePaymentWorkers();
  renderAccountingReports();
}


/* WORKER DROPDOWNS */

function populateWorkWorkers() {
  const select = $("workWorker");
  if (!select) return;

  const old = select.value;

  select.innerHTML =
    '<option value="">Select Worker</option>' +
    workers.map(w => `
      <option value="${esc(w.id)}">${esc(w.name)}</option>
    `).join("");

  if (workers.some(w => w.id === old)) {
    select.value = old;
  }
}

function populatePaymentWorkers() {
  const select = $("paymentWorker");
  if (!select) return;

  const old = select.value;

  select.innerHTML =
    '<option value="">Select Worker</option>' +
    workers.map(w => `
      <option value="${esc(w.id)}">${esc(w.name)}</option>
    `).join("");

  if (workers.some(w => w.id === old)) {
    select.value = old;
  }
}

function getWorker(id) {
  return workers.find(w => w.id === id);
}


/* WORKER TOTALS */

function workerTotalWork(workerId) {
  return workRecords
    .filter(w => w.workerId === workerId)
    .reduce((s, w) => s + num(w.amount), 0);
}

function workerTotalPaid(workerId) {
  return paymentRecords
    .filter(p => p.workerId === workerId)
    .reduce((s, p) => s + num(p.amount), 0);
}

function workerDue(workerId) {
  return workerTotalWork(workerId) - workerTotalPaid(workerId);
}


/* =========================================
   WORKER MANAGEMENT
========================================= */

$("workerForm").onsubmit = async e => {
  e.preventDefault();

  if (!currentUser) return;

  const id = $("workerEditId").value;

  const data = {
    name: $("workerName").value.trim(),
    phone: $("workerPhone").value.trim(),
    code: $("workerCode").value.trim(),
    defaultRate: num($("workerRate").value),
    updatedAt: serverTimestamp(),
    updatedBy: currentUser.uid
  };

  if (!data.name) {
    return alert("Worker Name ଦିଅନ୍ତୁ।");
  }

  try {
    if (id) {
      await updateDoc(doc(db, WORKER_COLLECTION, id), data);
    } else {
      data.createdAt = serverTimestamp();
      data.createdBy = currentUser.uid;

      await addDoc(collection(db, WORKER_COLLECTION), data);
    }

    clearWorker();
    await loadWorkers();

    alert("Worker Saved Successfully.");
  } catch (error) {
    alert("Worker Save Error: " + error.message);
  }
};


function clearWorker() {
  $("workerForm").reset();
  $("workerEditId").value = "";
  $("workerRate").value = 0;
}

$("workerClearBtn").onclick = clearWorker;


function renderWorkers() {
  if (!$("workerTable")) return;

  const search = ($("workerSearch").value || "").toLowerCase();

  const rows = workers.filter(w =>
    `${w.name || ""} ${w.phone || ""} ${w.code || ""}`
      .toLowerCase()
      .includes(search)
  );

  $("workerTable").innerHTML = rows.length
    ? rows.map(w => `
      <tr>
        <td>${esc(w.name)}</td>
        <td>${esc(w.phone || "")}</td>
        <td>${esc(w.code || "")}</td>
        <td>${money(w.defaultRate)}</td>
        <td>
          <button class="btn light"
            onclick="editWorker('${w.id}')">Edit</button>

          <button class="btn red"
            onclick="deleteWorker('${w.id}')">Delete</button>
        </td>
      </tr>
    `).join("")
    : `<tr><td colspan="5" class="empty">No Workers Found</td></tr>`;

  populateWorkWorkers();
  populatePaymentWorkers();
}

$("workerSearch").oninput = renderWorkers;


window.editWorker = id => {
  const w = getWorker(id);
  if (!w) return;

  $("workerEditId").value = id;
  $("workerName").value = w.name || "";
  $("workerPhone").value = w.phone || "";
  $("workerCode").value = w.code || "";
  $("workerRate").value = w.defaultRate || 0;

  showPage("workers");
};


window.deleteWorker = async id => {
  const hasWork = workRecords.some(w => w.workerId === id);
  const hasPayment = paymentRecords.some(p => p.workerId === id);

  if (hasWork || hasPayment) {
    return alert(
      "ଏହି Worker ଙ୍କର Work କିମ୍ବା Payment Records ଅଛି। ପ୍ରଥମେ ସେହି Records ଯାଞ୍ଚ କରନ୍ତୁ।"
    );
  }

  if (!confirm("Delete this Worker?")) return;

  try {
    await deleteDoc(doc(db, WORKER_COLLECTION, id));
    await loadWorkers();

    alert("Worker Deleted.");
  } catch (error) {
    alert(error.message);
  }
};


/* =========================================
   WORK ENTRY
========================================= */

function calcWorkAmount() {
  const quantity = num($("workQuantity").value);
  const rate = num($("workRate").value);

  $("workAmount").value = (quantity * rate).toFixed(2);
}

$("workQuantity").oninput = calcWorkAmount;
$("workRate").oninput = calcWorkAmount;


$("workWorker").onchange = () => {
  const worker = getWorker($("workWorker").value);

  if (worker && !$("workEditId").value) {
    $("workRate").value = worker.defaultRate || 0;
    calcWorkAmount();
  }
};

$("workDate").value = today();


/* SAVE WORK ENTRY */

$("workForm").onsubmit = async e => {
  e.preventDefault();

  if (!currentUser) return;

  const id = $("workEditId").value;
  const workerId = $("workWorker").value;
  const worker = getWorker(workerId);

  if (!worker) {
    return alert("Worker Select କରନ୍ତୁ।");
  }

  const quantity = num($("workQuantity").value);
  const rate = num($("workRate").value);
  const amount = quantity * rate;

  if (!$("workDate").value || !$("workType").value.trim()) {
    return alert("Date ଓ Work Type ଦିଅନ୍ତୁ।");
  }

  const data = {
    date: $("workDate").value,
    workerId,
    workerName: worker.name,
    workType: $("workType").value.trim(),
    quantity,
    rate,
    amount,
    note: $("workNote").value.trim(),
    updatedAt: serverTimestamp(),
    updatedBy: currentUser.uid
  };

  try {
    if (id) {
      await updateDoc(doc(db, WORK_COLLECTION, id), data);
    } else {
      data.createdAt = serverTimestamp();
      data.createdBy = currentUser.uid;

      await addDoc(collection(db, WORK_COLLECTION), data);
    }

    clearWork();
    await loadWorkRecords();
    await loadAccounting();

    alert("Work Entry Saved.");
  } catch (error) {
    alert("Work Save Error: " + error.message);
  }
};


function clearWork() {
  $("workForm").reset();
  $("workEditId").value = "";
  $("workDate").value = today();
  $("workAmount").value = "";
}

$("workClearBtn").onclick = clearWork;


/* WORK RECORDS */

function renderWorkRecords() {
  if (!$("workTable")) return;

  const month = $("workMonth").value;

  const rows = workRecords.filter(w =>
    !month || String(w.date).startsWith(month)
  );

  $("workTable").innerHTML = rows.length
    ? rows.map(w => `
      <tr>
        <td>${dateDisplay(w.date)}</td>
        <td>${esc(w.workerName)}</td>
        <td>${esc(w.workType)}</td>
        <td>${fmt(w.quantity)}</td>
        <td>${money(w.rate)}</td>
        <td>${money(w.amount)}</td>
        <td>
          <button class="btn light"
            onclick="editWork('${w.id}')">Edit</button>

          <button class="btn red"
            onclick="deleteWork('${w.id}')">Delete</button>
        </td>
      </tr>
    `).join("")
    : `<tr><td colspan="7" class="empty">No Work Records</td></tr>`;
}

$("workMonth").value = monthNow();
$("workMonth").onchange = renderWorkRecords;


window.editWork = id => {
  const w = workRecords.find(x => x.id === id);
  if (!w) return;

  $("workEditId").value = id;
  $("workDate").value = w.date || today();
  $("workWorker").value = w.workerId || "";
  $("workType").value = w.workType || "";
  $("workQuantity").value = w.quantity || 0;
  $("workRate").value = w.rate || 0;
  $("workAmount").value = num(w.amount).toFixed(2);
  $("workNote").value = w.note || "";

  showPage("workEntry");
};


window.deleteWork = async id => {
  if (!confirm("Delete this Work Entry?")) return;

  try {
    await deleteDoc(doc(db, WORK_COLLECTION, id));
    await loadWorkRecords();
    await loadAccounting();

    alert("Work Entry Deleted.");
  } catch (error) {
    alert(error.message);
  }
};


/* =========================================
   WORKER PAYMENTS
========================================= */

$("paymentDate").value = today();


/* SAVE PAYMENT */

$("paymentForm").onsubmit = async e => {
  e.preventDefault();

  if (!currentUser) return;

  const id = $("paymentEditId").value;
  const workerId = $("paymentWorker").value;
  const worker = getWorker(workerId);
  const amount = num($("paymentAmount").value);

  if (!worker) return alert("Worker Select କରନ୍ତୁ.");
  if (amount <= 0) return alert("ଠିକ୍ Payment Amount ଦିଅନ୍ତୁ।");

  const oldPayment = id
    ? paymentRecords.find(p => p.id === id)
    : null;

  const dueBeforePayment =
    workerDue(workerId) +
    (
      oldPayment && oldPayment.workerId === workerId
        ? num(oldPayment.amount)
        : 0
    );

  if (amount > dueBeforePayment) {
    return alert(
      "Worker Due ଠାରୁ ଅଧିକ Payment ଦେଇପାରିବେ ନାହିଁ। Current Due: " +
      money(dueBeforePayment)
    );
  }

  const data = {
    date: $("paymentDate").value,
    workerId,
    workerName: worker.name,
    amount,
    method: $("paymentMethod").value,
    note: $("paymentNote").value.trim(),
    updatedAt: serverTimestamp(),
    updatedBy: currentUser.uid
  };

  try {
    if (id) {
      await updateDoc(doc(db, PAYMENT_COLLECTION, id), data);
    } else {
      data.createdAt = serverTimestamp();
      data.createdBy = currentUser.uid;

      await addDoc(collection(db, PAYMENT_COLLECTION), data);
    }

    clearPayment();
    await loadPayments();
    await loadAccounting();

    alert("Payment Saved Successfully.");
  } catch (error) {
    alert("Payment Error: " + error.message);
  }
};


function clearPayment() {
  $("paymentForm").reset();
  $("paymentEditId").value = "";
  $("paymentDate").value = today();
}

$("paymentClearBtn").onclick = clearPayment;


/* PAYMENT RECORDS */

function renderPaymentRecords() {
  if (!$("paymentTable")) return;

  $("paymentTable").innerHTML = paymentRecords.length
    ? paymentRecords.map(p => `
      <tr>
        <td>${dateDisplay(p.date)}</td>
        <td>${esc(p.workerName)}</td>
        <td>${money(p.amount)}</td>
        <td>${esc(p.method || "")}</td>
        <td>
          <button class="btn light"
            onclick="editPayment('${p.id}')">Edit</button>

          <button class="btn red"
            onclick="deletePayment('${p.id}')">Delete</button>
        </td>
      </tr>
    `).join("")
    : `<tr><td colspan="5" class="empty">No Payment Records</td></tr>`;
}


window.editPayment = id => {
  const p = paymentRecords.find(x => x.id === id);
  if (!p) return;

  $("paymentEditId").value = id;
  $("paymentDate").value = p.date || today();
  $("paymentWorker").value = p.workerId || "";
  $("paymentAmount").value = p.amount || 0;
  $("paymentMethod").value = p.method || "Cash";
  $("paymentNote").value = p.note || "";

  showPage("workerPayments");
};


window.deletePayment = async id => {
  if (!confirm("Delete this Payment Record?")) return;

  try {
    await deleteDoc(doc(db, PAYMENT_COLLECTION, id));
    await loadPayments();
    await loadAccounting();

    alert("Payment Deleted.");
  } catch (error) {
    alert(error.message);
  }
};


/* =========================================
   INCOME & EXPENSES
========================================= */

$("financeDate").value = today();


/* SAVE FINANCE TRANSACTION */

$("financeForm").onsubmit = async e => {
  e.preventDefault();

  if (!currentUser) return;

  const id = $("financeEditId").value;
  const amount = num($("financeAmount").value);

  if (amount <= 0) {
    return alert("ଠିକ୍ Amount ଦିଅନ୍ତୁ।");
  }

  const data = {
    date: $("financeDate").value,
    type: $("financeType").value,
    category: $("financeCategory").value.trim(),
    amount,
    note: $("financeNote").value.trim(),
    updatedAt: serverTimestamp(),
    updatedBy: currentUser.uid
  };

  if (!data.date || !data.category) {
    return alert("Date ଓ Category ଦିଅନ୍ତୁ।");
  }

  try {
    if (id) {
      await updateDoc(doc(db, FINANCE_COLLECTION, id), data);
    } else {
      data.createdAt = serverTimestamp();
      data.createdBy = currentUser.uid;

      await addDoc(collection(db, FINANCE_COLLECTION), data);
    }

    clearFinance();
    await loadFinance();

    alert("Transaction Saved.");
  } catch (error) {
    alert("Transaction Error: " + error.message);
  }
};


function clearFinance() {
  $("financeForm").reset();
  $("financeEditId").value = "";
  $("financeDate").value = today();
  $("financeType").value = "income";
}

$("financeClearBtn").onclick = clearFinance;


/* FINANCE RECORDS */

function renderFinanceRecords() {
  if (!$("financeTable")) return;

  $("financeTable").innerHTML = financeRecords.length
    ? financeRecords.map(f => `
      <tr>
        <td>${dateDisplay(f.date)}</td>
        <td>${f.type === "income" ? "Income" : "Expense"}</td>
        <td>${esc(f.category)}</td>
        <td>${money(f.amount)}</td>
        <td>${esc(f.note || "")}</td>
        <td>
          <button class="btn light"
            onclick="editFinance('${f.id}')">Edit</button>

          <button class="btn red"
            onclick="deleteFinance('${f.id}')">Delete</button>
        </td>
      </tr>
    `).join("")
    : `<tr><td colspan="6" class="empty">No Transactions</td></tr>`;
}


window.editFinance = id => {
  const f = financeRecords.find(x => x.id === id);
  if (!f) return;

  $("financeEditId").value = id;
  $("financeDate").value = f.date || today();
  $("financeType").value = f.type || "income";
  $("financeCategory").value = f.category || "";
  $("financeAmount").value = f.amount || 0;
  $("financeNote").value = f.note || "";

  showPage("finance");
};


window.deleteFinance = async id => {
  if (!confirm("Delete this Transaction?")) return;

  try {
    await deleteDoc(doc(db, FINANCE_COLLECTION, id));
    await loadFinance();

    alert("Transaction Deleted.");
  } catch (error) {
    alert(error.message);
  }
};


/* END PART 5 */

/* =========================================
   PART 6 — ACCOUNTING REPORTS
========================================= */

$("accountReportMonth").value = monthNow();
$("accountReportMonth").onchange = renderAccountingReports;


function renderAccountingReports() {
  if (!$("accountReportMonth")) return;

  const month = $("accountReportMonth").value || monthNow();

  const workRows = workRecords.filter(w =>
    String(w.date || "").startsWith(month)
  );

  const paymentRows = paymentRecords.filter(p =>
    String(p.date || "").startsWith(month)
  );

  const financeRows = financeRecords.filter(f =>
    String(f.date || "").startsWith(month)
  );

  const totalWork = sum(workRows, "amount");
  const totalPaid = sum(paymentRows, "amount");

  const income = financeRows
    .filter(f => f.type === "income")
    .reduce((s, f) => s + num(f.amount), 0);

  const expense = financeRows
    .filter(f => f.type === "expense")
    .reduce((s, f) => s + num(f.amount), 0);

  const cashBalance = income - expense - totalPaid;

  $("reportWorkTotal").textContent = money(totalWork);
  $("reportPaidTotal").textContent = money(totalPaid);
  $("reportDueTotal").textContent = money(totalWork - totalPaid);
  $("reportIncomeTotal").textContent = money(income);
  $("reportExpenseTotal").textContent = money(expense);
  $("reportCashBalance").textContent = money(cashBalance);

  const workerIds = [
    ...new Set([
      ...workRows.map(w => w.workerId),
      ...paymentRows.map(p => p.workerId)
    ])
  ];

  $("workerReportTable").innerHTML = workerIds.length
    ? workerIds.map(id => {
        const worker = getWorker(id);

        const w = workRows.filter(x => x.workerId === id);
        const p = paymentRows.filter(x => x.workerId === id);

        const total = sum(w, "amount");
        const paid = sum(p, "amount");

        const workerName =
          worker?.name ||
          w[0]?.workerName ||
          p[0]?.workerName ||
          "Unknown";

        return `
          <tr>
            <td>${esc(workerName)}</td>
            <td>${money(total)}</td>
            <td>${money(paid)}</td>
            <td>${money(total - paid)}</td>
          </tr>
        `;
      }).join("")
    : `<tr><td colspan="4" class="empty">No Report Data</td></tr>`;
}


/* =========================================
   LOAD ACCOUNTING AFTER LOGIN
========================================= */

onAuthStateChanged(auth, async user => {
  if (!user) return;

  try {
    await loadAccounting();
  } catch (error) {
    console.error("Accounting loading error:", error);
    alert("Accounting Data Loading Error: " + error.message);
  }
});


/* =========================================
   ACCOUNTING PAGE NAVIGATION
========================================= */

const accountingPageTitles = {
  workers: "Worker Management",
  workEntry: "Work Entry",
  workerPayments: "Worker Payments",
  finance: "Income & Expenses",
  accountReports: "Accounting Reports"
};

const previousShowPage = window.showPage;

window.showPage = function(page) {
  previousShowPage(page);

  if (accountingPageTitles[page]) {
    $("pageTitle").textContent = accountingPageTitles[page];
  }

  if (page === "workers") renderWorkers();
  if (page === "workEntry") renderWorkRecords();
  if (page === "workerPayments") renderPaymentRecords();
  if (page === "finance") renderFinanceRecords();
  if (page === "accountReports") renderAccountingReports();
};


/* NAVIGATION BUTTONS */

document.querySelectorAll("[data-page]").forEach(btn => {
  btn.onclick = () => window.showPage(btn.dataset.page);
});

document.querySelectorAll("[data-open]").forEach(btn => {
  btn.onclick = () => window.showPage(btn.dataset.open);
});


/* =========================================
   FOUR LANGUAGE SYSTEM
   Odia / Hindi / English / Gujarati
========================================= */

const LANGUAGE_TEXT = {
  "Dashboard": {
    or: "ଡ୍ୟାସବୋର୍ଡ",
    hi: "डैशबोर्ड",
    en: "Dashboard",
    gu: "ડેશબોર્ડ"
  },
  "Daily Entry": {
    or: "ଦୈନିକ ଏଣ୍ଟ୍ରି",
    hi: "दैनिक प्रविष्टि",
    en: "Daily Entry",
    gu: "દૈનિક એન્ટ્રી"
  },
  "Production Records": {
    or: "ଉତ୍ପାଦନ ରେକର୍ଡ",
    hi: "उत्पादन रिकॉर्ड",
    en: "Production Records",
    gu: "ઉત્પાદન રેકોર્ડ"
  },
  "Monthly Reports": {
    or: "ମାସିକ ରିପୋର୍ଟ",
    hi: "मासिक रिपोर्ट",
    en: "Monthly Reports",
    gu: "માસિક રિપોર્ટ"
  },
  "Outside Company": {
    or: "ବାହାର କମ୍ପାନୀ",
    hi: "बाहरी कंपनी",
    en: "Outside Company",
    gu: "બાહ્ય કંપની"
  },
  "Company Account Book": {
    or: "କମ୍ପାନୀ ହିସାବ ବହି",
    hi: "कंपनी खाता बही",
    en: "Company Account Book",
    gu: "કંપની ખાતાવહી"
  },
  "Raw Material": {
    or: "କଞ୍ଚାମାଲ",
    hi: "कच्चा माल",
    en: "Raw Material",
    gu: "કાચો માલ"
  },
  "Manager": {
    or: "ମ୍ୟାନେଜର",
    hi: "मैनेजर",
    en: "Manager",
    gu: "મેનેજર"
  },
  "Worker Management": {
    or: "ଶ୍ରମିକ ପରିଚାଳନା",
    hi: "कर्मचारी प्रबंधन",
    en: "Worker Management",
    gu: "કામદાર વ્યવસ્થાપન"
  },
  "Work Entry": {
    or: "କାମ ଏଣ୍ଟ୍ରି",
    hi: "काम की प्रविष्टि",
    en: "Work Entry",
    gu: "કામની એન્ટ્રી"
  },
  "Worker Payments": {
    or: "ଶ୍ରମିକ ପେମେଣ୍ଟ",
    hi: "कर्मचारी भुगतान",
    en: "Worker Payments",
    gu: "કામદાર ચુકવણી"
  },
  "Income & Expenses": {
    or: "ଆୟ ଓ ଖର୍ଚ୍ଚ",
    hi: "आय और खर्च",
    en: "Income & Expenses",
    gu: "આવક અને ખર્ચ"
  },
  "Accounting Reports": {
    or: "ହିସାବ ରିପୋର୍ଟ",
    hi: "लेखा रिपोर्ट",
    en: "Accounting Reports",
    gu: "હિસાબ રિપોર્ટ"
  },
  "Worker Name": {
    or: "ଶ୍ରମିକଙ୍କ ନାମ",
    hi: "कर्मचारी का नाम",
    en: "Worker Name",
    gu: "કામદારનું નામ"
  },
  "Mobile Number": {
    or: "ମୋବାଇଲ୍ ନମ୍ବର",
    hi: "मोबाइल नंबर",
    en: "Mobile Number",
    gu: "મોબાઇલ નંબર"
  },
  "Worker Code": {
    or: "ଶ୍ରମିକ କୋଡ୍",
    hi: "कर्मचारी कोड",
    en: "Worker Code",
    gu: "કામદાર કોડ"
  },
  "Default Rate": {
    or: "ନିର୍ଦ୍ଧାରିତ ଦର",
    hi: "डिफ़ॉल्ट दर",
    en: "Default Rate",
    gu: "નક્કી કરેલો દર"
  },
  "Work Type": {
    or: "କାମର ପ୍ରକାର",
    hi: "काम का प्रकार",
    en: "Work Type",
    gu: "કામનો પ્રકાર"
  },
  "Quantity": {
    or: "ପରିମାଣ",
    hi: "मात्रा",
    en: "Quantity",
    gu: "જથ્થો"
  },
  "Rate": {
    or: "ଦର",
    hi: "दर",
    en: "Rate",
    gu: "દર"
  },
  "Total Amount": {
    or: "ମୋଟ ଟଙ୍କା",
    hi: "कुल राशि",
    en: "Total Amount",
    gu: "કુલ રકમ"
  },
  "Payment Amount": {
    or: "ପେମେଣ୍ଟ ଟଙ୍କା",
    hi: "भुगतान राशि",
    en: "Payment Amount",
    gu: "ચુકવણીની રકમ"
  },
  "Payment Method": {
    or: "ପେମେଣ୍ଟ ପ୍ରକାର",
    hi: "भुगतान का तरीका",
    en: "Payment Method",
    gu: "ચુકવણીની રીત"
  },
  "Transaction Type": {
    or: "କାରବାର ପ୍ରକାର",
    hi: "लेनदेन का प्रकार",
    en: "Transaction Type",
    gu: "વ્યવહારનો પ્રકાર"
  },
  "Category": {
    or: "ବର୍ଗ",
    hi: "श्रेणी",
    en: "Category",
    gu: "શ્રેણી"
  },
  "Amount": {
    or: "ଟଙ୍କା",
    hi: "राशि",
    en: "Amount",
    gu: "રકમ"
  },
  "Income": {
    or: "ଆୟ",
    hi: "आय",
    en: "Income",
    gu: "આવક"
  },
  "Expense": {
    or: "ଖର୍ଚ୍ଚ",
    hi: "खर्च",
    en: "Expense",
    gu: "ખર્ચ"
  },
  "Total Work Amount": {
    or: "ମୋଟ କାମ ଟଙ୍କା",
    hi: "कुल काम राशि",
    en: "Total Work Amount",
    gu: "કામની કુલ રકમ"
  },
  "Worker Due": {
    or: "ଶ୍ରମିକଙ୍କ ବାକି",
    hi: "कर्मचारी बकाया",
    en: "Worker Due",
    gu: "કામદારનું બાકી"
  },
  "Other Income": {
    or: "ଅନ୍ୟ ଆୟ",
    hi: "अन्य आय",
    en: "Other Income",
    gu: "અન્ય આવક"
  },
  "Company Expenses": {
    or: "କମ୍ପାନୀ ଖର୍ଚ୍ଚ",
    hi: "कंपनी खर्च",
    en: "Company Expenses",
    gu: "કંપની ખર્ચ"
  },
  "Cash Balance": {
    or: "ନଗଦ ବାଲାନ୍ସ",
    hi: "नकद शेष",
    en: "Cash Balance",
    gu: "રોકડ બેલેન્સ"
  },
  "Date": {
    or: "ତାରିଖ",
    hi: "तारीख",
    en: "Date",
    gu: "તારીખ"
  },
  "Worker": {
    or: "ଶ୍ରମିକ",
    hi: "कर्मचारी",
    en: "Worker",
    gu: "કામદાર"
  },
  "Note": {
    or: "ଟିପ୍ପଣୀ",
    hi: "टिप्पणी",
    en: "Note",
    gu: "નોંધ"
  },
  "Remarks": {
    or: "ବିବରଣୀ",
    hi: "विवरण",
    en: "Remarks",
    gu: "વિગત"
  },
  "Save": {
    or: "ସେଭ୍ କରନ୍ତୁ",
    hi: "सेव करें",
    en: "Save",
    gu: "સેવ કરો"
  },
  "Clear": {
    or: "ସଫା କରନ୍ତୁ",
    hi: "साफ करें",
    en: "Clear",
    gu: "સાફ કરો"
  },
  "Edit": {
    or: "ସଂଶୋଧନ",
    hi: "संपादित करें",
    en: "Edit",
    gu: "ફેરફાર"
  },
  "Delete": {
    or: "ଡିଲିଟ୍",
    hi: "हଟाएं",
    en: "Delete",
    gu: "ડિલીટ"
  },
  "Login": {
    or: "ଲଗଇନ୍",
    hi: "लॉगिन",
    en: "Login",
    gu: "લોગિન"
  },
  "Logout": {
    or: "ଲଗଆଉଟ୍",
    hi: "लॉगआउट",
    en: "Logout",
    gu: "લૉગઆઉટ"
  },
  "Language": {
    or: "ଭାଷା",
    hi: "भाषा",
    en: "Language",
    gu: "ભાષા"
  }
};


function getLanguageText(original, language) {
  const key = String(original || "").trim();

  if (LANGUAGE_TEXT[key]) {
    return LANGUAGE_TEXT[key][language] || key;
  }

  for (const [english, translations] of Object.entries(LANGUAGE_TEXT)) {
    if (Object.values(translations).includes(key)) {
      return translations[language] || english;
    }
  }

  return key;
}


function translatePage(language) {
  currentLanguage = language || "or";

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT
  );

  let node;

  while ((node = walker.nextNode())) {
    const parent = node.parentElement;

    if (!parent) continue;

    if (
      ["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA"].includes(parent.tagName)
    ) continue;

    const original = node.nodeValue;
    const trimmed = original.trim();

    if (!trimmed) continue;

    const translated = getLanguageText(trimmed, currentLanguage);

    if (translated !== trimmed) {
      const start = original.match(/^\s*/)?.[0] || "";
      const end = original.match(/\s*$/)?.[0] || "";

      node.nodeValue = start + translated + end;
    }
  }

  document.querySelectorAll("[placeholder]").forEach(el => {
    const value = el.getAttribute("placeholder");
    el.setAttribute(
      "placeholder",
      getLanguageText(value, currentLanguage)
    );
  });

  document.querySelectorAll("option").forEach(el => {
    const translated = getLanguageText(
      el.textContent,
      currentLanguage
    );

    if (translated !== el.textContent.trim()) {
      el.textContent = translated;
    }
  });

  const pageNames = {
    dashboard: "Dashboard",
    entry: "Daily Entry",
    records: "Production Records",
    reports: "Monthly Reports",
    outside: "Outside Company",
    ledger: "Company Account Book",
    rawMaterial: "Raw Material",
    manager: "Manager",
    workers: "Worker Management",
    workEntry: "Work Entry",
    workerPayments: "Worker Payments",
    finance: "Income & Expenses",
    accountReports: "Accounting Reports"
  };

  const activePage = document.querySelector(".page.active");

  if (activePage && pageNames[activePage.id]) {
    $("pageTitle").textContent = getLanguageText(
      pageNames[activePage.id],
      currentLanguage
    );
  }

  document.documentElement.lang = currentLanguage;
}


/* LANGUAGE SELECT */

const languageSelect = $("languageSelect");

if (languageSelect) {
  const savedLanguage =
    localStorage.getItem("heerGemsLanguage") || "or";

  languageSelect.value = savedLanguage;
  translatePage(savedLanguage);

  languageSelect.addEventListener("change", () => {
    const selected = languageSelect.value || "or";

    localStorage.setItem("heerGemsLanguage", selected);
    translatePage(selected);
  });
}


/* TRANSLATE NEWLY RENDERED CONTENT */

let languageObserverTimer;

const languageObserver = new MutationObserver(() => {
  clearTimeout(languageObserverTimer);

  languageObserverTimer = setTimeout(() => {
    translatePage(currentLanguage);
  }, 100);
});

languageObserver.observe(document.body, {
  childList: true,
  subtree: true
});


/* =========================================
   FINAL SETUP
========================================= */

$("workDate").value = today();
$("paymentDate").value = today();
$("financeDate").value = today();
$("accountReportMonth").value = monthNow();

console.log("HEER GEMS Production & Accounting Loaded");

/* END PART 6 */
