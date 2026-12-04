import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Field, control, tile, tiles } from "./Field.tsx";

const meta = {
  title: "shared/Field",
  component: Field,
  args: { label: "Company name", help: "Up to 80 characters.", children: <input className={control} name="name" defaultValue="Kumasi Cold Freight" /> },
} satisfies Meta<typeof Field>;
export default meta;
type Story = StoryObj<typeof meta>;

export const WithHelp: Story = {};

export const WithError: Story = {
  args: {
    label: "Phone numbers",
    help: undefined,
    error: "Please check the phone numbers.",
    children: <input className={control} name="phones" defaultValue="0201187" aria-invalid="true" />,
  },
};

export const FilterLabel: Story = {
  args: {
    label: "Vehicle",
    look: "caps",
    help: undefined,
    children: (
      <select className={control} name="vehicle" defaultValue="truck">
        <option value="">Any vehicle</option>
        <option value="truck">Truck</option>
      </select>
    ),
  },
};

export const Tiles: Story = {
  render: () => (
    <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
      <legend>Cargo type</legend>
      <div className={tiles}>
        {["Any", "Drugs", "Food", "Tyres", "General"].map((t, i) => (
          <label key={t} className={tile}>
            <input type="radio" name="cargo" value={t} defaultChecked={i === 2} />
            {t}
          </label>
        ))}
      </div>
    </fieldset>
  ),
};
