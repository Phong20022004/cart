"use client";

import { useMemo, useState } from "react";

type Category = "all" | "wedding" | "birthday";
type Template = {
  id: string;
  name: string;
  category: "wedding" | "birthday";
  description: string;
  color: string;
};

const templates: Template[] = [
  ...Array.from({ length: 17 }, (_, i) => ({
    id: `w${i + 1}`,
    name: `Wedding Design ${i + 1}`,
    category: "wedding" as const,
    description: "Elegant wedding invitation",
    color: ["#f2e6d7", "#e9d9c7", "#eee8df", "#e8e1d5"][i % 4],
  })),
  ...Array.from({ length: 17 }, (_, i) => ({
    id: `b${i + 1}`,
    name: `Birthday Design ${i + 1}`,
    category: "birthday" as const,
    description: "Beautiful birthday invitation",
    color: ["#f5dce5", "#e3e7f5", "#f5e6c9", "#e0eee5"][i % 4],
  })),
];

export default function Home() {
  const [category, setCategory] = useState<Category>("all");
  const [selected, setSelected] = useState<Template | null>(null);
  const [title, setTitle] = useState("Our Special Day");
  const [host, setHost] = useState("Minh & Anh");
  const [date, setDate] = useState("2027-01-20");
  const [location, setLocation] = useState("Grand Wedding Hall");
  const [passwordEnabled, setPasswordEnabled] = useState(false);
  const [password, setPassword] = useState("");
  const [hint, setHint] = useState("");

  const filtered = useMemo(
    () => templates.filter((item) => category === "all" || item.category === category),
    [category],
  );

  function openEditor(template: Template) {
    setSelected(template);
    setTitle(template.category === "wedding" ? "Together Forever" : "Birthday Celebration");
    setPasswordEnabled(false);
    setPassword("");
    setHint("");
  }

  return (
    <main>
      <header className="navbar">
        <a className="logo" href="#">INVITATION<span>.</span></a>
        <nav aria-label="Main navigation">
          <a href="#templates">Templates</a>
          <a href="#features">Features</a>
          <a href="#about">About</a>
        </nav>
        <a className="login" href="#templates">Get started</a>
      </header>

      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow">MAKE EVERY MOMENT SPECIAL</span>
          <h1>Every invitation<br />tells a <i>beautiful story.</i></h1>
          <p>Create stunning digital invitations for weddings, birthdays and your most memorable occasions.</p>
          <a href="#templates" className="primary">Explore invitations ↗</a>
        </div>
        <div className="hero-art" aria-label="Invitation design preview">
          <div className="invitation-card">
            <span>YOU ARE INVITED</span>
            <h2>A Beautiful<br /><i>Celebration</i></h2>
            <div className="flower">✿</div>
            <p>JOIN US FOR A SPECIAL DAY</p>
            <small>LOVE · JOY · HAPPINESS</small>
          </div>
        </div>
      </section>

      <section className="templates" id="templates">
        <div className="section-heading">
          <div>
            <span className="eyebrow">OUR COLLECTION</span>
            <h2>Find your perfect invitation</h2>
          </div>
          <span className="count">34 DESIGNS</span>
        </div>

        <div className="filters" aria-label="Filter templates">
          {([
            ["all", "All designs"],
            ["wedding", "Wedding"],
            ["birthday", "Birthday"],
          ] as const).map(([key, label]) => (
            <button key={key} className={category === key ? "active" : ""} onClick={() => setCategory(key)}>
              {label}
            </button>
          ))}
        </div>

        <div className="template-grid">
          {filtered.map((item) => (
            <article className="template" key={item.id}>
              <div className="template-art" style={{ background: item.color }}>
                <div className="mini-card">
                  <small>YOU ARE INVITED</small>
                  <div className="mini-flower">✿</div>
                  <h3>{item.category === "wedding" ? "Wedding" : "Birthday"}</h3>
                  <i>Special Moments</i>
                  <small>2027 · CELEBRATION</small>
                </div>
                <span className="template-number">{item.id.toUpperCase()}</span>
              </div>
              <div className="template-info">
                <div>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                </div>
                <button onClick={() => openEditor(item)}>Customize ↗</button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="features" id="features">
        <span className="eyebrow">WHY INVITATION</span>
        <h2>Everything you need<br />to create something special.</h2>
        <div className="feature-grid">
          <div><span>01</span><h3>Beautiful templates</h3><p>Professional designs for every occasion.</p></div>
          <div><span>02</span><h3>Easy customization</h3><p>Personalize every detail of your invitation.</p></div>
          <div><span>03</span><h3>Password protection</h3><p>Keep private events accessible to invited guests.</p></div>
        </div>
      </section>

      <footer id="about">
        <a className="logo" href="#">INVITATION<span>.</span></a>
        <p>Make every moment unforgettable.</p>
        <small>© 2026 Online Invitation. All rights reserved.</small>
      </footer>

      {selected && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelected(null);
        }}>
          <section className="editor" role="dialog" aria-modal="true" aria-labelledby="editor-title">
            <div className="editor-header">
              <div><span className="eyebrow">DESIGN EDITOR</span><h2 id="editor-title">{selected.name}</h2></div>
              <button className="close" onClick={() => setSelected(null)} aria-label="Close editor">×</button>
            </div>
            <div className="editor-body">
              <div className="editor-form">
                <label htmlFor="inv-title">Invitation title</label>
                <input id="inv-title" value={title} onChange={(e) => setTitle(e.target.value)} />
                <label htmlFor="inv-host">Names / Host</label>
                <input id="inv-host" value={host} onChange={(e) => setHost(e.target.value)} />
                <label htmlFor="inv-date">Event date</label>
                <input id="inv-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                <label htmlFor="inv-location">Location</label>
                <input id="inv-location" value={location} onChange={(e) => setLocation(e.target.value)} />

                <div className="security-toggle">
                  <div><b>Password protection</b><p>Require a password to open this invitation.</p></div>
                  <input aria-label="Enable password protection" type="checkbox" checked={passwordEnabled} onChange={(e) => setPasswordEnabled(e.target.checked)} />
                </div>
                {passwordEnabled && (
                  <>
                    <label htmlFor="inv-password">Invitation password</label>
                    <input id="inv-password" type="password" autoComplete="new-password" placeholder="Enter password" value={password} onChange={(e) => setPassword(e.target.value)} />
                    <label htmlFor="inv-hint">Password hint (optional)</label>
                    <input id="inv-hint" placeholder="Enter a hint" value={hint} onChange={(e) => setHint(e.target.value)} />
                    <p className="security-note">Prototype only: password settings are not saved or secured until a server-side authentication API is implemented.</p>
                  </>
                )}
                <button className="primary full" onClick={() => window.alert("Preview only. Saving and publishing will be connected to the backend in a later development phase.")}>
                  Save invitation
                </button>
              </div>

              <div className="preview-area">
                <div className="preview-card" style={{ background: selected.color }}>
                  <span>YOU ARE INVITED</span>
                  <div className="flower">✿</div>
                  <h2>{title}</h2>
                  <h3>{host}</h3>
                  <p>{date}</p>
                  <p>{location}</p>
                  <small>WITH LOVE & JOY</small>
                </div>
                <p className="preview-label">LIVE PREVIEW</p>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}