import { test } from "node:test";
import assert from "node:assert/strict";
import { enquiriesToCsv } from "../src/lib/cms/enquiry-export";

const base = { name: "Asha Rao", email: "asha@example.test", phone: "+91 98100 00000", city: "Delhi", role: "Architect", consent: true, source: "/contact", reference: "abc12345" };
const rows = [
  { ...base, type: "contact", createdAt: "2026-11-01T10:00:00.000Z", marketingConsent: false },
  { ...base, name: "Vik, \"V\" Singh", type: "visualiser", createdAt: "2026-11-03T10:00:00.000Z", marketingConsent: true, message: "=HYPERLINK(\"x\")" },
  { ...base, type: "third-eye", createdAt: "2026-11-02T10:00:00.000Z" },
];
const lines = (csv: string) => csv.replace(/^﻿/, "").trim().split("\r\n");

test("export lists every enquiry, newest first, with readable columns", () => {
  const { csv, count } = enquiriesToCsv(rows);
  assert.equal(count, 3);
  const [header, first, second] = lines(csv);
  assert.ok(csv.startsWith("﻿"));
  assert.match(header, /^Date,Name,Email,Phone,City,Source form,Source page,/);
  assert.match(first, /Visualizer/);
  assert.match(second, /Third Eye View/);
  assert.match(first, /"Vik, ""V"" Singh"/);
  assert.match(first, /,Yes,Yes,/);
  assert.match(lines(csv)[3], /,Yes,No,/);
});

test("type filter and the marketing opt-in list", () => {
  assert.equal(enquiriesToCsv(rows, { type: "contact" }).count, 1);
  const optIns = enquiriesToCsv(rows, { marketingOnly: true });
  assert.equal(optIns.count, 1);
  assert.match(lines(optIns.csv)[1], /Vik/);
  assert.equal(enquiriesToCsv(rows, { type: "contact", marketingOnly: true }).count, 0);
});

test("cells that would run as spreadsheet formulas are neutralised; phone numbers are kept", () => {
  const { csv } = enquiriesToCsv(rows);
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/);
  assert.match(csv, /,\+91 98100 00000,/);
});
