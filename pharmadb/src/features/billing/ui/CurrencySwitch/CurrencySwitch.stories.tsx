import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CurrencySwitch } from "./CurrencySwitch.tsx";

const meta = { title: "Billing/CurrencySwitch", component: CurrencySwitch, args: { current: "USD", path: "/pricing" } } satisfies Meta<typeof CurrencySwitch>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Usd: Story = {};
export const Ngn: Story = { args: { current: "NGN" } };
export const Ghs: Story = { args: { current: "GHS" } };
