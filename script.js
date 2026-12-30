const STATE_CODES = {
  AN: "Andaman and Nicobar Islands",
  AP: "Andhra Pradesh",
  AR: "Arunachal Pradesh",
  AS: "Assam",
  BR: "Bihar",
  CH: "Chandigarh",
  CT: "Chhattisgarh",
  CG: "Chhattisgarh",
  DD: "Daman and Diu",
  DL: "Delhi",
  DN: "Dadra and Nagar Haveli",
  GA: "Goa",
  GJ: "Gujarat",
  HP: "Himachal Pradesh",
  HR: "Haryana",
  JH: "Jharkhand",
  JK: "Jammu and Kashmir",
  KA: "Karnataka",
  KL: "Kerala",
  LA: "Ladakh",
  LD: "Lakshadweep",
  MH: "Maharashtra",
  ML: "Meghalaya",
  MN: "Manipur",
  MP: "Madhya Pradesh",
  MZ: "Mizoram",
  NL: "Nagaland",
  OR: "Odisha",
  OD: "Odisha",
  PB: "Punjab",
  PY: "Puducherry",
  RJ: "Rajasthan",
  SK: "Sikkim",
  TG: "Telangana",
  TS: "Telangana",
  TN: "Tamil Nadu",
  TR: "Tripura",
  UK: "Uttarakhand",
  UT: "Uttarakhand",
  UP: "Uttar Pradesh",
  WB: "West Bengal"
};

const COMPANY_TYPES = {
  PLC: "Public Limited Company",
  PTC: "Private Limited Company",
  OPC: "One Person Company",
  GOI: "Government of India Company",
  SGC: "State Government Company",
  NPL: "Section 8 (Not-for-Profit) Company",
  FTC: "Foreign Company Subsidiary",
  GAP: "General Association (Public)",
  GAT: "General Association (Private)",
  FLC: "Financial Lease Company",
  ULL: "Unlimited Public Company",
  ULT: "Unlimited Private Company"
};

const SAMPLE_INPUT = [
  "L17110MH1973PLC019786",
  "U72900KA2021PTC145678",
  "U62013TS2024OPC098765",
  "AAA-1234",
  "AAB-9876",
  "X17110MH1973PLC019786",
  "U72900ZZ2099XYZ123456",
  "AA-12345"
].join("\n");

const idInput = document.getElementById("idInput");
const lineCount = document.getElementById("lineCount");
const checkBtn = document.getElementById("checkBtn");
const sampleBtn = document.getElementById("sampleBtn");
const clearBtn = document.getElementById("clearBtn");
const copyBtn = document.getElementById("copyBtn");
const csvBtn = document.getElementById("csvBtn");
const message = document.getElementById("message");
const summarySection = document.getElementById("summarySection");
const resultsSection = document.getElementById("resultsSection");
const resultsBody = document.getElementById("resultsBody");
const totalCount = document.getElementById("totalCount");
const validCount = document.getElementById("validCount");
const invalidCount = document.getElementById("invalidCount");

let latestResults = [];
const CURRENT_YEAR = new Date().getFullYear();

function parseIdentifier(raw) {
  const value = raw.trim().toUpperCase();

  // Check LLPIN format first (e.g., AAA-1234)
  if (value.includes("-") || /^[A-Z]{2,4}\d{3,5}$/.test(value)) {
    const llpinRegex = /^[A-Z]{3}-\d{4}$/;
    if (llpinRegex.test(value)) {
      return {
        input: value,
        valid: true,
        entity: "LLP",
        listing: "N/A",
        state: "Not encoded in LLPIN",
        year: "Not encoded in LLPIN",
        companyType: "Limited Liability Partnership",
        details: "Valid LLPIN format (state and year are not part of LLPIN)"
      };
    }

    return {
      input: value,
      valid: false,
      entity: "LLP (Attempted)",
      listing: "—",
      state: "—",
      year: "—",
      companyType: "—",
      details: "Invalid LLPIN format. Expected 3 letters, a hyphen, and 4 digits (e.g., AAA-1234)."
    };
  }

  // Otherwise validate as 21-character CIN
  const issues = [];

  if (value.length !== 21) {
    issues.push(`Expected 21 characters for CIN, got ${value.length}`);
  }

  const listingChar = value[0];
  const industryCode = value.slice(1, 6);
  const stateCode = value.slice(6, 8);
  const yearStr = value.slice(8, 12);
  const typeCode = value.slice(12, 15);
  const seqStr = value.slice(15, 21);

  let listing = "—";
  if (listingChar === "L") {
    listing = "Listed";
  } else if (listingChar === "U") {
    listing = "Unlisted";
  } else if (value.length >= 1) {
    issues.push(`1st character must be 'L' (Listed) or 'U' (Unlisted), found '${listingChar}'`);
  }

  if (value.length >= 6 && !/^\d{5}$/.test(industryCode)) {
    issues.push(`Industry code (chars 2–6) must be 5 digits, found '${industryCode}'`);
  }

  const stateName = STATE_CODES[stateCode];
  if (value.length >= 8 && !stateName) {
    issues.push(`Unknown state code '${stateCode}' (chars 7–8)`);
  }

  const yearNum = Number(yearStr);
  const validYear =
    /^\d{4}$/.test(yearStr) && yearNum >= 1850 && yearNum <= CURRENT_YEAR;
  if (value.length >= 12 && !validYear) {
    issues.push(`Invalid incorporation year '${yearStr}' (chars 9–12, expected 1850–${CURRENT_YEAR})`);
  }

  const companyType = COMPANY_TYPES[typeCode];
  if (value.length >= 15 && !companyType) {
    issues.push(`Unknown company type code '${typeCode}' (chars 13–15)`);
  }

  if (value.length >= 21 && !/^\d{6}$/.test(seqStr)) {
    issues.push(`Registration number (chars 16–21) must be 6 digits, found '${seqStr}'`);
  }

  if (issues.length > 0) {
    return {
      input: value,
      valid: false,
      entity: "Company (Attempted)",
      listing: listing !== "—" ? listing : "—",
      state: stateName || "—",
      year: validYear ? yearStr : "—",
      companyType: companyType || "—",
      details: issues.join("; ")
    };
  }

  return {
    input: value,
    valid: true,
    entity: "Company",
    listing,
    state: `${stateName} (${stateCode})`,
    year: yearStr,
    companyType: `${companyType} (${typeCode})`,
    details: `Industry NIC code: ${industryCode} · Reg. No: ${seqStr}`
  };
}

function getLines() {
  return idInput.value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function updateLineCount() {
  const count = getLines().length;
  lineCount.textContent = `${count} ${count === 1 ? "entry" : "entries"}`;
}

function setMessage(text, type = "") {
  message.textContent = text;
  message.className = type ? `message ${type}` : "message";
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function renderResults(results) {
  resultsBody.innerHTML = results
    .map(
      (item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td class="mono">${escapeHtml(item.input)}</td>
        <td>
          <span class="badge ${item.valid ? "badge-valid" : "badge-invalid"}">
            ${item.valid ? "Valid" : "Invalid"}
          </span>
        </td>
        <td>${escapeHtml(item.entity)}</td>
        <td>${escapeHtml(item.listing)}</td>
        <td>${escapeHtml(item.state)}</td>
        <td>${escapeHtml(item.year)}</td>
        <td>${escapeHtml(item.companyType)}</td>
        <td>${escapeHtml(item.details)}</td>
      </tr>
    `
    )
    .join("");

  const valid = results.filter((r) => r.valid).length;
  totalCount.textContent = results.length;
  validCount.textContent = valid;
  invalidCount.textContent = results.length - valid;

  summarySection.classList.remove("hidden");
  resultsSection.classList.remove("hidden");
}

function handleCheck() {
  const lines = getLines();

  if (lines.length === 0) {
    setMessage("Please paste at least one CIN or LLPIN before checking.", "error");
    summarySection.classList.add("hidden");
    resultsSection.classList.add("hidden");
    latestResults = [];
    return;
  }

  latestResults = lines.map(parseIdentifier);
  renderResults(latestResults);
  setMessage(`Checked ${lines.length} ${lines.length === 1 ? "entry" : "entries"}.`, "success");
}

function csvEscape(val) {
  const str = String(val ?? "");
  return `"${str.replace(/"/g, '""')}"`;
}

idInput.addEventListener("input", updateLineCount);

checkBtn.addEventListener("click", handleCheck);

sampleBtn.addEventListener("click", () => {
  idInput.value = SAMPLE_INPUT;
  updateLineCount();
  handleCheck();
});

clearBtn.addEventListener("click", () => {
  idInput.value = "";
  latestResults = [];
  updateLineCount();
  summarySection.classList.add("hidden");
  resultsSection.classList.add("hidden");
  setMessage("");
});

copyBtn.addEventListener("click", async () => {
  if (!latestResults.length) return;
  const header = "Input\tStatus\tEntity\tListing\tState\tYear\tCompany Type\tDetails";
  const rows = latestResults.map((r) =>
    [r.input, r.valid ? "Valid" : "Invalid", r.entity, r.listing, r.state, r.year, r.companyType, r.details].join("\t")
  );
  try {
    await navigator.clipboard.writeText([header, ...rows].join("\n"));
    setMessage("Results copied to clipboard.", "success");
  } catch {
    setMessage("Could not access clipboard. Try downloading CSV instead.", "error");
  }
});

csvBtn.addEventListener("click", () => {
  if (!latestResults.length) return;
  const headers = ["Input", "Status", "Entity", "Listing", "State", "Year", "Company Type", "Details"];
  const lines = [
    headers.map(csvEscape).join(","),
    ...latestResults.map((r) =>
      [r.input, r.valid ? "Valid" : "Invalid", r.entity, r.listing, r.state, r.year, r.companyType, r.details]
        .map(csvEscape)
        .join(",")
    )
  ];

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "cin-llpin-results.csv";
  a.click();
  URL.revokeObjectURL(url);
});