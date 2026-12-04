import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Footer } from "./Footer.tsx";

const meta = {
  title: "Shared/Footer",
  component: Footer,
  decorators: [(Story) => <div style={{ margin: -16 }}><Story /></div>],
} satisfies Meta<typeof Footer>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
