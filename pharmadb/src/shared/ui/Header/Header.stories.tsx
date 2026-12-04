import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Header } from "./Header.tsx";

const meta = {
  title: "Shared/Header",
  component: Header,
  args: { signedIn: false, path: "/" },
  decorators: [(Story) => <div style={{ margin: -16, minHeight: 380 }}><Story /></div>],
} satisfies Meta<typeof Header>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Guest: Story = {};

export const GuestOnCheck: Story = { args: { path: "/check" } };

export const SignedIn: Story = { args: { signedIn: true, path: "/keys" } };

/** On a phone the links fold into the menu; this story opens it. On desktop the menu button is hidden. */
export const PhoneMenuOpen: Story = { args: { path: "/pricing", menuOpen: true } };

export const SignedInPhoneMenuOpen: Story = { args: { signedIn: true, path: "/usage", menuOpen: true } };
