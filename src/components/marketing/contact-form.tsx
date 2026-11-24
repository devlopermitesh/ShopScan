"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";

interface ContactFormProps {
  supportEmail: string | null;
}

interface FormValues {
  name: string;
  email: string;
  storeCount: string;
  interest: string;
  message: string;
}

const initialValues: FormValues = {
  name: "",
  email: "",
  storeCount: "",
  interest: "General question",
  message: "",
};

export function ContactForm({ supportEmail }: ContactFormProps) {
  const [values, setValues] = useState<FormValues>(initialValues);
  const configured = Boolean(supportEmail && !supportEmail.startsWith("["));

  function update(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configured || !supportEmail) return;

    const subject = encodeURIComponent(`StoreScan website enquiry — ${values.name.trim()}`);
    const body = encodeURIComponent(
      [
        `Name: ${values.name.trim()}`,
        `Work email: ${values.email.trim()}`,
        `Store count: ${values.storeCount.trim()}`,
        `Interest: ${values.interest}`,
        "",
        "Message:",
        values.message.trim(),
      ].join("\n"),
    );

    window.location.href = `mailto:${supportEmail}?subject=${subject}&body=${body}`;
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Full name</span>
          <input
            className="field"
            name="name"
            value={values.name}
            onChange={update}
            placeholder="Your name"
            required
            disabled={!configured}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Work email</span>
          <input
            className="field"
            type="email"
            name="email"
            value={values.email}
            onChange={update}
            placeholder="you@company.com"
            required
            disabled={!configured}
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Store count</span>
        <input
          className="field"
          name="storeCount"
          value={values.storeCount}
          onChange={update}
          placeholder="For example: 1, 5, 20"
          disabled={!configured}
        />
      </label>

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Primary interest</span>
        <select
          className="field"
          name="interest"
          value={values.interest}
          onChange={update}
          disabled={!configured}
        >
          <option>General question</option>
          <option>Pilot access</option>
          <option>Dynamic QR links</option>
          <option>Scan analytics</option>
          <option>Privacy or legal question</option>
        </select>
      </label>

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Message</span>
        <textarea
          className="field"
          name="message"
          value={values.message}
          onChange={update}
          placeholder="Tell us what you would like to know."
          required
          disabled={!configured}
        />
      </label>

      <button type="submit" className="btn-primary w-full" disabled={!configured}>
        Open email draft
      </button>

      <p className="text-xs leading-5 text-muted">
        {configured
          ? "This form opens your email app with the message filled in. No form data is sent to a server by this build."
          : "Set SUPPORT_EMAIL in the deployment environment to enable this form."}
      </p>
    </form>
  );
}
