import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PricingTable } from "./PricingTable.tsx";

const plans = [
  { id: "free", name: "Free", priceMinor: 0, currency: "NGN", perMinute: 60, perMonth: 1_000 },
  { id: "pro", name: "Pro", priceMinor: 500_000, currency: "NGN", perMinute: 600, perMonth: 100_000 },
];

const meta = { title: "Billing/PricingTable", component: PricingTable, args: { plans, currency: "USD", anonymousPerMinute: 20 } } satisfies Meta<typeof PricingTable>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Usd: Story = {};
export const Ngn: Story = { args: { currency: "NGN" } };
export const Ghs: Story = { args: { currency: "GHS" } };
export const UsdPriceSet: Story = { args: { plans: [plans[0]!, { ...plans[1]!, priceMinor: 1_900, currency: "USD" }] } };
