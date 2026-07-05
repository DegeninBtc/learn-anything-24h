import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  LibraryBig,
  Plus,
  Sparkles,
} from "lucide-react";
import { api } from "./api.js";
import LibraryView from "./components/LibraryView.jsx";
import LearningSite from "./components/LearningSite.jsx";
import UploadStudio from "./components/UploadStudio.jsx";

function routeFromHash() {
  const hash = window.location.hash.replace(/^#\/?/, "");
  if (hash.startsWith("material/")) {
    return { page: "material", id: decodeURIComponent(hash.slice(9)) };
  }
  return { page: hash === "library" ? "library" : "studio" };
}

export default function App() {
  const [route, setRoute] = useState(routeFromHash);
  const [health, setHealth] = useState(null);
  const [library, setLibrary] = useState([]);
  const [material, setMaterial] = useState(null);
  const [loadingMaterial, setLoadingMaterial] = useState(false);
  const [globalError, setGlobalError] = useState("");

  const refreshLibrary = useCallback(async () => {
    try {
      setLibrary(await api.library());
    } catch (error) {
      setGlobalError(error.message);
    }
  }, []);

  useEffect(() => {
    const handleHash = () => setRoute(routeFromHash());
    window.addEventListener("hashchange", handleHash);
    Promise.all([api.health(), api.library()])
      .then(([healthResult, libraryResult]) => {
        setHealth(healthResult);
        setLibrary(libraryResult);
      })
      .catch((error) => setGlobalError(error.message));
    return () => window.removeEventListener("hashchange", handleHash);
  }, []);

  useEffect(() => {
    if (route.page !== "material" || !route.id) {
      setMaterial(null);
      return;
    }
    setLoadingMaterial(true);
    api
      .material(route.id)
      .then(setMaterial)
      .catch((error) => setGlobalError(error.message))
      .finally(() => setLoadingMaterial(false));
  }, [route]);

  const navigate = (target) => {
    window.location.hash = target === "studio" ? "#/" : `#/${target}`;
  };

  const handleGenerated = (result) => {
    setMaterial(result);
    refreshLibrary();
    navigate(`material/${encodeURIComponent(result.id)}`);
  };

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand-button" onClick={() => navigate("studio")}>
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
          </span>
          <span>
            <strong>折页</strong>
            <small>Material Learning Studio</small>
          </span>
        </button>

        <nav className="topnav" aria-label="主导航">
          <button
            className={route.page === "studio" ? "active" : ""}
            onClick={() => navigate("studio")}
          >
            <Plus size={17} />
            新建
          </button>
          <button
            className={route.page === "library" ? "active" : ""}
            onClick={() => navigate("library")}
          >
            <LibraryBig size={17} />
            书库
            {library.length > 0 && <span className="count">{library.length}</span>}
          </button>
        </nav>

        <div className={`engine-status ${health?.ai?.configured ? "online" : ""}`}>
          <Sparkles size={15} />
          {health?.ai?.configured ? health.ai.model : "离线引擎"}
        </div>
      </header>

      {globalError && (
        <div className="global-error" role="alert">
          <span>{globalError}</span>
          <button onClick={() => setGlobalError("")}>关闭</button>
        </div>
      )}

      <main>
        {route.page === "studio" && (
          <UploadStudio
            health={health}
            recent={library.slice(0, 3)}
            onGenerated={handleGenerated}
            onOpen={(id) => navigate(`material/${encodeURIComponent(id)}`)}
            onLibrary={() => navigate("library")}
          />
        )}
        {route.page === "library" && (
          <LibraryView
            items={library}
            onOpen={(id) => navigate(`material/${encodeURIComponent(id)}`)}
            onNew={() => navigate("studio")}
            onDeleted={refreshLibrary}
          />
        )}
        {route.page === "material" && loadingMaterial && (
          <div className="loading-page">
            <BookOpen size={34} />
            正在打开学习网页……
          </div>
        )}
        {route.page === "material" && !loadingMaterial && material && (
          <LearningSite
            data={material}
            onBack={() => navigate("library")}
          />
        )}
        {route.page === "material" && !loadingMaterial && !material && (
          <div className="empty-page">
            <h1>这份材料没有找到</h1>
            <button className="button primary" onClick={() => navigate("library")}>
              <ArrowLeft size={17} />
              返回书库
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

