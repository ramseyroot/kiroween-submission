import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { toPublicResult, viewStateOf } from "../../../../shared/ui/view-state.ts";
import { errResult, okResult } from "../../../../test-utils/fixtures.ts";
import { NO_FILTERS } from "../../domain.ts";
import type { SearchResult } from "../../domain.ts";
import { AiBox } from "../AiBox/AiBox.tsx";
import { Home } from "./Home.tsx";

const examples: SearchResult = {
  total: 12,
  nextCursor: "3",
  notice: null,
  filters: NO_FILTERS,
  items: [
    { id: "c1", name: "Kumasi Tyre Movers", city: "Kumasi", region: "Ashanti", tag: "Verified", cargoTypes: ["tyres", "general"], vehicleTypes: ["truck", "trailer"], details: "known" },
    { id: "c2", name: "New Haulage Ltd", city: "Tema", region: "Greater Accra", tag: "Pending", cargoTypes: ["general"], vehicleTypes: ["truck"], details: "known" },
    { id: "c3", name: "Cape Coast Carriers", city: "Cape Coast", region: "Central", tag: "No account", cargoTypes: [], vehicleTypes: [], details: "unknown" },
  ],
};
const ready = viewStateOf(toPublicResult(okResult(examples)), (v) => v.total === 0);
const noop = () => {};

const meta = {
  title: "search/Home",
  component: Home,
  args: { examples: ready, aiBox: <AiBox signedIn={false} action={noop} /> },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Home>;
export default meta;
type Story = StoryObj<typeof meta>;

// One story per end state of the search.run call that fills "Example results". Only "ready" shows the section.

export const Visitor: Story = {};
export const SignedIn: Story = { args: { aiBox: <AiBox signedIn action={noop} /> } };
export const ExamplesLoading: Story = { args: { examples: { status: "loading" } } };
export const NoCompaniesYet: Story = { args: { examples: { status: "empty" } } };
export const ExamplesInternalError: Story = { args: { examples: viewStateOf(toPublicResult(errResult("unexpected", "internal", { stripId: "strip-77aa" }))) } };
