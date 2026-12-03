<!DOCTYPE html>  <html lang="or">  
<head>  
<meta charset="UTF-8">  
<meta name="viewport" content="width=device-width, initial-scale=1.0">  
<meta name="theme-color" content="#101828">  
<title>HEER GEMS - Production & Accounting</title>  
<link rel="stylesheet" href="production.css">  
</head>  
<body>  <!-- LOGIN -->  <div id="loginScreen" class="login">  
  <div class="loginbox">  
    <h1>💎 HEER GEMS</h1>  
    <p>Production & Accounting Management</p>  <label>Email</label>  
<input id="loginEmail" type="email" placeholder="Admin Email">  

<label>Password</label>  
<input id="loginPassword" type="password" placeholder="Password">  

<button class="btn gold" id="loginBtn">Login</button>  
<p id="loginMsg"></p>

  </div>  
</div>  <!-- MAIN APP -->  <div id="appScreen" class="app hidden">    <!-- SIDEBAR -->    <aside class="sidebar" id="sidebar">  <div class="brand">  
  <h2>💎 HEER GEMS</h2>  
  <p>Production & Accounting</p>  
</div>  

<div class="language-box">  
  <label for="languageSelect">🌐 Language</label>  
  <select id="languageSelect">  
    <option value="or">ଓଡ଼ିଆ</option>  
    <option value="hi">हिन्दी</option>  
    <option value="en">English</option>  
    <option value="gu">ગુજરાતી</option>  
  </select>  
</div>  

<nav class="menu">  

  <div class="menu-heading">PRODUCTION MANAGEMENT</div>  

  <button data-page="dashboard">🏠 Dashboard</button>  
  <button data-page="entry">📝 Daily Entry</button>  
  <button data-page="records">📋 Records</button>  
  <button data-page="reports">📊 Monthly Reports</button>  
  <button data-page="outside">🏭 Outside Company</button>  
  <button data-page="ledger">📒 Company Account Book</button>  
  <button data-page="rawMaterial">💎 Raw Material</button>  
  <button data-page="manager">👨‍💼 Manager</button>  

  <div class="menu-heading">ACCOUNTING MANAGEMENT</div>  

  <button data-page="workers">👷 Worker Management</button>  
  <button data-page="workEntry">💎 Work Entry</button>  
  <button data-page="workerPayments">💰 Worker Payments</button>  
  <button data-page="finance">📊 Income & Expenses</button>  
  <button data-page="accountReports">📑 Accounting Reports</button>  

</nav>  

<p id="userEmail"></p>

  </aside>    <!-- MAIN -->    <main class="main">  <header class="topbar">  
  <button class="hamburger" id="menuToggle">☰</button>  

  <div>  
    <h3 id="pageTitle">Dashboard</h3>  
    <small id="todayText"></small>  
  </div>  

  <button class="btn light" id="logoutBtn">Logout</button>  
</header>  

<div class="content">  

  <!-- PRODUCTION DASHBOARD -->  
  <section id="dashboard" class="page active">  

    <div class="home-menu">  

      <button data-open="dashboard"><span>🏠</span>Dashboard</button>  
      <button data-open="entry"><span>📝</span>Daily Entry</button>  
      <button data-open="records"><span>📋</span>Records</button>  
      <button data-open="reports"><span>📊</span>Monthly Reports</button>  
      <button data-open="outside"><span>🏭</span>Outside Company</button>  
      <button data-open="ledger"><span>📒</span>Company Account Book</button>  
      <button data-open="rawMaterial"><span>💎</span>Raw Material</button>  
      <button data-open="manager"><span>👨‍💼</span>Manager</button>  

      <button data-open="workers"><span>👷</span>Worker Management</button>  
      <button data-open="workEntry"><span>💎</span>Work Entry</button>  
      <button data-open="workerPayments"><span>💰</span>Worker Payments</button>  
      <button data-open="finance"><span>📊</span>Income & Expenses</button>  
      <button data-open="accountReports"><span>📑</span>Accounting Reports</button>  

    </div>  

    <div class="hero">  
      <h2>Welcome to HEER GEMS</h2>  
      <p>Production & Accounting Management System</p>  
    </div>  

    <div class="cards">  
      <div class="card">  
        <small>Today's Karigar</small>  
        <strong id="todayKarigar">0</strong>  
      </div>  

      <div class="card">  
        <small>Today's Production</small>  
        <strong id="todayProduction">0</strong>  
      </div>  

      <div class="card">  
        <small>Today's Repairing</small>  
        <strong id="todayRepairing">0</strong>  
      </div>  

      <div class="card">  
        <small>Today's Cancel</small>  
        <strong id="todayCancel">0</strong>  
      </div>  
    </div>  

    <div class="panel">  
      <h3>Today's Department Summary</h3>  

      <div class="tablewrap">  
        <table>  
          <thead>  
            <tr>  
              <th>Department</th>  
              <th>Karigar</th>  
              <th>Production</th>  
              <th>Repairing</th>  
              <th>Cancel</th>  
            </tr>  
          </thead>  
          <tbody id="todayTable"></tbody>  
        </table>  
      </div>  
    </div>  
  </section>  

  <!-- DAILY PRODUCTION ENTRY -->  
  <section id="entry" class="page">  
    <div class="panel">  
      <h3>Daily Production Entry</h3>  

      <form id="entryForm">  
        <input type="hidden" id="editId">  

        <label>Date</label>  
        <input id="entryDate" placeholder="DD/MM/YYYY" required>  

        <label>Department</label>  
        <select id="department" required>  
          <option value="">Select</option>  
          <option>Talia 1</option>  
          <option>Talia 2</option>  
          <option>Pel 1</option>  
          <option>Mathala 1</option>  
          <option>Mathala 2</option>  
          <option>Table</option>  
          <option>Russian</option>  
        </select>  

        <label>Total Karigar</label>  
        <input id="karigar" type="number" min="0" value="0">  

        <label>Total Production</label>  
        <input id="production" type="number" min="0" value="0">  

        <label>Total Repairing</label>  
        <input id="ripening" type="number" min="0" value="0">  

        <label>Total Cancel</label>  
        <input id="cancel" type="number" min="0" value="0">  

        <label>Remarks</label>  
        <input id="remarks">  

        <div class="actions">  
          <button class="btn gold" type="submit">Save Entry</button>  
          <button class="btn light" type="button" id="clearEntryBtn">Clear</button>  
          <button class="btn" type="button" onclick="printEntry()">Print A4</button>  
        </div>  
      </form>  
    </div>  
  </section>  

  <!-- PRODUCTION RECORDS -->  
  <section id="records" class="page">  
    <div class="panel">  
      <h3>Daily Production Records</h3>  

      <input id="recordSearch" placeholder="Search Date / Department">  
      <input id="recordMonth" type="month">  

      <!-- DAILY / DATE RANGE A4 PRINT -->  
      <div class="panel daily-print-panel no-print">  
        <h3>📄 Daily / Date Range A4 Print</h3>  
        <div class="print-grid">  
          <div class="print-box">  
            <h4>📅 Daily Print</h4>  
            <label for="dailyPrintDate">Select Date</label>  
            <input type="date" id="dailyPrintDate">  
            <button type="button" class="btn gold" id="dailyPrintBtn">🖨️ Daily Print A4</button>  
          </div>  
          <div class="print-box">  
            <h4>📆 Date Range Print</h4>  
            <label for="printFromDate">From Date</label>  
            <input type="date" id="printFromDate">  
            <label for="printToDate">To Date</label>  
            <input type="date" id="printToDate">  
            <button type="button" class="btn gold" id="dateRangePrintBtn">🖨️ Date Range Print A4</button>  
          </div>  
        </div>  
      </div>  


      <div class="tablewrap">  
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
              <th>Action</th>  
            </tr>  
          </thead>  
          <tbody id="recordsTable"></tbody>  
        </table>  
      </div>  
    </div>  
  </section>  

  <!-- MONTHLY PRODUCTION REPORT -->  
  <section id="reports" class="page">  
    <div class="panel">  
      <h3>Monthly Production Report</h3>  

      <input id="reportMonth" type="month">  
      <button class="btn gold" id="refreshReportBtn">Show Report</button>  

      <h3 id="reportTitle">Monthly Summary</h3>  

      <div class="cards">  
        <div class="card">Karigar<strong id="monthKarigar">0</strong></div>  
        <div class="card">Production<strong id="monthProduction">0</strong></div>  
        <div class="card">Repairing<strong id="monthRepairing">0</strong></div>  
        <div class="card">Cancel<strong id="monthCancel">0</strong></div>  
      </div>  

      <h3>Department Wise Report</h3>  

      <div class="tablewrap">  
        <table>  
          <thead>  
            <tr>  
              <th>Department</th>  
              <th>Karigar</th>  
              <th>Production</th>  
              <th>Repairing</th>  
              <th>Cancel</th>  
            </tr>  
          </thead>  
          <tbody id="monthlyDeptTable"></tbody>  
        </table>  
      </div>  

      <h3>Daily Totals</h3>  

      <div class="tablewrap">  
        <table>  
          <thead>  
            <tr>  
              <th>Date</th>  
              <th>Karigar</th>  
              <th>Production</th>  
              <th>Repairing</th>  
              <th>Cancel</th>  
            </tr>  
          </thead>  
          <tbody id="monthlyDailyTable"></tbody>  
        </table>  
      </div>  
    </div>  
  </section>  

  <!-- OUTSIDE COMPANY -->  
  <section id="outside" class="page">  

    <div class="hero">  
      <h2>Outside Company</h2>  
      <p>Work Out / Work In</p>  
    </div>  

    <div class="panel">  
      <h3>Outside Company Entry</h3>  

      <form id="outsideForm">  
        <input type="hidden" id="outsideEditId">  

        <label>Work Type</label>  
        <select id="outsideType">  
          <option value="OUT">Work Out</option>  
          <option value="IN">Work In</option>  
        </select>  

        <label>Date</label>  
        <input id="outsideDate" type="date" required>  

        <label>Department</label>  
        <select id="outsideDepartment">  
          <option value="">Select</option>  
          <option value="Talia">Talia</option>  
          <option value="Pel">Pel</option>  
          <option value="Mathal">Mathal</option>  
          <option value="Table">Table</option>  
          <option value="Russian">Russian</option>  
        </select>  

        <label>Company Name</label>  
        <input id="outsideCompany" list="companyList" required>  
        <datalist id="companyList"></datalist>  

        <label>Total Piece</label>  
        <input id="outsideTotal" type="number" min="0" value="0">  

        <label>Repairing Piece</label>  
        <input id="outsideRepair" type="number" min="0" value="0">  

        <label>Cancel Piece</label>  
        <input id="outsideCancel" type="number" min="0" value="0">  

        <label>Rate Per Piece</label>  
        <input id="outsideRate" type="number" min="0" step="0.01" value="0">  

        <label>Paid Amount</label>  
        <input id="outsidePaid" type="number" min="0" step="0.01" value="0">  

        <label>Remarks</label>  
        <input id="outsideRemarks">  

        <div class="stats">  
          <div class="stat">Net Piece<strong id="outsideNet">0</strong></div>  
          <div class="stat">Amount<strong id="outsideAmount">₹0</strong></div>  
          <div class="stat">Paid<strong id="outsidePaidView">₹0</strong></div>  
          <div class="stat">Balance<strong id="outsideBalance">₹0</strong></div>  
        </div>  

        <div class="actions">  
          <button class="btn gold" type="submit">Save</button>  
          <button class="btn light" type="button" id="outsideClearBtn">Clear</button>  
          <button class="btn wa" type="button" onclick="shareOutsideWhatsApp()">WhatsApp</button>  
          <button class="btn" type="button" onclick="printOutsideEntry()">Print A4</button>  
        </div>  
      </form>  
    </div>  

    <div class="panel">  
      <h3>Outside Company Records</h3>  
      <input id="outsideSearch" placeholder="Search Company">  
      <input id="outsideMonth" type="month">  
      <div id="outsideRecords"></div>  
    </div>  
  </section>  

  <!-- COMPANY LEDGER -->  
  <section id="ledger" class="page">  
    <div class="panel">  
      <h3>Company Account Book</h3>  

      <select id="ledgerType">  
        <option value="OUT">Work Out</option>  
        <option value="IN">Work In</option>  
      </select>  

      <select id="ledgerCompany">  
        <option value="">Select Company</option>  
      </select>  

      <input id="ledgerMonth" type="month">  

      <button class="btn gold" id="showLedgerBtn">Show Ledger</button>  
      <button class="btn" onclick="printLedger()">Print Ledger</button>  

      <h3 id="ledgerSubtitle">Company Ledger</h3>  

      <div class="stats">  
        <div class="stat">Total Piece<strong id="ledgerTotalPiece">0</strong></div>  
        <div class="stat">Cancel<strong id="ledgerCancel">0</strong></div>  
        <div class="stat">Net<strong id="ledgerNet">0</strong></div>  
        <div class="stat">Amount<strong id="ledgerAmount">₹0</strong></div>  
        <div class="stat">Paid<strong id="ledgerPaid">₹0</strong></div>  
        <div class="stat">Balance<strong id="ledgerBalance">₹0</strong></div>  
      </div>  

      <div class="tablewrap">  
        <table>  
          <thead>  
            <tr>  
              <th>Date</th>  
              <th>Department</th>  
              <th>Total</th>  
              <th>Repairing</th>  
              <th>Cancel</th>  
              <th>Net</th>  
              <th>Rate</th>  
              <th>Amount</th>  
              <th>Paid</th>  
              <th>Balance</th>  
            </tr>  
          </thead>  
          <tbody id="ledgerTable"></tbody>  
          <tfoot id="ledgerFoot"></tfoot>  
        </table>  
      </div>  
    </div>  
  </section>  

  <!-- RAW MATERIAL -->  
  <section id="rawMaterial" class="page">  
    <div class="panel">  
      <h3>💎 Raw Material Daily Entry</h3>  

      <form id="rawForm">  
        <input type="hidden" id="rawEditId">  

        <label>Date</label>  
        <input id="rawDate" type="date" required>  

        <label>Manager Name</label>  
        <input id="rawManager" required placeholder="Manager Name">  

        <label>Department</label>  
        <select id="rawDepartment" required>  
          <option value="">Select Department</option>  
          <option>Talia 1</option>  
          <option>Talia 2</option>  
          <option>Pel 1</option>  
          <option>Mathala 1</option>  
          <option>Mathala 2</option>  
          <option>Table</option>  
          <option>Russian</option>  
        </select>  

        <label>ଆସିଥିବା Piece</label>  
        <input id="rawReceived" type="number" min="0" value="0" required>  

        <label>ଆସିଥିବା Carat</label>  
        <input id="rawReceivedCarat" type="number" min="0" step="0.01" value="0" required>  

        <label>ତିଆରି Piece</label>  
        <input id="rawFinished" type="number" min="0" value="0" required>  

        <label>ତିଆରି Carat</label>  
        <input id="rawFinishedCarat" type="number" min="0" step="0.01" value="0" required>  

        <label>ଅତିରିକ୍ତ Piece</label>  
        <input id="rawExtra" type="number" min="0" value="0">  

        <label>Remarks</label>  
        <input id="rawRemarks">  

        <div class="stats">  
          <div class="stat">ବାକି Piece<strong id="rawBalance">0</strong></div>  
          <div class="stat">ବାକି Carat<strong id="rawCaratBalance">0.00</strong></div>  
        </div>  

        <div class="actions">  
          <button class="btn gold" type="submit">Save Raw Entry</button>  
          <button class="btn light" type="button" id="rawClearBtn">Clear</button>  
        </div>  
      </form>  
    </div>  

    <div class="panel">  
      <h3>Raw Material Records</h3>  
      <input id="rawMonth" type="month">  

      <div class="tablewrap">  
        <table>  
          <thead>  
            <tr>  
              <th>Date</th>  
              <th>Manager</th>  
              <th>Department</th>  
              <th>Received</th>  
              <th>Received Carat</th>  
              <th>Finished</th>  
              <th>Finished Carat</th>  
              <th>Extra Piece</th>  
              <th>Balance</th>  
              <th>Balance Carat</th>  
              <th>Action</th>  
            </tr>  
          </thead>  
          <tbody id="rawTable"></tbody>  
        </table>  
      </div>  
    </div>  
  </section>  

  <!-- MANAGER -->  
  <section id="manager" class="page">  
    <div class="panel">  
      <h3>👨‍💼 Manager Management</h3>  

      <form id="managerForm">  
        <input type="hidden" id="managerEditId">  

        <label>Manager Name</label>  
        <input id="managerName" required>  

        <label>Department</label>  
        <select id="managerDepartment" required>  
          <option value="">Select Department</option>  
          <option>Talia 1</option>  
          <option>Talia 2</option>  
          <option>Pel 1</option>  
          <option>Mathala 1</option>  
          <option>Mathala 2</option>  
          <option>Table</option>  
          <option>Russian</option>  
        </select>  

        <label>Manager Photo</label>  
        <input id="managerPhoto" type="file" accept="image/*">  

        <div id="managerPhotoPreview"></div>  

        <button class="btn gold" type="submit">Save Manager</button>  
        <button class="btn light" type="button" id="managerClearBtn">Clear</button>  
      </form>  
    </div>  

    <div class="panel">  
      <h3>Manager List</h3>  
      <div id="managerList"></div>  
    </div>  
  </section>  

  <!-- ACCOUNTING: WORKERS -->  
  <section id="workers" class="page">  
    <div class="panel">  
      <h3>👷 Worker Management</h3>  

      <form id="workerForm">  
        <input type="hidden" id="workerEditId">  

        <label>Worker Name</label>  
        <input id="workerName" required>  

        <label>Mobile Number</label>  
        <input id="workerPhone" type="tel">  

        <label>Worker Code</label>  
        <input id="workerCode">  

        <label>Default Rate</label>  
        <input id="workerRate" type="number" min="0" step="0.01" value="0">  

        <div class="actions">  
          <button class="btn gold" type="submit">Save Worker</button>  
          <button class="btn light" type="button" id="workerClearBtn">Clear</button>  
        </div>  
      </form>  
    </div>  

    <div class="panel">  
      <h3>Worker List</h3>  
      <input id="workerSearch" placeholder="Search Worker">  

      <div class="tablewrap">  
        <table>  
          <thead>  
            <tr>  
              <th>Name</th>  
              <th>Mobile</th>  
              <th>Code</th>  
              <th>Rate</th>  
              <th>Action</th>  
            </tr>  
          </thead>  
          <tbody id="workerTable"></tbody>  
        </table>  
      </div>  
    </div>  
  </section>  

  <!-- ACCOUNTING: WORK ENTRY -->  
  <section id="workEntry" class="page">  
    <div class="panel">  
      <h3>💎 Worker Work Entry</h3>  

      <form id="workForm">  
        <input type="hidden" id="workEditId">  

        <label>Date</label>  
        <input type="date" id="workDate" required>  

        <label>Worker</label>  
        <select id="workWorker" required>  
          <option value="">Select Worker</option>  
        </select>  

        <label>Work Type</label>  
        <input id="workType" required>  

        <label>Quantity</label>  
        <input type="number" id="workQuantity" min="0" step="0.01" required>  

        <label>Rate</label>  
        <input type="number" id="workRate" min="0" step="0.01" required>  

        <label>Total Amount</label>  
        <input type="number" id="workAmount" readonly>  

        <label>Note</label>  
        <input id="workNote">  

        <div class="actions">  
          <button class="btn gold" type="submit">Save Work</button>  
          <button class="btn light" type="button" id="workClearBtn">Clear</button>  
        </div>  
      </form>  
    </div>  

    <div class="panel">  
      <h3>Work Records</h3>  
      <input type="month" id="workMonth">  

      <div class="tablewrap">  
        <table>  
          <thead>  
            <tr>  
              <th>Date</th>  
              <th>Worker</th>  
              <th>Work Type</th>  
              <th>Quantity</th>  
              <th>Rate</th>  
              <th>Amount</th>  
              <th>Action</th>  
            </tr>  
          </thead>  
          <tbody id="workTable"></tbody>  
        </table>  
      </div>  
    </div>  
  </section>  

  <!-- ACCOUNTING: WORKER PAYMENTS -->  
  <section id="workerPayments" class="page">  
    <div class="panel">  
      <h3>💰 Worker Payments</h3>  

      <form id="paymentForm">  
        <input type="hidden" id="paymentEditId">  

        <label>Date</label>  
        <input type="date" id="paymentDate" required>  

        <label>Worker</label>  
        <select id="paymentWorker" required>  
          <option value="">Select Worker</option>  
        </select>  

        <label>Payment Amount</label>  
        <input type="number" id="paymentAmount" min="0.01" step="0.01" required>  

        <label>Payment Method</label>  
        <select id="paymentMethod">  
          <option value="Cash">Cash</option>  
          <option value="Bank">Bank</option>  
          <option value="UPI">UPI</option>  
        </select>  

        <label>Note</label>  
        <input id="paymentNote">  

        <div class="actions">  
          <button class="btn gold" type="submit">Save Payment</button>  
          <button class="btn light" type="button" id="paymentClearBtn">Clear</button>  
        </div>  
      </form>  
    </div>  

    <div class="panel">  
      <h3>Payment Records</h3>  

      <div class="tablewrap">  
        <table>  
          <thead>  
            <tr>  
              <th>Date</th>  
              <th>Worker</th>  
              <th>Amount</th>  
              <th>Method</th>  
              <th>Action</th>  
            </tr>  
          </thead>  
          <tbody id="paymentTable"></tbody>  
        </table>  
      </div>  
    </div>  
  </section>  

  <!-- ACCOUNTING: INCOME & EXPENSES -->  
  <section id="finance" class="page">  
    <div class="panel">  
      <h3>📊 Income & Expenses</h3>  

      <form id="financeForm">  
        <input type="hidden" id="financeEditId">  

        <label>Date</label>  
        <input type="date" id="financeDate" required>  

        <label>Transaction Type</label>  
        <select id="financeType">  
          <option value="income">Income</option>  
          <option value="expense">Expense</option>  
        </select>  

        <label>Category</label>  
        <input id="financeCategory" required>  

        <label>Amount</label>  
        <input type="number" id="financeAmount" min="0.01" step="0.01" required>  

        <label>Note</label>  
        <input id="financeNote">  

        <div class="actions">  
          <button class="btn gold" type="submit">Save Transaction</button>  
          <button class="btn light" type="button" id="financeClearBtn">Clear</button>  
        </div>  
      </form>  
    </div>  

    <div class="panel">  
      <h3>Income & Expense Records</h3>  

      <div class="tablewrap">  
        <table>  
          <thead>  
            <tr>  
              <th>Date</th>  
              <th>Type</th>  
              <th>Category</th>  
              <th>Amount</th>  
              <th>Note</th>  
              <th>Action</th>  
            </tr>  
          </thead>  
          <tbody id="financeTable"></tbody>  
        </table>  
      </div>  
    </div>  
  </section>  

  <!-- ACCOUNTING REPORTS -->  
  <section id="accountReports" class="page">  
    <div class="panel">  
      <h3>📑 Accounting Reports</h3>  

      <label>Select Month</label>  
      <input type="month" id="accountReportMonth">  

      <div class="cards">  
        <div class="card">  
          <small>Total Work Amount</small>  
          <strong id="reportWorkTotal">₹0.00</strong>  
        </div>  

        <div class="card">  
          <small>Worker Payments</small>  
          <strong id="reportPaidTotal">₹0.00</strong>  
        </div>  

        <div class="card">  
          <small>Worker Due</small>  
          <strong id="reportDueTotal">₹0.00</strong>  
        </div>  

        <div class="card">  
          <small>Other Income</small>  
          <strong id="reportIncomeTotal">₹0.00</strong>  
        </div>  

        <div class="card">  
          <small>Company Expenses</small>  
          <strong id="reportExpenseTotal">₹0.00</strong>  
        </div>  

        <div class="card">  
          <small>Cash Balance</small>  
          <strong id="reportCashBalance">₹0.00</strong>  
        </div>  
      </div>  
    </div>  

    <div class="panel">  
      <h3>Worker-wise Report</h3>  

      <div class="tablewrap">  
        <table>  
          <thead>  
            <tr>  
              <th>Worker</th>  
              <th>Total Work</th>  
              <th>Paid</th>  
              <th>Due</th>  
            </tr>  
          </thead>  
          <tbody id="workerReportTable"></tbody>  
        </table>  
      </div>  
    </div>  
  </section>  

</div>  

<footer class="footer">  
  HEER GEMS Production & Accounting Management  
</footer>

  </main>  
</div>  <script type="module" src="production.js"></script>  </body>  
</html>
