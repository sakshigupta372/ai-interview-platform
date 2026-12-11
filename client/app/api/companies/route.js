// Live company search using Clearbit's free autocomplete API (no key needed).
export async function GET(request) {
  const q = (new URL(request.url).searchParams.get("q") || "").trim().slice(0, 60);
  if (q.length < 2) return Response.json([]);
  try {
    const res = await fetch(
      `https://autocomplete.clearbit.com/v1/companies/suggest?query=${encodeURIComponent(q)}`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) throw new Error(`Company search ${res.status}`);
    const list = await res.json();
    return Response.json(list.map(({ name, domain }) => ({ name, domain })));
  } catch {
    // The picker still works from the built-in list.
    return Response.json([]);
  }
}
