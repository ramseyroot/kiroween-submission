import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PageTitle } from "./PageTitle.tsx";

const meta = { title: "shared/PageTitle", component: PageTitle, args: { title: "Find carriers" } } satisfies Meta<typeof PageTitle>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {};
export const WithCount: Story = {
  args: {
    aside: (
      <>
        <strong>23 companies</strong> match · Verified first, then by name
      </>
    ),
  },
};
export const WithLead: Story = { args: { title: "API keys", lead: "Send a key with each request to the CargoLinQ API. Keep keys secret." } };
