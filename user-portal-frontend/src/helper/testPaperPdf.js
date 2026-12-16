import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import katex from "katex";
import apis from "./Apis";

const getImageUrl = (path) => {
  if (!path || path === "null" || path === "undefined") return "";
  if (String(path).startsWith("http")) return path;
  return `${apis.BASE}${path}`;
};

const sanitizeFilename = (name) => {
  return String(name || "Test")
    .replace(/[<>:"/\\|?*]+/g, "_")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "") || "Test";
};

const escapeHtml = (str) => {
  if (str == null) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

const cleanLatexText = (text) => {
  if (!text || typeof text !== "string") return "";
  return text
    .replace(/\\text\{\s*%\s*\}/gi, "%")
    .replace(/\\text\{%\}/gi, "%")
    .replace(/\\text\{\s*\\%\s*\}/gi, "%")
    .replace(/-\\text\{([a-zA-Z0-9_]+)\}\$/gi, "-$1")
    .replace(/-\\text\{([a-zA-Z0-9_]+)\}/gi, "-$1")
    .replace(/\\text\{([a-zA-Z0-9_\s,]+)\}/gi, "$1")
    .replace(/\\circC/gi, "°C")
    .replace(/\^\\circ C/gi, "°C")
    .replace(/\^\\circ/gi, "°")
    .replace(/\\cdot([a-zA-Z0-9])/gi, " · $1")
    .replace(/\\cdot\b/gi, " · ")
    .replace(/\\to\b/gi, "→")
    .replace(/\\rightarrow\b/gi, "→");
};

const formatMathToHtml = (rawText) => {
  if (!rawText) return "";
  const text = cleanLatexText(rawText);
  const masterRegex = /(<svg[^]+?<\/svg>|\$\$[^]+?\$\$|\$[^]+?\$|\\\(.*?\\\)|\\\[.*?\\\]|\*\*.*?\*\*)/gi;
  const parts = text.split(masterRegex);

  return parts
    .map((part) => {
      if (!part) return "";
      if (part.toLowerCase().startsWith("<svg") && part.toLowerCase().endsWith("</svg>")) {
        return `<div class="svg-wrap">${part}</div>`;
      }
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        return `<strong>${escapeHtml(part.slice(2, -2))}</strong>`;
      }

      let isMath = false;
      let mathContent = part;
      if (part.startsWith("$$") && part.endsWith("$$")) {
        isMath = true;
        mathContent = part.slice(2, -2).trim();
      } else if (part.startsWith("$") && part.endsWith("$")) {
        isMath = true;
        mathContent = part.slice(1, -1).trim();
      } else if (part.startsWith("\\(") && part.endsWith("\\)")) {
        isMath = true;
        mathContent = part.slice(2, -2).trim();
      } else if (part.startsWith("\\[") && part.endsWith("\\]")) {
        isMath = true;
        mathContent = part.slice(2, -2).trim();
      } else if (part.includes("\\frac") || part.includes("\\sqrt") || part.includes("\\mathrm")) {
        isMath = true;
        mathContent = part.replace(/^\\\(|\\\)$/g, "").trim();
      }

      if (isMath && mathContent) {
        try {
          return katex.renderToString(mathContent, { displayMode: false, throwOnError: false });
        } catch (e) {
          return escapeHtml(part);
        }
      }
      return escapeHtml(part).replace(/\n/g, "<br/>");
    })
    .join("");
};

const cleanPlainMath = (rawText) => {
  if (rawText == null) return "";
  return cleanLatexText(String(rawText))
    .replace(/\$\$?/g, "")
    .replace(/\\\(|\\\)|\\\[|\\\]/g, "")
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "($1)/($2)")
    .replace(/\\sqrt\{([^}]+)\}/g, "sqrt($1)")
    .replace(/\s+/g, " ")
    .trim();
};

const parseMatchColumn = (bodyText) => {
  if (!bodyText) return null;
  const col1Index = bodyText.indexOf("Column I:");
  const col2Index = bodyText.indexOf("Column II:");
  if (col1Index === -1 || col2Index === -1) return null;

  const parseRows = (text) =>
    text
      .split(/\n+/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

  return {
    instruction: bodyText.substring(0, col1Index).trim(),
    column1: parseRows(bodyText.substring(col1Index + 9, col2Index).trim()),
    column2: parseRows(bodyText.substring(col2Index + 10).trim()),
  };
};

const findOptionIndex = (options, answerVal) => {
  if (!Array.isArray(options) || answerVal == null) return -1;
  let idx = options.indexOf(answerVal);
  if (idx !== -1) return idx;
  const trimmedAns = String(answerVal).trim();
  if (!trimmedAns) return -1;
  return options.findIndex((opt) => String(opt || "").trim() === trimmedAns);
};

export const formatCorrectAnswerText = (question) => {
  if (!question) return "-";
  const qType = (question.questionType || "SINGLE").toUpperCase();
  const rawAns = question.answer;
  const options = Array.isArray(question.options) ? question.options : [];

  if (qType === "NUMERICAL") {
    const val = rawAns != null ? String(rawAns).trim() : "";
    return val || "-";
  }

  const formatSingleToken = (token) => {
    const idx = findOptionIndex(options, token);
    if (idx !== -1) {
      const letter = String.fromCharCode(65 + idx);
      const optText = cleanPlainMath(options[idx]);
      if (!optText || optText.toUpperCase() === letter) {
        return letter;
      }
      return `${letter} (${optText})`;
    }
    const clean = cleanPlainMath(token);
    return clean || "-";
  };

  if (qType === "MULTIPLE") {
    const tokens = Array.isArray(rawAns)
      ? rawAns
      : String(rawAns || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
    if (tokens.length === 0) return "-";
    return tokens.map(formatSingleToken).join(", ");
  }

  return formatSingleToken(rawAns);
};

const openPrintDocument = (html) => {
  const printWindow = window.open("", "_blank");
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    return;
  }

  let iframe = document.getElementById("teacher-pdf-print-iframe");
  if (!iframe) {
    iframe = document.createElement("iframe");
    iframe.id = "teacher-pdf-print-iframe";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);
  }
  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();
};

const isPlaceholderOption = (optText, idx) => {
  const t = String(optText || "").trim();
  const letter = String.fromCharCode(65 + idx);
  return t === "" || t.toUpperCase() === letter || t === String(idx + 1);
};

/**
 * Generates and opens a printable/downloadable Question Paper PDF
 * containing ONLY questions, marks, images, and options — NO answers or results.
 */
export const downloadQuestionPaperPdf = ({
  testTitle,
  targetClassName,
  maxmarks,
  duration,
  examFormat,
  questions,
}) => {
  const safeTitle = escapeHtml(testTitle || "Question Paper");
  const safeClass = escapeHtml(examFormat || targetClassName || "");
  const totalMarks =
    maxmarks != null && maxmarks > 0
      ? maxmarks
      : (questions || []).reduce((acc, q) => acc + (Number(q?.marks) || 0), 0);
  const durationMins = duration ? Math.round(Number(duration) / 60) : null;

  let currentSubject = null;
  const questionBlocksHtml = (questions || [])
    .map((q, index) => {
      if (!q) return "";
      const subj = (q.subjectName || "").trim();
      let sectionBanner = "";
      if (subj && subj !== currentSubject) {
        currentSubject = subj;
        sectionBanner = `<div class="subject-banner">Section: ${escapeHtml(subj)}</div>`;
      }

      const qType = (q.questionType || "SINGLE").toUpperCase();
      const bodyRaw = q.body || "";
      const matchData = parseMatchColumn(bodyRaw);

      let bodyHtml = "";
      if (matchData) {
        bodyHtml = `
          <div>${formatMathToHtml(matchData.instruction)}</div>
          <table class="match-table">
            <thead><tr><th>Column I</th><th>Column II</th></tr></thead>
            <tbody>
              ${Array.from({ length: Math.max(matchData.column1.length, matchData.column2.length) })
                .map(
                  (_, rIdx) => `
                  <tr>
                    <td>${formatMathToHtml(matchData.column1[rIdx] || "")}</td>
                    <td>${formatMathToHtml(matchData.column2[rIdx] || "")}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        `;
      } else if (bodyRaw.trim() !== "") {
        bodyHtml = formatMathToHtml(bodyRaw);
      }

      const hasBodyImg =
        q.bodyImage &&
        q.bodyImage !== "null" &&
        q.bodyImage !== "undefined" &&
        String(q.bodyImage).trim() !== "";

      const options = Array.isArray(q.options) ? q.options : [];
      const optImgs = Array.isArray(q.optionImages) ? q.optionImages : [];
      const hasAnyOptImage = optImgs.some(
        (img) => img && img !== "null" && img !== "undefined" && String(img).trim() !== ""
      );
      const allOptionsArePlaceholders =
        options.length > 0 &&
        !hasAnyOptImage &&
        options.every((opt, i) => isPlaceholderOption(opt, i));

      let optionsHtml = "";
      if (qType === "NUMERICAL") {
        optionsHtml = `<div class="numerical-blank">Answer (Numerical Value): ______________________</div>`;
      } else if (options.length > 0) {
        if (allOptionsArePlaceholders && hasBodyImg) {
          optionsHtml = `<div class="options-inline">${options
            .map((_, i) => `<span>(${String.fromCharCode(65 + i)}) [ &nbsp;&nbsp; ]</span>`)
            .join("")}</div>`;
        } else {
          optionsHtml = `<div class="options-grid">${options
            .map((opt, i) => {
              const letter = String.fromCharCode(65 + i);
              const imgPath = optImgs[i];
              const hasImg =
                imgPath &&
                imgPath !== "null" &&
                imgPath !== "undefined" &&
                String(imgPath).trim() !== "";
              const optTextHtml =
                opt && String(opt).trim() !== "" ? formatMathToHtml(opt) : "";
              return `
                <div class="option-item">
                  <span class="opt-label">(${letter})</span>
                  <div class="opt-content">
                    ${optTextHtml}
                    ${hasImg ? `<img class="opt-img" src="${getImageUrl(imgPath)}" alt="Option ${letter}" />` : ""}
                  </div>
                </div>
              `;
            })
            .join("")}</div>`;
        }
      }

      return `
        ${sectionBanner}
        <div class="question-block">
          <div class="q-header">
            <div class="q-title"><strong>Q${index + 1}.</strong> ${bodyHtml}</div>
            <div class="q-meta">[${q.marks || 0} Marks]</div>
          </div>
          ${hasBodyImg ? `<img class="q-img" src="${getImageUrl(q.bodyImage)}" alt="Question ${index + 1}" />` : ""}
          ${optionsHtml}
        </div>
      `;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${safeTitle} - Question Paper</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.8/katex.min.css" />
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif;
      margin: 0;
      padding: 24px;
      background: #f8fafc;
      color: #0f172a;
      line-height: 1.5;
    }
    .no-print-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #1e293b;
      color: #fff;
      padding: 12px 24px;
      margin: -24px -24px 20px -24px;
    }
    .toolbar-btn {
      padding: 8px 16px;
      font-size: 14px;
      font-weight: 600;
      border: none;
      border-radius: 6px;
      cursor: pointer;
    }
    .btn-save { background: #22c55e; color: #fff; margin-right: 8px; }
    .btn-close { background: #475569; color: #fff; }
    .paper-header {
      background: #fff;
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      padding: 16px 20px;
      margin-bottom: 18px;
    }
    .paper-title {
      font-size: 20px;
      font-weight: 700;
      text-align: center;
      color: #1e3a8a;
      margin: 0 0 8px 0;
    }
    .paper-meta {
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      font-size: 13px;
      color: #334155;
      border-top: 1px solid #e2e8f0;
      padding-top: 8px;
    }
    .candidate-row {
      display: flex;
      justify-content: space-between;
      gap: 20px;
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px dashed #cbd5e1;
      font-size: 13px;
      color: #475569;
    }
    .subject-banner {
      background: #1e3a8a;
      color: #fff;
      font-weight: 700;
      font-size: 14px;
      padding: 6px 12px;
      border-radius: 4px;
      margin: 18px 0 10px 0;
      page-break-after: avoid;
      break-after: avoid;
    }
    .question-block {
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 12px 14px;
      margin-bottom: 12px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .q-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
    }
    .q-title { flex: 1; font-size: 14px; }
    .q-meta {
      font-size: 12px;
      font-weight: 600;
      color: #475569;
      white-space: nowrap;
    }
    .q-img {
      display: block;
      max-width: 100%;
      max-height: 260px;
      margin: 8px 0;
      object-fit: contain;
    }
    .options-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px 16px;
      margin-top: 8px;
    }
    .option-item {
      display: flex;
      align-items: flex-start;
      gap: 6px;
      font-size: 13.5px;
    }
    .opt-label { font-weight: 600; color: #1e293b; }
    .opt-content { flex: 1; min-width: 0; }
    .opt-img {
      display: block;
      max-width: 160px;
      max-height: 110px;
      margin-top: 4px;
    }
    .options-inline {
      display: flex;
      gap: 24px;
      flex-wrap: wrap;
      margin-top: 8px;
      font-size: 13px;
      color: #334155;
    }
    .numerical-blank {
      margin-top: 8px;
      font-size: 13px;
      color: #334155;
    }
    .match-table {
      width: 100%;
      border-collapse: collapse;
      margin: 8px 0;
      font-size: 13px;
    }
    .match-table th, .match-table td {
      border: 1px solid #cbd5e1;
      padding: 6px 10px;
      text-align: left;
    }
    .match-table th { background: #f1f5f9; }
    .svg-wrap { margin: 8px 0; text-align: center; }
    @media print {
      body { padding: 0; background: #fff; }
      .no-print-toolbar { display: none !important; }
      .question-block { border-color: #cbd5e1; }
    }
  </style>
</head>
<body>
  <div class="no-print-toolbar">
    <span><strong>Question Paper Preview</strong> — Use "Save as PDF" in the print dialog to download.</span>
    <div>
      <button class="toolbar-btn btn-save" onclick="window.print()">Download / Print PDF</button>
      <button class="toolbar-btn btn-close" onclick="window.close()">Close</button>
    </div>
  </div>

  <div class="paper-header">
    <h1 class="paper-title">${safeTitle}</h1>
    <div class="paper-meta">
      <span><strong>Total Questions:</strong> ${(questions || []).length}</span>
      <span><strong>Max Marks:</strong> ${totalMarks}</span>
      ${durationMins ? `<span><strong>Duration:</strong> ${durationMins} mins</span>` : ""}
      ${safeClass ? `<span><strong>Class / Format:</strong> ${safeClass}</span>` : ""}
    </div>
    <div class="candidate-row">
      <span>Student Name: ______________________________</span>
      <span>Roll No. / ID: _____________________</span>
    </div>
  </div>

  ${questionBlocksHtml || "<p>No questions found in this test.</p>"}

  <script>
    window.onload = function() {
      var imgs = Array.prototype.slice.call(document.images || []);
      var waitImages = imgs.map(function(img) {
        if (img.complete) return Promise.resolve();
        return new Promise(function(resolve) {
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
        });
      });
      var timeout = new Promise(function(resolve) { setTimeout(resolve, 5000); });
      Promise.race([Promise.all(waitImages), timeout]).then(function() {
        setTimeout(function() { window.print(); }, 250);
      });
    };
  </script>
</body>
</html>`;

  openPrintDocument(html);
};

/**
 * Generates and downloads an Answer Key PDF showing ONLY Question Number
 * and Correct Answer in a structured table format.
 */
export const downloadAnswerKeyPdf = ({ testTitle, targetClassName, examFormat, questions }) => {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const list = Array.isArray(questions) ? questions : [];

  doc.setFontSize(16);
  doc.setTextColor(30, 58, 138);
  doc.text(`${testTitle || "Test"} - Answer Key`, 14, 16);

  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  const subtitleParts = [`Total Questions: ${list.length}`];
  const formatLabel = examFormat || targetClassName;
  if (formatLabel) subtitleParts.push(`Class / Format: ${formatLabel}`);
  doc.text(subtitleParts.join("   |   "), 14, 22);

  const entries = list.map((q, idx) => ({
    qNo: `Q${idx + 1}`,
    ans: formatCorrectAnswerText(q),
  }));

  const maxAnsLen = entries.reduce((m, e) => Math.max(m, e.ans.length), 0);
  const useThreeColumns = entries.length > 20 && maxAnsLen <= 18;

  let head;
  let body;
  let columnStyles;

  if (useThreeColumns) {
    const numRows = Math.ceil(entries.length / 3);
    head = [["Q. No.", "Correct Answer", "Q. No.", "Correct Answer", "Q. No.", "Correct Answer"]];
    body = [];
    for (let r = 0; r < numRows; r++) {
      const c1 = entries[r] || { qNo: "", ans: "" };
      const c2 = entries[r + numRows] || { qNo: "", ans: "" };
      const c3 = entries[r + numRows * 2] || { qNo: "", ans: "" };
      body.push([c1.qNo, c1.ans, c2.qNo, c2.ans, c3.qNo, c3.ans]);
    }
    columnStyles = {
      0: { halign: "center", fontStyle: "bold", cellWidth: 18 },
      1: { halign: "center", cellWidth: 42 },
      2: { halign: "center", fontStyle: "bold", cellWidth: 18 },
      3: { halign: "center", cellWidth: 42 },
      4: { halign: "center", fontStyle: "bold", cellWidth: 18 },
      5: { halign: "center", cellWidth: 42 },
    };
  } else {
    head = [["Q. No.", "Correct Answer"]];
    body = entries.map((e) => [e.qNo, e.ans]);
    columnStyles = {
      0: { halign: "center", fontStyle: "bold", cellWidth: 35 },
      1: { halign: "left" },
    };
  }

  autoTable(doc, {
    startY: 27,
    head,
    body,
    theme: "grid",
    headStyles: {
      fillColor: [63, 81, 181],
      textColor: 255,
      halign: "center",
      fontStyle: "bold",
      fontSize: 9.5,
    },
    styles: {
      fontSize: 9,
      cellPadding: 2.5,
      valign: "middle",
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles,
    margin: { left: 14, right: 14 },
  });

  doc.save(`${sanitizeFilename(testTitle)}_Answer_Key.pdf`);
};
