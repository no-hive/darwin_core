import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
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
  light: {
    "--mantine-color-body": "#f4f6ef",
    "--mantine-color-text": "#173b2a",
    "--mantine-color-dimmed": "#4f6756",
    "--mantine-color-anchor": "#2d6b40",
    "--mantine-color-bright": "#173b2a",
    "--mantine-color-border": "#9bb4a0",
    "--mantine-color-default": "#ffffff",
    "--mantine-color-default-hover": "#e2ece0",
    "--mantine-color-default-color": "#173b2a",
    "--mantine-color-default-border": "#9bb4a0",
    "--mantine-color-placeholder": "#596f5e",
  },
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
  const [scheme, setScheme] = useState<"dark" | "light">("dark");
  useEffect(() => {
    try { if (localStorage.getItem("dwc-app-theme") === "light") setScheme("light"); } catch {}
  }, []);
  useEffect(() => {
    document.body.dataset.appTheme = scheme;
    try { localStorage.setItem("dwc-app-theme", scheme); } catch {}
  }, [scheme]);
  useEffect(() => {
    const options = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-theme-choice]"));
    for (const option of options) option.setAttribute("aria-pressed", String(option.dataset.themeChoice === scheme));
    const handleChoice = (event: Event) => {
      const value = (event.currentTarget as HTMLButtonElement).dataset.themeChoice;
      if (value === "dark" || value === "light") setScheme(value);
      const menu = document.querySelector(".theme-dropdown");
      menu?.classList.remove("is-open");
      menu?.querySelector("button")?.setAttribute("aria-expanded", "false");
    };
    options.forEach(option => option.addEventListener("click", handleChoice));
    return () => options.forEach(option => option.removeEventListener("click", handleChoice));
  }, [scheme]);
  return (
    <MantineProvider
      theme={theme}
      forceColorScheme={scheme}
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
