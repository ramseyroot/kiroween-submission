import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AccountTabs } from "./AccountTabs.tsx";

const meta = { title: "shared/AccountTabs", component: AccountTabs, args: { current: "keys" }, parameters: { layout: "fullscreen" } } satisfies Meta<typeof AccountTabs>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Keys: Story = {};
export const Usage: Story = { args: { current: "usage" } };
export const Billing: Story = { args: { current: "billing" } };
export const Company: Story = { args: { current: "company" } };
