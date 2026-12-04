import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CompanyCard } from "./CompanyCard.tsx";

const meta = {
  title: "shared/CompanyCard",
  component: CompanyCard,
  args: {
    card: { id: "seed-c01", name: "Accra Swift Haulage", city: "Accra", region: "Greater Accra", tag: "Verified", cargoTypes: ["general", "food"], vehicleTypes: ["truck", "van"], details: "known" },
  },
  decorators: [(S) => <div style={{ maxWidth: 360 }}><S /></div>],
} satisfies Meta<typeof CompanyCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Verified: Story = {};

export const Pending: Story = {
  args: { card: { id: "c2", name: "New Haulage Ltd", city: "Kumasi", region: "Ashanti", tag: "Pending", cargoTypes: ["tyres"], vehicleTypes: ["truck"], details: "known" } },
};

export const NoAccount: Story = {
  args: { card: { id: "seed-c09", name: "Cape Coast Carriers", city: "Cape Coast", region: "Central", tag: "No account", cargoTypes: [], vehicleTypes: [], details: "unknown" } },
};

export const LongName: Story = {
  args: {
    card: { id: "c3", name: "Northern Region Agricultural Produce and Grain Haulers Cooperative", city: "Tamale", region: "Northern", tag: "Verified", cargoTypes: ["food", "general", "drugs", "tyres"], vehicleTypes: ["trailer", "truck", "pickup", "van", "motorbike"], details: "known" },
  },
};
