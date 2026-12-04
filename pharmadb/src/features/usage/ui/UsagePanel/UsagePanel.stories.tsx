import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { errResult, okResult } from "../../../../test-utils/fixtures.ts";
import { viewStateOf } from "../../../../shared/ui/view-state.ts";
import { monthOptions } from "../usage-view.ts";
import { UsagePanel } from "./UsagePanel.tsx";

const now = new Date("2026-12-04T09:00:00.000Z");

const meta = {
  title: "Usage/UsagePanel",
  component: UsagePanel,
  args: {
    month: "2026-12",
    months: monthOptions(now),
    perMonth: 1000,
    current: true,
    usage: viewStateOf(
      okResult({
        month: "2026-12",
        total: 141,
        byEndpoint: [
          { endpoint: "products.lookup", ok: 120, clientError: 6, serverError: 0, total: 126 },
          { endpoint: "me.get", ok: 14, clientError: 1, serverError: 0, total: 15 },
        ],
      }),
    ),
  },
} satisfies Meta<typeof UsagePanel>;
export default meta;
type Story = StoryObj<typeof meta>;

// One story per end state of usage.monthOf, plus the limit cases.

export const Loading: Story = { args: { usage: { status: "loading" } } };

export const WithUsage: Story = {};

export const NearTheLimit: Story = {
  args: {
    perMonth: 100000,
    usage: viewStateOf(
      okResult({
        month: "2026-12",
        total: 96210,
        byEndpoint: [
          { endpoint: "products.lookup", ok: 90112, clientError: 3204, serverError: 12, total: 93328 },
          { endpoint: "products.search", ok: 2790, clientError: 88, serverError: 4, total: 2882 },
        ],
      }),
    ),
  },
};

export const PastMonth: Story = {
  args: {
    month: "2026-10",
    current: false,
    usage: viewStateOf(okResult({ month: "2026-10", total: 1000, byEndpoint: [{ endpoint: "products.lookup", ok: 980, clientError: 20, serverError: 0, total: 1000 }] })),
  },
};

export const NoLimit: Story = { args: { perMonth: null } };

export const NoRequestsYet: Story = { args: { usage: { status: "empty" } } };

export const BadMonth: Story = {
  args: { month: "2026-13", current: false, usage: viewStateOf(errResult("validation", "user", { userMessage: "Choose a month like 2026-12." })) },
};

export const NotSignedIn: Story = {
  args: { signedIn: false, usage: viewStateOf(errResult("unauthorized", "user", { userMessage: "You need to sign in, or send a valid API key." })) },
};

export const InternalError: Story = { args: { usage: viewStateOf(errResult("unexpected", "internal", { stripId: "strip-2f4e" })) } };
