import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AccountMenu } from "./AccountMenu.tsx";

const meta = {
  title: "Shared/AccountMenu",
  component: AccountMenu,
  args: { active: "/keys", plan: { name: "Free", perMinute: 60, perMonth: 1000 } },
  decorators: [(Story) => <div style={{ maxWidth: 260 }}><Story /></div>],
} satisfies Meta<typeof AccountMenu>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Keys: Story = {};
export const UsageOnPro: Story = { args: { active: "/usage", plan: { name: "Pro", perMinute: 600, perMonth: 100000 } } };
export const BillingWithoutPlan: Story = { args: { active: "/billing", plan: null } };
