"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

interface SkillRow {
  id: string;
  name: string;
  version: string;
  type: string;
  author: string;
  license: string;
  priceCreditsPerUse: number;
  description: string;
  requires: string[];
  fitsKeywords: string[];
  guideKeys: string[];
}

const TYPE_LABEL: Record<string, string> = {
  "app-type": "Loại app",
  feature: "Tính năng",
  content: "Nội dung",
  process: "Quy trình",
  quality: "Chất lượng",
  domain: "Lĩnh vực",
};

export default function SkillsPage() {
  const [skills, setSkills] = useState<SkillRow[]>([]);
  useEffect(() => {
    api<{ skills: SkillRow[] }>("/api/skills").then((r) => setSkills(r.skills));
  }, []);
  const groups = Object.keys(TYPE_LABEL).filter((t) => skills.some((s) => s.type === t));
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">🧩 Skill Registry</h1>
        <p className="text-sm text-violet-900/60">
          Skill là gói tri thức tái sử dụng (skill.json + prompt.md + guides.json trong thư mục <code>skills/</code>). Thêm thư mục mới để mở rộng nhà máy —
          mọi app sau đó đều dùng được.
        </p>
      </div>
      {groups.map((g) => (
        <section key={g}>
          <h2 className="mb-2 font-semibold">{TYPE_LABEL[g]}</h2>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {skills
              .filter((s) => s.type === g)
              .map((s) => (
                <div key={s.id} className="card space-y-1 text-sm">
                  <div className="flex items-center justify-between">
                    <b>{s.name}</b>
                    <span className="rounded bg-violet-100 px-1.5 text-xs">v{s.version}</span>
                  </div>
                  <code className="text-xs text-violet-900/50">{s.id}</code>
                  <p className="text-violet-900/70">{s.description}</p>
                  {!!s.requires.length && <p className="text-xs">Cần: {s.requires.join(", ")}</p>}
                  {!!s.guideKeys.length && <p className="text-xs">Guide Card: {s.guideKeys.join(", ")}</p>}
                  <p className="text-xs text-violet-900/50">
                    {s.author} · {s.priceCreditsPerUse ? `${s.priceCreditsPerUse} credit/lần` : "Miễn phí"}
                  </p>
                </div>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
