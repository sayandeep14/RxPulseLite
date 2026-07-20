"use client";

import { useEffect, useState } from "react";
import { PageSpinner } from "@/components/Spinner";
import { ErrorBanner } from "@/components/ErrorBanner";
import {
  listManufacturers,
  createManufacturer,
  addManufacturerAlias,
  deleteManufacturerAlias,
  deleteManufacturer,
  mergeManufacturerInto,
  seedCommonMedicines,
  type AdminManufacturer,
} from "@/lib/admin-api-client";

export default function AdminManufacturersPage() {
  const [manufacturers, setManufacturers] = useState<AdminManufacturer[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [seeding, setSeeding] = useState(false);
  const [seedResult, setSeedResult] = useState<string | null>(null);

  function load() {
    listManufacturers()
      .then((d) => setManufacturers(d.manufacturers))
      .catch((e) => setError((e as Error).message));
  }

  useEffect(load, []);

  async function createNew(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      await createManufacturer(newName.trim());
      setNewName("");
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function runSeed() {
    setSeeding(true);
    setSeedResult(null);
    setError(null);
    try {
      const d = await seedCommonMedicines();
      setSeedResult(`Seeded ${d.seeded}, skipped ${d.skipped} (already cached), failed ${d.failed}, of ${d.total} total.`);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSeeding(false);
    }
  }

  if (manufacturers === null) return <PageSpinner />;

  return (
    <div className="flex-1 p-8 max-w-4xl mx-auto w-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-800">Manufacturers</h1>
          <p className="text-slate-500 mt-1">
            Canonical manufacturer identities and their known name variants — used to match a doctor's brand
            priorities against however the AI phrases a manufacturer's name.
          </p>
        </div>
        <div className="text-right shrink-0 ml-4">
          <button
            onClick={runSeed}
            disabled={seeding}
            className="bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white text-sm font-medium rounded-lg px-4 py-2"
          >
            {seeding ? "Seeding…" : "Seed common medicines"}
          </button>
          {seedResult && <p className="text-xs text-slate-500 mt-2 max-w-[220px]">{seedResult}</p>}
        </div>
      </div>

      {error && (
        <div className="mt-4">
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        </div>
      )}

      <form onSubmit={createNew} className="flex gap-2 mt-6">
        <input
          className="input flex-1"
          placeholder="Add a new manufacturer…"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <button className="bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium rounded-lg px-4 py-2">
          Add
        </button>
      </form>

      <div className="mt-6 space-y-3">
        {manufacturers.map((m) => (
          <ManufacturerCard
            key={m.id}
            manufacturer={m}
            allManufacturers={manufacturers}
            onChanged={load}
            onError={(msg) => setError(msg)}
          />
        ))}
      </div>
    </div>
  );
}

function ManufacturerCard({
  manufacturer,
  allManufacturers,
  onChanged,
  onError,
}: {
  manufacturer: AdminManufacturer;
  allManufacturers: AdminManufacturer[];
  onChanged: () => void;
  onError: (msg: string) => void;
}) {
  const [newAlias, setNewAlias] = useState("");
  const [mergeTarget, setMergeTarget] = useState("");

  async function addAlias(e: React.FormEvent) {
    e.preventDefault();
    if (!newAlias.trim()) return;
    try {
      await addManufacturerAlias(manufacturer.id, newAlias.trim());
      setNewAlias("");
      onChanged();
    } catch (err) {
      onError((err as Error).message);
    }
  }

  async function removeAlias(aliasId: number) {
    try {
      await deleteManufacturerAlias(aliasId);
      onChanged();
    } catch (err) {
      onError((err as Error).message);
    }
  }

  async function remove() {
    try {
      await deleteManufacturer(manufacturer.id);
      onChanged();
    } catch (err) {
      onError((err as Error).message);
    }
  }

  async function merge() {
    if (!mergeTarget) return;
    try {
      await mergeManufacturerInto(manufacturer.id, Number(mergeTarget));
      onChanged();
    } catch (err) {
      onError((err as Error).message);
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium">{manufacturer.canonical_name}</p>
        <button onClick={remove} className="text-xs text-rose-600 hover:text-rose-700 font-medium shrink-0">
          Delete
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 mt-2">
        {manufacturer.aliases.map((a) => (
          <span
            key={a.id}
            className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 text-xs text-slate-600 rounded-full pl-2.5 pr-1.5 py-1"
          >
            {a.alias}
            <button
              onClick={() => removeAlias(a.id)}
              className="w-3.5 h-3.5 flex items-center justify-center rounded-full hover:bg-rose-100 hover:text-rose-600"
              aria-label={`Remove alias ${a.alias}`}
            >
              ✕
            </button>
          </span>
        ))}
        {manufacturer.aliases.length === 0 && <span className="text-xs text-slate-400">No aliases</span>}
      </div>

      <div className="flex items-center gap-4 mt-3">
        <form onSubmit={addAlias} className="flex gap-2 flex-1">
          <input
            className="input text-sm"
            placeholder="+ Add alias…"
            value={newAlias}
            onChange={(e) => setNewAlias(e.target.value)}
          />
          <button className="text-xs font-medium text-teal-700 hover:text-teal-800 border border-teal-200 rounded-lg px-3 whitespace-nowrap">
            Add
          </button>
        </form>

        <div className="flex items-center gap-2">
          <select className="input text-sm" value={mergeTarget} onChange={(e) => setMergeTarget(e.target.value)}>
            <option value="">Merge into…</option>
            {allManufacturers
              .filter((m) => m.id !== manufacturer.id)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.canonical_name}
                </option>
              ))}
          </select>
          <button
            disabled={!mergeTarget}
            onClick={merge}
            className="text-xs font-medium text-amber-700 hover:text-amber-800 disabled:opacity-40 border border-amber-200 rounded-lg px-3 py-2 whitespace-nowrap"
          >
            Merge
          </button>
        </div>
      </div>
    </div>
  );
}
