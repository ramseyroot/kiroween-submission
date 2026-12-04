import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SERVICES, ServiceCards } from "./ServiceCards.tsx";

const meta = { title: "shared/ServiceCards", component: ServiceCards } satisfies Meta<typeof ServiceCards>;
export default meta;
type Story = StoryObj<typeof meta>;

export const All: Story = {};
export const OnlyAvailable: Story = { args: { services: SERVICES.filter((s) => s.href !== null) } };
