import { lazy, Suspense } from "react";
import { HashRouter, Navigate, Route, Routes, useParams } from "react-router-dom";
import { App as AntdApp, ConfigProvider, theme } from "antd";
import { useThemeStore } from "@/stores/useThemeStore";
import { AppLayout } from "@/layout/AppLayout";
import { ChatPage } from "@/views/chat";
import { NavConfigPage } from "@/views/nav";
import { ContentPage } from "@/views/content";
import { CreationsPage, CreationsEditPage } from "@/views/creations";
import { TagsPage } from "@/views/tags";
import { ImagesPage, ImageGeneratePage } from "@/views/images";
import { VideosPage, VideoStudioPage } from "@/views/videos";
import { AccountsPage } from "@/views/accounts";
import { ScriptsPage } from "@/views/scripts";
import { SchedulesPage, WorkflowEditorPage } from "@/views/schedules";
import { SkillsPage } from "@/views/skills";
import { AgentsPage } from "@/views/agents";
import { McpPage } from "@/views/mcp";
import { ModelsPage } from "@/views/models";
import { IntentsPage } from "@/views/intents";
import { ChannelsPage } from "@/views/settings/ChannelsPage";
import { KnowledgePage } from "@/views/settings/KnowledgePage";
import {
  PermissionsRedirect,
  SettingsPermissionsPage,
} from "@/views/settings/PermissionsPage";
import { EvalPage } from "@/views/settings/EvalPage";
import { ObservabilityPage } from "@/views/settings/ObservabilityPage";
import { GeneralPage } from "@/views/settings/GeneralPage";

/** 编辑页含 CodeMirror，按需加载，避免拖垮首屏 */
const ScriptsEditPage = lazy(() =>
  import("@/views/scripts/pages/EditPage").then((m) => ({
    default: m.ScriptsEditPage,
  })),
);

/** 旧 /media-platforms/:id/edit → /scripts/:id/edit */
const LegacyScriptEditRedirect = () => {
  const { packageId } = useParams();
  return <Navigate to={`/scripts/${packageId ?? ""}/edit`} replace />;
};

const App = () => {
  const resolved = useThemeStore((s) => s.resolved);
  return (
    <ConfigProvider
      theme={{
        algorithm:
          resolved === "dark" ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorPrimary: resolved === "dark" ? "#ff5c5c" : "#e11d48",
          borderRadius: 6,
        },
      }}
    >
      <AntdApp>
        <HashRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<Navigate to="/chat" replace />} />
              <Route path="chat" element={<ChatPage />} />
              <Route path="nav" element={<NavConfigPage />} />
              <Route path="map" element={<Navigate to="/nav" replace />} />
              <Route path="content" element={<ContentPage />} />
              <Route path="creations" element={<CreationsPage />} />
              <Route path="creations/new" element={<CreationsEditPage />} />
              <Route path="creations/:id/edit" element={<CreationsEditPage />} />
              <Route path="tags" element={<TagsPage />} />
              <Route path="images" element={<ImagesPage />} />
              <Route path="images/generate" element={<ImageGeneratePage />} />
              <Route path="videos" element={<VideosPage />} />
              <Route path="videos/generate" element={<Navigate to="/videos/studio?mode=model" replace />} />
              <Route path="videos/studio" element={<VideoStudioPage />} />
              <Route path="scripts" element={<ScriptsPage />} />
              <Route
                path="scripts/:packageId/edit"
                element={
                  <Suspense fallback={<div className="page page-scroll">加载编辑器…</div>}>
                    <ScriptsEditPage />
                  </Suspense>
                }
              />
              {/* 旧路径兼容 */}
              <Route
                path="media-platforms"
                element={<Navigate to="/scripts" replace />}
              />
              <Route
                path="media-platforms/:packageId/edit"
                element={<LegacyScriptEditRedirect />}
              />
              <Route
                path="media-platforms/new"
                element={<Navigate to="/scripts" replace />}
              />
              <Route
                path="media-platforms/:platformId/script"
                element={<Navigate to="/scripts" replace />}
              />
              <Route
                path="media-platforms/:platformId/collect-script"
                element={<Navigate to="/scripts" replace />}
              />
              <Route path="accounts" element={<AccountsPage />} />
              <Route path="crawler" element={<Navigate to="/accounts" replace />} />
              <Route path="crawler/:taskId" element={<Navigate to="/accounts" replace />} />
              <Route path="schedules" element={<SchedulesPage />} />
              <Route path="schedules/:projectId" element={<WorkflowEditorPage />} />
              <Route path="cron" element={<Navigate to="/schedules" replace />} />
              <Route path="skills" element={<SkillsPage />} />
              <Route path="agents" element={<AgentsPage />} />
              <Route path="mcp" element={<McpPage />} />
              <Route path="models" element={<ModelsPage />} />
              <Route path="intents" element={<IntentsPage />} />
              <Route path="settings/general" element={<GeneralPage />} />
              <Route path="settings/permissions" element={<SettingsPermissionsPage />} />
              <Route path="settings/eval" element={<EvalPage />} />
              <Route path="settings/observability" element={<ObservabilityPage />} />
              <Route path="settings/knowledge" element={<KnowledgePage />} />
              <Route path="settings/channels" element={<ChannelsPage />} />
              <Route path="permissions" element={<PermissionsRedirect />} />
              <Route path="*" element={<Navigate to="/chat" replace />} />
            </Route>
          </Routes>
        </HashRouter>
      </AntdApp>
    </ConfigProvider>
  );
};

export default App;
