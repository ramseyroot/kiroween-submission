import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CheckGuide } from "./CheckGuide.tsx";

const meta = {
  title: "Products/CheckGuide",
  component: CheckGuide,
  decorators: [(Story) => <div className="wrap"><Story /></div>],
} satisfies Meta<typeof CheckGuide>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
