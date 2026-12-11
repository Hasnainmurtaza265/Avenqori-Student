import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import App from "./App";
import { validatePortalSession } from "./services/portalAuth";
import "./index.css";

function PortalGate() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    validatePortalSession("student").finally(() => {
      if (alive && localStorage.getItem("avenqori_token")) setReady(true);
    });
    return () => { alive = false; };
  }, []);
  if (!ready) return <div style={{minHeight:"100vh",display:"grid",placeItems:"center",fontFamily:"sans-serif",color:"#6b5ce7"}}>Verifying Student account…</div>;
  return <AppProvider><App /></AppProvider>;
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode><BrowserRouter><PortalGate /></BrowserRouter></React.StrictMode>
);
