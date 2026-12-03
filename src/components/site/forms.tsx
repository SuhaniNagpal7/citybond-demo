"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Link from "./SiteLink";
import { SurfaceWaves } from "./SurfaceWaves";
import type { SiteContent } from "@/lib/cms/schema";
import { useJourneyRole } from "./JourneyContext";
export function EnquiryForm({
  c,
  type,
  product = "",
  message = "",
  useCase = "",
  onSuccess,
  context = {},
}: {
  c: SiteContent;
  type: "contact" | "sample" | "dealer" | "career" | "visualiser" | "third-eye" | "quiz";
  product?: string;
  message?: string;
  useCase?: string;
  onSuccess?: (reference: string) => void;
  context?: Record<string,string>;
}) {
  const roleId = useJourneyRole();
  const selectedRole = c.roles.find(role => role.id === (roleId || (type === "dealer" ? "dealer" : "")))?.label || "";
  const [status, setStatus] = useState("");
  const [failed, setFailed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const previewRef = useRef("");
  function chooseFile(f: File | null) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const url = f?.type.startsWith("image/") ? URL.createObjectURL(f) : "";
    previewRef.current = url;
    setPreview(url);
    setFile(f);
  }
  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setStatus("");
    setFailed(false);
    setErrors({});
    try {
      const data = {
        name: values.get("name"),
        email: values.get("email"),
        phone: values.get("phone"),
        city: values.get("city"),
        role: type === "career" ? "Job applicant" : values.get("role") || "",
        context,
        type,
        product: values.get("product") ?? product,
        message: values.get("message") || message,
        useCase,
        source: window.location.pathname,
        consent: values.get("consent") === "on",
        marketingConsent: values.get("marketingConsent") === "on",
        website: values.get("website") || "",
      };
      const body = new FormData();
      body.set("data", JSON.stringify(data));
      if (file) body.set("file", file);
      const res = await fetch("/api/enquiries", { method: "POST", body });
      const result = await res.json();
      if (!res.ok) {
        setErrors(result.fields || {});
        const invalid = form.elements.namedItem(Object.keys(result.fields || {})[0]);
        if (invalid instanceof HTMLElement) invalid.focus();
        throw new Error(result.error || c.ui.error);
      }
      setStatus(`${c.ui.success} ${result.reference}`);
      form.reset();
      chooseFile(null);
      onSuccess?.(result.reference);
    } catch (e) {
      setFailed(true);
      setStatus(e instanceof Error ? e.message : c.ui.error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="enquiry-form enquiry-surface" onSubmit={submit} aria-busy={busy}>
      <SurfaceWaves />
      <div className="form-grid">
        {(["name", "email", "phone", "city"] as const).map((name) => (
          <label key={name}>
            {c.ui[name]}
            <input
              name={name}
              aria-label={c.ui[name]}
              autoComplete={
                name === "name"
                  ? "name"
                  : name === "city"
                    ? "address-level2"
                    : name === "phone"
                      ? "tel"
                      : "email"
              }
              type={
                name === "email" ? "email" : name === "phone" ? "tel" : "text"
              }
              required
              minLength={name === "name" || name === "city" ? 2 : undefined}
              maxLength={name === "phone" ? 25 : name === "name" ? 120 : name === "city" ? 160 : 200}
              aria-invalid={!!errors[name]}
              aria-describedby={errors[name] ? `${id}-${name}` : undefined}
            />
            {errors[name] && <small className="field-error" id={`${id}-${name}`}>{errors[name]}</small>}
          </label>
        ))}
      </div>
      <div className="form-grid form-preferences">
      {type !== "career" && <label>
        {c.ui.role}
        <select name="role" aria-label={c.ui.role} required defaultValue={selectedRole} aria-invalid={!!errors.role} aria-describedby={errors.role ? `${id}-role` : undefined}>
          <option value="" disabled>
            {c.ui.select}
          </option>
          {c.roles.map((r) => (
            <option value={r.label} key={r.id}>
              {r.label}
            </option>
          ))}
        </select>
        {errors.role && <small className="field-error" id={`${id}-role`}>{errors.role}</small>}
      </label>}
      {type !== "career" && type !== "quiz" && (
        <label>
          {c.ui.product}
          <select name="product" aria-label={c.ui.product} key={product} defaultValue={product} aria-invalid={!!errors.product}>
            <option value="">{c.ui.select}</option>
            {c.products.map((p) => (
              <option value={p.slug} key={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
          {errors.product && <small className="field-error">{errors.product}</small>}
        </label>
      )}
      </div>
      <label>
        {type === "career" ? c.ui.careerMessage || c.ui.message : c.ui.message}
        <textarea
          name="message"
          rows={3}
          maxLength={4000}
          defaultValue={message}
        />
      </label>
      {["visualiser", "third-eye", "career"].includes(type) && (
        <label className="file-field">
          {type === "career" ? c.ui.resume : c.ui.file}
          <input
            name="attachment"
            type="file"
            accept={
              type === "career"
                ? "application/pdf,image/jpeg,image/png,image/webp,image/avif"
                : "image/jpeg,image/png,image/webp,image/avif"
            }
            required={type === "visualiser" || type === "third-eye"}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f && f.size > 3500000) {
                e.target.setCustomValidity(
                  "Please choose a file under 3.5 MB.",
                );
                e.target.reportValidity();
                chooseFile(null);
              } else {
                e.target.setCustomValidity("");
                chooseFile(f || null);
              }
            }}
          />
          <small>{type === "career" ? c.ui.resumeHint : c.ui.uploadHint}</small>
          {preview && <img src={preview} alt={c.ui.uploadPreview} />}
        </label>
      )}
      <label className="honeypot" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <div className="enquiry-submit-row">
      <div className="consent-group">
      <label className="consent">
        <input type="checkbox" name="consent" required />
        <span>
          {c.ui.consent}{" "}
          <Link href="/privacy">
            {c.site.footerLinks.find((l) => l.href === "/privacy")?.label}
          </Link>
        </span>
      </label>
      <label className="consent">
        <input type="checkbox" name="marketingConsent" required={type === "visualiser"} />
        <span>{c.ui.marketingConsent}</span>
      </label>
      </div>
      <button className="button" type="submit" disabled={busy}>
        {busy ? c.ui.sending : type === "career" ? c.ui.careerSubmit || c.ui.submit : c.ui.submit}
        <span aria-hidden="true">↗</span>
      </button>
      </div>
      {status && (
        <p className="form-status" role={failed ? "alert" : "status"}>
          {status}
        </p>
      )}
    </form>
  );
}
