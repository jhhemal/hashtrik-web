import { cacheLife } from "next/cache";

// Packages and prices come from the Hashtrik portal (Services & packages), so they are edited in one place.
const PORTAL = process.env.NEXT_PUBLIC_PORTAL_URL || "https://portal.hashtrik.com";

type Catalog = {
  currency: string;
  services: { id: string; name: string; packages: { id: string; name: string; description: string | null; priceCents: number; billing: string; features: string[] }[] }[];
};

async function getCatalog(): Promise<Catalog | null> {
  "use cache";
  cacheLife("hours");
  try {
    const res = await fetch(`${PORTAL}/api/public/catalog`, { signal: AbortSignal.timeout(8000) });
    return res.ok ? ((await res.json()) as Catalog) : null;
  } catch {
    return null;
  }
}

const PER: Record<string, string> = { MONTHLY: "/ month", QUARTERLY: "/ quarter", YEARLY: "/ year" };

export async function Packages() {
  const catalog = await getCatalog();
  const services = catalog?.services.filter((s) => s.packages.length > 0) ?? [];
  if (!catalog || services.length === 0) return null; // nothing published yet: the section stays hidden
  const price = (c: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: catalog.currency, maximumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);
  return (
    <section className="wrap py-16" aria-labelledby="packages">
      <h2 id="packages" className="text-4xl">Packages and prices</h2>
      <p className="mt-3 max-w-2xl text-lg text-muted">Starting points for the most common jobs. Every project still gets a fixed quote before work starts.</p>
      <div className="mt-10 space-y-12">
        {services.map((s) => (
          <div key={s.id}>
            <h3 className="text-2xl">{s.name}</h3>
            <div className="mt-5 grid gap-5 md:grid-cols-3">
              {s.packages.map((p) => (
                <article key={p.id} className="card h-full p-7">
                  <h4 className="text-xl font-semibold">{p.name}</h4>
                  <p className="mt-2 text-3xl font-semibold">{price(p.priceCents)} <span className="text-base font-normal text-muted">{PER[p.billing] ?? ""}</span></p>
                  {p.description && <p className="mt-3 text-muted">{p.description}</p>}
                  {p.features.length > 0 && (
                    <ul className="mt-5 space-y-2 text-sm">
                      {p.features.map((f) => <li key={f}>✓ {f}</li>)}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
