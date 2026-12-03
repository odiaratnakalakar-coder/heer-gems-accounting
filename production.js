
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
    manager: "Manager"
  })[page] || page;

  $("sidebar").classList.remove("open");

  if (page === "ledger") populateLedgerCompanies();
}

window.showPage = showPage;

document.querySelectorAll("[data-page]").forEach(btn => {
  btn.onclick = () => showPage(btn.dataset.page);
});

document.querySelectorAll("[data-open]").forEach(btn => {
  btn.onclick = () => showPage(btn.dataset.open);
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
  $("outsideCancel").value = r.cancelPiece;
  $("outsideRate").value = r.rate;
  $("outsidePaid").value = r.paidAmount;
  $("outsideRemarks").value = r.remarks || "";

  calcOutside();
  showPage("outside");
};

window.deleteOutside = async id => {
  if (!confirm("Delete Outside Entry?")) return;

  try {
    await deleteDoc(doc(db, OUTSIDE_COLLECTION, id));
    await loadOutside();
  } catch (e) {
    alert(e.message);
  }
};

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

  window.open("https://wa.me/?text=" + encodeURIComponent(message), "_blank");
};

window.printOutsideEntry = () => window.print();


/* COMPANY LEDGER */

function populateLedgerCompanies() {
  const type = $("ledgerType").value;
  const old = $("ledgerCompany").value;

  const names = [...new Set(
    outsideRecords.filter(r => r.type === type).map(r => r.company)
  )].sort();

  $("ledgerCompany").innerHTML =
    '<option value="">Select Company</option>' +
    names.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join("");

  if (names.includes(old)) $("ledgerCompany").value = old;
}

$("ledgerType").onchange = populateLedgerCompanies;
$("showLedgerBtn").onclick = renderLedger;
$("ledgerMonth").value = monthNow();

function renderLedger() {
  const company = $("ledgerCompany").value;
  const type = $("ledgerType").value;
  const month = $("ledgerMonth").value;

  if (!company) return alert("Select Company.");

  ledgerRows = outsideRecords.filter(r =>
    r.company === company &&
    r.type === type &&
    (!month || String(r.date).startsWith(month))
  );

  $("ledgerSubtitle").textContent = `${company} | ${type} | ${month}`;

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
    </tr>`).join("") ||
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
    </tr>`;
}

window.printLedger = () => {
  renderLedger();
  window.print();
};


/* RAW MATERIAL ENTRY */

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
].forEach(id => $(id).oninput = calcRaw);

$("rawDate").value = today();

$("rawForm").onsubmit = async e => {
  e.preventDefault();

  if (!currentUser) return;

  const id = $("rawEditId").value;
  const received = num($("rawReceived").value);
  const finished = num($("rawFinished").value);
  const receivedCarat = num($("rawReceivedCarat").value);
  const finishedCarat = num($("rawFinishedCarat").value);

  if (finished > received) {
    return alert("ତିଆରି Piece ଆସିଥିବା Piece ଠାରୁ ଅଧିକ ହୋଇପାରିବ ନାହିଁ।");
  }

  if (finishedCarat > receivedCarat) {
    return alert("ତିଆରି Carat ଆସିଥିବା Carat ଠାରୁ ଅଧିକ ହୋଇପାରିବ ନାହିଁ।");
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
    balanceCarat: Number((receivedCarat - finishedCarat).toFixed(2)),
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
    alert(e.message);
  }
};

function clearRaw() {
  $("rawForm").reset();
  $("rawEditId").value = "";
  $("rawDate").value = today();

  ["rawReceived", "rawReceivedCarat", "rawFinished",
   "rawFinishedCarat", "rawExtra"].forEach(id => $(id).value = 0);

  calcRaw();
}

$("rawClearBtn").onclick = clearRaw;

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
          <button class="btn light" onclick="editRaw('${r.id}')">Edit</button>
          <button class="btn red" onclick="deleteRaw('${r.id}')">Delete</button>
        </td>
      </tr>`).join("")
    : `<tr><td colspan="11" class="empty">No Raw Material Records</td></tr>`;
}

$("rawMonth").value = monthNow();
$("rawMonth").onchange = renderRaw;

window.editRaw = id => {
  const r = rawRecords.find(x => x.id === id);
  if (!r) return;

  $("rawEditId").value = id;
  $("rawDate").value = r.date;
  $("rawManager").value = r.manager || "";
  $("rawDepartment").value = r.department;
  $("rawReceived").value = r.receivedNumber || 0;
  $("rawReceivedCarat").value = r.receivedCarat || 0;
  $("rawFinished").value = r.finishedNumber || 0;
  $("rawFinishedCarat").value = r.finishedCarat || 0;
  $("rawExtra").value = r.extraPiece || 0;
  $("rawRemarks").value = r.remarks || "";

  calcRaw();
  showPage("rawMaterial");
};

window.deleteRaw = async id => {
  if (!confirm("Delete this Raw Material Entry?")) return;

  try {
    await deleteDoc(doc(db, RAW_COLLECTION, id));
    await loadRaw();
  } catch (e) {
    alert(e.message);
  }
};


/* MANAGER PHOTO UPLOAD */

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

async function uploadManagerPhoto(file, oldUrl = "") {
  if (!file) return oldUrl;

  const fileName = `manager_photos/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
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

  try {
    const photoURL = await uploadManagerPhoto(
      managerPhotoData,
      old?.photoURL || ""
    );

    const data = {
      name: $("managerName").value.trim(),
      department: $("managerDepartment").value,
      photoURL,
      updatedAt: serverTimestamp(),
      updatedBy: currentUser.uid
    };

    if (!data.name || !data.department) {
      return alert("Manager Name ଓ Department ଦିଅନ୍ତୁ।");
    }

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

function clearManager() {
  $("managerForm").reset();
  $("managerEditId").value = "";
  $("managerPhotoPreview").innerHTML = "";
  managerPhotoData = "";
}

$("managerClearBtn").onclick = clearManager;

function renderManagers() {
  $("managerList").innerHTML = managers.length
    ? managers.map(m => `
      <div class="manager-card">
        ${m.photoURL
          ? `<img src="${esc(m.photoURL)}" alt="Manager">`
          : `<div class="manager-photo">👤</div>`}
        <div class="manager-info">
          <b>${esc(m.name)}</b>
          <p>${esc(m.department)}</p>
          <button class="btn light" onclick="editManager('${m.id}')">Edit</button>
          <button class="btn red" onclick="deleteManager('${m.id}')">Delete</button>
        </div>
      </div>`).join("")
    : `<p class="empty">No Managers Added</p>`;
}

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

window.deleteManager = async id => {
  if (!confirm("Delete this Manager?")) return;

  try {
    await deleteDoc(doc(db, MANAGER_COLLECTION, id));
    await loadManagers();
  } catch (e) {
    alert(e.message);
  }
};


/* PRINT */

window.printEntry = () => window.print();


/* DATE / INITIAL SETTINGS */

$("todayText").textContent = new Date().toLocaleDateString("en-IN", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric"
});

$("ledgerMonth").value = monthNow();

/* =====================================================
   HEER GEMS - ACCOUNTING MANAGEMENT
   Uses existing Firebase: app, auth, db
   Do NOT initialize Firebase again.
===================================================== */

const WORKER_COLLECTION = "heer_gems_accounting_workers";
const WORK_COLLECTION = "heer_gems_accounting_work";
const PAYMENT_COLLECTION = "heer_gems_accounting_payments";
const FINANCE_COLLECTION = "heer_gems_accounting_finance";

let accountingWorkers = [];
let accountingWork = [];
let accountingPayments = [];
let accountingFinance = [];


/* ACCOUNTING PAGE NAVIGATION */

const accountingPageTitles = {
  workers: "Worker Management",
  workEntry: "Work Entry",
  workerPayments: "Worker Payments",
  finance: "Income & Expenses",
  accountReports: "Accounting Reports"
};

const originalShowPage = window.showPage;

window.showPage = function(page) {
  originalShowPage(page);

  if (accountingPageTitles[page]) {
    $("pageTitle").textContent = accountingPageTitles[page];
  }

  if (page === "workers") renderWorkers();
  if (page === "workEntry") renderWorkRecords();
  if (page === "workerPayments") renderPaymentRecords();
  if (page === "finance") renderFinanceRecords();
  if (page === "accountReports") renderAccountingReports();
};


/* LOAD ACCOUNTING DATA */

async function loadAccounting() {
  const [
    workerSnap,
    workSnap,
    paymentSnap,
    financeSnap
  ] = await Promise.all([
    getDocs(collection(db, WORKER_COLLECTION)),
    getDocs(collection(db, WORK_COLLECTION)),
    getDocs(collection(db, PAYMENT_COLLECTION)),
    getDocs(collection(db, FINANCE_COLLECTION))
  ]);

  accountingWorkers = workerSnap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  accountingWork = workSnap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  accountingPayments = paymentSnap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  accountingFinance = financeSnap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  accountingWorkers.sort((a,b) =>
    String(a.name || "").localeCompare(String(b.name || ""))
  );

  accountingWork.sort((a,b) =>
    String(b.date || "").localeCompare(String(a.date || ""))
  );

  accountingPayments.sort((a,b) =>
    String(b.date || "").localeCompare(String(a.date || ""))
  );

  accountingFinance.sort((a,b) =>
    String(b.date || "").localeCompare(String(a.date || ""))
  );

  populateAccountingWorkers();
  renderWorkers();
  renderWorkRecords();
  renderPaymentRecords();
  renderFinanceRecords();
  renderAccountingReports();
}


/* LOAD ACCOUNTING AFTER LOGIN */

onAuthStateChanged(auth, async user => {
  if (!user) return;

  try {
    await loadAccounting();
  } catch (error) {
    console.error("Accounting loading error:", error);
    alert("Accounting Data Loading Error: " + error.message);
  }
});


/* WORKER DROPDOWNS */

function populateAccountingWorkers() {
  const options =
    '<option value="">Select Worker</option>' +
    accountingWorkers.map(w => `
      <option value="${esc(w.id)}">${esc(w.name)}</option>
    `).join("");

  $("workWorker").innerHTML = options;
  $("paymentWorker").innerHTML = options;
}

function getWorker(id) {
  return accountingWorkers.find(w => w.id === id);
}


/* WORKER TOTALS */

function workerTotalWork(workerId) {
  return accountingWork
    .filter(w => w.workerId === workerId)
    .reduce((s,w) => s + num(w.amount), 0);
}

function workerTotalPaid(workerId) {
  return accountingPayments
    .filter(p => p.workerId === workerId)
    .reduce((s,p) => s + num(p.amount), 0);
}

function workerDue(workerId) {
  return workerTotalWork(workerId) - workerTotalPaid(workerId);
}


/* WORKER MANAGEMENT */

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
    await loadAccounting();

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

  const rows = accountingWorkers.filter(w =>
    `${w.name || ""} ${w.phone || ""} ${w.code || ""}`
      .toLowerCase().includes(search)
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

  populateAccountingWorkers();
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
  const hasWork = accountingWork.some(w => w.workerId === id);
  const hasPayment = accountingPayments.some(p => p.workerId === id);

  if (hasWork || hasPayment) {
    return alert(
      "ଏହି Worker ଙ୍କର Work କିମ୍ବା Payment Records ଅଛି। ପ୍ରଥମେ ସେହି Records ଯାଞ୍ଚ କରନ୍ତୁ।"
    );
  }

  if (!confirm("Delete this Worker?")) return;

  try {
    await deleteDoc(doc(db, WORKER_COLLECTION, id));
    await loadAccounting();
  } catch (error) {
    alert(error.message);
  }
};


/* WORK ENTRY CALCULATION */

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

$("workForm").onsubmit = async e => {
  e.preventDefault();

  if (!currentUser) return;

  const id = $("workEditId").value;
  const workerId = $("workWorker").value;
  const worker = getWorker(workerId);

  if (!worker) return alert("Worker Select କରନ୍ତୁ।");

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

function renderWorkRecords() {
  if (!$("workTable")) return;

  const month = $("workMonth").value;

  const rows = accountingWork.filter(w =>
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
  const w = accountingWork.find(x => x.id === id);
  if (!w) return;

  $("workEditId").value = id;
  $("workDate").value = w.date || today();
  $("workWorker").value = w.workerId;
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
    await loadAccounting();
  } catch (error) {
    alert(error.message);
  }
};


/* WORKER PAYMENTS */

$("paymentDate").value = today();

$("paymentForm").onsubmit = async e => {
  e.preventDefault();

  if (!currentUser) return;

  const id = $("paymentEditId").value;
  const workerId = $("paymentWorker").value;
  const worker = getWorker(workerId);
  const amount = num($("paymentAmount").value);

  if (!worker) return alert("Worker Select କରନ୍ତୁ।");
  if (amount <= 0) return alert("ଠିକ୍ Payment Amount ଦିଅନ୍ତୁ।");

  // Existing payment is added back while editing.
  const oldPayment = id
    ? accountingPayments.find(p => p.id === id)
    : null;

  const dueBeforePayment =
    workerDue(workerId) +
    (oldPayment && oldPayment.workerId === workerId
      ? num(oldPayment.amount)
      : 0);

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

function renderPaymentRecords() {
  if (!$("paymentTable")) return;

  $("paymentTable").innerHTML = accountingPayments.length
    ? accountingPayments.map(p => `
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
  const p = accountingPayments.find(x => x.id === id);
  if (!p) return;

  $("paymentEditId").value = id;
  $("paymentDate").value = p.date || today();
  $("paymentWorker").value = p.workerId;
  $("paymentAmount").value = p.amount || 0;
  $("paymentMethod").value = p.method || "Cash";
  $("paymentNote").value = p.note || "";

  showPage("workerPayments");
};

window.deletePayment = async id => {
  if (!confirm("Delete this Payment Record?")) return;

  try {
    await deleteDoc(doc(db, PAYMENT_COLLECTION, id));
    await loadAccounting();
  } catch (error) {
    alert(error.message);
  }
};


/* INCOME & EXPENSES */

$("financeDate").value = today();

$("financeForm").onsubmit = async e => {
  e.preventDefault();

  if (!currentUser) return;

  const id = $("financeEditId").value;
  const amount = num($("financeAmount").value);

  if (amount <= 0) return alert("ଠିକ୍ Amount ଦିଅନ୍ତୁ।");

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
    await loadAccounting();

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

function renderFinanceRecords() {
  if (!$("financeTable")) return;

  $("financeTable").innerHTML = accountingFinance.length
    ? accountingFinance.map(f => `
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
  const f = accountingFinance.find(x => x.id === id);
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
    await loadAccounting();
  } catch (error) {
    alert(error.message);
  }
};


/* ACCOUNTING REPORTS */

$("accountReportMonth").value = monthNow();
$("accountReportMonth").onchange = renderAccountingReports;

function renderAccountingReports() {
  if (!$("accountReportMonth")) return;

  const month = $("accountReportMonth").value || monthNow();

  const workRows = accountingWork.filter(w =>
    String(w.date).startsWith(month)
  );

  const paymentRows = accountingPayments.filter(p =>
    String(p.date).startsWith(month)
  );

  const financeRows = accountingFinance.filter(f =>
    String(f.date).startsWith(month)
  );

  const totalWork = sum(workRows, "amount");
  const totalPaid = sum(paymentRows, "amount");

  const income = financeRows
    .filter(f => f.type === "income")
    .reduce((s,f) => s + num(f.amount), 0);

  const expense = financeRows
    .filter(f => f.type === "expense")
    .reduce((s,f) => s + num(f.amount), 0);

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


/* INITIAL ACCOUNTING DATE SETTINGS */

$("workDate").value = today();
$("paymentDate").value = today();
$("financeDate").value = today();
$("accountReportMonth").value = monthNow();

/* END ACCOUNTING MANAGEMENT */
document.querySelectorAll("[data-page]").forEach(btn => {
  btn.onclick = () => window.showPage(btn.dataset.page);
});

document.querySelectorAll("[data-open]").forEach(btn => {
  btn.onclick = () => window.showPage(btn.dataset.open);
});
