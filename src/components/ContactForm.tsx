"use client";

import { useState } from "react";
import { site } from "@/lib/site";

// Enquiries go straight into the Hashtrik portal (Leads inbox), which emails the team
// and sends an auto-reply. If the portal can't be reached, it falls back to an email draft.
const PORTAL = process.env.NEXT_PUBLIC_PORTAL_URL || "https://portal.hashtrik.com";

export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "draft" | "error">("idle");
  const [error, setError] = useState("");

  function openDraft(data: FormData) {
    const subject = `New project from ${data.get("name")}`;
    const body = `${data.get("idea")}\n\nType: ${data.get("type")}\nBudget: ${data.get("budget")}\n\n${data.get("name")}\n${data.get("email")}`;
    window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setState("draft");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setState("sending");
    setError("");
    try {
      const res = await fetch(`${PORTAL}/api/leads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(data)),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        form.reset();
        setState("sent");
      } else if (res.status === 400 || res.status === 429) {
        setError(json.error || "Please check the form and try again.");
        setState("error");
      } else {
        openDraft(data);
      }
    } catch {
      openDraft(data);
    }
  }

  if (state === "sent") {
    return (
      <div className="card p-8 text-center" role="status">
        <p className="text-2xl font-semibold">Thanks — we have your message.</p>
        <p className="mt-3 text-muted">We reply within one working day. Check your inbox for a confirmation from {site.email}.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="name" className="block font-medium">
          Your name
        </label>
        <input id="name" name="name" required autoComplete="name" className="field mt-2" />
      </div>
      <div>
        <label htmlFor="email" className="block font-medium">
          Email address
        </label>
        <input id="email" name="email" type="email" required autoComplete="email" className="field mt-2" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="type" className="block font-medium">
            What do you need?
          </label>
          <select id="type" name="type" className="field mt-2" defaultValue="Web application">
            {["Web application", "Mobile app", "AI and automation", "Product design", "Cloud and DevOps", "Care and support", "Oikko subscription", "Not sure yet"].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="budget" className="block font-medium">
            Rough budget
          </label>
          <select id="budget" name="budget" className="field mt-2" defaultValue="Not sure yet">
            {["Under $5,000", "$5,000 to $15,000", "$15,000 to $50,000", "Over $50,000", "Not sure yet"].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="project" className="block font-medium">
          What do you want to build?
        </label>
        <textarea
          id="project"
          name="idea"
          required
          rows={5}
          placeholder="What it is, who it is for, and when you need it."
          className="field mt-2 resize-y"
        />
      </div>
      {/* Spam trap: people never see or fill this */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <button type="submit" className="button w-full text-lg" disabled={state === "sending"}>
        {state === "sending" ? "Sending…" : "Send message"}
      </button>
      <p aria-live="polite" className="text-center text-sm text-muted">
        {state === "error"
          ? error
          : state === "draft"
            ? `Your email app should now show a draft. Press send there. If nothing opened, write to ${site.email}.`
            : "We reply within one working day."}
      </p>
    </form>
  );
}
