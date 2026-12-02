"use client";

import type { FormEvent } from "react";

const storeCounts = ["1–5 stores", "6–25 stores", "26–50 stores", "51+ stores"];
const interests = [
  "Dynamic QR standees",
  "Multi-store scan analytics",
  "Custom POS / CRM integration",
  "Enterprise rollout",
];

export function ContactForm({ supportEmail }: { supportEmail: string | null }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supportEmail) return;

    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const subject = encodeURIComponent(`StoreScan website enquiry — ${name}`);
    const body = encodeURIComponent(
      [
        `Name: ${name}`,
        `Work email: ${form.get("email")}`,
        `Store count: ${form.get("storeCount")}`,
        `Primary interest: ${form.get("interest") || "General enquiry"}`,
        "",
        String(form.get("message") ?? "").trim(),
      ].join("\n"),
    );

    window.location.href = `mailto:${supportEmail}?subject=${subject}&body=${body}`;
  }

  return (
    <form onSubmit={submit} className="contact-form" aria-describedby="contact-form-note">
      <div className="marketing-grid marketing-grid-2">
        <label>
          <span>
            Full name <small>Required</small>
          </span>
          <input
            className="field"
            name="name"
            autoComplete="name"
            placeholder="e.g., Rohan Mehta"
            required
          />
        </label>
        <label>
          <span>
            Work email <small>Required</small>
          </span>
          <input
            className="field"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="e.g., rohan@yourbrand.com"
            required
          />
        </label>
      </div>
      <label>
        <span>Store count / Retail footprint</span>
        <select className="field" name="storeCount" defaultValue="6–25 stores">
          {storeCounts.map((count) => (
            <option key={count}>{count}</option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend>Primary interest / Channel focus</legend>
        <div className="contact-interests">
          {interests.map((interest) => (
            <label key={interest}>
              <input type="radio" name="interest" value={interest} />
              <span>{interest}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        <span>
          Message / Fleet context <small>Optional</small>
        </span>
        <textarea
          className="field"
          name="message"
          placeholder="Tell us about your stores, your QR setup, or what you’d like to measure."
        />
      </label>
      <button
        type="submit"
        className="marketing-button marketing-button-primary"
        disabled={!supportEmail}
      >
        Open email draft
      </button>
      <p id="contact-form-note">
        {supportEmail
          ? "Your email app opens with the message filled in."
          : "Email delivery is currently unavailable."}
      </p>
    </form>
  );
}
