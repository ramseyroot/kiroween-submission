import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { Hit } from "../check-view.ts";
import { CheckView } from "./CheckPage.tsx";
import type { CheckViewProps } from "./CheckPage.tsx";
import { ResultCard } from "./ResultCard.tsx";

// Sample records for stories only. They name no real company.
const hit: Hit = {
  id: "gh-1",
  country: "GH",
  regNo: "FDA/DR 23-0101",
  name: "Panadol Extra Tablets",
  category: "drug",
  synonym: "Paracetamol and caffeine",
  form: "Tablet",
  strength: "500mg/65mg",
  applicant: "Sample Distributors Ltd",
  approvedOn: "2023-02-01",
  expiresOn: "2028-01-31",
  status: "active",
  source: "ghana-fda",
  sourceUrl: "http://verifypermit.fdaghana.gov.gh/publicsearch",
  fetchedAt: "2026-12-03T14:10:00Z",
  tlsVerified: false,
  matchedOn: "alias",
};
const results: Hit[] = [
  hit,
  { ...hit, id: "gh-2", regNo: "FDA/DR 21-0444", name: "Panadol Children's Suspension", synonym: "Paracetamol", form: "Suspension", strength: "120mg/5ml", status: "expired", expiresOn: "2025-03-01", matchedOn: "name" },
  { ...hit, id: "gh-3", regNo: "FDA/DR 19-0012", name: "Panadol Night", synonym: null, ingredients: "Paracetamol, diphenhydramine", applicant: null, status: "withdrawn", matchedOn: "name" },
  { ...hit, id: "gh-4", regNo: "FDA/DR 18-0777", name: "Panadol Cold and Flu", synonym: null, form: null, strength: null, approvedOn: null, expiresOn: null, status: "unknown", matchedOn: "synonym" },
];

const noop = () => {};
const base: CheckViewProps = {
  heading: "Check a product in an official register",
  search: { country: "GH", q: "panadol", category: null },
  state: { status: "done", results },
  onChange: noop,
  onSubmit: noop,
  onExample: noop,
  onCategory: noop,
  onRetry: noop,
};

const meta = {
  title: "Products/CheckPage",
  component: CheckView,
  args: base,
  decorators: [(Story) => <div style={{ margin: -16 }}><Story /></div>],
} satisfies Meta<typeof CheckView>;
export default meta;
type Story = StoryObj<typeof meta>;

export const EmptyWithExamples: Story = { args: { search: { country: "NG", q: "", category: null }, state: { status: "idle" } } };

export const Loading: Story = { args: { state: { status: "loading", results: [] } } };

export const Results: Story = {};

export const ResultsFilteredToDrug: Story = { args: { search: { country: "GH", q: "panadol", category: "drug" } } };

export const NotFound: Story = { args: { search: { country: "NG", q: "zzzx", category: null }, state: { status: "done", results: [] } } };

export const RateLimitedCountingDown: Story = {
  args: { state: { status: "error", message: "Too many searches from this address. Try again in 30 seconds.", retryAfter: 30, rateLimited: true }, rateElapsed: 12 },
};

export const RateLimitedWaitOver: Story = {
  args: { state: { status: "error", message: "", retryAfter: 30, rateLimited: true }, rateElapsed: 30 },
};

export const NoNetwork: Story = { args: { state: { status: "error", message: "The search could not reach the server. Check your connection and try again." } } };

export const ServerError: Story = { args: { state: { status: "error", message: "Something went wrong on our side. Please try again." } } };

export const BadRequest: Story = { args: { state: { status: "error", message: "Choose a country: NG, GH." } } };

// Result card variants, one per kind of entry.

const card = (h: Hit) => ({ render: () => <div style={{ maxWidth: 720 }}><ResultCard hit={h} /></div> });

export const CardActive: Story = card(hit);
export const CardLongName: Story = card({ ...hit, name: "Paracetamol, Caffeine and Phenylephrine Hydrochloride Film-Coated Tablets for Adults and Children over Twelve Years" });
export const CardMissingCompany: Story = card({ ...hit, applicant: null });
export const CardExpired: Story = card({ ...hit, status: "expired", expiresOn: "2025-03-01" });
export const CardWithdrawn: Story = card({ ...hit, status: "withdrawn" });
export const CardStatusUnknown: Story = card({ ...hit, status: "unknown" });
export const CardFewDetails: Story = card({ ...hit, synonym: null, ingredients: null, form: null, strength: null, applicant: null, approvedOn: null, expiresOn: null, fetchedAt: null, matchedOn: undefined, status: "unknown" });
