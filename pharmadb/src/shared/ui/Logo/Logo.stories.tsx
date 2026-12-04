import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AppIcon, Logo, LogoMark } from "./Logo.tsx";

const meta = { title: "Shared/Logo", component: Logo } satisfies Meta<typeof Logo>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Lockup: Story = { args: { size: 28 } };

export const LockupLarge: Story = { args: { size: 56 } };

/** The mark at 64, 32, 24 and 16 px: the stroke thickens and the square grows as it gets smaller. */
export const MarkSizes: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 24, alignItems: "end", color: "var(--ink)" }}>
      {[64, 32, 24, 16].map((s) => (
        <div key={s} style={{ display: "grid", gap: 6, justifyItems: "center" }}>
          <LogoMark size={s} />
          <span className="label">{s}px</span>
        </div>
      ))}
    </div>
  ),
};

export const Icons: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 24, alignItems: "end" }}>
      {[180, 64, 32].map((s) => (
        <AppIcon key={s} size={s} />
      ))}
    </div>
  ),
};
