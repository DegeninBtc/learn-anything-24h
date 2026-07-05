import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import {
  App as AntApp,
  Badge,
  Button,
  ConfigProvider,
  Drawer,
  Grid,
  Layout,
  Menu,
  Result,
  Space,
  Spin,
  Typography,
  theme,
} from "antd";
import {
  AimOutlined,
  BookOutlined,
  BulbOutlined,
  CheckCircleOutlined,
  FileDoneOutlined,
  FireOutlined,
  FormOutlined,
  MenuOutlined,
  MessageOutlined,
  NodeIndexOutlined,
  ReadOutlined,
  SearchOutlined,
  ToolOutlined,
} from "@ant-design/icons";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { learningMeta } from "./learningMeta.js";
import { useLearningStore } from "./lib/learningStore.js";

const DashboardPage = lazy(() => import("./pages/DashboardPage.jsx"));
const ModulePage = lazy(() => import("./pages/ModulePage.jsx"));
const QuizPage = lazy(() => import("./pages/QuizPage.jsx"));
const SearchPage = lazy(() => import("./pages/SearchPage.jsx"));
const JourneyPage = lazy(() => import("./pages/JourneyPage.jsx"));
const PracticePage = lazy(() => import("./pages/PracticePage.jsx"));
const FlashcardsPage = lazy(() => import("./pages/FlashcardsPage.jsx"));
const MasteryPage = lazy(() => import("./pages/MasteryPage.jsx"));
const OutputPage = lazy(() => import("./pages/OutputPage.jsx"));
const ConceptMapPage = lazy(() => import("./pages/ConceptMapPage.jsx"));

const { Header, Sider, Content } = Layout;
const { Title, Text } = Typography;

function Brand() {
  return (
    <div className="brand">
      <div className="brand-logo" aria-hidden="true">
        <i className="brand-bow" />
        <i className="brand-arrow" />
      </div>
      <div>
        <Title level={3}>{learningMeta.topic}</Title>
        <Text type="secondary">二十四小时修习场</Text>
      </div>
    </div>
  );
}

function Navigation({ selectedKey, onNavigate }) {
  const items = [
    {
      type: "group",
      label: "今日与旅程",
      children: [
        { key: "/dashboard", icon: <AimOutlined />, label: "今日学习" },
        { key: "/journey", icon: <NodeIndexOutlined />, label: "24 小时旅程" },
        { key: "/concepts", icon: <BulbOutlined />, label: "概念图谱" },
        { key: "/practice", icon: <ToolOutlined />, label: "刻意练习" },
      ],
    },
    {
      type: "group",
      label: "复习与产出",
      children: [
        { key: "/flashcards", icon: <ReadOutlined />, label: "闪卡复习" },
        { key: "/quiz", icon: <CheckCircleOutlined />, label: "测验与复习" },
        { key: "/mastery", icon: <FireOutlined />, label: "掌握度考试" },
        { key: "/output", icon: <FileDoneOutlined />, label: "成果工作台" },
      ],
    },
    {
      type: "group",
      label: "资料与导师",
      children: [
        { key: "/search", icon: <SearchOutlined />, label: "全局搜索" },
        { key: "/module/module-02", icon: <BookOutlined />, label: "资料与出处" },
        { key: "/module/module-09", icon: <MessageOutlined />, label: "导师对话" },
        { key: "/module/module-07", icon: <FormOutlined />, label: "提示词库" },
      ],
    },
  ];

  return <Menu mode="inline" selectedKeys={[selectedKey]} items={items} onClick={({ key }) => onNavigate(key)} />;
}

function pageTitle(pathname) {
  const productTitles = {
    "/dashboard": "今日学习",
    "/journey": "24 小时旅程",
    "/concepts": "概念图谱",
    "/practice": "刻意练习",
    "/flashcards": "闪卡复习",
    "/quiz": "测验与复习",
    "/mastery": "掌握度考试",
    "/output": "成果工作台",
    "/search": "全局搜索",
  };
  if (productTitles[pathname]) return productTitles[pathname];
  if (pathname.startsWith("/module/")) {
    const id = pathname.split("/").filter(Boolean).at(-1);
    return learningMeta.modules.find((module) => module.id === id)?.title || "学习模块";
  }
  return `${learningMeta.topic} 24 小时学习系统`;
}

function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const screens = Grid.useBreakpoint();
  const isDesktop = Boolean(screens.lg);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const hydrate = useLearningStore((state) => state.hydrate);
  const hydrated = useLearningStore((state) => state.hydrated);
  const selectedKey = useMemo(() => {
    if (location.pathname.startsWith("/module/")) return location.pathname;
    if (["/dashboard", "/journey", "/concepts", "/practice", "/flashcards", "/quiz", "/mastery", "/output", "/search"].includes(location.pathname)) return location.pathname;
    return "/dashboard";
  }, [location.pathname]);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    document.title = `${pageTitle(location.pathname)} · ${learningMeta.topic}`;
  }, [location.pathname]);

  const handleNavigate = (path) => {
    navigate(path);
    setDrawerOpen(false);
  };

  const navigation = (
    <>
      <Brand />
      <Navigation selectedKey={selectedKey} onNavigate={handleNavigate} />
    </>
  );

  return (
    <Layout className={`app-shell ${learningMeta.theme.className}`}>
      <a className="skip-link" href="#main-content">跳到主要内容</a>
      {isDesktop ? (
        <Sider width={292} className="app-sider" theme="light">
          {navigation}
        </Sider>
      ) : (
        <Drawer
          title={learningMeta.topic}
          placement="left"
          size={304}
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          className="mobile-drawer"
        >
          {navigation}
        </Drawer>
      )}
      <Layout className="content-layout">
        <Header className="app-header">
          <Space align="start" size={14}>
            {!isDesktop && (
              <Button
                aria-label="打开学习导航"
                icon={<MenuOutlined />}
                onClick={() => setDrawerOpen(true)}
                size="large"
              />
            )}
            <div className="header-copy">
              <Text type="secondary">弓道 · 禅 · 练习之学</Text>
              <Title level={2}>{pageTitle(location.pathname)}</Title>
            </div>
          </Space>
          <Badge status={hydrated ? "success" : "processing"} text={hydrated ? "学习记录已就绪" : "正在读取学习记录"} />
        </Header>
        <Content id="main-content" className="app-content" tabIndex={-1}>
          <Suspense fallback={<div className="page-loading"><Spin size="large" description="正在加载学习内容" /></div>}>
            <Outlet />
          </Suspense>
        </Content>
      </Layout>
    </Layout>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/journey" element={<JourneyPage />} />
        <Route path="/concepts" element={<ConceptMapPage />} />
        <Route path="/practice" element={<PracticePage />} />
        <Route path="/flashcards" element={<FlashcardsPage />} />
        <Route path="/mastery" element={<MasteryPage />} />
        <Route path="/output" element={<OutputPage />} />
        <Route path="/module/:moduleId" element={<ModulePage />} />
        <Route path="/quiz" element={<QuizPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="*" element={<Result status="404" title="页面不存在" extra={<Button href="/dashboard">返回学习总览</Button>} />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <ConfigProvider
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: "#9f3f2b",
          colorInfo: "#25475f",
          colorSuccess: "#426653",
          colorWarning: "#b47b35",
          colorText: "#24221d",
          colorBgBase: "#f4f0e8",
          borderRadius: 10,
          fontFamily: '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
        },
      }}
    >
      <AntApp>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  );
}
