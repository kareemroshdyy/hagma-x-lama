import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import "./styles.css";

import App from "./App";
import { LangProvider } from "./lib/i18n";
import { AppProvider } from "./lib/appmode";

const basename = import.meta.env.BASE_URL.replace(/\/$/, "");

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <LangProvider>
      <AppProvider>
        <BrowserRouter basename={basename}>
          <App />
        </BrowserRouter>
      </AppProvider>
    </LangProvider>
  </React.StrictMode>,
);
