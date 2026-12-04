import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { DOC_SECTIONS } from "../docs-view.ts";
import { DocsPage } from "./DocsPage.tsx";

const meta = {
  title: "Site/DocsPage",
  component: DocsPage,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof DocsPage>;
export default meta;
type Story = StoryObj<typeof meta>;

// The page is static: the full docs, and one short section to show the layout without scrolling.

export const Full: Story = {};

export const OneSection: Story = { args: { sections: DOC_SECTIONS.filter((s) => s.id === "errors") } };
