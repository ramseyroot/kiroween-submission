import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Logo } from "./Logo.tsx";

const meta = { title: "shared/Logo", component: Logo } satisfies Meta<typeof Logo>;
export default meta;
type Story = StoryObj<typeof meta>;

const dark = (Story: () => React.JSX.Element) => (
  <div style={{ background: "#0B5D3B", color: "#fff", padding: 16 }}>
    <Story />
  </div>
);

export const OnGreen: Story = { decorators: [dark] };
export const Mono: Story = { args: { variant: "mono" }, decorators: [(S) => <div style={{ background: "#111511", color: "#fff", padding: 16 }}><S /></div>] };
export const MarkOnly: Story = { args: { wordmark: false, size: 40 } };
