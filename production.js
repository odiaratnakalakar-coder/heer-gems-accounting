
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ===================================
// FIREBASE CONFIGURATION
// ===================================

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

// New collection - Production
const productionRef = collection(db, "productionEntries");

let productionData = [];
let unsubscribeProduction = null;

// ===================================
// COMMON FUNCTIONS
// ===================================

const $ = id => document.getElementById(id);

function todayISO() {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000)
    .toISOString().split("T")[0];
}

function formatDate(date) {
  if (!date) return "";

  if (date.includes("/")) return date;

  const p = date.split("-");
  return `${p[2]}/${p[1]}/${p[0]}`;
}

function dateToISO(date) {
  if (!date) return "";

  if (date.includes("-")) return date;

  const p = date.split("/");
  if (p.length !== 3) return "";

  return `${p[2]}-${p[1].padStart(2,"0")}-${p[0].padStart(2,"0")}`;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function numberValue(id) {
  return Number($(id).value) || 0;
}

function showMessage(message, type = "success") {
  alert(message);
}

// ===================================
// LOGIN
// ===================================

$("loginBtn").addEventListener("click", login);

async function login() {
  const email = $("loginEmail").value.trim();
  const password = $("loginPassword").value;

  if (!email || !password) {
    $("loginMsg").textContent = "Email ଓ Password ଦିଅନ୍ତୁ";
    return;
  }

  $("loginBtn").disabled = true;
  $("loginMsg").textContent = "Please wait...";

  try {
    await signInWithEmailAndPassword(auth, email, password);
    $("loginMsg").textContent = "";
  } catch (error) {
    $("loginMsg").textContent = error.message;
  } finally {
    $("loginBtn").disabled = false;
  }
}

// ===================================
// LOGOUT
// ===================================

$("logoutBtn").addEventListener("click", async () => {
  if (!confirm("Logout କରିବେ କି?")) return;

  try {
    await signOut(auth);
  } catch (error) {
    showMessage(error.message, "error");
  }
});

// ===================================
// AUTH STATE
// ===================================

onAuthStateChanged(auth, user => {

  if (user) {
    $("loginScreen").classList.add("hidden");
    $("appScreen").classList.remove("hidden");

    $("userEmail").textContent = user.email || "";

    startProductionListener();

    setDefaultDates();

  } else {
    $("loginScreen").classList.remove("hidden");
    $("appScreen").classList.add("hidden");

    if (unsubscribeProduction) {
      unsubscribeProduction();
      unsubscribeProduction = null;
    }

    productionData = [];
  }
});

// ===================================
// DEFAULT DATES
// ===================================

function setDefaultDates() {
  const today = todayISO();
  const month = today.slice(0, 7);

  $("entryDate").value = formatDate(today);
  $("outsideDate").value = today;
  $("rawDate").value = today;
  $("workDate").value = today;
  $("paymentDate").value = today;
  $("financeDate").value = today;

  $("dailyPrintDate").value = today;
  $("printFromDate").value = today;
  $("printToDate").value = today;

  $("recordMonth").value = month;
  $("reportMonth").value = month;
  $("rawMonth").value = month;
  $("workMonth").value = month;
  $("accountReportMonth").value = month;

  $("todayText").textContent =
    "Today: " + formatDate(today);
}

// ===================================
// PAGE NAVIGATION
// ===================================

function openPage(page) {

  document.querySelectorAll(".page").forEach(section => {
    section.classList.remove("active");
  });

  const target = $(page);

  if (!target) return;

  target.classList.add("active");

  document.querySelectorAll("[data-page]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  $("pageTitle").textContent =
    document.querySelector(`[data-page="${page}"]`)?.textContent.trim()
    || page;

  $("sidebar").classList.remove("open");

  if (page === "dashboard") renderDashboard();
  if (page === "records") renderRecords();
  if (page === "reports") renderMonthlyReport();
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-open]").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.open);
  });
});

$("menuToggle").addEventListener("click", () => {
  $("sidebar").classList.toggle("open");
});

// ===================================
// FIRESTORE REALTIME LISTENER
// ===================================

function startProductionListener() {

  if (unsubscribeProduction) unsubscribeProduction();

  unsubscribeProduction = onSnapshot(
    productionRef,

    snapshot => {

      productionData = snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
      }));

      productionData.sort((a, b) =>
        dateToISO(b.date).localeCompare(dateToISO(a.date))
      );

      renderDashboard();
      renderRecords();
      renderMonthlyReport();

    },

    error => {
      console.error("Firestore Error:", error);
      showMessage("Database Error: " + error.message, "error");
    }
  );
}

// ===================================
// DAILY ENTRY SAVE
// ===================================

$("entryForm").addEventListener("submit", async event => {

  event.preventDefault();

  const editId = $("editId").value;

  const date = $("entryDate").value.trim();
  const dateISO = dateToISO(date);

  if (!dateISO || !/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
    showMessage("ଠିକ୍ Date ଦିଅନ୍ତୁ");
    return;
  }

  const data = {
    date: formatDate(dateISO),
    dateISO,
    department: $("department").value,
    karigar: numberValue("karigar"),
    production: numberValue("production"),
    repairing: numberValue("ripening"),
    cancel: numberValue("cancel"),
    remarks: $("remarks").value.trim(),
    updatedAt: serverTimestamp()
  };

  if (!data.department) {
    showMessage("Department Select କରନ୍ତୁ");
    return;
  }

  try {

    if (editId) {

      await updateDoc(
        doc(db, "productionEntries", editId),
        data
      );

      showMessage("Production Entry Updated Successfully");

    } else {

      data.createdAt = serverTimestamp();

      await addDoc(productionRef, data);

      showMessage("Production Entry Saved Successfully");
    }

    clearEntry();

    openPage("records");

  } catch (error) {
    console.error(error);
    showMessage("Save Error: " + error.message, "error");
  }

});

// ===================================
// CLEAR ENTRY
// ===================================

function clearEntry() {
  $("entryForm").reset();

  $("editId").value = "";
  $("entryDate").value = formatDate(todayISO());

  $("karigar").value = 0;
  $("production").value = 0;
  $("ripening").value = 0;
  $("cancel").value = 0;
}

$("clearEntryBtn").addEventListener("click", clearEntry);

// ===================================
// RECORDS TABLE
// ===================================

function renderRecords() {

  const tbody = $("recordsTable");
  if (!tbody) return;

  const search = $("recordSearch").value.toLowerCase();
  const month = $("recordMonth").value;

  const filtered = productionData.filter(item => {

    const matchSearch =
      (item.date || "").toLowerCase().includes(search) ||
      (item.department || "").toLowerCase().includes(search);

    const matchMonth =
      !month || (item.dateISO || "").startsWith(month);

    return matchSearch && matchMonth;
  });

  if (!filtered.length) {
    tbody.innerHTML =
      `<tr><td colspan="8">No Records Found</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(item => `

    <tr>
      <td>${escapeHTML(item.date)}</td>
      <td>${escapeHTML(item.department)}</td>
      <td>${item.karigar || 0}</td>
      <td>${item.production || 0}</td>
      <td>${item.repairing || 0}</td>
      <td>${item.cancel || 0}</td>
      <td>${escapeHTML(item.remarks)}</td>

      <td>
        <button onclick="editProduction('${item.id}')">
          Edit
        </button>

        <button onclick="deleteProduction('${item.id}')">
          Delete
        </button>
      </td>
    </tr>

  `).join("");

}

$("recordSearch").addEventListener("input", renderRecords);
$("recordMonth").addEventListener("change", renderRecords);

// ===================================
// EDIT PRODUCTION
// ===================================

window.editProduction = function(id) {

  const item = productionData.find(x => x.id === id);

  if (!item) return;

  $("editId").value = item.id;
  $("entryDate").value = item.date;
  $("department").value = item.department;
  $("karigar").value = item.karigar || 0;
  $("production").value = item.production || 0;
  $("ripening").value = item.repairing || 0;
  $("cancel").value = item.cancel || 0;
  $("remarks").value = item.remarks || "";

  openPage("entry");
};

// ===================================
// DELETE PRODUCTION
// ===================================

window.deleteProduction = async function(id) {

  if (!confirm("ଏହି Production Record Delete କରିବେ କି?")) {
    return;
  }

  try {

    await deleteDoc(
      doc(db, "productionEntries", id)
    );

    showMessage("Record Deleted Successfully");

  } catch (error) {
    showMessage(error.message, "error");
  }

};

// ===================================
// DASHBOARD
// ===================================

function renderDashboard() {

  const today = todayISO();
  const todaysData = productionData.filter(
    item => item.dateISO === today
  );

  const total = todaysData.reduce((sum, item) => {

    sum.karigar += Number(item.karigar || 0);
    sum.production += Number(item.production || 0);
    sum.repairing += Number(item.repairing || 0);
    sum.cancel += Number(item.cancel || 0);

    return sum;

  }, {
    karigar: 0,
    production: 0,
    repairing: 0,
    cancel: 0
  });

  $("todayKarigar").textContent = total.karigar;
  $("todayProduction").textContent = total.production;
  $("todayRepairing").textContent = total.repairing;
  $("todayCancel").textContent = total.cancel;

  const departments = {};

  todaysData.forEach(item => {

    const name = item.department || "Other";

    if (!departments[name]) {
      departments[name] = {
        karigar: 0,
        production: 0,
        repairing: 0,
        cancel: 0
      };
    }

    departments[name].karigar += Number(item.karigar || 0);
    departments[name].production += Number(item.production || 0);
    departments[name].repairing += Number(item.repairing || 0);
    departments[name].cancel += Number(item.cancel || 0);

  });

  $("todayTable").innerHTML =
    Object.entries(departments).map(([name, d]) => `

      <tr>
        <td>${escapeHTML(name)}</td>
        <td>${d.karigar}</td>
        <td>${d.production}</td>
        <td>${d.repairing}</td>
        <td>${d.cancel}</td>
      </tr>

    `).join("") ||
    `<tr><td colspan="5">No Production Today</td></tr>`;

}

// ===================================
// MONTHLY REPORT
// ===================================

function renderMonthlyReport() {

  const month = $("reportMonth").value;

  if (!month) return;

  const data = productionData.filter(item =>
    (item.dateISO || "").startsWith(month)
  );

  const total = {
    karigar: 0,
    production: 0,
    repairing: 0,
    cancel: 0
  };

  const departments = {};
  const daily = {};

  data.forEach(item => {

    const k = Number(item.karigar || 0);
    const p = Number(item.production || 0);
    const r = Number(item.repairing || 0);
    const c = Number(item.cancel || 0);

    total.karigar += k;
    total.production += p;
    total.repairing += r;
    total.cancel += c;

    const dept = item.department || "Other";

    if (!departments[dept]) {
      departments[dept] = {
        karigar: 0,
        production: 0,
        repairing: 0,
        cancel: 0
      };
    }

    departments[dept].karigar += k;
    departments[dept].production += p;
    departments[dept].repairing += r;
    departments[dept].cancel += c;

    const day = item.dateISO;

    if (!daily[day]) {
      daily[day] = {
        karigar: 0,
        production: 0,
        repairing: 0,
        cancel: 0
      };
    }

    daily[day].karigar += k;
    daily[day].production += p;
    daily[day].repairing += r;
    daily[day].cancel += c;

  });

  $("monthKarigar").textContent = total.karigar;
  $("monthProduction").textContent = total.production;
  $("monthRepairing").textContent = total.repairing;
  $("monthCancel").textContent = total.cancel;

  $("reportTitle").textContent =
    "Monthly Summary - " + month;

  $("monthlyDeptTable").innerHTML =
    Object.entries(departments).map(([name, d]) => `

      <tr>
        <td>${escapeHTML(name)}</td>
        <td>${d.karigar}</td>
        <td>${d.production}</td>
        <td>${d.repairing}</td>
        <td>${d.cancel}</td>
      </tr>

    `).join("") ||
    `<tr><td colspan="5">No Data</td></tr>`;

  $("monthlyDailyTable").innerHTML =
    Object.entries(daily).sort(([a], [b]) =>
      a.localeCompare(b)
    ).map(([date, d]) => `

      <tr>
        <td>${formatDate(date)}</td>
        <td>${d.karigar}</td>
        <td>${d.production}</td>
        <td>${d.repairing}</td>
        <td>${d.cancel}</td>
      </tr>

    `).join("") ||
    `<tr><td colspan="5">No Data</td></tr>`;

}

$("refreshReportBtn").addEventListener("click", renderMonthlyReport);
$("reportMonth").addEventListener("change", renderMonthlyReport);

// ===================================
// A4 PRINT
// ===================================

window.printEntry = function() {

  const department = $("department").value;

  if (!department) {
    showMessage("ପ୍ରଥମେ Entry କରନ୍ତୁ");
    return;
  }

  window.print();
};

// ===================================
// DAILY / DATE RANGE PRINT
// ===================================

$("dailyPrintBtn").addEventListener("click", () => {

  const date = $("dailyPrintDate").value;

  if (!date) {
    showMessage("Date Select କରନ୍ତୁ");
    return;
  }

  const data = productionData.filter(item =>
    item.dateISO === date
  );

  printProductionTable(data, "Daily Production Report");

});

$("dateRangePrintBtn").addEventListener("click", () => {

  const from = $("printFromDate").value;
  const to = $("printToDate").value;

  if (!from || !to || from > to) {
    showMessage("ଠିକ୍ Date Range Select କରନ୍ତୁ");
    return;
  }

  const data = productionData.filter(item =>
    item.dateISO >= from && item.dateISO <= to
  );

  printProductionTable(data, "Date Range Production Report");

});

function printProductionTable(data, title) {

  const rows = data.map(item => `

    <tr>
      <td>${escapeHTML(item.date)}</td>
      <td>${escapeHTML(item.department)}</td>
      <td>${item.karigar || 0}</td>
      <td>${item.production || 0}</td>
      <td>${item.repairing || 0}</td>
      <td>${item.cancel || 0}</td>
      <td>${escapeHTML(item.remarks)}</td>
    </tr>

  `).join("");

  const win = window.open("", "_blank");

  if (!win) {
    showMessage("Print Popup Allow କରନ୍ତୁ");
    return;
  }

  win.document.write(`

    <!DOCTYPE html>
    <html>
    <head>
      <title>${title}</title>

      <style>
        body {
          font-family: Arial, sans-serif;
          padding: 20px;
        }

        h2 {
          text-align: center;
          color: #b58b36;
        }

        table {
          width: 100%;
          border-collapse: collapse;
        }

        th, td {
          border: 1px solid #555;
          padding: 8px;
          text-align: center;
        }

        th {
          background: #eee;
        }

        @page {
          size: A4 landscape;
          margin: 12mm;
        }
      </style>
    </head>

    <body>

      <h2>💎 HEER GEMS</h2>
      <h3 style="text-align:center">${title}</h3>

      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Department</th>
            <th>Karigar</th>
            <th>Production</th>
            <th>Repairing</th>
            <th>Cancel</th>
            <th>Remarks</th>
          </tr>
        </thead>

        <tbody>${rows}</tbody>
      </table>

      <script>
        window.onload = () => {
          window.print();
        };
      <\/script>

    </body>
    </html>

  `);

  win.document.close();

}
