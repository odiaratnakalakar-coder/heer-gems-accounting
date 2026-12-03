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


/* LOGIN */

$("loginBtn").onclick = async () => {
  try {
    await signInWithEmailAndPassword(
      auth,
      $("loginEmail").value.trim(),
      $("loginPassword").value
    );
    $("loginMsg").textContent = "";
  } catch (e) {
    $("loginMsg").textContent = "Login failed: " + e.message;
  }
};

$("loginPassword").onkeydown = e => {
  if (e.key === "Enter") $("loginBtn").click();
};

$("logoutBtn").onclick = () => signOut(auth);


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

  allRecords.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  renderProduction();
}

async function loadOutside() {
  const snap = await getDocs(collection(db, OUTSIDE_COLLECTION));

  outsideRecords = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  outsideRecords.sort((a, b) => String(b.date).localeCompare(String(a.date)));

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

  rawRecords.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  renderRaw();
}

async function loadManagers() {
  const snap = await getDocs(collection(db, MANAGER_COLLECTION));

  managers = snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  managers.sort((a, b) => String(a.name).localeCompare(String(b.name)));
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
    (!search || `${r.date} ${r.department} ${r.remarks || ""}`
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
          <button class="btn light" onclick="editRecord('${r.id}')">Edit</button>
          <button class="btn red" onclick="deleteRecord('${r.id}')">Delete</button>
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
  const rows = allRecords.filter(r => String(r.date).startsWith(month));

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
      </tr>`;
  }).join("");

  const daily = {};
  rows.forEach(r => (daily[r.date] ||= []).push(r));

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

["outsideTotal", "outsideCancel", "outsideRate", "outsidePaid"]
  .forEach(id => $(id).oninput = calcOutside);

$("outsideDate").value = today();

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

  if (!$("outsideDate").value ||
      !OUTDEPTS.includes($("outsideDepartment").value) ||
      !$("outsideCompany").value.trim()) {
    return alert("Date, Department ଓ Company ଦିଅନ୍ତୁ।");
  }

  if (cancel > total || repairing > total) {
    return alert("Cancel / Repairing Total ଠାରୁ ଅଧିକ ହୋଇପାରିବ ନାହିଁ।");
  }

  if (paid > amount) return alert("Paid Amount ଅଧିକ ହୋଇଛି।");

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
    alert(e.message);
  }
};

function clearOutside() {
  $("outsideForm").reset();
  $("outsideEditId").value = "";
  $("outsideDate").value = today();
  ["outsideTotal", "outsideRepair", "outsideCancel", "outsideRate", "outsidePaid"]
    .forEach(id => $(id).value = 0);
  calcOutside();
}

$("outsideClearBtn").onclick = clearOutside;


/* OUTSIDE RECORDS */

function populateCompanyList() {
  const names = [...new Set(outsideRecords.map(r => r.company).filter(Boolean))].sort();

  $("companyList").innerHTML = names.map(n =>
    `<option value="${esc(n)}"></option>`
  ).join("");
}

function renderOutside() {
  const search = $("outsideSearch").value.toLowerCase();
  const month = $("outsideMonth").value;

  const rows = outsideRecords.filter(r =>
    (!month || String(r.date).startsWith(month)) &&
    (!search || String(r.company || "").toLowerCase().includes(search))
  );

  $("outsideRecords").innerHTML = rows.length
    ? `<div class="tablewrap"><table>
      <thead><tr>
        <th>Date</th><th>Type</th><th>Company</th><th>Department</th>
        <th>Total</th><th>Repairing</th><th>Cancel</th><th>Net</th>
        <th>Amount</th><th>Paid</th><th>Balance</th><th>Action</th>
      </tr></thead><tbody>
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
            <button class="btn light" onclick="editOutside('${r.id}')">Edit</button>
            <button class="btn red" onclick="deleteOutside('${r.id}')">Delete</button>
          </td>
        </tr>`).join("")}
      </tbody></table></div>`
    : `<p class="empty">No Outside Company Records</p>`;
}

$("outsideSearch").oninput = renderOutside;
$("outsideMonth").value = monthNow();
$("outsideMonth").onchange = renderOutside;

window.editOutside = id => {
  const r = outsideRecords.find(x => x.id === id);
  if (!r) return;

  $("outsideEditId").value = id;
  $("outsideType").value = r.type;
  $("outsideDate").value = r.date;
  $("outsideDepartment").value = r.department;
  $("outsideCompany").value = r.company;
  $("outsideTotal").value = r.totalPiece;
  $("outsideRepair").value = r.repairing;
