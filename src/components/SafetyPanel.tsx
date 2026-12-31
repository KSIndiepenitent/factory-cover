"use client";

import { useEffect, useState } from "react";

type Recall = {
  NHTSACampaignNumber: string;
  Component: string;
  Summary: string;
};

export function SafetyPanel({
  year,
  apiMake,
  apiModel,
}: {
  year: number;
  apiMake: string;
  apiModel: string;
}) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [recalls, setRecalls] = useState<Recall[]>([]);
  const [complaints, setComplaints] = useState<number | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const make = encodeURIComponent(apiMake);
    const model = encodeURIComponent(apiModel);
    const recallsUrl = `https://api.nhtsa.gov/recalls/recallsByVehicle?make=${make}&model=${model}&modelYear=${year}`;
    const complaintsUrl = `https://api.nhtsa.gov/complaints/complaintsByVehicle?make=${make}&model=${model}&modelYear=${year}`;

    Promise.all([
      fetch(recallsUrl, { signal: ctrl.signal }).then((r) => {
        if (!r.ok) throw new Error("recalls");
        return r.json();
      }),
      fetch(complaintsUrl, { signal: ctrl.signal }).then((r) => {
        if (!r.ok) throw new Error("complaints");
        return r.json();
      }),
    ])
      .then(([recallJson, complaintJson]) => {
        setRecalls(Array.isArray(recallJson.results) ? recallJson.results : []);
        setComplaints(typeof complaintJson.count === "number" ? complaintJson.count : (complaintJson.results || []).length);
        setStatus("ready");
      })
      .catch(() => setStatus("error"))
      .finally(() => clearTimeout(timer));

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [year, apiMake, apiModel]);

  return (
    <aside className="panel side-card">
      <h2>NHTSA recalls and complaints</h2>
      <p className="note">
        Live counts from NHTSA for this year, make, and model. The recall list on this page comes from the downloaded NHTSA file. Confirm open recalls by VIN.
      </p>
      {status === "loading" ? <p>Checking NHTSA…</p> : null}
      {status === "error" ? (
        <p className="note">NHTSA did not respond in time. The warranty list above is still from the downloaded filings.</p>
      ) : null}
      {status === "ready" ? (
        <>
          <p>
            <strong>{recalls.length}</strong> recall{recalls.length === 1 ? "" : "s"}
            {" · "}
            <strong>{complaints ?? 0}</strong> complaint{complaints === 1 ? "" : "s"}
          </p>
          {recalls.length ? (
            <ul>
              {recalls.slice(0, 5).map((r) => (
                <li key={r.NHTSACampaignNumber}>
                  <strong>{r.NHTSACampaignNumber}</strong>: {r.Component}
                </li>
              ))}
            </ul>
          ) : (
            <p className="note">No recalls were returned for this exact model name.</p>
          )}
          <p className="note">
            Confirm open recalls by VIN at{" "}
            <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noreferrer">nhtsa.gov/recalls</a>.
          </p>
        </>
      ) : null}
    </aside>
  );
}
