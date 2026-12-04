import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ErrorNote, NotFound, RateLimited } from "./ResultsStates.tsx";

const meta = { title: "Products/ResultsStates", component: NotFound, args: { country: "GH", q: "zzzx" } } satisfies Meta<typeof NotFound>;
export default meta;
type Story = StoryObj<typeof meta>;

export const NotFoundGhana: Story = {};
export const NotFoundNigeria: Story = { args: { country: "NG" } };
export const RateLimitedStart: Story = { render: () => <RateLimited seconds={20} elapsed={0} onRetry={() => {}} /> };
export const RateLimitedHalfway: Story = { render: () => <RateLimited seconds={20} elapsed={10} onRetry={() => {}} /> };
export const RateLimitedLive: Story = { render: () => <RateLimited seconds={8} onRetry={() => {}} /> };
export const Error: Story = { render: () => <ErrorNote message="Something went wrong on our side. Please try again." onRetry={() => {}} /> };
