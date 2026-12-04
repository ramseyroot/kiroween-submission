import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { errResult, okResult } from "../../../../test-utils/fixtures.ts";
import type { RawProfile } from "../../domain.ts";
import { CompanyForm } from "./CompanyForm.tsx";

const noop = () => {};

const filled: RawProfile = {
  name: "Kumasi Haulage",
  phones: "0244000001\n0244000002",
  email: "info@example.com",
  address: "Adum",
  city: "Kumasi",
  region: "Ashanti",
  vehicles: [
    { type: "truck", capacityKg: "8000", volumeM3: "40", refrigerated: false },
    { type: "van", capacityKg: "900", volumeM3: "", refrigerated: true },
  ],
  services: [{ cargoTypes: ["tyres", "food"], regions: ["Ashanti", "Volta"], priceRule: "GHS 5 per km" }, { cargoTypes: ["drugs"], regions: ["Ashanti", "Bono", "Northern", "Volta"], priceRule: "" }],
};

const meta = {
  title: "companies/CompanyForm",
  component: CompanyForm,
  args: { action: noop },
} satisfies Meta<typeof CompanyForm>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

/** The stored profile is in the form, with one empty row more than the company has. */
export const Filled: Story = { args: { values: filled } };

/** A company with many vehicles gets a row for each, and one more. */
export const ManyRows: Story = {
  args: { values: { ...filled, vehicles: Array.from({ length: 6 }, (_, i) => ({ type: "truck", capacityKg: String(1000 * (i + 1)), volumeM3: "", refrigerated: false })) } },
};

export const Saving: Story = { args: { values: filled, pending: true } };

export const Created: Story = { args: { saved: okResult({ companyId: "strip-1", created: true }) } };

export const Updated: Story = { args: { values: filled, saved: okResult({ companyId: "strip-1", created: false }) } };

export const UserError: Story = { args: { values: filled, saved: errResult("validation", "user", { userMessage: "Please check the phone numbers." }) } };

export const NameTaken: Story = {
  args: { saved: errResult("conflict", "user", { userMessage: "A company with that name is already listed. Please choose another name." }) },
};

export const InternalError: Story = { args: { values: filled, saved: errResult("unexpected", "internal", { stripId: "strip-4d10" }) } };
