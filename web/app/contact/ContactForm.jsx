"use client";

import { useState } from "react";

function Field({ label, ...props }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-600 mb-1.5">{label}</label>
      <input
        {...props}
        className="veld"
      />
    </div>
  );
}

export default function ContactForm({ t }) {
  const [naam, setNaam] = useState("");
  const [email, setEmail] = useState("");
  const [organisatie, setOrganisatie] = useState("");
  const [bericht, setBericht] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus("sending");
    setError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ naam, email, organisatie, bericht }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? t.fallbackError);
      setStatus("sent");
    } catch (err) {
      setStatus("error");
      setError(err.message);
    }
  }

  return (
    <section className="mx-auto max-w-lg px-6 pt-20 pb-24">
      <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3 text-center">
        {t.title}{" "}
        <span className="text-indigo-600">{t.titleHighlight}</span>{" "}
        {t.titlePost}
      </h1>
      <p className="text-slate-500 text-center mb-10 leading-relaxed">{t.text}</p>

      {status === "sent" ? (
        <div className="kaart  p-8 text-center">
          <p className="text-slate-900 font-semibold mb-1">{t.sentTitle}</p>
          <p className="text-sm text-slate-500">{t.sentText}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="kaart  p-6 space-y-4">
          <Field label={t.name} type="text" required value={naam} onChange={(e) => setNaam(e.target.value)} />
          <Field label={t.email} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Field
            label={t.organisation}
            type="text"
            value={organisatie}
            onChange={(e) => setOrganisatie(e.target.value)}
          />
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1.5">{t.message}</label>
            <textarea
              required
              rows={5}
              value={bericht}
              onChange={(e) => setBericht(e.target.value)}
              className="veld resize-none"
            />
          </div>
          {status === "error" && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={status === "sending"}
            className="w-full knop"
          >
            {status === "sending" ? t.submitting : t.submit}
          </button>
        </form>
      )}
    </section>
  );
}
