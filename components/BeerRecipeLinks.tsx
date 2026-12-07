"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setBeerRecipeLink } from "@/lib/actions";
import { Card } from "@/components/ui";

/** Pick the Brewfather recipe behind each taproom beer name. Saves on
 *  change; costing, COGS, and racking pick it up immediately. */
export default function BeerRecipeLinks({
  beers,
  recipes,
  links,
  available,
}: {
  beers: string[];
  recipes: { id: string; name: string }[];
  links: Record<string, string>;
  /** beer_recipe_links exists (supabase/beer-links.sql has run). */
  available: boolean;
}) {
  const router = useRouter();
  const [current, setCurrent] = useState(links);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [, startTransition] = useTransition();
  const unlinked = beers.filter((b) => !current[b]).length;

  function change(beer: string, recipeId: string) {
    setError("");
    setSaving(beer);
    const prev = current[beer];
    setCurrent((c) => ({ ...c, [beer]: recipeId }));
    startTransition(async () => {
      try {
        await setBeerRecipeLink(beer, recipeId || null);
        router.refresh();
      } catch (e) {
        setCurrent((c) => ({ ...c, [beer]: prev }));
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setSaving(null);
      }
    });
  }

  return (
    <Card
      title="Beer names → Brewfather recipes"
      action={
        unlinked > 0 && available ? (
          <span className="text-xs font-semibold text-amber-700">{unlinked} not linked</span>
        ) : null
      }
    >
      {!available ? (
        <p className="-my-1 text-sm text-stone-500">
          Run <code className="text-xs">supabase/beer-links.sql</code> in Supabase to link taproom
          names to Brewfather recipes. Until then, kegs whose name doesn&apos;t match a recipe
          exactly can&apos;t be costed.
        </p>
      ) : beers.length === 0 ? (
        <p className="-my-1 text-sm text-stone-500">No beers in inventory yet.</p>
      ) : (
        <>
          <ul className="-my-1 divide-y divide-stone-100">
            {beers.map((beer) => (
              <li key={beer} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-sm font-medium text-stone-900">{beer}</span>
                <select
                  value={current[beer] ?? ""}
                  onChange={(e) => change(beer, e.target.value)}
                  disabled={saving === beer}
                  aria-label={`Brewfather recipe for ${beer}`}
                  className={`w-full max-w-[16rem] rounded-lg border px-2.5 py-1.5 text-sm sm:w-auto ${
                    current[beer] ? "border-stone-300 text-stone-800" : "border-amber-300 bg-amber-50 text-amber-800"
                  }`}
                >
                  <option value="">— not linked —</option>
                  {recipes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
          {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <p className="mt-3 border-t border-stone-100 pt-3 text-xs text-stone-500">
            Costs, COGS, and margins for each beer come from its linked recipe&apos;s batches.
            Racking a tank files the kegs under the linked beer name.
          </p>
        </>
      )}
    </Card>
  );
}
