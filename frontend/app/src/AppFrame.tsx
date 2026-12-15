import type { MouseEvent, ReactNode } from "react";
import { MantineProvider, createTheme } from "@mantine/core";
import { SuccessFeedback } from "./SuccessFeedback";
import type { Locale } from "./types";

const theme = createTheme({
  fontFamily: "Albert Sans, system-ui, sans-serif",
  headings: {
    fontFamily: "Albert Sans, system-ui, sans-serif",
    fontWeight: "600",
  },
  primaryColor: "forest",
  primaryShade: 6,
  autoContrast: true,
  luminanceThreshold: 0.3,
  black: "#0d2613",
  white: "#e8eedb",
  colors: {
    forest: [
      "#f4f8df",
      "#e7f0c8",
      "#d9e8ad",
      "#c9dd8d",
      "#b8d36e",
      "#a4c45a",
      "#88b151",
      "#5f8b43",
      "#3e6e35",
      "#1c4f28",
    ],
    dark: [
      "#e8eedb",
      "#cbd8bc",
      "#a2b48a",
      "#6f925f",
      "#3f6c41",
      "#22622e",
      "#1c4f28",
      "#14351c",
      "#0d2613",
      "#091c0e",
    ],
  },
  defaultRadius: "xs",
  components: {
    NativeSelect: {
      defaultProps: {
        rightSection: <span aria-hidden="true">⌄</span>,
        rightSectionWidth: 28,
      },
    },
    Select: {
      defaultProps: {
        rightSection: <span aria-hidden="true">⌄</span>,
        rightSectionWidth: 28,
      },
    },
    Button: { defaultProps: { size: "sm" } },
    Modal: {
      defaultProps: {
        zIndex: 400,
        portalProps: { target: "#mantine-portal-root" },
      },
    },
    Menu: { defaultProps: { withinPortal: false } },
  },
});
const paletteVariables = () => ({
  variables: {},
  light: {},
  dark: {
    "--mantine-color-body": "#0d2613",
    "--mantine-color-text": "#e8eedb",
    "--mantine-color-dimmed": "#a2b48a",
    "--mantine-color-anchor": "#c3da75",
    "--mantine-color-bright": "#e8eedb",
    "--mantine-color-border": "#1c4f28",
    "--mantine-color-default": "#14351c",
    "--mantine-color-default-hover": "#22622e",
    "--mantine-color-default-color": "#e8eedb",
    "--mantine-color-default-border": "#1c4f28",
    "--mantine-color-placeholder": "#a2b48a",
  },
});

// Keep select markup, automatic field IDs and feedback consistent during hydration.
export function AppFrame({
  locale,
  onClick,
  children,
}: {
  locale: Locale;
  onClick: (event: MouseEvent) => void;
  children: ReactNode;
}) {
  return (
    <MantineProvider
      theme={theme}
      forceColorScheme="dark"
      cssVariablesResolver={paletteVariables}
      cssVariablesSelector=".mantine-app"
      deduplicateCssVariables={false}
      withGlobalClasses={false}
      getRootElement={() =>
        typeof document === "undefined"
          ? undefined
          : document.querySelector<HTMLElement>("[data-app-react]") || undefined
      }
    >
      <div className="mantine-app-content" onClick={onClick}>
        <SuccessFeedback locale={locale} />
        {children}
        <div id="mantine-portal-root" />
      </div>
    </MantineProvider>
  );
}
