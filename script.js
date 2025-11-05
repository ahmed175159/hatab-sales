const tbody = document.querySelector("#invoiceTable tbody");
const addRowBtn = document.getElementById("addRow");
const clearAllBtn = document.getElementById("clearAll");
const savePDFBtn = document.getElementById("savePDF");
const downloadCSVBtn = document.getElementById("downloadCSV");
const totalEl = document.getElementById("total");
const dateEl = document.getElementById("invoiceDate");
const editInvoiceBtn = document.getElementById("editInvoice");
const ownerNameEl = document.getElementById("ownerName");

// تعديل فاتورة موجودة
editInvoiceBtn.addEventListener("click", () => {
  const name = prompt("ادخل اسم صاحب الفاتورة اللي عايز تعدلها:").trim();
  if (!name) return;
  const key = Object.keys(localStorage).find((k) => k === `invoice_${name}`);
  if (!key) return alert("لا توجد فاتورة بهذا الاسم.");

  const data = JSON.parse(localStorage.getItem(key));
  tbody.innerHTML = "";
  data.rows.forEach((row) => createRowFromData(row));
  dateEl.value = data.date;
  ownerNameEl.value = data.owner;
  updateTotal();
});

// إنشاء صف جديد
function createRow() {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td></td>
    <td><input type="date" value="${dateEl.value || ""}"></td>
    <td><input type="text"></td>
    <td><input type="number" min="0"></td>
    <td>
      <select>
        <option value="كجم">كجم</option>
        <option value="لتر">لتر</option>
      </select>
    </td>
    <td><input type="number" min="0" step="0.01"></td>
    <td><input type="number" min="0" step="0.01"></td>
    <td class="line">0.00</td>
    <td><button class="del">❌</button></td>
  `;
  tbody.appendChild(tr);
  updateIndexes();
  updateLine(tr);

  const inputs = tr.querySelectorAll("input, select");

  inputs.forEach((inp) => inp.addEventListener("input", () => updateLine(tr)));

  // تنقل بين الخانات بالـ Enter و Tab
  inputs.forEach((input, idx) => {
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        if (inputs[idx + 1]) inputs[idx + 1].focus();
        else {
          createRow();
          setTimeout(() => {
            tbody.lastElementChild.querySelectorAll("input, select")[0].focus();
          }, 50);
        }
      }
    });
  });

  // حذف الصف
  tr.querySelector(".del").addEventListener("click", () => {
    tr.remove();
    updateIndexes();
    updateTotal();
  });
}

// تحديث إجمالي كل صف
function updateLine(tr) {
  const [date, name, qty, unit, price, discount] = Array.from(
    tr.querySelectorAll("input, select")
  ).map((i) => i.value);
  const line = (qty || 0) * (price || 0) - (discount || 0);
  tr.querySelector(".line").textContent = line.toFixed(2);
  updateTotal();
}

// ترتيب أرقام الصفوف
function updateIndexes() {
  tbody
    .querySelectorAll("tr")
    .forEach((tr, i) => (tr.cells[0].textContent = i + 1));
}

// تحديث المجموع الكلي
function updateTotal() {
  let total = 0;
  tbody
    .querySelectorAll(".line")
    .forEach((td) => (total += parseFloat(td.textContent) || 0));
  totalEl.textContent = total.toFixed(2);
}

// إضافة صف عند الضغط على زر
addRowBtn.addEventListener("click", createRow);

// مسح كل البيانات
clearAllBtn.addEventListener("click", () => {
  if (confirm("هل تريد مسح كل البيانات؟")) {
    tbody.innerHTML = "";
    createRow();
    updateTotal();
  }
});

// حفظ الفاتورة في localStorage
function saveInvoiceToStorage() {
  const ownerName = ownerNameEl.value.trim();
  if (!ownerName) return alert("⚠️ ادخل اسم صاحب الفاتورة أولاً!");
  const rows = Array.from(tbody.querySelectorAll("tr")).map((tr) => {
    const cells = tr.querySelectorAll("input, select");
    return Array.from(cells).map((c) => c.value);
  });
  const invoiceData = {
    date: dateEl.value,
    owner: ownerName,
    rows,
    total: parseFloat(totalEl.textContent),
  };
  localStorage.setItem(`invoice_${ownerName}`, JSON.stringify(invoiceData));
}

// حفظ PDF
savePDFBtn.addEventListener("click", saveInvoiceToStorage);
savePDFBtn.addEventListener("click", () => {
  const clone = document.body.cloneNode(true);
  clone.querySelector(".toolbar")?.remove();
  html2pdf()
    .set({
      margin: 0.5,
      filename: `فاتورة_${ownerNameEl.value.trim()}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: "in", format: "a4", orientation: "portrait" },
    })
    .from(clone)
    .save();
});

// تحميل CSV
downloadCSVBtn.addEventListener("click", () => {
  saveInvoiceToStorage(); // يحفظ قبل التحميل
  const rows = Array.from(tbody.querySelectorAll("tr")).map((tr) => {
    const cells = tr.querySelectorAll("input, select");
    return Array.from(cells).map((c) => c.value);
  });
  let csv = "رقم,تاريخ,اسم الصنف,الكمية,الوحدة,سعر الوحدة,الخصم,الإجمالي\n";
  rows.forEach((r, i) => (csv += `${i + 1},${r.join(",")}\n`));
  const blob = new Blob([csv], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `فاتورة_${ownerNameEl.value.trim()}.csv`;
  link.click();
});

// إنشاء صف من بيانات موجودة
function createRowFromData(data) {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td></td>
    <td><input type="date" value="${data[0] || ""}"></td>
    <td><input type="text" value="${data[1] || ""}"></td>
    <td><input type="number" min="0" value="${data[2] || ""}"></td>
    <td>
      <select>
        <option value="كجم" ${data[3] === "كجم" ? "selected" : ""}>كجم</option>
        <option value="لتر" ${data[3] === "لتر" ? "selected" : ""}>لتر</option>
      </select>
    </td>
    <td><input type="number" min="0" step="0.01" value="${data[4] || ""}"></td>
    <td><input type="number" min="0" step="0.01" value="${data[5] || ""}"></td>
    <td class="line">${data[6] || "0.00"}</td>
    <td><button class="del">❌</button></td>
  `;
  tbody.appendChild(tr);
  updateIndexes();
  updateLine(tr);

  const inputs = tr.querySelectorAll("input, select");
  inputs.forEach((inp) => inp.addEventListener("input", () => updateLine(tr)));
  inputs.forEach((input, idx) => {
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        if (inputs[idx + 1]) inputs[idx + 1].focus();
        else {
          createRow();
          setTimeout(() => {
            tbody.lastElementChild.querySelectorAll("input, select")[0].focus();
          }, 50);
        }
      }
    });
  });

  tr.querySelector(".del").addEventListener("click", () => {
    tr.remove();
    updateIndexes();
    updateTotal();
  });
}

// إنشاء صف افتراضي عند البداية
createRow();
