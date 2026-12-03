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


/* FIREBASE CONFIG */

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


/* COLLECTIONS */

const COLLECTION = "heer_gems_production_daily";
const OUTSIDE_COLLECTION = "heer_gems_outside_company";
const RAW_COLLECTION = "heer_gems_raw_material_daily";
const MANAGER_COLLECTION = "heer_gems_managers";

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
  "Talia", "Pel", "Mathal", "Table", "Russian"
];

const DEPT = {
  Talia: "ତଳିଆ",
  Pel: "ପେଲ୍",
  Mathal: "ମଥାଳ",
  Table: "ଟେବୁଲ୍",
  Russian: "ରଶିଆନ୍"
};

let currentUser = null;
let allRecords = [];
let outsideRecords = [];
let rawRecords = [];
let managers = [];
let managerPhotoData = "";
let ledgerRows = [];


/* COMMON */

const $ = id => document.getElementById(id);

const num = v => Math.max(0, Number(v) || 0);

const fmt = v => num(v).toLocaleString("en-IN");

const money = v => "₹" + num(v).toFixed(2);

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

function dateDisplay(v) {
  if (!v) return "";
  const p = String(v).split("-");
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : v;
}

function toISO(v) {
  const m = String(v || "").match(
    /^(\d{2})\/(\d{2})\/(\d{4})$/
  );

  if (!m) return "";

  const d = new Date(+m[3], +m[2] - 1, +m[1]);

  if (
    d.getFullYear() !== +m[3] ||
    d.getMonth() !== +m[2] - 1 ||
    d.getDate() !== +m[1]
  ) return "";

  return `${m[3]}-${m[2]}-${m[1]}`;
}

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function sum(rows, key) {
  return rows.reduce((s, r) => s + num(r[key]), 0);
}


/* PAGE NAVIGATION */

function showPage(page) {
  document.querySelectorAll(".page").forEach(el => {
    el.classList.toggle("active", el.id === page);
  });

  document.querySelectorAll("[data-page]").forEach(el => {
    el.classList.toggle("active", el.dataset.page === page);
  });

  $("pageTitle").textContent = ({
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
  })[page] || page;

  $("sidebar").classList.remove("open");

  if (page === "ledger") populateLedgerCompanies();
}

window.showPage = showPage;

document.querySelectorAll("[data-page]").forEach(btn => {
  btn.onclick = () => window.showPage(btn.dataset.page);
});

document.querySelectorAll("[data-open]").forEach(btn => {
  btn.onclick = () => window.showPage(btn.dataset.open);
});

$("menuToggle").onclick = () => {
  $("sidebar").classList.toggle("open");
};


/* LOGIN — ROBUST HANDLER + VISIBLE DIAGNOSTICS */

const loginBtn = $("loginBtn");
const loginMsg = $("loginMsg");
const loginEmail = $("loginEmail");
const loginPassword = $("loginPassword");

if (loginMsg) {
  loginMsg.textContent = "Ready. Email ଓ Password ଦେଇ Login କରନ୍ତୁ।";
}

if (loginBtn && loginEmail && loginPassword) {
  loginBtn.type = "button";

  loginBtn.addEventListener("click", async (event) => {
    event.preventDefault();

    const email = loginEmail.value.trim();
    const password = loginPassword.value;

    if (!email || !password) {
      if (loginMsg) loginMsg.textContent = "Email ଓ Password ଦିଅନ୍ତୁ।";
      return;
    }

    loginBtn.disabled = true;
    loginBtn.textContent = "Please wait...";

    if (loginMsg) {
      loginMsg.textContent = "Firebase Authentication ସହିତ ଯୋଡ଼ାଯାଉଛି...";
    }

    try {
      await signInWithEmailAndPassword(auth, email, password);

      if (loginMsg) {
        loginMsg.textContent = "Login successful. Dashboard ଖୋଲୁଛି...";
      }

    } catch (error) {
      console.error("HEER GEMS Login Error:", error);

      const code = error && error.code
        ? " (" + error.code + ")"
        : "";

      if (loginMsg) {
        loginMsg.textContent = "Login failed" + code + ": " +
          (error && error.message ? error.message : "Unknown error");
      }

    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = "Login";
    }
  });

  loginPassword.addEventListener("keydown", event => {
    if (event.key === "Enter") loginBtn.click();
  });

} else {
  console.error("HEER GEMS: Login HTML elements are missing.");

  if (loginMsg) {
    loginMsg.textContent = "Login form ମିଳୁନାହିଁ। production.html ଯାଞ୍ଚ କରନ୍ତୁ।";
  }
}

$("logoutBtn").onclick = () => signOut(auth);


/* JAVASCRIPT ERROR HANDLING */

window.addEventListener("error", event => {
  console.error("HEER GEMS JavaScript Error:", event.error || event.message);

  if (loginMsg && !currentUser) {
    loginMsg.textContent =
      "JavaScript Error: " + (event.message || "Unknown error");
  }
});

window.addEventListener("unhandledrejection", event => {
  console.error("HEER GEMS Promise Error:", event.reason);

  if (loginMsg && !currentUser) {
    loginMsg.textContent = "System Error: " +
      (event.reason && event.reason.message
        ? event.reason.message
        : String(event.reason));
  }
});


/* AUTH STATE */

onAuthStateChanged(auth, async user => {
  currentUser = user;

  $("loginScreen").classList.toggle("hidden", !!user);
  $("appScreen").classList.toggle("hidden", !user);

  if (!user) return;

  $("userEmail").textContent = user.email || "";

  try {
    await Promise.all([
      loadProduction(),
      loadOutside(),
      loadRaw(),
      loadManagers()
    ]);

  } catch (e) {
    alert("Data loading error: " + e.message);
  }
});


/* LOAD DATA */

async function loadProduction() {
  const snap = await getDocs(collection(db, COLLECTION));

  allRecords = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  allRecords.sort((a, b) =>
    String(b.date).localeCompare(String(a.date))
  );

  renderProduction();
}

async function loadOutside() {
  const snap = await getDocs(collection(db, OUTSIDE_COLLECTION));

  outsideRecords = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  outsideRecords.sort((a, b) =>
    String(b.date).localeCompare(String(a.date))
  );

  renderOutside();
  populateCompanyList();
  populateLedgerCompanies();
}

async function loadRaw() {
  const snap = await getDocs(collection(db, RAW_COLLECTION));

  rawRecords = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  rawRecords.sort((a, b) =>
    String(b.date).localeCompare(String(a.date))
  );

  renderRaw();
}

async function loadManagers() {
  const snap = await getDocs(collection(db, MANAGER_COLLECTION));

  managers = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  managers.sort((a, b) =>
    String(a.name).localeCompare(String(b.name))
  );

  renderManagers();
}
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


window.deleteRecord = async id => {
  if (!confirm("Delete this record?")) return;

  try {
    await deleteDoc(doc(db, COLLECTION, id));
    await loadProduction();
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
      </tr>`;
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
            onclick="editRecord('${r.id}')">
            Edit
          </button>

          <button class="btn red"
            onclick="deleteRecord('${r.id}')">
            Delete
          </button>
        </td>
      </tr>`).join("")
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

  $("reportTitle").textContent =
    "Monthly Report — " + month;

  $("monthKarigar").textContent =
    fmt(sum(rows, "karigar"));

  $("monthProduction").textContent =
    fmt(sum(rows, "production"));

  $("monthRepairing").textContent =
    fmt(sum(rows, "ripening"));

  $("monthCancel").textContent =
    fmt(sum(rows, "cancel"));


  $("monthlyDeptTable").innerHTML =
    DEPARTMENTS.map(department => {

      const list = rows.filter(r =>
        r.department === department
      );

      return `
        <tr>
          <td>${esc(department)}</td>
          <td>${fmt(sum(list, "karigar"))}</td>
          <td>${fmt(sum(list, "production"))}</td>
          <td>${fmt(sum(list, "ripening"))}</td>
          <td>${fmt(sum(list, "cancel"))}</td>
        </tr>`;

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
      </tr>`).join("") ||

    `<tr><td colspan="5" class="empty">No Records</td></tr>`;
}

$("refreshReportBtn").onclick = renderMonthly;

$("reportMonth").onchange = renderMonthly;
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


/* INPUT CALCULATION */

[
  "outsideTotal",
  "outsideCancel",
  "outsideRate",
  "outsidePaid"
].forEach(id => {
  $(id).oninput = calcOutside;
});


$("outsideDate").value = today();


/* OUTSIDE COMPANY FORM */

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
    repairing: repairing,
    cancelPiece: cancel,
    netPiece: net,

    rate: rate,
    totalAmount: amount,
    paidAmount: paid,
    balance: amount - paid,

    remarks: $("outsideRemarks").value.trim(),

    updatedAt: serverTimestamp(),
    updatedBy: currentUser.uid
  };

  try {
    if (id) {
      await updateDoc(
        doc(db, OUTSIDE_COLLECTION, id),
        data
      );
    } else {
      data.createdAt = serverTimestamp();
      data.createdBy = currentUser.uid;

      await addDoc(
        collection(db, OUTSIDE_COLLECTION),
        data
      );
    }

    clearOutside();
    await loadOutside();

    alert("Outside Entry Saved.");

  } catch (e) {
    alert(e.message);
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


/* COMPANY LIST */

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


/* OUTSIDE COMPANY RECORDS */

function renderOutside() {
  const search = $("outsideSearch").value.toLowerCase();
  const month = $("outsideMonth").value;

  const rows = outsideRecords.filter(r =>
    (!month || String(r.date).startsWith(month)) &&
    (
      !search ||
      String(r.company || "").toLowerCase().includes(search)
    )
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

                <td>
                  ${r.type === "OUT" ? "Work Out" : "Work In"}
                </td>

                <td>${esc(r.company)}</td>

                <td>
                  ${esc(DEPT[r.department] || r.department)}
                </td>

                <td>${fmt(r.totalPiece)}</td>
                <td>${fmt(r.repairing)}</td>
                <td>${fmt(r.cancelPiece)}</td>
                <td>${fmt(r.netPiece)}</td>

                <td>${money(r.totalAmount)}</td>
                <td>${money(r.paidAmount)}</td>
                <td>${money(r.balance)}</td>

                <td>
                  <button
                    class="btn light"
                    onclick="editOutside('${r.id}')">
                    Edit
                  </button>

                  <button
                    class="btn red"
                    onclick="deleteOutside('${r.id}')">
                    Delete
                  </button>
                </td>
              </tr>
            `).join("")}
          </tbody>

        </table>
      </div>
    `
    : `<p class="empty">No Outside Company Records</p>`;
}


/* SEARCH AND MONTH FILTER */

$("outsideSearch").oninput = renderOutside;

$("outsideMonth").value = monthNow();

$("outsideMonth").onchange = renderOutside;


/* EDIT OUTSIDE RECORD */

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

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
};


/* DELETE OUTSIDE RECORD */

window.deleteOutside = async id => {
  if (!confirm("Are you sure you want to delete this record?")) {
    return;
  }

  try {
    await deleteDoc(
      doc(db, OUTSIDE_COLLECTION, id)
    );

    await loadOutside();

    alert("Outside Record Deleted.");

  } catch (e) {
    alert(e.message);
  }
};
/* =====================================
   COMPANY ACCOUNT BOOK (LEDGER)
===================================== */


/* POPULATE COMPANY NAMES */

function populateLedgerCompanies() {
  const select = $("ledgerCompany");

  if (!select) return;

  const names = [
    ...new Set(
      outsideRecords
        .map(r => r.company)
        .filter(Boolean)
    )
  ].sort();

  const oldValue = select.value;

  select.innerHTML =
    `<option value="">Select Company</option>` +
    names.map(name => `
      <option value="${esc(name)}">${esc(name)}</option>
    `).join("");

  if (names.includes(oldValue)) {
    select.value = oldValue;
  }
}


/* LOAD LEDGER */

function renderLedger() {
  const company = $("ledgerCompany")?.value || "";
  const from = $("ledgerFrom")?.value || "";
  const to = $("ledgerTo")?.value || "";

  ledgerRows = outsideRecords.filter(r => {
    if (company && r.company !== company) return false;
    if (from && r.date < from) return false;
    if (to && r.date > to) return false;

    return true;
  });

  ledgerRows.sort((a, b) =>
    String(a.date).localeCompare(String(b.date))
  );

  const totalPiece = sum(ledgerRows, "netPiece");
  const totalAmount = sum(ledgerRows, "totalAmount");
  const totalPaid = sum(ledgerRows, "paidAmount");
  const totalBalance = sum(ledgerRows, "balance");

  if ($("ledgerTotalPiece"))
    $("ledgerTotalPiece").textContent = fmt(totalPiece);

  if ($("ledgerTotalAmount"))
    $("ledgerTotalAmount").textContent = money(totalAmount);

  if ($("ledgerTotalPaid"))
    $("ledgerTotalPaid").textContent = money(totalPaid);

  if ($("ledgerTotalBalance"))
    $("ledgerTotalBalance").textContent = money(totalBalance);


  const table = $("ledgerTable");

  if (!table) return;

  table.innerHTML = ledgerRows.length
    ? ledgerRows.map(r => `
      <tr>
        <td>${dateDisplay(r.date)}</td>
        <td>${esc(r.company)}</td>
        <td>${esc(r.department)}</td>
        <td>${fmt(r.totalPiece)}</td>
        <td>${fmt(r.cancelPiece)}</td>
        <td>${fmt(r.netPiece)}</td>
        <td>${money(r.rate)}</td>
        <td>${money(r.totalAmount)}</td>
        <td>${money(r.paidAmount)}</td>
        <td>${money(r.balance)}</td>
      </tr>
    `).join("")
    : `<tr><td colspan="10" class="empty">No Ledger Records</td></tr>`;
}


/* LEDGER FILTER BUTTONS */

if ($("ledgerCompany")) {
  $("ledgerCompany").onchange = renderLedger;
}

if ($("ledgerFrom")) {
  $("ledgerFrom").onchange = renderLedger;
}

if ($("ledgerTo")) {
  $("ledgerTo").onchange = renderLedger;
}

if ($("ledgerFilterBtn")) {
  $("ledgerFilterBtn").onclick = renderLedger;
}

if ($("ledgerClearBtn")) {
  $("ledgerClearBtn").onclick = () => {
    if ($("ledgerCompany")) $("ledgerCompany").value = "";
    if ($("ledgerFrom")) $("ledgerFrom").value = "";
    if ($("ledgerTo")) $("ledgerTo").value = "";

    renderLedger();
  };
}


/* LEDGER PRINT */

if ($("ledgerPrintBtn")) {
  $("ledgerPrintBtn").onclick = () => {
    const company = $("ledgerCompany")?.value || "All Companies";

    const rows = ledgerRows.map(r => `
      <tr>
        <td>${dateDisplay(r.date)}</td>
        <td>${esc(r.company)}</td>
        <td>${esc(r.department)}</td>
        <td>${fmt(r.netPiece)}</td>
        <td>${money(r.totalAmount)}</td>
        <td>${money(r.paidAmount)}</td>
        <td>${money(r.balance)}</td>
      </tr>
    `).join("");

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Company Account Book</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 20px;
          }
          h2, p {
            text-align: center;
          }
          table {
            width: 100%;
            border-collapse: collapse;
          }
          th, td {
            border: 1px solid #555;
            padding: 7px;
            text-align: center;
          }
          th {
            background: #eee;
          }
          @media print {
            body { padding: 0; }
          }
        </style>
      </head>
      <body>
        <h2>HEER GEMS</h2>
        <h3>Company Account Book</h3>
        <p>${esc(company)}</p>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Company</th>
              <th>Department</th>
              <th>Net Piece</th>
              <th>Amount</th>
              <th>Paid</th>
              <th>Balance</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <script>
          window.onload = function() {
            window.print();
          };
        <\/script>
      </body>
      </html>
    `;

    const w = window.open("", "_blank");

    if (!w) {
      alert("Please allow pop-ups for printing.");
      return;
    }

    w.document.write(html);
    w.document.close();
  };
}


/* =====================================
   RAW MATERIAL MANAGEMENT
===================================== */


/* RAW MATERIAL FORM DEFAULT DATE */

if ($("rawDate")) {
  $("rawDate").value = today();
}


/* RAW MATERIAL CALCULATION */

function calcRawMaterial() {
  const received = num($("rawReceived")?.value);
  const receivedCarat = num($("rawReceivedCarat")?.value);

  const finished = num($("rawFinished")?.value);
  const finishedCarat = num($("rawFinishedCarat")?.value);

  const extra = num($("rawExtra")?.value);

  const balance = received - finished + extra;
  const balanceCarat = receivedCarat - finishedCarat;

  if ($("rawBalance")) {
    $("rawBalance").textContent = fmt(balance);
  }

  if ($("rawBalanceCarat")) {
    $("rawBalanceCarat").textContent = balanceCarat.toFixed(2);
  }

  return {
    balance,
    balanceCarat
  };
}


/* RAW INPUT EVENTS */

[
  "rawReceived",
  "rawReceivedCarat",
  "rawFinished",
  "rawFinishedCarat",
  "rawExtra"
].forEach(id => {
  if ($(id)) {
    $(id).oninput = calcRawMaterial;
  }
});


/* RAW MATERIAL SAVE */

if ($("rawForm")) {
  $("rawForm").onsubmit = async e => {
    e.preventDefault();

    if (!currentUser) return;

    const id = $("rawEditId")?.value || "";

    const calculation = calcRawMaterial();

    const data = {
      date: $("rawDate").value,
      manager: $("rawManager").value,
      department: $("rawDepartment").value,

      received: num($("rawReceived").value),
      receivedCarat: num($("rawReceivedCarat").value),

      finished: num($("rawFinished").value),
      finishedCarat: num($("rawFinishedCarat").value),

      extra: num($("rawExtra").value),

      balance: calculation.balance,
      balanceCarat: calculation.balanceCarat,

      remarks: $("rawRemarks")?.value.trim() || "",

      updatedAt: serverTimestamp(),
      updatedBy: currentUser.uid
    };

    if (!data.date || !data.manager || !data.department) {
      alert("Date, Manager ଓ Department ଦିଅନ୍ତୁ।");
      return;
    }

    try {
      if (id) {
        await updateDoc(
          doc(db, RAW_COLLECTION, id),
          data
        );
      } else {
        data.createdAt = serverTimestamp();
        data.createdBy = currentUser.uid;

        await addDoc(
          collection(db, RAW_COLLECTION),
          data
        );
      }

      clearRawForm();
      await loadRaw();

      alert("Raw Material Saved.");

    } catch (error) {
      alert(error.message);
    }
  };
}


/* CLEAR RAW FORM */

function clearRawForm() {
  if (!$("rawForm")) return;

  $("rawForm").reset();

  if ($("rawEditId")) $("rawEditId").value = "";

  if ($("rawDate")) $("rawDate").value = today();

  [
    "rawReceived",
    "rawReceivedCarat",
    "rawFinished",
    "rawFinishedCarat",
    "rawExtra"
  ].forEach(id => {
    if ($(id)) $(id).value = 0;
  });

  calcRawMaterial();
}

if ($("rawClearBtn")) {
  $("rawClearBtn").onclick = clearRawForm;
}


/* RAW MATERIAL RECORDS */

function renderRaw() {
  if (!$("rawTable")) return;

  const month = $("rawMonth")?.value || "";

  const rows = rawRecords.filter(r =>
    !month || String(r.date).startsWith(month)
  );

  $("rawTable").innerHTML = rows.length
    ? rows.map(r => `
      <tr>
        <td>${dateDisplay(r.date)}</td>
        <td>${esc(r.manager)}</td>
        <td>${esc(r.department)}</td>

        <td>${fmt(r.received)}</td>
        <td>${fmt(r.receivedCarat)}</td>

        <td>${fmt(r.finished)}</td>
        <td>${fmt(r.finishedCarat)}</td>

        <td>${fmt(r.extra)}</td>

        <td>${fmt(r.balance)}</td>
        <td>${fmt(r.balanceCarat)}</td>

        <td>
          <button class="btn light"
            onclick="editRaw('${r.id}')">
            Edit
          </button>

          <button class="btn red"
            onclick="deleteRaw('${r.id}')">
            Delete
          </button>
        </td>
      </tr>
    `).join("")
    : `<tr><td colspan="11" class="empty">No Raw Material Records</td></tr>`;
}


/* RAW MONTH FILTER */

if ($("rawMonth")) {
  $("rawMonth").value = monthNow();
  $("rawMonth").onchange = renderRaw;
}


/* EDIT RAW MATERIAL */

window.editRaw = id => {
  const r = rawRecords.find(x => x.id === id);

  if (!r) return;

  $("rawEditId").value = id;
  $("rawDate").value = r.date || today();

  $("rawManager").value = r.manager || "";
  $("rawDepartment").value = r.department || "";

  $("rawReceived").value = r.received || 0;
  $("rawReceivedCarat").value = r.receivedCarat || 0;

  $("rawFinished").value = r.finished || 0;
  $("rawFinishedCarat").value = r.finishedCarat || 0;

  $("rawExtra").value = r.extra || 0;

  if ($("rawRemarks")) {
    $("rawRemarks").value = r.remarks || "";
  }

  calcRawMaterial();

  showPage("rawMaterial");
};


/* DELETE RAW MATERIAL */

window.deleteRaw = async id => {
  if (!confirm("Delete this Raw Material record?")) return;

  try {
    await deleteDoc(
      doc(db, RAW_COLLECTION, id)
    );

    await loadRaw();

    alert("Raw Material Record Deleted.");

  } catch (error) {
    alert(error.message);
  }
};
/* =====================================
   MANAGER MANAGEMENT
===================================== */


/* MANAGER PHOTO PREVIEW */

if ($("managerPhoto")) {
  $("managerPhoto").onchange = event => {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("ଦୟାକରି Image File ଚୟନ କରନ୍ତୁ।");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Photo 5 MB ଠାରୁ କମ୍ ରଖନ୍ତୁ।");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = e => {
      managerPhotoData = e.target.result;

      if ($("managerPreview")) {
        $("managerPreview").src = managerPhotoData;
        $("managerPreview").style.display = "block";
      }
    };

    reader.readAsDataURL(file);
  };
}


/* UPLOAD MANAGER PHOTO */

async function uploadManagerPhoto(file) {
  if (!file) return "";

  const fileName =
    "manager_" + Date.now() + "_" +
    file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

  const storageRef = ref(
    storage,
    "heer_gems_managers/" + fileName
  );

  await uploadBytes(storageRef, file);

  return await getDownloadURL(storageRef);
}


/* MANAGER FORM SAVE */

if ($("managerForm")) {
  $("managerForm").onsubmit = async event => {
    event.preventDefault();

    if (!currentUser) return;

    const id = $("managerEditId")?.value || "";

    const name = $("managerName")?.value.trim() || "";
    const mobile = $("managerMobile")?.value.trim() || "";
    const department = $("managerDepartment")?.value || "";
    const address = $("managerAddress")?.value.trim() || "";
    const remarks = $("managerRemarks")?.value.trim() || "";

    if (!name) {
      alert("Manager Name ଦିଅନ୍ତୁ।");
      return;
    }

    const photoInput = $("managerPhoto");
    const photoFile = photoInput?.files?.[0] || null;

    try {
      let photoURL = "";

      const oldManager = managers.find(m => m.id === id);

      if (photoFile) {
        photoURL = await uploadManagerPhoto(photoFile);
      } else if (oldManager) {
        photoURL = oldManager.photo || "";
      }

      const data = {
        name,
        mobile,
        department,
        address,
        remarks,
        photo: photoURL,
        updatedAt: serverTimestamp(),
        updatedBy: currentUser.uid
      };

      if (id) {
        await updateDoc(
          doc(db, MANAGER_COLLECTION, id),
          data
        );
      } else {
        data.createdAt = serverTimestamp();
        data.createdBy = currentUser.uid;

        await addDoc(
          collection(db, MANAGER_COLLECTION),
          data
        );
      }

      clearManagerForm();
      await loadManagers();

      alert("Manager Saved Successfully.");

    } catch (error) {
      console.error("Manager Save Error:", error);
      alert("Manager Save Error: " + error.message);
    }
  };
}


/* CLEAR MANAGER FORM */

function clearManagerForm() {
  if (!$("managerForm")) return;

  $("managerForm").reset();

  if ($("managerEditId")) {
    $("managerEditId").value = "";
  }

  managerPhotoData = "";

  if ($("managerPreview")) {
    $("managerPreview").src = "";
    $("managerPreview").style.display = "none";
  }
}

if ($("managerClearBtn")) {
  $("managerClearBtn").onclick = clearManagerForm;
}


/* RENDER MANAGER LIST */

function renderManagers() {
  const container = $("managerList");

  if (!container) return;

  const search =
    $("managerSearch")?.value.toLowerCase() || "";

  const rows = managers.filter(m => {
    const text = [
      m.name,
      m.mobile,
      m.department,
      m.address
    ].join(" ").toLowerCase();

    return !search || text.includes(search);
  });

  container.innerHTML = rows.length
    ? rows.map(m => `
      <div class="manager-card">

        <div class="manager-photo">
          ${
            m.photo
              ? `<img src="${esc(m.photo)}"
                   alt="${esc(m.name)}"
                   loading="lazy">`
              : `<div class="no-photo">No Photo</div>`
          }
        </div>

        <div class="manager-info">
          <h3>${esc(m.name)}</h3>

          <p>Mobile: ${esc(m.mobile || "-")}</p>

          <p>Department: ${esc(m.department || "-")}</p>

          <p>Address: ${esc(m.address || "-")}</p>

          <p>Remarks: ${esc(m.remarks || "-")}</p>

          <div class="manager-actions">

            <button
              class="btn light"
              onclick="editManager('${m.id}')">
              Edit
            </button>

            <button
              class="btn red"
              onclick="deleteManager('${m.id}')">
              Delete
            </button>

          </div>
        </div>

      </div>
    `).join("")
    : `<p class="empty">No Manager Found</p>`;
}


/* MANAGER SEARCH */

if ($("managerSearch")) {
  $("managerSearch").oninput = renderManagers;
}


/* EDIT MANAGER */

window.editManager = id => {
  const m = managers.find(x => x.id === id);

  if (!m) return;

  $("managerEditId").value = id;
  $("managerName").value = m.name || "";
  $("managerMobile").value = m.mobile || "";
  $("managerDepartment").value = m.department || "";
  $("managerAddress").value = m.address || "";
  $("managerRemarks").value = m.remarks || "";

  if ($("managerPreview")) {
    if (m.photo) {
      $("managerPreview").src = m.photo;
      $("managerPreview").style.display = "block";
    } else {
      $("managerPreview").style.display = "none";
    }
  }

  showPage("manager");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
};


/* DELETE MANAGER */

window.deleteManager = async id => {
  if (!confirm("Are you sure you want to delete this Manager?")) {
    return;
  }

  try {
    await deleteDoc(
      doc(db, MANAGER_COLLECTION, id)
    );

    await loadManagers();

    alert("Manager Deleted Successfully.");

  } catch (error) {
    alert(error.message);
  }
};
