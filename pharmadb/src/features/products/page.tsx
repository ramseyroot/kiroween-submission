import { parsePageParams } from "./ui/check-view.ts";
import type { Category, Country } from "./ui/check-view.ts";
import { CheckPage } from "./ui/CheckPage/CheckPage.tsx";

type SearchParams = Record<string, string | string[] | undefined>;

/** Check a product: the register tiles and the search, or the results when the address holds a search. */
export default async function Page({ searchParams }: { searchParams?: Promise<SearchParams> }) {
  const { country, q, category } = parsePageParams((await searchParams) ?? {});
  return <PageBody country={country} q={q} category={category} heading="Check a product in an official register" />;
}

/** The same page for a fixed country, used by the country pages. `heading` is the one h1 of Check. */
export function PageBody({ country, q, category = null, heading }: { country: Country; q: string; category?: Category | null; heading: string }) {
  return (
    <CheckPage initialCountry={country} initialQuery={q} initialCategory={category} heading={heading} />
  );
}

/** The Check page: one page for every register, the country chosen on the page. */
export const checkMetadata = {
  title: "Check a product in an official register | PharmaDB",
  description: "Pick a register, search once, and read what it lists: NAFDAC Greenbook (Nigeria) or Ghana FDA. Spelling mistakes and common names are fine. No account needed.",
  alternates: { canonical: "/check" },
};

/** The Nigeria page: its own address, title and description, with the country chosen. */
export const nigeriaMetadata = {
  title: "NAFDAC register check, Nigeria | PharmaDB",
  description: "Search a copy of the NAFDAC Greenbook by product name, brand, ingredient or registration number. Spelling mistakes and common names are fine.",
  alternates: { canonical: "/ng" },
};

export const ghanaMetadata = {
  title: "Ghana FDA register check, Ghana | PharmaDB",
  description: "Search a copy of the Ghana FDA register by product name, brand, ingredient or registration number. Spelling mistakes and common names are fine.",
  alternates: { canonical: "/gh" },
};

export function NigeriaPage() {
  return <PageBody country="NG" q="" heading="Check a product in the NAFDAC Greenbook (Nigeria)" />;
}

export function GhanaPage() {
  return <PageBody country="GH" q="" heading="Check a product in the Ghana FDA register" />;
}
