import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { errResult, okResult } from "../../../../test-utils/fixtures.ts";
import { viewStateOf } from "../../../../shared/ui/view-state.ts";
import type { CompanyView } from "../../domain.ts";
import { CompanyDetail } from "./CompanyDetail.tsx";

const verified: CompanyView = {
  id: "seed-c07",
  name: "Cold Chain Kumasi",
  tag: "Verified",
  phones: ["0322000107"],
  email: "cold@coldchainkumasi.example",
  address: null,
  city: "Kumasi",
  region: "Ashanti",
  vehicles: [{ id: "v1", type: "truck", capacityKg: 9000, volumeM3: 42, refrigerated: true }],
  services: [{ id: "s1", cargoTypes: ["food", "drugs"], regions: ["Ashanti", "Eastern"], priceRule: "GHS 11 per km for refrigerated trucks." }],
  source: null,
};

const notOnPlatform: CompanyView = {
  id: "seed-c09",
  name: "Cape Coast Carriers",
  tag: "No account",
  phones: ["0332000109"],
  email: null,
  address: null,
  city: "Cape Coast",
  region: "Central",
  vehicles: [],
  services: [],
  source: { url: "https://example.org/ghana-directory/cape-coast-carriers", name: "Example Ghana Directory", fetchedAt: "2026-12-01T00:00:00.000Z" },
};

const meta = {
  title: "companies/CompanyDetail",
  component: CompanyDetail,
  args: { company: viewStateOf(okResult(verified)) },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof CompanyDetail>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Verified: Story = {};

const pending: CompanyView = {
  ...verified,
  id: "c2",
  name: "New Haulage Ltd",
  tag: "Pending",
  phones: ["0244000001", "0201187702"],
  address: "Plot 14, Suame Industrial Area",
  vehicles: [
    { id: "v1", type: "truck", capacityKg: 7000, volumeM3: 32, refrigerated: true },
    { id: "v2", type: "pickup", capacityKg: 1000, volumeM3: null, refrigerated: false },
  ],
  services: [
    { id: "s1", cargoTypes: ["general"], regions: ["Ashanti", "Eastern"], priceRule: "" },
  ],
};

export const Pending: Story = { args: { company: viewStateOf(okResult(pending)) } };

export const NotOnPlatform: Story = { args: { company: viewStateOf(okResult(notOnPlatform)) } };

export const Loading: Story = { args: { company: { status: "loading" } } };

export const NotFound: Story = { args: { company: viewStateOf(errResult("not_found", "user", { userMessage: "We could not find that company." })) } };

export const InternalError: Story = { args: { company: viewStateOf(errResult("unexpected", "internal", { stripId: "strip-4d10" })) } };
