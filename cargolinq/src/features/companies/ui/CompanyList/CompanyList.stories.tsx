import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { errResult, okResult } from "../../../../test-utils/fixtures.ts";
import { viewStateOf } from "../../../../shared/ui/view-state.ts";
import type { CardPage } from "../../domain.ts";
import { CompanyList } from "./CompanyList.tsx";

const page: CardPage = {
  total: 3,
  nextCursor: "3",
  items: [
    { id: "c1", name: "Accra Swift Haulage", city: "Accra", region: "Greater Accra", tag: "Verified", cargoTypes: ["general", "food"], vehicleTypes: ["truck", "van"], details: "known" },
    { id: "c2", name: "Kumasi Tyre Movers", city: "Kumasi", region: "Ashanti", tag: "Verified", cargoTypes: ["tyres"], vehicleTypes: ["truck", "trailer"], details: "known" },
    { id: "c3", name: "Cape Coast Carriers", city: "Cape Coast", region: "Central", tag: "No account", cargoTypes: [], vehicleTypes: [], details: "unknown" },
  ],
};

const meta = {
  title: "companies/CompanyList",
  component: CompanyList,
  args: { page: viewStateOf(okResult(page)), nextHref: "/companies?cursor=3" },
} satisfies Meta<typeof CompanyList>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {};

export const LastPage: Story = { args: { nextHref: undefined } };

export const Loading: Story = { args: { page: { status: "loading" } } };

export const Empty: Story = { args: { page: { status: "empty" } } };

export const UserError: Story = { args: { page: viewStateOf(errResult("validation", "user", { userMessage: "That page link is not valid." })) } };

export const InternalError: Story = { args: { page: viewStateOf(errResult("unexpected", "internal", { stripId: "strip-4d10" })) } };
