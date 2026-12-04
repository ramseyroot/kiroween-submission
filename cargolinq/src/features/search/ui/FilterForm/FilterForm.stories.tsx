import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { FilterForm } from "./FilterForm.tsx";

const meta = {
  title: "search/FilterForm",
  component: FilterForm,
  args: { values: { name: null, cargo: null, vehicle: null, minKg: null, region: null } },
  decorators: [(S) => <div style={{ maxWidth: 360 }}><S /></div>],
} satisfies Meta<typeof FilterForm>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const ChosenByAi: Story = { args: { values: { name: null, cargo: "tyres", vehicle: null, minKg: null, region: "Ashanti" } } };

export const AllFilters: Story = { args: { values: { name: null, cargo: "food", vehicle: "truck", minKg: "2000", region: "Ashanti" } } };

export const NameOnly: Story = { args: { values: { name: "Tyre Movers", cargo: null, vehicle: null, minKg: null, region: null } } };

export const NameAndFilters: Story = { args: { values: { name: "Carriers", cargo: "food", vehicle: "truck", minKg: "2000", region: "Ashanti" } } };

export const Home: Story = { args: { variant: "home" }, decorators: [(S) => <div style={{ maxWidth: 560 }}><S /></div>] };
