"use client";
import { useEffect, useRef, useState } from "react";
import { api, apiText } from "@/lib/client";

/** Phần tử người dùng chạm chọn trong khung xem trước. */
interface Picked { tag: string; text: string; path: string }

// Script chèn vào bản xem trước khi bật «Chạm để sửa»: tô viền khi rê/chạm, gửi mô tả phần tử lên trang cha.
const EDIT_SCRIPT = `<script>(function(){var last;
function cls(el){var c=(typeof el.className==='string'?el.className:'').split(/\\s+/).filter(function(x){return x&&x.indexOf('__paf')!==0}).slice(0,2);return c.length?'.'+c.join('.'):''}
function desc(el){var t=el.tagName.toLowerCase();var id=el.id?'#'+el.id:'';var txt=(el.innerText||el.alt||el.placeholder||el.value||'').trim().replace(/\\s+/g,' ').slice(0,80);
var path=[];var e=el;while(e&&e.nodeType===1&&e.tagName!=='BODY'&&path.length<6){var s=e.tagName.toLowerCase();if(e.id){path.unshift(s+'#'+e.id);break}var i=1,p=e;while((p=p.previousElementSibling))if(p.tagName===e.tagName)i++;path.unshift(s+':nth-of-type('+i+')');e=e.parentElement}
return{tag:t+id+cls(el),text:txt,path:path.join(' > ')}}
var st=document.createElement('style');st.textContent='.__paf_h{outline:2px dashed #7c3aed!important;outline-offset:2px;cursor:pointer!important}.__paf_s{outline:3px solid #7c3aed!important;outline-offset:2px;background-color:rgba(124,58,237,.08)!important}';(document.head||document.documentElement).appendChild(st);
document.addEventListener('mouseover',function(e){e.target.classList&&e.target.classList.add('__paf_h')},true);
document.addEventListener('mouseout',function(e){e.target.classList&&e.target.classList.remove('__paf_h')},true);
document.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();if(last)last.classList.remove('__paf_s');last=e.target;last.classList.remove('__paf_h');last.classList.add('__paf_s');parent.postMessage({type:'paf-select',el:desc(e.target)},'*')},true);
document.addEventListener('submit',function(e){e.preventDefault()},true);
})();</script>`;

function withEditScript(html: string) {
  return /<\/body>/i.test(html) ? html.replace(/<\/body>/i, EDIT_SCRIPT + "</body>") : html + EDIT_SCRIPT;
}

/** Bản đang viết dở: bỏ script (chưa hoàn chỉnh) để chỉ hiển thị giao diện. */
function draftForDisplay(html: string) {
  return html.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<script\b[\s\S]*$/i, "");
}

const QUICK = [
  ["✏️ Đổi chữ", "Đổi nội dung chữ thành: "],
  ["🎨 Đổi màu", "Đổi màu phần này sang "],
  ["🔠 To hơn", "Làm phần này to và nổi bật hơn."],
  ["🔡 Nhỏ hơn", "Làm phần này nhỏ gọn hơn."],
  ["➕ Thêm bên dưới", "Thêm ngay bên dưới phần này: "],
  ["🗑️ Xóa", "Xóa phần này."],
] as const;

export default function PreviewPane({
  projectId,
  version,
  hasVersions,
  aiRunning,
  chatBusy,
  onAsk,
}: {
  projectId: string;
  version: number;
  hasVersions: boolean;
  aiRunning: boolean;
  chatBusy: boolean;
  onAsk: (instruction: string) => Promise<void>;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const [editMode, setEditMode] = useState(false);
  const [html, setHtml] = useState<string | null>(null);
  const [loadErr, setLoadErr] = useState("");
  const [draft, setDraft] = useState<{ stage: string; html: string; bytes: number } | null>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [ask, setAsk] = useState("");
  const [sending, setSending] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  // Tải bản hiện tại (kèm token phiên, không phụ thuộc cookie trong Pi Browser)
  useEffect(() => {
    if (!hasVersions) return;
    let stop = false;
    apiText(`/api/projects/${projectId}/preview?v=${version}`)
      .then((h) => !stop && (setHtml(h), setLoadErr("")))
      .catch((e) => !stop && setLoadErr(e instanceof Error ? e.message : String(e)));
    return () => {
      stop = true;
    };
  }, [projectId, version, hasVersions, reloadTick]);

  // Xem trực tiếp khi AI đang viết
  const watching = aiRunning || chatBusy;
  useEffect(() => {
    if (!watching) return;
    let stop = false;
    let lastBytes = 0;
    const tick = () =>
      api<{ draft: { stage: string; html: string; bytes: number } | null }>(`/api/projects/${projectId}/live`)
        .then((r) => {
          if (stop || !r.draft) return;
          if (r.draft.bytes - lastBytes > 1200 || lastBytes === 0) {
            lastBytes = r.draft.bytes;
            setDraft(r.draft);
          }
        })
        .catch(() => undefined);
    tick();
    const t = setInterval(tick, 2500);
    return () => {
      stop = true;
      clearInterval(t);
      setDraft(null);
    };
  }, [watching, projectId]);

  // Nhận phần tử được chọn từ khung xem trước
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const m = e.data as { type?: string; el?: Picked };
      if (m?.type === "paf-select" && m.el) setPicked(m.el);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  const showDraft = watching && draft;
  const doc = showDraft ? draftForDisplay(draft.html) : html ? (editMode ? withEditScript(html) : html) : null;

  const send = async (instruction: string) => {
    if (!instruction.trim()) return;
    setSending(true);
    try {
      const ctx = picked ? `[Phần tử được chọn: <${picked.tag}>${picked.text ? ` "${picked.text}"` : ""} — vị trí: ${picked.path}] ` : "";
      await onAsk(ctx + instruction.trim());
      setAsk("");
      setPicked(null);
    } finally {
      setSending(false);
    }
  };

  if (!hasVersions && !showDraft) {
    return watching ? (
      <p className="animate-pulse text-violet-700">⏳ AI đang chuẩn bị giao diện… bản xem trước sẽ hiện ngay khi AI bắt đầu vẽ. / Preview appears as soon as AI starts drawing.</p>
    ) : (
      <p className="text-violet-900/60">App chưa được sinh.</p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <div className="flex overflow-hidden rounded-lg border border-violet-200">
          <button onClick={() => setDevice("mobile")} className={`px-3 py-1.5 ${device === "mobile" ? "bg-violet-700 text-white" : ""}`}>📱 Điện thoại</button>
          <button onClick={() => setDevice("desktop")} className={`px-3 py-1.5 ${device === "desktop" ? "bg-violet-700 text-white" : ""}`}>💻 Máy tính</button>
        </div>
        <button
          disabled={!!showDraft || !html}
          onClick={() => {
            setEditMode(!editMode);
            setPicked(null);
          }}
          className={`rounded-lg border px-3 py-1.5 disabled:opacity-40 ${editMode ? "border-violet-700 bg-violet-100 font-semibold" : "border-violet-200"}`}
        >
          {editMode ? "✏️ Đang bật: chạm để chọn phần cần sửa" : "✏️ Chạm để sửa"}
        </button>
        <button onClick={() => setReloadTick((x) => x + 1)} className="rounded-lg border border-violet-200 px-3 py-1.5">🔄 Tải lại</button>
      </div>

      {showDraft && (
        <p className="animate-pulse rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-800">
          🎨 {draft.stage === "edit" ? "AI đang sửa" : "AI đang vẽ giao diện"} trực tiếp… {Math.round(draft.bytes / 1024)} KB — nút bấm hoạt động sau khi viết xong. / Live drawing, buttons work when finished.
        </p>
      )}
      {loadErr && !showDraft && <p className="text-sm text-red-600">Không tải được bản xem trước: {loadErr}</p>}

      <div className="flex justify-center">
        {doc !== null && (
          <iframe
            ref={frame}
            title="Xem trước app"
            srcDoc={doc}
            // Mã app chạy trong sandbox (origin "null"): không đọc được phiên đăng nhập của Studio
            sandbox="allow-scripts allow-forms allow-modals allow-popups"
            className={`h-[720px] w-full rounded-2xl border-8 border-violet-950 bg-white ${device === "mobile" ? "max-w-[420px]" : "max-w-none"}`}
          />
        )}
      </div>

      {editMode && !showDraft && (
        <div className="space-y-2 rounded-xl border border-violet-200 bg-violet-50/60 p-3 text-sm">
          {picked ? (
            <p>
              Đã chọn: <code className="rounded bg-white px-1">&lt;{picked.tag}&gt;</code>
              {picked.text && <> «{picked.text}»</>}{" "}
              <button className="text-violet-700 underline" onClick={() => setPicked(null)}>bỏ chọn</button>
            </p>
          ) : (
            <p className="text-violet-900/70">👆 Chạm vào chữ, nút, ảnh hay khối bất kỳ trong khung trên để chọn — hoặc gõ yêu cầu chung cho cả trang. / Tap any element to select it.</p>
          )}
          <div className="flex flex-wrap gap-1">
            {QUICK.map(([label, text]) => (
              <button key={label} disabled={!picked} onClick={() => setAsk(text)} className="rounded-full border border-violet-200 bg-white px-2.5 py-1 text-xs disabled:opacity-40">
                {label}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              send(ask);
            }}
          >
            <input className="input" value={ask} onChange={(e) => setAsk(e.target.value)} placeholder={picked ? "Muốn sửa phần này thế nào?" : "Bạn muốn thay đổi gì trên trang?"} disabled={sending || chatBusy} />
            <button className="btn whitespace-nowrap" disabled={sending || chatBusy || !ask.trim()}>
              {chatBusy || sending ? "AI đang sửa…" : "Gửi AI sửa"}
            </button>
          </form>
          <p className="text-xs text-violet-900/50">Mỗi lần sửa tạo một phiên bản mới (xem tab Phiên bản để quay lại bản cũ).</p>
        </div>
      )}
    </div>
  );
}
