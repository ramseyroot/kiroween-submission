import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { errResult, okResult } from "../../../../test-utils/fixtures.ts";
import { viewStateOf } from "../../../../shared/ui/view-state.ts";
import { EMPTY_VALUES } from "../../own.ts";
import type { OwnView } from "../../own.ts";
import { CompanyForm } from "../CompanyForm/CompanyForm.tsx";
import { OwnCompany, SignInPrompt } from "./OwnCompany.tsx";

const noop = () => {};

const stored: OwnView = {
  exists: true,
  editable: true,
  tag: "Pending",
  values: {
    name: "Kumasi Haulage",
    phones: "0244000001",
    email: "",
    address: "",
    city: "Kumasi",
    region: "Ashanti",
    vehicles: [{ type: "truck", capacityKg: "8000", volumeM3: "", refrigerated: false }],
    services: [{ cargoTypes: ["tyres"], regions: ["Ashanti"], priceRule: "GHS 5 per km" }],
  },
};

const formFor = (view: OwnView) => <CompanyForm values={view.values} action={noop} />;

const meta = {
  title: "companies/OwnCompany",
  parameters: { layout: "padded" },
  component: OwnCompany,
  args: { view: viewStateOf(okResult(stored)), form: formFor(stored) },
} satisfies Meta<typeof OwnCompany>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Pending: Story = {};

export const Verified: Story = {
  args: { view: viewStateOf(okResult({ ...stored, tag: "Verified" })) },
};

/** No company yet: no tag, and a blank form. */
export const NoCompanyYet: Story = {
  args: {
    view: viewStateOf(okResult<OwnView>({ exists: false, editable: true, tag: null, values: EMPTY_VALUES })),
    form: <CompanyForm values={EMPTY_VALUES} action={noop} />,
  },
};

/** A suspended company, or one not on the platform: a note, and no form. The page shows the tag beside the title. */
export const CannotBeChanged: Story = {
  args: { view: viewStateOf(okResult({ ...stored, editable: false, tag: "Suspended" })), form: null },
};

export const Loading: Story = { args: { view: { status: "loading" }, form: null } };

export const InternalError: Story = { args: { view: viewStateOf(errResult("unexpected", "internal", { stripId: "strip-4d10" })), form: null } };

export const Empty: Story = { args: { view: { status: "empty" }, form: null } };

export const UserError: Story = {
  args: { view: viewStateOf(errResult("validation", "user", { userMessage: "Please sign in to edit your company." })), form: null },
};

/** A visitor: no strip runs, the page shows this box instead. */
export const Visitor: Story = { render: () => <SignInPrompt /> };
