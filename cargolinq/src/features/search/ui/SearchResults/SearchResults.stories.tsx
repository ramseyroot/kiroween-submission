import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { errResult, okResult } from "../../../../test-utils/fixtures.ts";
import { viewStateOf } from "../../../../shared/ui/view-state.ts";
import { NO_FILTERS } from "../../domain.ts";
import type { SearchResult } from "../../domain.ts";
import { SearchResults } from "./SearchResults.tsx";

const result: SearchResult = {
  total: 3,
  nextCursor: "3",
  notice: null,
  filters: { ...NO_FILTERS, cargo: "tyres", region: "Ashanti" },
  items: [
    { id: "c1", name: "Kumasi Tyre Movers", city: "Kumasi", region: "Ashanti", tag: "Verified", cargoTypes: ["tyres", "general"], vehicleTypes: ["truck", "trailer"], details: "known" },
    { id: "c2", name: "New Haulage Ltd", city: "Kumasi", region: "Ashanti", tag: "Pending", cargoTypes: ["tyres"], vehicleTypes: ["truck"], details: "known" },
    { id: "c3", name: "Cape Coast Carriers", city: "Cape Coast", region: "Central", tag: "No account", cargoTypes: [], vehicleTypes: [], details: "unknown" },
  ],
};

const meta = {
  title: "search/SearchResults",
  component: SearchResults,
  args: { result: viewStateOf(okResult(result)), nextHref: "/search?cargo=tyres&region=Ashanti&cursor=3" },
} satisfies Meta<typeof SearchResults>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {};

export const LastPage: Story = { args: { nextHref: undefined } };

export const Loading: Story = { args: { result: { status: "loading" } } };

export const NothingFits: Story = { args: { result: { status: "empty" } } };

export const FilterNotValid: Story = { args: { result: viewStateOf(errResult("validation", "user", { userMessage: "Please check the cargo type filter." })) } };

export const OnePage: Story = { args: { nextHref: undefined, result: viewStateOf(okResult({ ...result, nextCursor: null })) } };

export const InternalError: Story = { args: { result: viewStateOf(errResult("unexpected", "internal", { stripId: "strip-4d10" })) } };
