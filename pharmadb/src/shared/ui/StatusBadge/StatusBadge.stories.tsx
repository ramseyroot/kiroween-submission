import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { StatusBadge, Tag } from "./StatusBadge.tsx";

const meta = { title: "Shared/StatusBadge", component: StatusBadge, args: { shape: "solid", children: "Active" } } satisfies Meta<typeof StatusBadge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Active: Story = {};
export const Expired: Story = { args: { shape: "outline", children: "Expired" } };
export const Withdrawn: Story = { args: { shape: "struck", children: "Withdrawn" } };
export const StatusUnknown: Story = { args: { shape: "dashed", children: "Status unknown" } };

/** All four with the category tag beside them, as on a result card. */
export const AllWithCategory: Story = {
  render: () => (
    <div className="stack-sm">
      {(
        [
          ["solid", "Active", "Drug"],
          ["outline", "Expired", "Food"],
          ["struck", "Withdrawn", "Cosmetic"],
          ["dashed", "Status unknown", "Device"],
        ] as const
      ).map(([shape, label, cat]) => (
        <div key={label} className="row" style={{ gap: 12 }}>
          <Tag>{cat}</Tag>
          <StatusBadge shape={shape}>{label}</StatusBadge>
        </div>
      ))}
    </div>
  ),
};
