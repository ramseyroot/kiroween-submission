import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Landing } from "./Landing.tsx";

const meta = { title: "Site/Landing", component: Landing, decorators: [(Story) => <div style={{ margin: -16 }}><Story /></div>] } satisfies Meta<typeof Landing>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
