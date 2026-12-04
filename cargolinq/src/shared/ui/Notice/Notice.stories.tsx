import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Notice } from "./Notice.tsx";

const meta = { title: "shared/Notice", component: Notice, args: { children: "The AI chose these filters. Change them below and search again." } } satisfies Meta<typeof Notice>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {};
export const Success: Story = { args: { tone: "success", children: "Your company is saved." } };
export const Warning: Story = { args: { tone: "warn", children: "Daily AI limit reached" } };
export const Off: Story = { args: { tone: "off", children: "AI is off, use the filters" } };
export const SignInPrompt: Story = {
  args: {
    tone: "plain",
    children: (
      <>
        <a href="/login">Sign in</a> to describe your cargo in your own words. You can still use the filters below.
      </>
    ),
  },
};
