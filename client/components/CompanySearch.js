"use client";

import { useEffect, useState } from "react";
import { ALL_COMPANIES, getCompany } from "@/lib/companies";

const displayName = (id) => (id === "Agnostic" ? "Any company" : getCompany(id).name);

/** Type to search the built-in list plus a live company API. */
export default function CompanySearch({ value, onChange }) {
  const [query, setQuery] = useState(null); // null means the candidate is not typing
  const [live, setLive] = useState({ q: "", list: [] });
  const [active, setActive] = useState(0);
  const open = query !== null;
  const q = (query || "").trim().toLowerCase();

  useEffect(() => {
    if (q.length < 2) return;
    const ctrl = new AbortController();
    const wait = setTimeout(() => {
      fetch(`/api/companies?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : []))
        .then((list) => setLive({ q, list }))
        .catch(() => {});
    }, 250);
    return () => { clearTimeout(wait); ctrl.abort(); };
  }, [q]);

  const local = ALL_COMPANIES
    .filter((c) => !q || displayName(c.id).toLowerCase().includes(q))
    .map((c) => ({ id: c.id, name: displayName(c.id), note: "" }));
  const seen = new Set(local.map((c) => c.name.toLowerCase()));
  const remote = [];
  for (const c of live.q === q ? live.list : []) {
    const key = c.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    remote.push({ id: c.name, name: c.name, note: c.domain });
  }
  const options = [...local.slice(0, q ? 5 : local.length), ...remote];
  const typed = (query || "").trim();
  if (typed && !seen.has(typed.toLowerCase())) options.push({ id: typed, name: `Use “${typed}”`, note: "" });

  const pick = (option) => {
    onChange(option.id);
    setQuery(null);
  };

  const onKeyDown = (e) => {
    if (!open) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(i + 1, options.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter" && options[active]) { e.preventDefault(); pick(options[active]); }
    else if (e.key === "Escape") setQuery(null);
  };

  return (
    <div style={{ position: "relative" }}>
      <input
        id="nx-company" className="ui-input" role="combobox" aria-expanded={open} aria-controls="nx-company-list"
        autoComplete="off" placeholder="Search any company"
        value={open ? query : displayName(value)}
        onFocus={() => { setQuery(""); setActive(0); }}
        onClick={() => { if (!open) setQuery(""); }}
        onBlur={() => setQuery(null)}
        onChange={(e) => { setQuery(e.target.value); setActive(0); }}
        onKeyDown={onKeyDown}
      />
      {open && options.length > 0 && (
        <ul id="nx-company-list" role="listbox" className="ui-menu">
          {options.map((o, i) => (
            <li key={`${o.id}-${o.note}`} role="option" aria-selected={i === active} className={i === active ? "on" : ""}
              onMouseDown={(e) => { e.preventDefault(); pick(o); }} onMouseEnter={() => setActive(i)}>
              <span>{o.name}</span>
              {o.note && <span className="ui-muted ui-small">{o.note}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
