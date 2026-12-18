import React from "react";
import ReactDOM from "react-dom/client";
import Root from "./Root";
import "./index.css";

import { registerSW } from "virtual:pwa-register";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);

const updateSW = registerSW({
  onNeedRefresh() {
    const ok = confirm("有新版本可用，是否立即更新？");
    if (ok) updateSW(true);
  },
  onOfflineReady() {
    console.log("App 已可離線使用");
  },
});
