// HEER GEMS - Production & Accounting Management
// Firebase Web SDK 10.12.2

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
  getFirestore, collection, addDoc, updateDoc, deleteDoc, doc,
  onSnapshot, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import {
  getStorage, ref as storageRef, uploadBytes, getDownloadURL
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

// FIREBASE CONFIG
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

const COLLECTIONS = {
  production: "productionEntries",
  outside: "outsideEntries",
  raw: "rawMaterialEntries",
  managers: "managers",
  workers: "workers",
  work: "workEntries",
  payments: "workerPayments",
  finance: "financeEntries"
};

const state = {
  production: [],
  outside: [],
  raw: [],
  managers: [],
  workers: [],
  work: [],
  payments: [],
  finance: [],
  unsubs: []
};

const $ = id => document.getElementById(id);
const val = id => $(id)?.value?.trim() ?? "";
const num = id => Number($(id)?.value || 0);

const money = n => "₹" + Number(n || 0).toLocaleString("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[c]));

const todayISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

const monthNow = () => todayISO().slice(0, 7);

const dateDisplay = iso => {
  if (!iso) return "";
  const p = iso.split("-");
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : iso;
};

const toISO = value => {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const p = value.split("/");
  return p.length === 3
    ? `${p[2]}-${p[1].padStart(2,"0")}-${p[0].padStart(2,"0")}`
    : "";
};

const stamp = () => ({ updatedAt: serverTimestamp() });
const notify = message => window.alert(message);

const setText = (id, value) => {
  if ($(id)) $(id).textContent = value;
};

const setHTML = (id, value) => {
  if ($(id)) $(id).innerHTML = value;
};

// DEFAULT DATES
function setDefaults() {
  const today = todayISO();
  const month = monthNow();

  const dateIds = [
    "outsideDate", "rawDate", "workDate", "paymentDate",
    "financeDate", "dailyPrintDate", "printFromDate", "printToDate"
  ];

  dateIds.forEach(id => {
    if ($(id) && !$(id).value) $(id).value = today;
  });

  [
    "recordMonth", "reportMonth", "rawMonth",
    "workMonth", "accountReportMonth"
  ].forEach(id => {
    if ($(id) && !$(id).value) $(id).value = month;
  });

  if ($("entryDate") && !$("entryDate").value) {
    $("entryDate").value = dateDisplay(today);
  }

  setText("todayText", "Today: " + dateDisplay(today));
}

// LOGIN
$("loginBtn")?.addEventListener("click", async () => {
  const email = val("loginEmail");
  const password = $("loginPassword")?.value || "";

  if (!email || !password) {
    return setText("loginMsg", "Email ଓ Password ଦିଅନ୍ତୁ");
  }

  $("loginBtn").disabled = true;
  setText("loginMsg", "Please wait...");

  try {
    await signInWithEmailAndPassword(auth, email, password);
    setText("loginMsg", "");
  } catch (e) {
    setText("loginMsg", e.message);
  } finally {
    $("loginBtn").disabled = false;
  }
});

// LOGOUT
$("logoutBtn")?.addEventListener("click", async () => {
  if (confirm("Logout କରିବେ କି?")) {
    try {
      await signOut(auth);
    } catch (e) {
      notify(e.message);
    }
  }
});

// AUTH STATE
onAuthStateChanged(auth, user => {
  if (user) {
    $("loginScreen")?.classList.add("hidden");
    $("appScreen")?.classList.remove("hidden");

    setText("userEmail", user.email || "");
    setDefaults();
    startAllListeners();

  } else {
    $("loginScreen")?.classList.remove("hidden");
    $("appScreen")?.classList.add("hidden");

    stopAllListeners();

    Object.keys(state).forEach(k => {
      if (Array.isArray(state[k])) state[k] = [];
    });
  }
});

// NAVIGATION
function openPage(page) {
  document.querySelectorAll(".page").forEach(p => {
    p.classList.remove("active");
  });

  $(page)?.classList.add("active");

  document.querySelectorAll("[data-page]").forEach(b => {
    b.classList.toggle("active", b.dataset.page === page);
  });

  const menuButton = document.querySelector(`[data-page="${page}"]`);

  setText("pageTitle", menuButton?.textContent.trim() || page);

  $("sidebar")?.classList.remove("open");

  renderAll();
}

document.querySelectorAll("[data-page], [data-open]").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.page || button.dataset.open);
  });
});

$("menuToggle")?.addEventListener("click", () => {
  $("sidebar")?.classList.toggle("open");
});

// FIRESTORE LISTENERS
function stopAllListeners() {
  state.unsubs.forEach(unsub => {
    try { unsub(); } catch (_) {}
  });
  state.unsubs = [];
}

function startAllListeners() {
  stopAllListeners();

  Object.entries(COLLECTIONS).forEach(([key, collectionName]) => {
    const unsub = onSnapshot(
      collection(db, collectionName),
      snapshot => {
        state[key] = snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        }));
        renderAll();
      },
      error => {
        console.error(`Firestore ${collectionName}:`, error);
        notify(`${collectionName}: ${error.message}`);
      }
    );

    state.unsubs.push(unsub);
  });
}

function renderAll() {
  renderDashboard();
  renderProductionRecords();
  renderProductionReport();
  renderOutside();
  renderCompanyOptions();
  renderLedger();
  renderRaw();
  renderManagers();
  renderWorkerOptions();
  renderWorkers();
  renderWork();
  renderPayments();
  renderFinance();
  renderAccountingReports();
}

// COMMON FIRESTORE FUNCTIONS
async function saveRecord(collectionName, id, data) {
  if (id) {
    await updateDoc(doc(db, collectionName, id), {
      ...data,
      ...stamp()
    });
  } else {
    await addDoc(collection(db, collectionName), {
      ...data,
      createdAt: serverTimestamp(),
      ...stamp()
    });
  }
}

async function removeRecord(collectionName, id, label = "record") {
  if (!id || !confirm(`ଏହି ${label} Delete କରିବେ କି?`)) return;

  try {
    await deleteDoc(doc(db, collectionName, id));
    notify("Deleted successfully");
  } catch (e) {
    notify("Delete Error: " + e.message);
  }
}

function rowActions(type, id) {
  return `
    <button type="button" onclick="editRecord('${type}','${id}')">Edit</button>
    <button type="button" onclick="removeRecordUI('${type}','${id}')">Delete</button>
  `;
}

const collectionForType = {
  production: COLLECTIONS.production,
  outside: COLLECTIONS.outside,
  raw: COLLECTIONS.raw,
  manager: COLLECTIONS.managers,
  worker: COLLECTIONS.workers,
  work: COLLECTIONS.work,
  payment: COLLECTIONS.payments,
  finance: COLLECTIONS.finance
};

const stateForType = {
  production: "production",
  outside: "outside",
  raw: "raw",
  manager: "managers",
  worker: "workers",
  work: "work",
  payment: "payments",
  finance: "finance"
};

window.removeRecordUI = (type, id) => {
  removeRecord(collectionForType[type], id, type);
};

window.editRecord = (type, id) => {
  const item = (state[stateForType[type]] || []).find(x => x.id === id);
  if (!item) return;

  const map = {
    production: ["entry", "editId"],
    outside: ["outside", "outsideEditId"],
    raw: ["rawMaterial", "rawEditId"],
    manager: ["manager", "managerEditId"],
    worker: ["workers", "workerEditId"],
    work: ["workEntry", "workEditId"],
    payment: ["workerPayments", "paymentEditId"],
    finance: ["finance", "financeEditId"]
  };

  const [page, hiddenId] = map[type];
  $(hiddenId).value = id;

  const fields = {
    production: {
      entryDate: item.date,
      department: item.department,
      karigar: item.karigar,
      production: item.production,
      ripening: item.repairing,
      cancel: item.cancel,
      remarks: item.remarks
    },
    outside: {
      outsideType: item.type,
      outsideDate: item.date,
      outsideDepartment: item.department,
      outsideCompany: item.company,
      outsideTotal: item.total,
      outsideRepair: item.repairing,
      outsideCancel: item.cancel,
      outsideRate: item.rate,
      outsidePaid: item.paid,
      outsideRemarks: item.remarks
    },
    raw: {
      rawDate: item.date,
      rawManager: item.manager,
      rawDepartment: item.department,
      rawReceived: item.received,
      rawReceivedCarat: item.receivedCarat,
      rawFinished: item.finished,
      rawFinishedCarat: item.finishedCarat,
      rawExtra: item.extra,
      rawRemarks: item.remarks
    },
    manager: {
      managerName: item.name,
      managerDepartment: item.department
    },
    worker: {
      workerName: item.name,
      workerPhone: item.phone,
      workerCode: item.code,
      workerRate: item.rate
    },
    work: {
      workDate: item.date,
      workWorker: item.workerId,
      workType: item.workType,
      workQuantity: item.quantity,
      workRate: item.rate,
      workAmount: item.amount,
      workNote: item.note
    },
    payment: {
      paymentDate: item.date,
      paymentWorker: item.workerId,
      paymentAmount: item.amount,
      paymentMethod: item.method,
      paymentNote: item.note
    },
    finance: {
      financeDate: item.date,
      financeType: item.type,
      financeCategory: item.category,
      financeAmount: item.amount,
      financeNote: item.note
    }
  }[type];

  Object.entries(fields).forEach(([field, value]) => {
    if ($(field)) $(field).value = value ?? "";
  });

  if (type === "outside") updateOutsideStats();
  if (type === "raw") updateRawStats();
  if (type === "work") updateWorkAmount();

  openPage(page);
};

// CLEAR FORM
function clearForm(formId, hiddenId) {
  $(formId)?.reset();
  if (hiddenId && $(hiddenId)) $(hiddenId).value = "";
    }
// PRODUCTION ENTRY
$("entryForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  const dateISO = toISO(val("entryDate"));

  if (!dateISO || !val("department")) {
    return notify("Date ଏବଂ Department ଦିଅନ୍ତୁ");
  }

  try {
    await saveRecord(COLLECTIONS.production, val("editId"), {
      date: dateDisplay(dateISO),
      dateISO,
      department: val("department"),
      karigar: num("karigar"),
      production: num("production"),
      repairing: num("ripening"),
      cancel: num("cancel"),
      remarks: val("remarks")
    });

    clearForm("entryForm", "editId");
    $("entryDate").value = dateDisplay(todayISO());

    notify("Production Entry Saved");
    openPage("records");

  } catch (e) {
    notify("Save Error: " + e.message);
  }
});

$("clearEntryBtn")?.addEventListener("click", () => {
  clearForm("entryForm", "editId");
  $("entryDate").value = dateDisplay(todayISO());
});

// DASHBOARD
function renderDashboard() {
  const today = todayISO();

  const list = state.production.filter(x =>
    (x.dateISO || toISO(x.date)) === today
  );

  const sum = key => list.reduce(
    (a, x) => a + Number(x[key] || 0), 0
  );

  setText("todayKarigar", sum("karigar"));
  setText("todayProduction", sum("production"));
  setText("todayRepairing", sum("repairing"));
  setText("todayCancel", sum("cancel"));

  const depts = {};

  list.forEach(x => {
    const d = x.department || "Other";

    depts[d] ||= {
      karigar: 0,
      production: 0,
      repairing: 0,
      cancel: 0
    };

    ["karigar", "production", "repairing", "cancel"].forEach(k => {
      depts[d][k] += Number(x[k] || 0);
    });
  });

  setHTML("todayTable", Object.entries(depts).map(([d, x]) => `
    <tr>
      <td>${esc(d)}</td>
      <td>${x.karigar}</td>
      <td>${x.production}</td>
      <td>${x.repairing}</td>
      <td>${x.cancel}</td>
    </tr>
  `).join("") || `
    <tr><td colspan="5">No Production Today</td></tr>
  `);
}

// PRODUCTION RECORDS
function renderProductionRecords() {
  if (!$("recordsTable")) return;

  const search = val("recordSearch").toLowerCase();
  const month = val("recordMonth");

  const list = state.production.filter(x => {
    const d = x.dateISO || toISO(x.date);

    return (
      (!search || `${x.date} ${x.department}`.toLowerCase().includes(search)) &&
      (!month || d.startsWith(month))
    );
  }).sort((a, b) =>
    (b.dateISO || "").localeCompare(a.dateISO || "")
  );

  setHTML("recordsTable", list.map(x => `
    <tr>
      <td>${esc(x.date)}</td>
      <td>${esc(x.department)}</td>
      <td>${Number(x.karigar || 0)}</td>
      <td>${Number(x.production || 0)}</td>
      <td>${Number(x.repairing || 0)}</td>
      <td>${Number(x.cancel || 0)}</td>
      <td>${esc(x.remarks)}</td>
      <td>${rowActions("production", x.id)}</td>
    </tr>
  `).join("") || `
    <tr><td colspan="8">No Records Found</td></tr>
  `);
}

$("recordSearch")?.addEventListener("input", renderProductionRecords);
$("recordMonth")?.addEventListener("change", renderProductionRecords);

// MONTHLY PRODUCTION REPORT
function renderProductionReport() {
  if (!$("monthlyDeptTable")) return;

  const month = val("reportMonth") || monthNow();

  const list = state.production.filter(x =>
    (x.dateISO || toISO(x.date)).startsWith(month)
  );

  const totals = {
    karigar: 0,
    production: 0,
    repairing: 0,
    cancel: 0
  };

  const dept = {};
  const days = {};

  list.forEach(x => {
    const d = x.department || "Other";
    const date = x.dateISO || toISO(x.date);

    dept[d] ||= {
      karigar: 0,
      production: 0,
      repairing: 0,
      cancel: 0
    };

    days[date] ||= {
      karigar: 0,
      production: 0,
      repairing: 0,
      cancel: 0
    };

    ["karigar", "production", "repairing", "cancel"].forEach(k => {
      const n = Number(x[k] || 0);

      totals[k] += n;
      dept[d][k] += n;
      days[date][k] += n;
    });
  });

  Object.entries({
    monthKarigar: "karigar",
    monthProduction: "production",
    monthRepairing: "repairing",
    monthCancel: "cancel"
  }).forEach(([id, k]) => {
    setText(id, totals[k]);
  });

  setText("reportTitle", "Monthly Summary - " + month);

  setHTML("monthlyDeptTable",
    Object.entries(dept).map(([d, x]) => `
      <tr>
        <td>${esc(d)}</td>
        <td>${x.karigar}</td>
        <td>${x.production}</td>
        <td>${x.repairing}</td>
        <td>${x.cancel}</td>
      </tr>
    `).join("") || `
      <tr><td colspan="5">No Data</td></tr>
    `
  );

  setHTML("monthlyDailyTable",
    Object.entries(days)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([d, x]) => `
        <tr>
          <td>${dateDisplay(d)}</td>
          <td>${x.karigar}</td>
          <td>${x.production}</td>
          <td>${x.repairing}</td>
          <td>${x.cancel}</td>
        </tr>
      `).join("") || `
        <tr><td colspan="5">No Data</td></tr>
      `
  );
}

$("refreshReportBtn")?.addEventListener("click", renderProductionReport);
$("reportMonth")?.addEventListener("change", renderProductionReport);

// PRODUCTION PRINT - NOTEBOOK FORMAT
function printProductionTable(data, title) {

  const departments = [
    "Talia 1",
    "Talia 2",
    "Pel 1",
    "Mathala 1",
    "Mathala 2",
    "Table",
    "Russian"
  ];

  const metrics = [
    ["WORKER", "karigar"],
    ["PRODUCTION", "production"],
    ["REPAIRING", "repairing"],
    ["CANCEL", "cancel"]
  ];

  const grouped = {};

  const grand = Object.fromEntries(
    departments.map(d => [
      d,
      {
        karigar: 0,
        production: 0,
        repairing: 0,
        cancel: 0
      }
    ])
  );

  data.forEach(x => {
    const date = x.dateISO || toISO(x.date);
    const d = x.department;

    if (!date || !departments.includes(d)) return;

    grouped[date] ||= {};

    grouped[date][d] ||= {
      karigar: 0,
      production: 0,
      repairing: 0,
      cancel: 0
    };

    ["karigar", "production", "repairing", "cancel"].forEach(k => {
      const n = Number(x[k] || 0);

      grouped[date][d][k] += n;
      grand[d][k] += n;
    });
  });

  const dates = Object.keys(grouped).sort();

  const daily = dates.map(date => {

    const total = key => departments.reduce(
      (s, d) => s + (grouped[date][d]?.[key] || 0),
      0
    );

    return `
      <section class="date-block">
        <h3>DATE : ${dateDisplay(date)}</h3>

        <table>
          <thead>
            <tr>
              <th>DETAILS</th>
              ${departments.map(d => `<th>${d}</th>`).join("")}
              <th>TOTAL</th>
            </tr>
          </thead>

          <tbody>
            ${metrics.map(([label, key]) => `
              <tr>
                <th>${label}</th>

                ${departments.map(d => `
                  <td>${grouped[date][d]?.[key] || 0}</td>
                `).join("")}

                <th>${total(key)}</th>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </section>
    `;
  }).join("");

  const grandBlock = `
    <section class="date-block">
      <h3>DATE RANGE : GRAND TOTAL</h3>

      <table>
        <thead>
          <tr>
            <th>DETAILS</th>
            ${departments.map(d => `<th>${d}</th>`).join("")}
            <th>GRAND TOTAL</th>
          </tr>
        </thead>

        <tbody>
          ${metrics.map(([label, key]) => `
            <tr>
              <th>${label}</th>

              ${departments.map(d => `
                <td>${grand[d][key]}</td>
              `).join("")}

              <th>
                ${departments.reduce((s, d) => s + grand[d][key], 0)}
              </th>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </section>
  `;

  const win = window.open("", "_blank");

  if (!win) return notify("Browser popup allow କରନ୍ତୁ");

  win.document.write(`
    <!doctype html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${esc(title)}</title>

      <style>
        @page {
          size: A4 landscape;
          margin: 8mm;
        }

        body {
          font-family: Arial, sans-serif;
          color: #222;
          padding: 5px;
        }

        h2 {
          text-align: center;
          color: #a47b29;
          margin: 0;
          font-size: 22px;
        }

        .subtitle {
          text-align: center;
          font-weight: bold;
          margin: 7px 0 18px;
        }

        .date-block {
          margin-bottom: 22px;
          break-inside: avoid;
          page-break-inside: avoid;
        }

        h3 {
          font-size: 13px;
          border-bottom: 2px solid #333;
          padding: 6px;
          margin: 5px 0;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
        }

        th, td {
          border: 1px solid #444;
          padding: 7px 2px;
          text-align: center;
          font-size: 9px;
          overflow-wrap: anywhere;
        }

        thead th {
          background: #eee;
        }

        tbody th {
          background: #f3f3f3;
        }

        tbody td {
          font-size: 11px;
        }

        @media print {
          .date-block {
            break-inside: avoid;
          }
        }
      </style>
    </head>

    <body>
      <h2>💎 HEER GEMS</h2>

      <div class="subtitle">${esc(title)}</div>

      ${daily || "<p>No Records Found</p>"}

      ${dates.length ? grandBlock : ""}

      <script>
        window.onload = () => window.print();
      <\/script>
    </body>
    </html>
  `);

  win.document.close();
}

// PRINT BUTTONS
window.printEntry = () => {
  if (!val("department")) return notify("ପ୍ରଥମେ Entry କରନ୍ତୁ");
  window.print();
};

$("dailyPrintBtn")?.addEventListener("click", () => {
  const d = val("dailyPrintDate");

  if (!d) return notify("Date Select କରନ୍ତୁ");

  printProductionTable(
    state.production.filter(x => (x.dateISO || toISO(x.date)) === d),
    "Daily Production Report"
  );
});

$("dateRangePrintBtn")?.addEventListener("click", () => {
  const from = val("printFromDate");
  const to = val("printToDate");

  if (!from || !to || from > to) {
    return notify("ଠିକ୍ Date Range Select କରନ୍ତୁ");
  }

  printProductionTable(
    state.production.filter(x => {
      const d = x.dateISO || toISO(x.date);
      return d >= from && d <= to;
    }),
    "Date Range Production Report"
  );
});

// OUTSIDE COMPANY
function outsideCalc(x) {
  const net = Math.max(
    0,
    Number(x.total || 0) -
    Number(x.repairing || 0) -
    Number(x.cancel || 0)
  );

  const amount = net * Number(x.rate || 0);
  const paid = Number(x.paid || 0);

  return {
    net,
    amount,
    paid,
    balance: amount - paid
  };
}

function updateOutsideStats() {
  const x = outsideCalc({
    total: num("outsideTotal"),
    repairing: num("outsideRepair"),
    cancel: num("outsideCancel"),
    rate: num("outsideRate"),
    paid: num("outsidePaid")
  });

  setText("outsideNet", x.net);
  setText("outsideAmount", money(x.amount));
  setText("outsidePaidView", money(x.paid));
  setText("outsideBalance", money(x.balance));
}

[
  "outsideTotal",
  "outsideRepair",
  "outsideCancel",
  "outsideRate",
  "outsidePaid"
].forEach(id => {
  $(id)?.addEventListener("input", updateOutsideStats);
});

$("outsideForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  const date = val("outsideDate");
  const company = val("outsideCompany");

  if (!date || !company) {
    return notify("Date ଓ Company Name ଦିଅନ୍ତୁ");
  }

  const calc = outsideCalc({
    total: num("outsideTotal"),
    repairing: num("outsideRepair"),
    cancel: num("outsideCancel"),
    rate: num("outsideRate"),
    paid: num("outsidePaid")
  });

  try {
    await saveRecord(COLLECTIONS.outside, val("outsideEditId"), {
      type: val("outsideType"),
      date,
      dateISO: date,
      department: val("outsideDepartment"),
      company,
      total: num("outsideTotal"),
      repairing: num("outsideRepair"),
      cancel: num("outsideCancel"),
      rate: num("outsideRate"),
      paid: num("outsidePaid"),
      ...calc,
      remarks: val("outsideRemarks")
    });

    clearForm("outsideForm", "outsideEditId");
    $("outsideDate").value = todayISO();
    updateOutsideStats();
    notify("Outside Entry Saved");

  } catch (e) {
    notify(e.message);
  }
});

$("outsideClearBtn")?.addEventListener("click", () => {
  clearForm("outsideForm", "outsideEditId");
  $("outsideDate").value = todayISO();
  updateOutsideStats();
});

function renderOutside() {
  if (!$("outsideRecords")) return;

  const q = val("outsideSearch").toLowerCase();
  const m = val("outsideMonth");

  const list = state.outside.filter(x =>
    (!q || `${x.company} ${x.department} ${x.type}`.toLowerCase().includes(q)) &&
    (!m || (x.dateISO || x.date || "").startsWith(m))
  );

  setHTML("outsideRecords", list.map(x => {
    const c = outsideCalc(x);

    return `
      <div class="panel">
        <b>${esc(x.company)}</b> —
        ${esc(x.type)} —
        ${esc(x.date)}

        <p>
          ${esc(x.department)} |
          Total: ${x.total || 0} |
          Net: ${c.net} |
          Amount: ${money(c.amount)} |
          Paid: ${money(c.paid)} |
          Balance: ${money(c.balance)}
        </p>

        <p>${esc(x.remarks)}</p>

        ${rowActions("outside", x.id)}
      </div>
    `;
  }).join("") || "<p>No Outside Records</p>");
}

$("outsideSearch")?.addEventListener("input", renderOutside);
$("outsideMonth")?.addEventListener("change", renderOutside);

// WHATSAPP SHARE
window.shareOutsideWhatsApp = () => {
  const company = val("outsideCompany");

  const c = outsideCalc({
    total: num("outsideTotal"),
    repairing: num("outsideRepair"),
    cancel: num("outsideCancel"),
    rate: num("outsideRate"),
    paid: num("outsidePaid")
  });

  const message = `HEER GEMS
Company: ${company}
Date: ${val("outsideDate")}
Type: ${val("outsideType")}
Department: ${val("outsideDepartment")}
Net Piece: ${c.net}
Amount: ${money(c.amount)}
Paid: ${money(c.paid)}
Balance: ${money(c.balance)}`;

  window.open(
    "https://wa.me/?text=" + encodeURIComponent(message),
    "_blank"
  );
};

// OUTSIDE PRINT
window.printOutsideEntry = () => {
  const c = outsideCalc({
    total: num("outsideTotal"),
    repairing: num("outsideRepair"),
    cancel: num("outsideCancel"),
    rate: num("outsideRate"),
    paid: num("outsidePaid")
  });

  printSimple("Outside Company Statement", [
    ["Company", val("outsideCompany")],
    ["Date", val("outsideDate")],
    ["Type", val("outsideType")],
    ["Department", val("outsideDepartment")],
    ["Total Piece", num("outsideTotal")],
    ["Repairing", num("outsideRepair")],
    ["Cancel", num("outsideCancel")],
    ["Net Piece", c.net],
    ["Rate", money(num("outsideRate"))],
    ["Amount", money(c.amount)],
    ["Paid", money(c.paid)],
    ["Balance", money(c.balance)],
    ["Remarks", val("outsideRemarks")]
  ]);
};

// COMPANY LEDGER
function renderCompanyOptions() {
  if (!$("ledgerCompany")) return;

  const current = val("ledgerCompany");

  const names = [
    ...new Set(state.outside.map(x => x.company).filter(Boolean))
  ].sort();

  $("ledgerCompany").innerHTML =
    '<option value="">Select Company</option>' +
    names.map(n =>
      `<option value="${esc(n)}">${esc(n)}</option>`
    ).join("");

  if (names.includes(current)) {
    $("ledgerCompany").value = current;
  }
}

$("showLedgerBtn")?.addEventListener("click", renderLedger);

["ledgerType", "ledgerCompany", "ledgerMonth"].forEach(id => {
  $(id)?.addEventListener("change", renderLedger);
});

function renderLedger() {
  if (!$("ledgerTable")) return;

  const type = val("ledgerType") || "OUT";
  const company = val("ledgerCompany");
  const month = val("ledgerMonth");

  const list = state.outside.filter(x =>
    x.type === type &&
    (!company || x.company === company) &&
    (!month || (x.dateISO || x.date || "").startsWith(month))
  );

  const t = {
    total: 0,
    repair: 0,
    cancel: 0,
    net: 0,
    amount: 0,
    paid: 0,
    balance: 0
  };

  const rows = list
    .sort((a, b) => (a.dateISO || "").localeCompare(b.dateISO || ""))
    .map(x => {
      const c = outsideCalc(x);

      t.total += Number(x.total || 0);
      t.repair += Number(x.repairing || 0);
      t.cancel += Number(x.cancel || 0);
      t.net += c.net;
      t.amount += c.amount;
      t.paid += c.paid;
      t.balance += c.balance;

      return `
        <tr>
          <td>${esc(x.date)}</td>
          <td>${esc(x.department)}</td>
          <td>${x.total || 0}</td>
          <td>${x.repairing || 0}</td>
          <td>${x.cancel || 0}</td>
          <td>${c.net}</td>
          <td>${money(x.rate)}</td>
          <td>${money(c.amount)}</td>
          <td>${money(c.paid)}</td>
          <td>${money(c.balance)}</td>
        </tr>
      `;
    });

  setText(
    "ledgerSubtitle",
    `${type === "OUT" ? "Work Out" : "Work In"} - ${company || "All Companies"} ${month || ""}`
  );

  setText("ledgerTotalPiece", t.total);
  setText("ledgerCancel", t.cancel);
  setText("ledgerNet", t.net);
  setText("ledgerAmount", money(t.amount));
  setText("ledgerPaid", money(t.paid));
  setText("ledgerBalance", money(t.balance));

  setHTML(
    "ledgerTable",
    rows.join("") || '<tr><td colspan="10">No Ledger Records</td></tr>'
  );

  setHTML("ledgerFoot", `
    <tr>
      <th colspan="2">TOTAL</th>
      <th>${t.total}</th>
      <th>${t.repair}</th>
      <th>${t.cancel}</th>
      <th>${t.net}</th>
      <th></th>
      <th>${money(t.amount)}</th>
      <th>${money(t.paid)}</th>
      <th>${money(t.balance)}</th>
    </tr>
  `);
}

window.printLedger = () => printSimple("Company Account Ledger", [
  ["Company", val("ledgerCompany") || "All"],
  ["Type", val("ledgerType")],
  ["Month", val("ledgerMonth")],
  ["Total Piece", val("ledgerTotalPiece")],
  ["Cancel", val("ledgerCancel")],
  ["Net", val("ledgerNet")],
  ["Amount", val("ledgerAmount")],
  ["Paid", val("ledgerPaid")],
  ["Balance", val("ledgerBalance")]
]);
// RAW MATERIAL
function rawCalc(x) {
  return {
    balancePiece:
      Number(x.received || 0) +
      Number(x.extra || 0) -
      Number(x.finished || 0),

    balanceCarat:
      Number(x.receivedCarat || 0) -
      Number(x.finishedCarat || 0)
  };
}

function updateRawStats() {
  const c = rawCalc({
    received: num("rawReceived"),
    extra: num("rawExtra"),
    finished: num("rawFinished"),
    receivedCarat: num("rawReceivedCarat"),
    finishedCarat: num("rawFinishedCarat")
  });

  setText("rawBalance", c.balancePiece);
  setText("rawCaratBalance", c.balanceCarat.toFixed(2));
}

[
  "rawReceived",
  "rawExtra",
  "rawFinished",
  "rawReceivedCarat",
  "rawFinishedCarat"
].forEach(id => {
  $(id)?.addEventListener("input", updateRawStats);
});

$("rawForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  const date = val("rawDate");

  if (!date || !val("rawManager") || !val("rawDepartment")) {
    return notify("Required fields ପୂରଣ କରନ୍ତୁ");
  }

  const c = rawCalc({
    received: num("rawReceived"),
    extra: num("rawExtra"),
    finished: num("rawFinished"),
    receivedCarat: num("rawReceivedCarat"),
    finishedCarat: num("rawFinishedCarat")
  });

  try {
    await saveRecord(COLLECTIONS.raw, val("rawEditId"), {
      date,
      dateISO: date,
      manager: val("rawManager"),
      department: val("rawDepartment"),
      received: num("rawReceived"),
      receivedCarat: num("rawReceivedCarat"),
      finished: num("rawFinished"),
      finishedCarat: num("rawFinishedCarat"),
      extra: num("rawExtra),
      ...c,
      remarks: val("rawRemarks")
    });

    clearForm("rawForm", "rawEditId");
    $("rawDate").value = todayISO();
    updateRawStats();
    notify("Raw Material Saved");

  } catch (e) {
    notify(e.message);
  }
});

$("rawClearBtn")?.addEventListener("click", () => {
  clearForm("rawForm", "rawEditId");
  $("rawDate").value = todayISO();
  updateRawStats();
});

function renderRaw() {
  if (!$("rawTable")) return;

  const m = val("rawMonth");

  const list = state.raw.filter(x =>
    !m || (x.dateISO || x.date || "").startsWith(m)
  );

  setHTML("rawTable", list.map(x => {
    const c = rawCalc(x);

    return `
      <tr>
        <td>${esc(x.date)}</td>
        <td>${esc(x.manager)}</td>
        <td>${esc(x.department)}</td>
        <td>${x.received || 0}</td>
        <td>${Number(x.receivedCarat || 0).toFixed(2)}</td>
        <td>${x.finished || 0}</td>
        <td>${Number(x.finishedCarat || 0).toFixed(2)}</td>
        <td>${x.extra || 0}</td>
        <td>${c.balancePiece}</td>
        <td>${c.balanceCarat.toFixed(2)}</td>
        <td>${rowActions("raw", x.id)}</td>
      </tr>
    `;
  }).join("") || `
    <tr><td colspan="11">No Raw Records</td></tr>
  `);
}

$("rawMonth")?.addEventListener("change", renderRaw);

// MANAGER MANAGEMENT
let managerPhotoData = "";

$("managerPhoto")?.addEventListener("change", e => {
  const file = e.target.files?.[0];
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    notify("Photo 5MB ଠାରୁ କମ୍ ହେବା ଦରକାର");
    e.target.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    managerPhotoData = reader.result;

    setHTML("managerPhotoPreview", `
      <img
        src="${managerPhotoData}"
        style="max-width:120px;max-height:120px;object-fit:cover"
      >
    `);
  };

  reader.readAsDataURL(file);
});

$("managerForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  const id = val("managerEditId");
  const file = $("managerPhoto")?.files?.[0];

  try {
    let photoUrl = "";

    if (file) {
      const path =
        `managerPhotos/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

      const r = storageRef(storage, path);

      await uploadBytes(r, file);
      photoUrl = await getDownloadURL(r);

    } else if (id) {
      photoUrl =
        state.managers.find(x => x.id === id)?.photoUrl || "";
    }

    await saveRecord(COLLECTIONS.managers, id, {
      name: val("managerName"),
      department: val("managerDepartment"),
      photoUrl
    });

    clearForm("managerForm", "managerEditId");
    managerPhotoData = "";
    setHTML("managerPhotoPreview", "");
    notify("Manager Saved");

  } catch (e) {
    notify("Manager Save Error: " + e.message);
  }
});

$("managerClearBtn")?.addEventListener("click", () => {
  clearForm("managerForm", "managerEditId");
  managerPhotoData = "";
  setHTML("managerPhotoPreview", "");
});

function renderManagers() {
  if (!$("managerList")) return;

  setHTML("managerList", state.managers.map(x => `
    <div class="panel">
      ${x.photoUrl ? `
        <img
          src="${esc(x.photoUrl)}"
          style="width:70px;height:70px;object-fit:cover;border-radius:8px"
        >
      ` : ""}

      <b>${esc(x.name)}</b>
      <p>${esc(x.department)}</p>

      ${rowActions("manager", x.id)}
    </div>
  `).join("") || "<p>No Managers</p>");
}

// WORKER MANAGEMENT
$("workerForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  try {
    await saveRecord(COLLECTIONS.workers, val("workerEditId"), {
      name: val("workerName"),
      phone: val("workerPhone"),
      code: val("workerCode"),
      rate: num("workerRate")
    });

    clearForm("workerForm", "workerEditId");
    notify("Worker Saved");

  } catch (e) {
    notify(e.message);
  }
});

$("workerClearBtn")?.addEventListener("click", () => {
  clearForm("workerForm", "workerEditId");
});

function renderWorkerOptions() {
  ["workWorker", "paymentWorker"].forEach(id => {
    if (!$(id)) return;

    const current = $(id).value;

    $(id).innerHTML =
      '<option value="">Select Worker</option>' +
      state.workers.map(w => `
        <option value="${w.id}">
          ${esc(w.name)}${w.code ? " (" + esc(w.code) + ")" : ""}
        </option>
      `).join("");

    if (state.workers.some(w => w.id === current)) {
      $(id).value = current;
    }
  });
}

function renderWorkers() {
  if (!$("workerTable")) return;

  const q = val("workerSearch").toLowerCase();

  const list = state.workers.filter(w =>
    `${w.name} ${w.phone} ${w.code}`.toLowerCase().includes(q)
  );

  setHTML("workerTable", list.map(w => `
    <tr>
      <td>${esc(w.name)}</td>
      <td>${esc(w.phone)}</td>
      <td>${esc(w.code)}</td>
      <td>${money(w.rate)}</td>
      <td>${rowActions("worker", w.id)}</td>
    </tr>
  `).join("") || `
    <tr><td colspan="5">No Workers</td></tr>
  `);
}

$("workerSearch")?.addEventListener("input", renderWorkers);

// WORK ENTRY
function updateWorkAmount() {
  if ($("workAmount")) {
    $("workAmount").value =
      (num("workQuantity") * num("workRate")).toFixed(2);
  }
}

["workQuantity", "workRate"].forEach(id => {
  $(id)?.addEventListener("input", updateWorkAmount);
});

$("workWorker")?.addEventListener("change", () => {
  const w = state.workers.find(x => x.id === val("workWorker"));

  if (w && !$("workEditId").value) {
    $("workRate").value = Number(w.rate || 0);
  }

  updateWorkAmount();
});

$("workForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  const worker = state.workers.find(x => x.id === val("workWorker"));

  if (!worker) return notify("Worker Select କରନ୍ତୁ");

  const quantity = num("workQuantity");
  const rate = num("workRate");

  try {
    await saveRecord(COLLECTIONS.work, val("workEditId"), {
      date: val("workDate"),
      dateISO: val("workDate"),
      workerId: worker.id,
      workerName: worker.name,
      workType: val("workType"),
      quantity,
      rate,
      amount: quantity * rate,
      note: val("workNote")
    });

    clearForm("workForm", "workEditId");
    $("workDate").value = todayISO();
    notify("Work Entry Saved");

  } catch (e) {
    notify(e.message);
  }
});

$("workClearBtn")?.addEventListener("click", () => {
  clearForm("workForm", "workEditId");
  $("workDate").value = todayISO();
});

function renderWork() {
  if (!$("workTable")) return;

  const m = val("workMonth");

  const list = state.work.filter(x =>
    !m || (x.dateISO || x.date || "").startsWith(m)
  );

  setHTML("workTable", list.map(x => `
    <tr>
      <td>${esc(x.date)}</td>
      <td>${esc(x.workerName)}</td>
      <td>${esc(x.workType)}</td>
      <td>${x.quantity || 0}</td>
      <td>${money(x.rate)}</td>
      <td>${money(x.amount)}</td>
      <td>${rowActions("work", x.id)}</td>
    </tr>
  `).join("") || `
    <tr><td colspan="7">No Work Records</td></tr>
  `);
}

$("workMonth")?.addEventListener("change", renderWork);

// WORKER PAYMENTS
$("paymentForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  const worker = state.workers.find(x => x.id === val("paymentWorker"));

  if (!worker) return notify("Worker Select କରନ୍ତୁ");

  try {
    await saveRecord(COLLECTIONS.payments, val("paymentEditId"), {
      date: val("paymentDate"),
      dateISO: val("paymentDate"),
      workerId: worker.id,
      workerName: worker.name,
      amount: num("paymentAmount"),
      method: val("paymentMethod"),
      note: val("paymentNote")
    });

    clearForm("paymentForm", "paymentEditId");
    $("paymentDate").value = todayISO();
    notify("Payment Saved");

  } catch (e) {
    notify(e.message);
  }
});

$("paymentClearBtn")?.addEventListener("click", () => {
  clearForm("paymentForm", "paymentEditId");
  $("paymentDate").value = todayISO();
});

function renderPayments() {
  if (!$("paymentTable")) return;

  setHTML("paymentTable",
    state.payments.slice()
      .sort((a, b) => (b.dateISO || "").localeCompare(a.dateISO || ""))
      .map(x => `
        <tr>
          <td>${esc(x.date)}</td>
          <td>${esc(x.workerName)}</td>
          <td>${money(x.amount)}</td>
          <td>${esc(x.method)}</td>
          <td>${rowActions("payment", x.id)}</td>
        </tr>
      `).join("") || `
        <tr><td colspan="5">No Payment Records</td></tr>
      `
  );
}

// INCOME & EXPENSES
$("financeForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  try {
    await saveRecord(COLLECTIONS.finance, val("financeEditId"), {
      date: val("financeDate"),
      dateISO: val("financeDate"),
      type: val("financeType"),
      category: val("financeCategory"),
      amount: num("financeAmount"),
      note: val("financeNote")
    });

    clearForm("financeForm", "financeEditId");
    $("financeDate").value = todayISO();
    notify("Transaction Saved");

  } catch (e) {
    notify(e.message);
  }
});

$("financeClearBtn")?.addEventListener("click", () => {
  clearForm("financeForm", "financeEditId");
  $("financeDate").value = todayISO();
});

function renderFinance() {
  if (!$("financeTable")) return;

  setHTML("financeTable",
    state.finance.slice()
      .sort((a, b) => (b.dateISO || "").localeCompare(a.dateISO || ""))
      .map(x => `
        <tr>
          <td>${esc(x.date)}</td>
          <td>${esc(x.type)}</td>
          <td>${esc(x.category)}</td>
          <td>${money(x.amount)}</td>
          <td>${esc(x.note)}</td>
          <td>${rowActions("finance", x.id)}</td>
        </tr>
      `).join("") || `
        <tr><td colspan="6">No Transactions</td></tr>
      `
  );
}

// ACCOUNTING REPORTS
function renderAccountingReports() {
  if (!$("workerReportTable")) return;

  const month = val("accountReportMonth") || monthNow();

  const works = state.work.filter(x =>
    (x.dateISO || x.date || "").startsWith(month)
  );

  const payments = state.payments.filter(x =>
    (x.dateISO || x.date || "").startsWith(month)
  );

  const finance = state.finance.filter(x =>
    (x.dateISO || x.date || "").startsWith(month)
  );

  const workTotal = works.reduce(
    (s, x) => s + Number(x.amount || 0), 0
  );

  const paidTotal = payments.reduce(
    (s, x) => s + Number(x.amount || 0), 0
  );

  const income = finance
    .filter(x => x.type === "income")
    .reduce((s, x) => s + Number(x.amount || 0), 0);

  const expense = finance
    .filter(x => x.type === "expense")
    .reduce((s, x) => s + Number(x.amount || 0), 0);

  setText("reportWorkTotal", money(workTotal));
  setText("reportPaidTotal", money(paidTotal));
  setText("reportDueTotal", money(workTotal - paidTotal));
  setText("reportIncomeTotal", money(income));
  setText("reportExpenseTotal", money(expense));
  setText("reportCashBalance", money(income - expense - paidTotal));

  const byWorker = {};

  works.forEach(x => {
    const id = x.workerId;

    byWorker[id] ||= {
      name: x.workerName,
      work: 0,
      paid: 0
    };

    byWorker[id].work += Number(x.amount || 0);
  });

  payments.forEach(x => {
    const id = x.workerId;

    byWorker[id] ||= {
      name: x.workerName,
      work: 0,
      paid: 0
    };

    byWorker[id].paid += Number(x.amount || 0);
  });

  setHTML("workerReportTable",
    Object.values(byWorker).map(x => `
      <tr>
        <td>${esc(x.name)}</td>
        <td>${money(x.work)}</td>
        <td>${money(x.paid)}</td>
        <td>${money(x.work - x.paid)}</td>
      </tr>
    `).join("") || `
      <tr><td colspan="4">No Worker Data</td></tr>
    `
  );
}

$("accountReportMonth")?.addEventListener("change", renderAccountingReports);

// PRINT HELPER
function printSimple(title, pairs) {
  const win = window.open("", "_blank");

  if (!win) return notify("Popup allow କରନ୍ତୁ");

  win.document.write(`
    <!doctype html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${esc(title)}</title>

      <style>
        @page {
          size: A4;
          margin: 15mm;
        }

        body {
          font-family: Arial;
          padding: 15px;
        }

        h2 {
          text-align: center;
          color: #a47b29;
        }

        table {
          width: 100%;
          border-collapse: collapse;
        }

        td {
          border: 1px solid #555;
          padding: 9px;
        }

        td:first-child {
          font-weight: bold;
          width: 35%;
          background: #f2f2f2;
        }
      </style>
    </head>

    <body>
      <h2>💎 HEER GEMS</h2>
      <h3>${esc(title)}</h3>

      <table>
        ${pairs.map(([a, b]) => `
          <tr>
            <td>${esc(a)}</td>
            <td>${esc(b)}</td>
          </tr>
        `).join("")}
      </table>

      <script>
        window.onload = () => window.print();
      <\/script>
    </body>
    </html>
  `);

  win.document.close();
}

// LANGUAGE SELECTOR
$("languageSelect")?.addEventListener("change", e => {
  localStorage.setItem("heerGemsLanguage", e.target.value);
});

// INITIAL DATES
setDefaults();
