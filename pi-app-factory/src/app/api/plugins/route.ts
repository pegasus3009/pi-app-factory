import { handle, HttpError, requireAdmin } from "@/lib/session";
import { AI_STAGES, PLUGINS, pluginStatus, setAIRoutes, testPlugin, type PluginId } from "@/lib/plugins";
import type { AIRoute } from "@/lib/types";

// Trạng thái plugin (không bao giờ trả về giá trị bí mật — chỉ cho biết biến đã đặt hay chưa)
export const GET = handle(async () => {
  await requireAdmin();
  return { ...(await pluginStatus()), stages: AI_STAGES };
});

export const POST = handle(async (req: Request) => {
  await requireAdmin();
  const b = (await req.json().catch(() => ({}))) as { action?: string; id?: string; routes?: Record<string, AIRoute | null> };
  if (b.action === "test") {
    if (!PLUGINS.some((p) => p.id === b.id)) throw new HttpError(400, "Plugin không tồn tại");
    return { message: await testPlugin(b.id as PluginId) };
  }
  if (b.action === "routes" && b.routes) {
    await setAIRoutes(b.routes);
    return { ...(await pluginStatus()), stages: AI_STAGES };
  }
  throw new HttpError(400, "Hành động không hợp lệ");
});
