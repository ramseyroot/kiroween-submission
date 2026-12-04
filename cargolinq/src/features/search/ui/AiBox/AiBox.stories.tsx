import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { errResult } from "../../../../test-utils/fixtures.ts";
import { AiBox } from "./AiBox.tsx";

const noop = () => {};

const meta = {
  title: "search/AiBox",
  component: AiBox,
  args: { signedIn: true, action: noop },
} satisfies Meta<typeof AiBox>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};

export const Working: Story = { args: { pending: true } };

export const Visitor: Story = { args: { signedIn: false } };

export const TextNotValid: Story = { args: { last: errResult("validation", "user", { userMessage: "Please type between 1 and 300 characters." }) } };

export const NotSignedIn: Story = { args: { last: errResult("unauthorized", "user", { userMessage: "Please sign in to use the AI search." }) } };

export const InternalError: Story = { args: { last: errResult("unexpected", "internal", { stripId: "strip-4d10" }) } };
