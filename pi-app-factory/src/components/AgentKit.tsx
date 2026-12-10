"use client";
import { useState } from "react";

const MCP_URL = "https://developers.minepi.com/mcp";

/** Bộ lệnh dùng Pi MCP (Developer Web Console) với AI agent: đăng ký app & cấu hình URL thay vì bấm tay. */
export default function AgentKit({ appName, tagline, network, appUrl }: { appName: string; tagline: string; network: "testnet" | "mainnet"; appUrl: string }) {
  const [copied, setCopied] = useState("");
  const config = JSON.stringify({ mcpServers: { "pi-developers": { url: MCP_URL } } }, null, 2);
  const prompt = `Use the Pi Developers MCP server to register and configure my Pi app. Do NOT change any app code — the app is already built and hosted by Pi App Factory, which already integrates the Pi SDK (authentication + U2A payments with server-side approve/complete).

App details:
- Name: ${appName}
- Short description: ${tagline}
- Network: ${network === "testnet" ? "Staging / Pi Testnet" : "Production / Pi Mainnet"} (this choice is permanent — confirm with me before creating)
- App URL: ${appUrl}
- Domain verification: the app already serves /validation-key.txt at the root of the App URL. After creating the app, show me the validation key so I can paste it into Pi App Factory, then verify the URL.

Steps:
1. Create the app with the details above (ask me to approve any action that needs my authorization).
2. Set the App URL to ${appUrl}.
3. Give me the validation key; wait until I confirm I pasted it into Pi App Factory; then run URL verification.
4. Tell me where to create/copy the API key in the Developer Web Console (I will paste it into Pi App Factory myself — never print secrets in chat logs).
5. Summarize what was configured and what I still need to do (e.g., wallet setup, listing application).`;

  const copy = (k: string, t: string) => {
    navigator.clipboard.writeText(t);
    setCopied(k);
    setTimeout(() => setCopied(""), 1500);
  };

  return (
    <details className="rounded-xl border border-violet-200 p-3 text-sm">
      <summary className="cursor-pointer font-semibold text-violet-800">🤖 Đăng ký bằng AI agent (Pi MCP) — tuỳ chọn</summary>
      <div className="mt-3 space-y-3">
        <p className="text-violet-900/70">
          Pi có máy chủ MCP cho AI agent (Claude Code, Cursor, Claude…). Agent tạo app, đặt URL và xác minh thay bạn; bạn chỉ cần đăng nhập Pi (quét QR) và bấm duyệt khi được hỏi.
        </p>
        <ol className="list-decimal space-y-1 pl-5 text-violet-900/80">
          <li>
            Đăng nhập <a className="text-violet-700 underline" href="https://developers.minepi.com/agents" target="_blank" rel="noreferrer">developers.minepi.com/agents</a> bằng Pi.
          </li>
          <li>Thêm máy chủ MCP vào agent (Cursor: <code>.cursor/mcp.json</code>; Claude: thêm «custom connector» với URL bên dưới).</li>
          <li>Dán lệnh mẫu cho agent, làm theo, rồi dán validation key + API key vào ô của bước này.</li>
        </ol>
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <b className="text-xs">Cấu hình MCP</b>
            <button className="text-xs text-violet-700 underline" onClick={() => copy("cfg", config)}>{copied === "cfg" ? "Đã chép ✓" : "Chép"}</button>
          </div>
          <pre className="overflow-x-auto rounded-lg bg-violet-950 p-2 text-xs text-violet-50">{config}</pre>
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <b className="text-xs">Lệnh mẫu cho agent (tiếng Anh)</b>
            <button className="text-xs text-violet-700 underline" onClick={() => copy("prompt", prompt)}>{copied === "prompt" ? "Đã chép ✓" : "Chép"}</button>
          </div>
          <pre className="max-h-56 overflow-auto whitespace-pre-wrap rounded-lg bg-violet-50 p-2 text-xs">{prompt}</pre>
        </div>
        <p className="text-xs text-violet-900/50">Không dán API key hay passphrase vào khung chat của agent. API key chỉ dán vào ô bảo mật của Pi App Factory.</p>
      </div>
    </details>
  );
}
