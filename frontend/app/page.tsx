"use client";

import { useEffect, useMemo, useState } from "react";
import FishTable, { SortDir, SortKey } from "@/components/FishTable";
import { CommunityTrait, fetchCommunityTraits } from "@/utils/communityTraits";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const PER_PAGE = 50;

function formatLabel(value: string) {
  return value
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export default function FishPage() {
  const [fish, setFish] = useState([]);
  const [genera, setGenera] = useState<string[]>([]);
  const [dangerCategories, setDangerCategories] = useState<string[]>([]);
  const [bodyShapes, setBodyShapes] = useState<string[]>([]);
  const [migrationCategories, setMigrationCategories] = useState<string[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fishbaseVersion, setFishbaseVersion] = useState("");
  const [retryToken, setRetryToken] = useState(0);

  const [search, setSearch] = useState("");
  const [genus, setGenus] = useState("");
  const [habitat, setHabitat] = useState("");
  const [maxLength, setMaxLength] = useState("");
  const [dangerous, setDangerous] = useState("");
  const [bodyShape, setBodyShape] = useState("");
  const [migration, setMigration] = useState("");
  const [location, setLocation] = useState("");
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<SortKey>("species");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [communityTraits, setCommunityTraits] = useState<CommunityTrait[]>([]);
  const [shownTraits, setShownTraits] = useState<string[]>([]);
  const [onlyWithTraitData, setOnlyWithTraitData] = useState(false);

  const shownTraitDefs = useMemo(
    () => communityTraits.filter((t) => shownTraits.includes(t.key)),
    [communityTraits, shownTraits]
  );

  useEffect(() => {
    fetchCommunityTraits(API).then(setCommunityTraits).catch(() => {});
  }, [retryToken]);

  useEffect(() => {
    fetch(`${API}/fish/genera`)
      .then((r) => r.json())
      .then((d) => setGenera(d.genera))
      .catch(() => {});
    fetch(`${API}/fish/dangerous-categories`)
      .then((r) => r.json())
      .then((d) => setDangerCategories(d.categories))
      .catch(() => {});
    fetch(`${API}/fish/body-shapes`)
      .then((r) => r.json())
      .then((d) => setBodyShapes(d.shapes))
      .catch(() => {});
    fetch(`${API}/fish/migration-categories`)
      .then((r) => r.json())
      .then((d) => setMigrationCategories(d.categories))
      .catch(() => {});
    fetch(`${API}/fish/locations`)
      .then((r) => r.json())
      .then((d) => setLocations(d.locations))
      .catch(() => {});
  }, [retryToken]);

  useEffect(() => {
    let cancelled = false;
    const loadingTimer = window.setTimeout(() => setLoading(true), 0);
    setError("");
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (genus) params.set("genus", genus);
    if (habitat) params.set("habitat", habitat);
    const parsedMaxLength = Number(maxLength);
    if (maxLength !== "" && Number.isFinite(parsedMaxLength)) {
      params.set("max_length", String(parsedMaxLength));
    }
    if (dangerous) params.set("dangerous", dangerous);
    if (bodyShape) params.set("body_shape", bodyShape);
    if (migration) params.set("migration", migration);
    if (location) params.set("location", location);
    if (onlyWithTraitData) {
      for (const trait of shownTraits) params.append("with_trait", trait);
    }
    params.set("sort_by", sortBy);
    params.set("sort_dir", sortDir);
    params.set("limit", String(PER_PAGE));
    params.set("offset", String((page - 1) * PER_PAGE));

    fetch(`${API}/fish?${params}`)
      .then((response) => {
        if (!response.ok) throw new Error(`Request failed (${response.status})`);
        return response.json();
      })
      .then((data) => {
        if (cancelled) return;
        setFish(data.data);
        setTotal(data.total);
        setFishbaseVersion(data.fishbase_version);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? `Could not load species: ${err.message}`
            : "Could not load species."
        );
        setLoading(false);
      });

    // Ignore stale responses when filters change quickly.
    return () => {
      cancelled = true;
      window.clearTimeout(loadingTimer);
    };
  }, [search, genus, habitat, maxLength, dangerous, bodyShape, migration, location, shownTraits, onlyWithTraitData, page, sortBy, sortDir, retryToken]);

  function handleShownTraitsChange(keys: string[]) {
    setShownTraits(keys);
    // Don't keep sorting by a column that's no longer shown.
    if (sortBy.startsWith("trait:") && !keys.includes(sortBy.slice("trait:".length))) {
      setSortBy("species");
      setSortDir("asc");
    }
    setPage(1);
  }

  function handleFilterChange(setter: (v: string) => void) {
    return (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
      setter(e.target.value);
      setPage(1);
    };
  }

  function handleSort(key: SortKey) {
    if (sortBy === key) {
      setSortDir((direction) => direction === "asc" ? "desc" : "asc");
    } else {
      setSortBy(key);
      setSortDir("asc");
    }
    setPage(1);
  }

  const totalPages = Math.ceil(total / PER_PAGE);
  const pageButtonClass = "flex h-7 w-7 items-center justify-center rounded-full border border-black bg-white text-black shadow-sm transition-colors hover:bg-black hover:text-white disabled:pointer-events-none disabled:opacity-30";
  const fieldClass = "h-8 shrink-0 rounded-md border border-black bg-white px-2.5 text-xs text-black shadow-sm focus:border-[#1b7cb2] focus:outline-none focus:ring-2 focus:ring-white";

  return (
    <main className="min-h-screen w-full bg-transparent px-4 py-8 text-black sm:px-6 lg:px-8">
      <div className="mb-6 flex w-full flex-wrap items-center gap-2">
        <input
          type="search"
          className={`${fieldClass} w-44 rounded-full placeholder:text-slate-500`}
          placeholder="Search species"
          value={search}
          onChange={handleFilterChange(setSearch)}
        />

        <select
          className={`${fieldClass} w-28`}
          value={genus}
          onChange={handleFilterChange(setGenus)}
        >
          <option value="">All</option>
          {genera.map((g) => <option key={g}>{g}</option>)}
        </select>

        <select
          className={`${fieldClass} w-32`}
          value={habitat}
          onChange={handleFilterChange(setHabitat)}
        >
          <option value="">Any habitat</option>
          <option value="fresh">Freshwater</option>
          <option value="salt">Saltwater</option>
          <option value="brackish">Brackish</option>
        </select>

        <input
          type="number"
          className={`${fieldClass} w-32 placeholder:text-slate-500`}
          min="0"
          step="0.001"
          placeholder="Under length (cm)"
          value={maxLength}
          onChange={handleFilterChange(setMaxLength)}
        />

        <select
          className={`${fieldClass} w-36`}
          value={dangerous}
          onChange={handleFilterChange(setDangerous)}
        >
          <option value="">Any danger level</option>
          {dangerCategories.map((c) => <option key={c} value={c}>{formatLabel(c)}</option>)}
        </select>

        <select
          className={`${fieldClass} w-36`}
          value={bodyShape}
          onChange={handleFilterChange(setBodyShape)}
        >
          <option value="">Any body shape</option>
          {bodyShapes.map((s) => <option key={s} value={s}>{formatLabel(s)}</option>)}
        </select>

        <select
          className={`${fieldClass} w-40`}
          value={migration}
          onChange={handleFilterChange(setMigration)}
        >
          <option value="">Any migration pattern</option>
          {migrationCategories.map((c) => <option key={c} value={c}>{formatLabel(c)}</option>)}
        </select>

        <select
          className={`${fieldClass} w-36`}
          value={location}
          onChange={handleFilterChange(setLocation)}
        >
          <option value="">Any location</option>
          {locations.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>

        {communityTraits.length > 0 && (
          // Picking a trait toggles its column on or off.
          <select
            className={`${fieldClass} w-40`}
            value=""
            onChange={(e) => {
              const key = e.target.value;
              if (!key) return;
              handleShownTraitsChange(
                shownTraits.includes(key) ? shownTraits.filter((k) => k !== key) : [...shownTraits, key]
              );
            }}
          >
            <option value="">
              {shownTraits.length ? `Community traits (${shownTraits.length})` : "Community traits"}
            </option>
            {communityTraits.map((t) => (
              <option key={t.key} value={t.key}>
                {shownTraits.includes(t.key) ? "✓ " : ""}
                {t.key} ({t.count.toLocaleString()})
              </option>
            ))}
          </select>
        )}

        {shownTraits.length > 0 && (
          <select
            className={`${fieldClass} w-40`}
            value={onlyWithTraitData ? "with" : "all"}
            onChange={(e) => {
              setOnlyWithTraitData(e.target.value === "with");
              setPage(1);
            }}
          >
            <option value="all">All species</option>
            <option value="with">Only with trait data</option>
          </select>
        )}

        {totalPages > 1 && (
          <nav aria-label="Pagination" className="ml-auto flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label="Previous page"
              title="Previous page"
              className={pageButtonClass}
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <span className="min-w-12 whitespace-nowrap text-center text-xs tabular-nums text-black/70">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              aria-label="Next page"
              title="Next page"
              className={pageButtonClass}
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </nav>
        )}
      </div>

      {loading ? (
        <p className="py-12 text-center text-black">Loading...</p>
      ) : error ? (
        <div className="py-12 text-center text-black">
          <p className="mb-3">{error}</p>
          <button
            type="button"
            onClick={() => setRetryToken((t) => t + 1)}
            className="h-8 rounded-full border border-black bg-white px-4 text-xs font-semibold hover:bg-black hover:text-white"
          >
            Retry
          </button>
        </div>
      ) : (
        <FishTable fish={fish} onSort={handleSort} communityColumns={shownTraitDefs} />
      )}

      <p className="mt-6 bottom-blue-divider border-t pt-4 text-xs text-black">
        Powered by FishBase{fishbaseVersion ? ` v${fishbaseVersion}` : ""}, {total} cichlid species found
      </p>
    </main>
  );
}
