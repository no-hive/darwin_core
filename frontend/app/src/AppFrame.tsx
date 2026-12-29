import { useEffect, type MouseEvent, type ReactNode } from "react";
import { MantineProvider, createTheme } from "@mantine/core";
import { SuccessFeedback } from "./SuccessFeedback";
import type { Locale } from "./types";

const theme = createTheme({
  fontFamily: "Work Sans, system-ui, sans-serif",
  headings: {
    fontFamily: "Work Sans, system-ui, sans-serif",
    fontWeight: "600",
  },
  primaryColor: "forest",
  primaryShade: 6,
  autoContrast: true,
  luminanceThreshold: 0.3,
  black: "#151a17",
  white: "#edf0ea",
  colors: {
    forest: [
      "#f2fbe8", "#e3f7ce", "#d1f2ae", "#bfed90", "#b4eb7e",
      "#aeea74", "#a8e86a", "#87c451", "#679b3b", "#477028",
    ],
    dark: [
      "#edf0ea", "#cdd5cd", "#aeb9ad", "#89968b", "#647368",
      "#46544a", "#314438", "#202722", "#151a17", "#0b0e0c",
    ],
  },
  defaultRadius: 0,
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
    "--mantine-color-body": "#151a17",
    "--mantine-color-text": "#edf0ea",
    "--mantine-color-dimmed": "#aeb9ad",
    "--mantine-color-anchor": "#b7dca7",
    "--mantine-color-bright": "#edf0ea",
    "--mantine-color-border": "#46544a",
    "--mantine-color-default": "#202722",
    "--mantine-color-default-hover": "#2b382e",
    "--mantine-color-default-color": "#edf0ea",
    "--mantine-color-default-border": "#46544a",
    "--mantine-color-placeholder": "#a0ada0",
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
  useEffect(() => {
    document.body.dataset.appTheme = "dark";
  }, []);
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
