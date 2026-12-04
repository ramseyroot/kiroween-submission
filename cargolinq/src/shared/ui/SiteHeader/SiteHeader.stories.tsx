import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SiteHeader } from "./SiteHeader.tsx";

const meta = {
  title: "shared/SiteHeader",
  component: SiteHeader,
  args: { signedIn: false, logout: () => {}, pathname: "/search" },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof SiteHeader>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Visitor: Story = {};
export const SignedIn: Story = { args: { signedIn: true, pathname: "/company" } };
export const Phone: Story = { args: { signedIn: true }, globals: { viewport: { value: "mobile1" } } };
