// Traits that exist only because of approved community submissions (for example a
// researcher's uploaded "Vlnorm_Huber" column), as listed by GET /fish/community-traits.
export type CommunityTrait = {
  key: string;
  type: "continuous" | "categorical";
  count: number;
  citations: string[];
};

export async function fetchCommunityTraits(api: string): Promise<CommunityTrait[]> {
  const res = await fetch(`${api}/fish/community-traits`);
  if (!res.ok) throw new Error(`Community traits request failed (${res.status})`);
  const body = await res.json();
  return Array.isArray(body?.traits) ? body.traits : [];
}

export function formatCitations(trait: CommunityTrait) {
  return trait.citations.length ? trait.citations.join("; ") : "No citation given";
}
