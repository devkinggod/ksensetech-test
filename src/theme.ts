import { createSystem, defaultConfig } from "@chakra-ui/react";

export const system = createSystem(defaultConfig, {
  theme: {
    tokens: {
      fonts: {
        heading: { value: "ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif" },
        body: { value: "ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif" },
        mono: { value: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" },
      },
    },
  },
});

