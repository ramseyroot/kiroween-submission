import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ButtonLink } from "../../../../shared/ui/Button/Button.tsx";
import { SEED_PLANS } from "../../domain.ts";
import { OnThisPlan, PlanCard } from "./PlanCard.tsx";

const [free, pro] = SEED_PLANS.map((p) => ({ ...p, features: [...p.features] }));

const meta = {
  title: "billing/PlanCard",
  component: PlanCard,
  args: { plan: free!, action: <ButtonLink href="/keys" variant="main" wide>Get a free key</ButtonLink> },
  decorators: [(S) => <div style={{ maxWidth: 320 }}><S /></div>],
} satisfies Meta<typeof PlanCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Free: Story = {};
export const Pro: Story = { args: { plan: pro!, action: <ButtonLink href="/billing" wide>Choose Pro</ButtonLink> } };
export const Current: Story = { args: { plan: pro!, current: true, action: <OnThisPlan /> } };
