import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SiteFooter } from "./SiteFooter.tsx";

const meta = { title: "shared/SiteFooter", component: SiteFooter, args: { year: 2026 }, parameters: { layout: "fullscreen" } } satisfies Meta<typeof SiteFooter>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
