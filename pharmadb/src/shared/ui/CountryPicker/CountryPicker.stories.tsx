import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import type { CountryCode } from "../../countries.ts";
import { CountryPicker } from "./CountryPicker.tsx";

const meta = { title: "Shared/CountryPicker", component: CountryPicker } satisfies Meta<typeof CountryPicker>;
export default meta;
type Story = StoryObj<typeof meta>;

function Controlled({ variant, start }: { variant: "tiles" | "chips"; start: CountryCode }) {
  const [value, setValue] = useState<CountryCode>(start);
  return <CountryPicker variant={variant} value={value} onChange={setValue} showLegend />;
}

export const TilesNigeria: Story = { render: () => <Controlled variant="tiles" start="NG" /> };
export const TilesGhana: Story = { render: () => <Controlled variant="tiles" start="GH" /> };
export const Chips: Story = { render: () => <Controlled variant="chips" start="GH" /> };

/** No JavaScript needed: the checked radio draws the border. Used by the quick check form. */
export const Uncontrolled: Story = { args: { variant: "chips", defaultValue: "NG" } };
