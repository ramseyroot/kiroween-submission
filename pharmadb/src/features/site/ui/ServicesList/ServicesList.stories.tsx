import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ServicesGrid, ServicesList } from "./ServicesList.tsx";

const meta = { title: "Site/ServicesList", component: ServicesList } satisfies Meta<typeof ServicesList>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Rows: Story = {};
export const LandingGrid: Story = { render: () => <ServicesGrid /> };
