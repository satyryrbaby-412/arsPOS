import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import "./styles.css";

// arsPOS is cloud-first. Clean up legacy service workers/caches once per
// deployment version so an old mobile cache cannot keep serving stale JS.
const CACHE_CLEANUP_VERSION = "arsPOS-v0.7.0-final-1";
if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      if (localStorage.getItem("arsPOS_cache_cleanup") !== CACHE_CLEANUP_VERSION) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((registration) => registration.unregister()));
        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((key) => caches.delete(key)));
        }
        localStorage.setItem("arsPOS_cache_cleanup", CACHE_CLEANUP_VERSION);
      }
    } catch (error) {
      console.warn("arsPOS cache cleanup skipped", error);
    }
  });
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:24,background:"#e9eef0",fontFamily:"system-ui,sans-serif"}}>
        <div style={{maxWidth:520,width:"100%",background:"white",border:"1px solid #dce5e8",borderRadius:20,padding:24,boxShadow:"0 15px 50px rgba(40,60,70,.10)"}}>
          <b style={{fontSize:20}}>arsPOS mengalami error</b>
          <p style={{color:"#77848b",lineHeight:1.5}}>Refresh halaman. Jika masih muncul, kirim pesan error di bawah.</p>
          <pre style={{whiteSpace:"pre-wrap",fontSize:12,color:"#9a4b4b",background:"#fff5f5",padding:12,borderRadius:10,overflow:"auto"}}>{String(this.state.error?.message || this.state.error)}</pre>
          <button onClick={() => window.location.reload()} style={{marginTop:10,border:0,borderRadius:12,padding:"12px 16px",fontWeight:800,background:"#55afd1",color:"white"}}>Refresh arsPOS</button>
        </div>
      </div>
    );
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AppErrorBoundary><App /></AppErrorBoundary>
  </React.StrictMode>
);
