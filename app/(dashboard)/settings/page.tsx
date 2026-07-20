"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageSpinner } from "@/components/Spinner";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Button } from "@/components/ui/Button";
import { ModelPicker } from "@/components/ModelPicker";
import { AvatarUpload } from "@/components/AvatarUpload";
import { TagInput } from "@/components/TagInput";
import { EducationEditor } from "@/components/EducationEditor";
import { ExperienceEditor } from "@/components/ExperienceEditor";
import { ContactVerificationPanel } from "@/components/ContactVerificationPanel";
import { LocationAutocomplete } from "@/components/LocationAutocomplete";
import { BrandPriorityListEditor } from "@/components/BrandPriorityListEditor";
import { usernameCooldownRemainingDays } from "@/lib/username";
import {
  getCurrentDoctor,
  listProviders,
  updateDoctorProfile,
  listBrandPriorityLists,
  saveBrandPriorityList,
  deleteBrandPriorityList,
  type ProviderInfo,
} from "@/lib/api-client";
import { DRUG_CLASSES, COMMON_PRIORITY_KEY } from "@/lib/drug-classes";
import type { AiProvider, BrandPriorityEntry, Doctor } from "@/lib/types";

type Tab = "profile" | "credentials" | "contacts" | "ai" | "brands";

const TABS: { id: Tab; label: string }[] = [
  { id: "profile", label: "Profile" },
  { id: "credentials", label: "Credentials & Experience" },
  { id: "contacts", label: "Contacts" },
  { id: "ai", label: "AI Model" },
  { id: "brands", label: "Brand Preferences" },
];

export default function SettingsPage() {
  const [tab, setTab] = useState<Tab>("profile");
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [providers, setProviders] = useState<ProviderInfo[] | null>(null);

  const [specialty, setSpecialty] = useState("");
  const [designation, setDesignation] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const [licenseNumber, setLicenseNumber] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [timezone, setTimezone] = useState<string | null>(null);

  const [selectedProvider, setSelectedProvider] = useState<AiProvider>("anthropic");
  const [selectedModel, setSelectedModel] = useState("");

  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiSaved, setAiSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [username, setUsername] = useState("");
  const [usernameBusy, setUsernameBusy] = useState(false);
  const [usernameSaved, setUsernameSaved] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);

  const [brandLists, setBrandLists] = useState<{ drug_class: string; priorities: BrandPriorityEntry[] }[] | null>(
    null
  );
  const [addingClass, setAddingClass] = useState("");

  function loadBrandLists() {
    listBrandPriorityLists().then((d) => setBrandLists(d.lists));
  }

  useEffect(() => {
    getCurrentDoctor().then((d) => {
      const doc = d.doctor;
      setDoctor(doc);
      setSpecialty(doc.specialty);
      setDesignation(doc.designation ?? "");
      setBio(doc.bio ?? "");
      setSkills(doc.skills ?? []);
      setLanguages(doc.languages ?? []);
      setLicenseNumber(doc.license_number ?? "");
      setAvatarUrl(doc.avatar_url);
      setCountry(doc.country ?? "");
      setCity(doc.city ?? "");
      setLatitude(doc.latitude);
      setLongitude(doc.longitude);
      setTimezone(doc.timezone);
      setSelectedProvider(doc.preferred_provider);
      setSelectedModel(doc.preferred_model);
      setUsername(doc.username ?? "");
    });
    listProviders().then((d) => setProviders(d.providers));
    loadBrandLists();
  }, []);

  if (!doctor || !providers) return <PageSpinner />;

  const cooldownDays = usernameCooldownRemainingDays(doctor.username_changed_at);
  const usernameLocked = cooldownDays > 0;
  const usernameChanged = username.trim().toLowerCase() !== (doctor.username ?? "");

  async function saveProfile() {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const d = await updateDoctorProfile({
        specialty,
        designation,
        bio,
        skills,
        languages,
        license_number: licenseNumber,
        avatar_url: avatarUrl,
        country,
        city,
        latitude,
        longitude,
        timezone,
      });
      setDoctor(d.doctor);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function saveAiSettings() {
    setAiBusy(true);
    setError(null);
    setAiSaved(false);
    try {
      const d = await updateDoctorProfile({ preferred_provider: selectedProvider, preferred_model: selectedModel });
      setDoctor(d.doctor);
      setAiSaved(true);
      setTimeout(() => setAiSaved(false), 2500);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setAiBusy(false);
    }
  }

  async function saveUsername() {
    setUsernameBusy(true);
    setUsernameError(null);
    setUsernameSaved(false);
    try {
      const d = await updateDoctorProfile({ username });
      setDoctor(d.doctor);
      setUsername(d.doctor.username ?? "");
      setUsernameSaved(true);
      setTimeout(() => setUsernameSaved(false), 2500);
    } catch (err) {
      setUsernameError((err as Error).message);
    } finally {
      setUsernameBusy(false);
    }
  }

  return (
    <div className="flex-1 p-8 max-w-2xl mx-auto w-full">
      <Link href="/dashboard" className="text-sm text-slate-400 hover:text-slate-600">
        ← back to dashboard
      </Link>
      <h1 className="text-xl font-semibold mt-3">Settings</h1>
      <p className="text-sm text-slate-500 mt-1">Your public profile, credentials, contacts, and AI preferences.</p>

      {error && (
        <div className="mt-4">
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        </div>
      )}

      <div className="flex gap-1 mt-6 border-b border-slate-200 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap px-3.5 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t.id ? "border-teal-600 text-teal-700" : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "profile" && (
        <div className="mt-6 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <AvatarUpload name={doctor.name} avatarUrl={avatarUrl} onChange={setAvatarUrl} />

            <div>
              <label className="text-xs font-semibold text-slate-500">Name</label>
              <p className="mt-1 text-sm">{doctor.name}</p>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Email</label>
              <p className="mt-1 text-sm">{doctor.email}</p>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500">Username</label>
              <p className="text-xs text-slate-400 mt-0.5 mb-2">
                Lowercase letters, numbers, and underscores only. Can be changed once every 6 months.
              </p>
              <div className="flex items-start gap-2">
                <div className="flex-1">
                  <div className="flex items-center rounded-lg border border-slate-300 focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/15 overflow-hidden">
                    <span className="pl-3 text-sm text-slate-400 select-none">@</span>
                    <input
                      disabled={usernameLocked}
                      className="w-full px-1.5 py-2 text-sm outline-none disabled:bg-slate-50 disabled:text-slate-400"
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
                      maxLength={20}
                    />
                  </div>
                  {usernameLocked ? (
                    <p className="text-xs text-amber-600 mt-1.5">
                      You can change your username again in {cooldownDays} day{cooldownDays === 1 ? "" : "s"}.
                    </p>
                  ) : (
                    <p className="text-xs text-slate-400 mt-1.5">
                      {doctor.username_changed_at
                        ? "You're free to change it again."
                        : "First change won't start a cooldown until you actually change it."}
                    </p>
                  )}
                  {usernameError && <p className="text-xs text-rose-600 mt-1.5">{usernameError}</p>}
                </div>
                <Button
                  size="sm"
                  onClick={saveUsername}
                  disabled={usernameBusy || usernameLocked || !usernameChanged || username.trim().length < 3}
                >
                  {usernameBusy ? "Saving…" : "Save"}
                </Button>
              </div>
              {usernameSaved && <p className="text-xs text-emerald-600 mt-1.5">Username updated.</p>}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-500">Specialty</label>
                <input className="input mt-1" value={specialty} onChange={(e) => setSpecialty(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500">Designation</label>
                <input
                  className="input mt-1"
                  placeholder="e.g. Senior Consultant"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500">Location</label>
              <div className="mt-1">
                <LocationAutocomplete
                  initialValue={[city, country].filter(Boolean).join(", ")}
                  placeholder="Start typing your city…"
                  onResolved={(place) => {
                    setCountry(place.country ?? "");
                    setCity(place.city ?? "");
                    setLatitude(place.latitude);
                    setLongitude(place.longitude);
                    setTimezone(place.timezone);
                  }}
                />
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Helps the AI tailor its reasoning to your region and helps patients find a doctor near them.
                {timezone && <span className="ml-1">Detected time zone: {timezone}.</span>}
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500">Medical registration / license number</label>
              <input
                className="input mt-1"
                placeholder="e.g. MCI-123456"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500">Bio</label>
              <textarea
                className="input mt-1"
                rows={4}
                placeholder="A short professional summary patients and colleagues will see."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={600}
              />
              <p className="text-xs text-slate-400 mt-1">{bio.length}/600</p>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500">Skills</label>
              <div className="mt-1">
                <TagInput values={skills} onChange={setSkills} placeholder="Add a skill and press Enter" />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500">Languages spoken</label>
              <div className="mt-1">
                <TagInput values={languages} onChange={setLanguages} placeholder="Add a language and press Enter" />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button onClick={saveProfile} disabled={busy}>
              {busy ? "Saving…" : "Save changes"}
            </Button>
            {saved && <span className="text-sm text-emerald-600">Saved.</span>}
          </div>
        </div>
      )}

      {tab === "credentials" && (
        <div className="mt-6 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <EducationEditor />
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <ExperienceEditor />
          </div>
        </div>
      )}

      {tab === "contacts" && (
        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-6">
          <ContactVerificationPanel />
        </div>
      )}

      {tab === "ai" && (
        <div className="mt-6 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-sm font-semibold">Default AI model</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Used whenever you start a new consultation, unless you pick a different one for that chat.
                Unconfigured providers need an API key added on the server first.
              </p>
            </div>
            <ModelPicker
              providers={providers}
              provider={selectedProvider}
              model={selectedModel}
              onChange={(p, m) => {
                setSelectedProvider(p);
                setSelectedModel(m);
              }}
            />
          </div>
          <div className="flex items-center gap-3">
            <Button onClick={saveAiSettings} disabled={aiBusy}>
              {aiBusy ? "Saving…" : "Save changes"}
            </Button>
            {aiSaved && <span className="text-sm text-emerald-600">Saved.</span>}
          </div>
        </div>
      )}

      {tab === "brands" && (
        <div className="mt-6 space-y-4">
          <p className="text-sm text-slate-500">
            When you look up branded equivalents for a medicine, results are ranked by these preferences.
            A drug-class-specific list is checked first; if none exists for that class, your common list is
            used instead. Lower number = higher priority. Manufacturers you haven't ranked appear after,
            in random order.
          </p>

          {brandLists === null ? (
            <PageSpinner />
          ) : (
            <>
              <BrandPriorityListEditor
                title="Common / default list"
                hint="Used whenever there's no list for the medicine's specific drug class."
                initialPriorities={brandLists.find((l) => l.drug_class === COMMON_PRIORITY_KEY)?.priorities ?? []}
                onSave={async (priorities) => {
                  await saveBrandPriorityList(COMMON_PRIORITY_KEY, priorities);
                  loadBrandLists();
                }}
              />

              {brandLists
                .filter((l) => l.drug_class !== COMMON_PRIORITY_KEY)
                .map((l) => (
                  <BrandPriorityListEditor
                    key={l.drug_class}
                    title={l.drug_class}
                    hint="Checked before the common list for medicines classified into this drug class."
                    initialPriorities={l.priorities}
                    onSave={async (priorities) => {
                      await saveBrandPriorityList(l.drug_class, priorities);
                      loadBrandLists();
                    }}
                    onRemove={async () => {
                      await deleteBrandPriorityList(l.drug_class);
                      loadBrandLists();
                    }}
                  />
                ))}

              <div className="bg-white border border-dashed border-slate-300 rounded-xl p-5 flex items-center gap-3">
                <select className="input flex-1" value={addingClass} onChange={(e) => setAddingClass(e.target.value)}>
                  <option value="">Add a drug-class-specific list…</option>
                  {DRUG_CLASSES.filter((c) => !brandLists.some((l) => l.drug_class === c)).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  disabled={!addingClass}
                  onClick={() => {
                    setBrandLists([...brandLists, { drug_class: addingClass, priorities: [] }]);
                    setAddingClass("");
                  }}
                >
                  Add
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
