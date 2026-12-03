import { test } from "node:test";
import assert from "node:assert/strict";
import seed from "../src/data/site.json";
import { validateContent } from "../src/lib/cms/schema";

test("the careers openings ship as editable jobs", () => {
  const c = validateContent(seed);
  assert.equal(c.jobs.length, 2);
  assert.deepEqual(c.jobs.map(job => job.location), ["Kolkata", "Chandigarh"]);
  assert.ok(c.jobs.every(job => job.status === "open" && job.responsibilities.length && job.requirements.length));
});

test("stored content saved before the Careers tab starts with the current openings", () => {
  const { jobs: _jobs, ...older } = structuredClone(seed) as typeof seed & { jobs?: unknown };
  void _jobs;
  assert.equal(validateContent(older).jobs.length, 2);
});

test("an owner's own job list, including an empty one, is kept", () => {
  assert.deepEqual(validateContent({ ...seed, jobs: [] }).jobs, []);
  const jobs = validateContent({ ...seed, jobs: [{ slug: "plant-supervisor", title: "Plant Supervisor", location: "Raipur", status: "closed" }] }).jobs;
  assert.equal(jobs[0].title, "Plant Supervisor");
  assert.equal(jobs[0].employment, "Full-time");
  assert.equal(jobs[0].openings, 1);
  assert.equal(jobs[0].status, "closed");
});

test("a job needs a title and a URL-safe slug", () => {
  assert.throws(() => validateContent({ ...seed, jobs: [{ slug: "Bad Slug", title: "Role" }] }));
  assert.throws(() => validateContent({ ...seed, jobs: [{ slug: "role", title: "" }] }));
});
