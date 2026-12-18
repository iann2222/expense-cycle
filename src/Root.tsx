import React from "react";
import App from "./App";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { CssBaseline, Snackbar } from "@mui/material";

import { useSettings } from "./state/useSettings";

export default function Root() {
  const { settings, actions, saveError, clearError } = useSettings();

  const theme = React.useMemo(
    () =>
      createTheme({
        palette: {
          mode: settings.themeMode,
        },
        components: {
          MuiDialog: {
            styleOverrides: {
              paper: { boxShadow: "none" },
            },
          },
        },
      }),
    [settings.themeMode]
  );

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App settings={settings} actions={actions} />
      <Snackbar open={!!saveError} message={saveError} onClose={clearError} autoHideDuration={6000} />
    </ThemeProvider>
  );
}
