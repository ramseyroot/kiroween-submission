import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button, ButtonLink } from "./Button.tsx";

const meta = { title: "shared/Button", component: Button, args: { children: "Next page →" } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Main: Story = { args: { variant: "main", children: "Find carriers" } };
export const Second: Story = {};
export const Quiet: Story = { args: { variant: "quiet", children: "Rotate" } };
export const Danger: Story = { args: { variant: "danger", children: "Revoke" } };
export const NotAvailable: Story = { args: { variant: "dashed", children: "You are on this plan" } };
export const Busy: Story = { args: { variant: "main", children: "Saving...", disabled: true } };
export const AsLink: Story = { render: () => <ButtonLink href="/keys" variant="main">Get a free key</ButtonLink> };
