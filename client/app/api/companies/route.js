// Live company search from two free APIs (no keys needed): Clearbit and Wikidata.

// Wikidata also returns people, places and ideas, so keep only business entries.
const BUSINESS = /\b(company|corporation|business|enterprise|bank|firm|conglomerate|manufacturer|consultancy|consulting|startup|start-up|subsidiary|multinational|retailer|airline|automaker|brand)\b/i;

async function getJson(url) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(5000),
    headers: { "User-Agent": "company-search/1.0" },
  });
  if (!res.ok) throw new Error(`Company search ${res.status}`);
  return res.json();
}

async function clearbit(q) {
  const list = await getJson(`https://autocomplete.clearbit.com/v1/companies/suggest?query=${encodeURIComponent(q)}`);
  return list.map(({ name, domain }) => ({ name, domain }));
}

async function wikidata(q) {
  const data = await getJson(
    `https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&uselang=en&type=item&limit=20&search=${encodeURIComponent(q)}`
  );
  return (data.search || [])
    .filter((item) => item.label && BUSINESS.test(item.description || ""))
    .map((item) => {
      const about = item.description;
      return { name: item.label, domain: about.length > 40 ? `${about.slice(0, 39)}…` : about };
    });
}

export async function GET(request) {
  const q = (new URL(request.url).searchParams.get("q") || "").trim().slice(0, 60);
  if (q.length < 2) return Response.json([]);
  // If one source fails, the other still answers; the built-in list always works.
  const results = await Promise.allSettled([clearbit(q), wikidata(q)]);
  const seen = new Set();
  const companies = results
    .flatMap((r) => (r.status === "fulfilled" ? r.value : []))
    .filter(({ name }) => {
      const key = name.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  return Response.json(companies.slice(0, 12));
}
