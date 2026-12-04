import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ButtonLink } from "../Button/Button.tsx";
import { EmptyState } from "./EmptyState.tsx";

const meta = { title: "shared/EmptyState", component: EmptyState, args: { title: "No companies fit these filters. Try fewer filters." } } satisfies Meta<typeof EmptyState>;
export default meta;
type Story = StoryObj<typeof meta>;

export const WithAction: Story = { args: { action: <ButtonLink href="/search" variant="quiet">Clear all filters</ButtonLink> } };
export const WithText: Story = {
  args: { title: "You have no API keys yet.", icon: "key", children: "Create one with the form to start calling the API. The free plan needs no payment." },
};
