import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QuickCheck } from "./QuickCheck.tsx";

const meta = { title: "Site/QuickCheck", component: QuickCheck, decorators: [(Story) => <div style={{ maxWidth: 480 }}><Story /></div>] } satisfies Meta<typeof QuickCheck>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
