
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

/* ================= FIREBASE CONFIG ================= */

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

/* ================= COLLECTIONS ================= */

const COLLECTIONS = {
  workers: "heer_gems_accounting_workers",
  work: "heer_gems_accounting_work",
  payments: "heer_gems_accounting_payments",
  finance: "heer_gems_accounting_finance"
};

/* ================= STATE ================= */

let currentUser = null;
let workers = [];
let workRecords = [];
let paymentRecords = [];
let financeRecords = [];

/* ================= HELPERS ================= */

const $ = id => document.getElementById(id);

const money = value =>
  "₹" + Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

function today() {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000)
    .toISOString().slice(0, 10);
}

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => toast.classList.remove("show"), 3000);
}

function showError(message) {
  showToast("Error: " + message);
  console.error(message);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function sum(records, field) {
  return records.reduce(
    (total, item) => total + Number(item[field] || 0), 0
  );
}

function setTodayDates() {
  ["workDate", "paymentDate", "financeDate"].forEach(id => {
    if ($(id)) $(id).value = today();
  });
}

/* ================= FIREBASE LOAD ================= */

async function loadCollection(name) {
  const ref = collection(db, name);
  const snapshot = await getDocs(ref);

  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
}

async function loadAllData() {
  try {
    const [w, wr, p, f] = await Promise.all([
      loadCollection(COLLECTIONS.workers),
      loadCollection(COLLECTIONS.work),
      loadCollection(COLLECTIONS.payments),
      loadCollection(COLLECTIONS.finance)
    ]);

    workers = w;
    workRecords = wr;
    paymentRecords = p;
    financeRecords = f;

    renderAll();
  } catch (error) {
    console.error("Data loading error:", error);
    showError("Data could not be loaded. Check Firestore permissions.");
  }
}

/* ================= AUTHENTICATION ================= */

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const email = $("loginEmail").value.trim();
  const password = $("loginPassword").value;

  $("loginError").textContent = "";

  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    $("loginError").textContent =
      "Login failed: " + error.message;
  }
});

$("logoutBtn").addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    showError(error.message);
  }
});

onAuthStateChanged(auth, async user => {
  currentUser = user;

  if (user) {
    $("loginScreen").classList.add("hidden");
    $("appScreen").classList.remove("hidden");

    setTodayDates();
    await loadAllData();
  } else {
    $("appScreen").classList.add("hidden");
    $("loginScreen").classList.remove("hidden");
  }
});

/* ================= NAVIGATION ================= */

function openPage(page) {
  document.querySelectorAll(".page-section").forEach(section => {
    section.classList.remove("active");
  });

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.remove("active");
  });

  const section = $(page + "Page");
  if (section) section.classList.add("active");

  const nav = document.querySelector(
    `.nav-link[data-page="${page}"]`
  );

  if (nav) nav.classList.add("active");

  const title = nav?.querySelector("span:last-child");
  if (title) $("pageTitle").textContent = title.textContent;

  $("sidebar").classList.remove("open");
}

document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-goto]").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.goto);
  });
});

$("menuToggle").addEventListener("click", () => {
  $("sidebar").classList.toggle("open");
});

/* ================= WORKERS ================= */

$("workerForm").addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) return;

  const name = $("workerName").value.trim();
  const phone = $("workerPhone").value.trim();
  const code = $("workerCode").value.trim();
  const rate = Number($("workerRate").value || 0);

  if (!name || rate < 0 || !Number.isFinite(rate)) {
    return showToast("Please enter valid worker details.");
  }

  try {
    await addDoc(collection(db, COLLECTIONS.workers), {
      name,
      phone,
      code,
      defaultRate: rate,
      createdAt: serverTimestamp(),
      createdBy: currentUser.uid
    });

    $("workerForm").reset();
    $("workerRate").value = 0;

    await loadAllData();
    showToast("Worker saved successfully!");
  } catch (error) {
    showError(error.message);
  }
});

function renderWorkers() {
  const search = ($("workerSearch").value || "").toLowerCase();

  const filtered = workers.filter(worker =>
    [worker.name, worker.phone, worker.code]
      .some(value => String(value || "").toLowerCase().includes(search))
  );

  $("workersTable").innerHTML = filtered.length
    ? filtered.map(worker => `
      <tr>
        <td>${escapeHTML(worker.code || "-")}</td>
        <td>${escapeHTML(worker.name)}</td>
        <td>${escapeHTML(worker.phone || "-")}</td>
        <td>${money(worker.defaultRate)}</td>
        <td><span class="table-action">Active</span></td>
      </tr>
    `).join("")
    : `<tr><td colspan="5" class="empty-cell">No workers found</td></tr>`;
}

$("workerSearch").addEventListener("input", renderWorkers);

/* ================= WORKER SELECTS ================= */

function renderWorkerOptions() {
  const options = workers.map(worker => `
    <option value="${escapeHTML(worker.id)}">
      ${escapeHTML(worker.name)}
    </option>
  `).join("");

  ["workWorker", "paymentWorker", "reportWorker"].forEach(id => {
    const select = $(id);
    if (!select) return;

    const previous = select.value;
    const firstOption = id === "reportWorker"
      ? `<option value="">All Workers</option>`
      : `<option value="">Select Worker</option>`;

    select.innerHTML = firstOption + options;

    if (workers.some(worker => worker.id === previous)) {
      select.value = previous;
    }
  });
}

/* ================= WORK ENTRY ================= */

$("workWorker").addEventListener("change", () => {
  const worker = workers.find(w => w.id === $("workWorker").value);

  $("workRate").value = worker
    ? Number(worker.defaultRate || 0)
    : "";

  calculateWorkAmount();
});

function calculateWorkAmount() {
  const quantity = Number($("workQuantity").value || 0);
  const rate = Number($("workRate").value || 0);

  $("workAmount").value = (quantity * rate).toFixed(2);
}

$("workQuantity").addEventListener("input", calculateWorkAmount);
$("workRate").addEventListener("input", calculateWorkAmount);

$("workForm").addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) return;

  const worker = workers.find(w => w.id === $("workWorker").value);

  if (!worker) {
    return showToast("Please select a worker.");
  }

  const date = $("workDate").value;
  const quantity = Number($("workQuantity").value);
  const rate = Number($("workRate").value);
  const amount = quantity * rate;

  if (!date || quantity <= 0 || rate < 0 ||
      !Number.isFinite(amount)) {
    return showToast("Please enter valid work details.");
  }

  try {
    await addDoc(collection(db, COLLECTIONS.work), {
      date,
      workerId: worker.id,
      workerName: worker.name,
      workType: $("workType").value,
      quantity,
      rate,
      amount,
      note: $("workNote").value.trim(),
      createdAt: serverTimestamp(),
      createdBy: currentUser.uid
    });

    $("workForm").reset();
    $("workDate").value = today();
    $("workAmount").value = "";

    await loadAllData();
    showToast("Work entry saved!");
  } catch (error) {
    showError(error.message);
  }
});

/* ================= WORKER DUES ================= */

function workerTotalWages(workerId) {
  return sum(
    workRecords.filter(r => r.workerId === workerId),
    "amount"
  );
}

function workerTotalPaid(workerId) {
  return sum(
    paymentRecords.filter(r => r.workerId === workerId),
    "amount"
  );
}

function workerDue(workerId) {
  return workerTotalWages(workerId) - workerTotalPaid(workerId);
}

$("paymentWorker").addEventListener("change", () => {
  const id = $("paymentWorker").value;
  $("workerDue").value = money(id ? workerDue(id) : 0);
});

/* ================= PAYMENTS ================= */

$("paymentForm").addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) return;

  const worker = workers.find(w => w.id === $("paymentWorker").value);
  const amount = Number($("paymentAmount").value);
  const date = $("paymentDate").value;

  if (!worker) {
    return showToast("Please select a worker.");
  }

  if (!date || !Number.isFinite(amount) || amount <= 0) {
    return showToast("Enter a valid payment amount.");
  }

  const due = workerDue(worker.id);

  if (amount > due) {
    return showToast("Payment is greater than outstanding wages.");
  }

  try {
    await addDoc(collection(db, COLLECTIONS.payments), {
      date,
      workerId: worker.id,
      workerName: worker.name,
      amount,
      method: $("paymentMethod").value,
      note: $("paymentNote").value.trim(),
      createdAt: serverTimestamp(),
      createdBy: currentUser.uid
    });

    $("paymentForm").reset();
    $("paymentDate").value = today();
    $("workerDue").value = "₹0";

    await loadAllData();
    showToast("Payment saved successfully!");
  } catch (error) {
    showError(error.message);
  }
});

/* ================= INCOME & EXPENSES ================= */

$("financeForm").addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) return;

  const date = $("financeDate").value;
  const type = $("financeType").value;
  const category = $("financeCategory").value.trim();
  const amount = Number($("financeAmount").value);

  if (!date || !category || !Number.isFinite(amount) || amount <= 0) {
    return showToast("Please enter valid transaction details.");
  }

  try {
    await addDoc(collection(db, COLLECTIONS.finance), {
      date,
      type,
      category,
      amount,
      note: $("financeNote").value.trim(),
      createdAt: serverTimestamp(),
      createdBy: currentUser.uid
    });

    $("financeForm").reset();
    $("financeDate").value = today();

    await loadAllData();
    showToast("Transaction saved successfully!");
  } catch (error) {
    showError(error.message);
  }
});

/* ================= RENDER TABLES ================= */

function renderWorkTable() {
  const filterDate = $("workFilterDate").value;

  const records = [...workRecords]
    .filter(r => !filterDate || r.date === filterDate)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  $("workTable").innerHTML = records.length
    ? records.map(r => `
      <tr>
        <td>${escapeHTML(r.date)}</td>
        <td>${escapeHTML(r.workerName)}</td>
        <td>${escapeHTML(r.workType)}</td>
        <td>${Number(r.quantity || 0)}</td>
        <td>${money(r.rate)}</td>
        <td>${money(r.amount)}</td>
      </tr>
    `).join("")
    : `<tr><td colspan="6" class="empty-cell">No work records found</td></tr>`;
}

$("workFilterDate").addEventListener("change", renderWorkTable);

function renderPaymentTable() {
  const records = [...paymentRecords]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  $("paymentsTable").innerHTML = records.length
    ? records.map(r => `
      <tr>
        <td>${escapeHTML(r.date)}</td>
        <td>${escapeHTML(r.workerName)}</td>
        <td>${money(r.amount)}</td>
        <td>${escapeHTML(r.method)}</td>
        <td><button class="table-action" type="button"
          data-receipt="${escapeHTML(r.id)}">Receipt</button></td>
      </tr>
    `).join("")
    : `<tr><td colspan="5" class="empty-cell">No payments found</td></tr>`;
}

function renderFinanceTable() {
  const records = [...financeRecords]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  $("financeTable").innerHTML = records.length
    ? records.map(r => `
      <tr>
        <td>${escapeHTML(r.date)}</td>
        <td>${escapeHTML(r.type)}</td>
        <td>${escapeHTML(r.category)}</td>
        <td>${money(r.amount)}</td>
        <td>${escapeHTML(r.note || "-")}</td>
      </tr>
    `).join("")
    : `<tr><td colspan="5" class="empty-cell">No transactions found</td></tr>`;
}

/* ================= PAYMENT RECEIPT ================= */

document.addEventListener("click", event => {
  const button = event.target.closest("[data-receipt]");
  if (!button) return;

  const payment = paymentRecords.find(
    p => p.id === button.dataset.receipt
  );

  if (!payment) return;

  const receipt = `
    <html>
    <head>
      <title>HEER GEMS Payment Receipt</title>
      <style>
        body { font-family: Arial; padding: 30px; }
        .receipt { max-width: 550px; margin: auto; border: 2px solid #c49a45; padding: 25px; }
        h2 { text-align: center; }
        p { padding: 8px; border-bottom: 1px solid #ddd; }
      </style>
    </head>
    <body>
      <div class="receipt">
        <h2>💎 HEER GEMS</h2>
        <h3>Payment Receipt</h3>
        <p>Date: ${escapeHTML(payment.date)}</p>
        <p>Worker: ${escapeHTML(payment.workerName)}</p>
        <p>Amount: ${money(payment.amount)}</p>
        <p>Method: ${escapeHTML(payment.method)}</p>
        <p>Note: ${escapeHTML(payment.note || "-")}</p>
        <p>Thank you!</p>
      </div>
      <script>window.print();<\/script>
    </body>
    </html>
  `;

  const receiptWindow = window.open("", "_blank");

  if (!receiptWindow) {
    return showToast("Please allow pop-ups to print receipt.");
  }

  receiptWindow.document.write(receipt);
  receiptWindow.document.close();
});

/* ================= DASHBOARD ================= */

function renderDashboard() {
  const totalWages = sum(workRecords, "amount");
  const totalPaid = sum(paymentRecords, "amount");
  const income = sum(
    financeRecords.filter(r => r.type === "income"), "amount"
  );
  const expenses = sum(
    financeRecords.filter(r => r.type === "expense"), "amount"
  );
  const quantity = sum(workRecords, "quantity");

  const cashBalance = income - expenses - totalPaid;

  $("totalWorkers").textContent = workers.length;
  $("totalWages").textContent = money(totalWages);
  $("wagesPaid").textContent = money(totalPaid);
  $("wagesDue").textContent = money(totalWages - totalPaid);
  $("otherIncome").textContent = money(income);
  $("companyExpenses").textContent = money(expenses);
  $("cashBalance").textContent = money(cashBalance);
  $("diamondsRecorded").textContent = quantity.toLocaleString("en-IN");

  const recent = [...workRecords]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, 8);

  $("recentWorkTable").innerHTML = recent.length
    ? recent.map(r => `
      <tr>
        <td>${escapeHTML(r.date)}</td>
        <td>${escapeHTML(r.workerName)}</td>
        <td>${escapeHTML(r.workType)}</td>
        <td>${Number(r.quantity || 0)}</td>
        <td>${money(r.amount)}</td>
      </tr>
    `).join("")
    : `<tr><td colspan="5" class="empty-cell">No records yet</td></tr>`;
}

/* ================= REPORTS ================= */

$("generateReport").addEventListener("click", () => {
  const from = $("reportFrom").value;
  const to = $("reportTo").value;
  const workerId = $("reportWorker").value;

  if (from && to && from > to) {
    return showToast("From Date cannot be after To Date.");
  }

  const records = workRecords.filter(r => {
    const inFrom = !from || r.date >= from;
    const inTo = !to || r.date <= to;
    const workerMatch = !workerId || r.workerId === workerId;

    return inFrom && inTo && workerMatch;
  }).sort((a, b) => String(a.date).localeCompare(String(b.date)));

  const quantity = sum(records, "quantity");
  const amount = sum(records, "amount");

  $("reportSummary").innerHTML = `
    <div><span>Total Work Entries</span><strong>${records.length}</strong></div>
    <div><span>Total Quantity</span><strong>${quantity}</strong></div>
    <div><span>Total Wages</span><strong>${money(amount)}</strong></div>
  `;

  $("reportTable").innerHTML = records.length
    ? records.map(r => `
      <tr>
        <td>${escapeHTML(r.date)}</td>
        <td>${escapeHTML(r.workerName)}</td>
        <td>${Number(r.quantity || 0)}</td>
        <td>${money(r.amount)}</td>
      </tr>
    `).join("")
    : `<tr><td colspan="4" class="empty-cell">No records found</td></tr>`;
});

$("printReport").addEventListener("click", () => {
  window.print();
});

/* ================= REFRESH ================= */

$("refreshDashboard").addEventListener("click", async () => {
  await loadAllData();
  showToast("Dashboard refreshed.");
});

/* ================= RENDER ALL ================= */

function renderAll() {
  renderWorkers();
  renderWorkerOptions();
  renderWorkTable();
  renderPaymentTable();
  renderFinanceTable();
  renderDashboard();

  const selectedWorker = $("paymentWorker").value;
  $("workerDue").value = money(
    selectedWorker ? workerDue(selectedWorker) : 0
  );
}
