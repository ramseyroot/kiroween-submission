import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AccessBadge, KeyBadge, TagBadge } from "./Badge.tsx";

const meta = { title: "shared/Badge", component: TagBadge, args: { tag: "Verified" } } satisfies Meta<typeof TagBadge>;
export default meta;
type Story = StoryObj<typeof meta>;

const row = { display: "flex", flexWrap: "wrap", gap: 8 } as const;

export const Verified: Story = {};
export const Pending: Story = { args: { tag: "Pending" } };
export const NoAccount: Story = { args: { tag: "No account" } };
export const Suspended: Story = { args: { tag: "Suspended" } };

export const KeyStates: Story = {
  render: () => (
    <div style={row}>
      <KeyBadge state="active" />
      <KeyBadge state="expired" />
      <KeyBadge state="revoked" />
    </div>
  ),
};

export const ServiceAccess: Story = {
  render: () => (
    <div style={row}>
      {(["Web", "API", "Free", "Free tier", "Sign in", "Paid plans", "Coming soon"] as const).map((a) => (
        <AccessBadge key={a} access={a} />
      ))}
    </div>
  ),
};
