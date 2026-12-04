import type { Preview } from "@storybook/nextjs-vite";
import { THEME_CSS } from "../src/shared/ui/theme.ts";

// Every story gets the site's style sheet, so tokens, fonts and dark mode match the real pages.
const preview: Preview = {
  decorators: [
    (Story) => (
      <>
        <style>{THEME_CSS}</style>
        <div style={{ padding: 16 }}>
          <Story />
        </div>
      </>
    ),
  ],
  parameters: { layout: "fullscreen" },
};
export default preview;
