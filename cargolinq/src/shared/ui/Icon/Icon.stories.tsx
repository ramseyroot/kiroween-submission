import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ICON_NAMES, Icon } from "./Icon.tsx";

const meta = { title: "shared/Icon", component: Icon, args: { name: "truck" } } satisfies Meta<typeof Icon>;
export default meta;
type Story = StoryObj<typeof meta>;

export const One: Story = {};

export const All: Story = {
  render: () => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
      {ICON_NAMES.map((n) => (
        <span key={n} style={{ display: "inline-flex", alignItems: "center", gap: 6, minWidth: 120 }}>
          <Icon name={n} size={24} />
          {n}
        </span>
      ))}
    </div>
  ),
};
