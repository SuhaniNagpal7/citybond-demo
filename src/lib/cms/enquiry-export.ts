// Spreadsheet export of website enquiries for the portal inbox (Excel, Google Sheets, Mailchimp).
type Stored = Record<string, unknown>;

export const FORM_NAMES: Record<string, string> = {
  contact: "Contact",
  dealer: "Dealership",
  sample: "Samples",
  visualiser: "Visualizer",
  "third-eye": "Third Eye View",
  career: "Careers",
  quiz: "Product finder",
};

const COLUMNS: [string, (e: Stored) => unknown][] = [
  ["Date", e => e.createdAt],
  ["Name", e => e.name],
  ["Email", e => e.email],
  ["Phone", e => e.phone],
  ["City", e => e.city],
  ["Source form", e => FORM_NAMES[String(e.type)] || e.type],
  ["Source page", e => e.source],
  ["Role", e => e.role],
  ["Product", e => e.product],
  ["Project details", e => e.useCase],
  ["Message", e => e.message],
  ["Agreed to be contacted", e => e.consent],
  ["Marketing consent", e => e.marketingConsent],
  ["Reference", e => e.reference],
];

// Spreadsheet apps run cells that start with these characters as formulas.
const FORMULA_START = /^[=+\-@\t\r]/;
const PHONE = /^\+?[\d\s()-]+$/;

function cell(value: unknown) {
  let text = typeof value === "boolean" ? (value ? "Yes" : "No") : value == null ? "" : String(value);
  if (FORMULA_START.test(text) && !PHONE.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function enquiriesToCsv(enquiries: Stored[], options: { type?: string; marketingOnly?: boolean } = {}) {
  const rows = enquiries
    .filter(e => !options.type || options.type === "all" || e.type === options.type)
    .filter(e => !options.marketingOnly || e.marketingConsent === true)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const lines = [COLUMNS.map(([name]) => name), ...rows.map(e => COLUMNS.map(([, pick]) => pick(e)))]
    .map(line => line.map(cell).join(","));
  // The byte-order mark makes Excel read names in any language correctly.
  return { csv: "﻿" + lines.join("\r\n") + "\r\n", count: rows.length };
}
