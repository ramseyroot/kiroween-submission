import type { Preview } from "@storybook/nextjs-vite";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow/700.css";
import "@fontsource/barlow-condensed/700.css";
import "../src/shared/ui/theme.css";

// The same fonts and tokens as the app (src/app/layout.tsx), so a story looks like the page.
const preview: Preview = {
  parameters: { nextjs: { appDirectory: true }, layout: "padded" },
};
export default preview;
