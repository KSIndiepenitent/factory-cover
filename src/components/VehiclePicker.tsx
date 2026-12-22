"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { PickerData } from "@/lib/types";
import { makeSlugFromName } from "@/lib/slug";

export function VehiclePicker() {
  const router = useRouter();
  const [picker, setPicker] = useState<PickerData | null>(null);
  const [year, setYear] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/data/picker.json")
      .then((r) => {
        if (!r.ok) throw new Error("picker");
        return r.json();
      })
      .then(setPicker)
      .catch(() => setError("The vehicle list could not be loaded. Refresh the page and try again."));
  }, []);

  const makes = year && picker ? picker.makesByYear[year] || [] : [];
  const models = useMemo(() => {
    if (!picker || !year || !make) return [];
    return picker.modelsByYearMake[`${year}|${makeSlugFromName(make)}`] || [];
  }, [picker, year, make]);

  function go(e: React.FormEvent) {
    e.preventDefault();
    const chosen = models.find((m) => m.model === model);
    if (!year || !make || !chosen) return;
    router.push(`/vehicle/${year}/${makeSlugFromName(make)}/${chosen.modelSlug}`);
  }

  function search(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <div className="panel">
      <form className="picker" onSubmit={go}>
        <label>
          Year
          <select value={year} onChange={(e) => { setYear(e.target.value); setMake(""); setModel(""); }} required>
            <option value="">Year</option>
            {(picker?.years || []).map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </label>
        <label>
          Make
          <select value={make} onChange={(e) => { setMake(e.target.value); setModel(""); }} required disabled={!year}>
            <option value="">Make</option>
            {makes.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </label>
        <label>
          Model
          <select value={model} onChange={(e) => setModel(e.target.value)} required disabled={!make}>
            <option value="">Model</option>
            {models.map((m) => (
              <option key={m.modelSlug} value={m.model}>
                {m.model}{m.programCount ? ` · ${m.programCount}` : ""}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={!year || !make || !model}>Look up</button>
      </form>
      <form className="search-row" onSubmit={search}>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search a model, part, or campaign"
          aria-label="Search warranty programs"
        />
        <button type="submit" className="btn-secondary">Search</button>
      </form>
      {error ? <p className="note">{error}</p> : null}
      <p className="note" style={{ marginBottom: 0 }}>
        A number beside a model is how many matching factory programs are on file for that year.
      </p>
    </div>
  );
}
