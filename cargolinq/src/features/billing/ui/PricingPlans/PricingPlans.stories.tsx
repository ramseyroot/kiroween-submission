import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { viewStateOf, toPublicResult } from "../../../../shared/ui/view-state.ts";
import { errResult, okResult } from "../../../../test-utils/fixtures.ts";
import { SEED_PLANS } from "../../domain.ts";
import { PricingPlans, WebsiteFree } from "./PricingPlans.tsx";

const plans = SEED_PLANS.map((p) => ({ ...p, features: [...p.features] }));

const meta = {
  title: "billing/PricingPlans",
  component: PricingPlans,
  args: { offer: viewStateOf(toPublicResult(okResult({ plans })), (v) => v.plans.length === 0) },
} satisfies Meta<typeof PricingPlans>;
export default meta;
type Story = StoryObj<typeof meta>;

// One story per end state of billing.offer.

export const Loading: Story = { args: { offer: { status: "loading" } } };
export const Ready: Story = {};
export const Empty: Story = { args: { offer: viewStateOf(toPublicResult(okResult({ plans: [] })), (v) => v.plans.length === 0) } };
export const InternalError: Story = { args: { offer: viewStateOf(toPublicResult(errResult("network", "internal", { stripId: "strip-91c2" }))) } };
export const WebsiteList: Story = { render: () => <WebsiteFree /> };
