import { promises as fs } from "fs";
import path from "path";

export interface SkillManifest {
  id: string;
  name: string;
  version: string;
  type: "app-type" | "feature" | "content" | "process" | "quality" | "domain";
  author: string;
  license: string;
  priceCreditsPerUse: number;
  description: string;
  requires: string[];
  optional: string[];
  fitsKeywords: string[];
  extends?: string;
}

export interface Skill extends SkillManifest {
  prompt: string;
  guides: Record<string, GuideCard>;
}

export interface GuideCard {
  title: string;
  estimatedTime?: string;
  steps: string[];
  copy?: Record<string, string>;
  inputs: { name: string; label: string; secret?: boolean; required?: boolean }[];
  warning?: string;
  confirm: string;
}

const SKILLS_DIR = path.join(process.cwd(), "skills");
let registry: Map<string, Skill> | null = null;

/** Nạp Skill Registry từ thư mục skills/ (mỗi Skill: skill.json + prompt.md + guides.json tùy chọn). */
export async function loadSkills(): Promise<Map<string, Skill>> {
  if (registry && process.env.NODE_ENV === "production") return registry;
  const map = new Map<string, Skill>();
  const dirs = await fs.readdir(SKILLS_DIR, { withFileTypes: true });
  for (const d of dirs) {
    if (!d.isDirectory()) continue;
    const base = path.join(SKILLS_DIR, d.name);
    try {
      const manifest = JSON.parse(await fs.readFile(path.join(base, "skill.json"), "utf8")) as SkillManifest;
      const prompt = await fs.readFile(path.join(base, "prompt.md"), "utf8").catch(() => "");
      const guides = JSON.parse(await fs.readFile(path.join(base, "guides.json"), "utf8").catch(() => "{}"));
      map.set(manifest.id, { ...manifest, prompt, guides });
    } catch (e) {
      console.warn(`Bỏ qua skill ${d.name}:`, e);
    }
  }
  // Kế thừa: skill con nhận prompt của skill cha
  for (const s of map.values()) {
    if (s.extends && map.has(s.extends)) s.prompt = map.get(s.extends)!.prompt + "\n\n" + s.prompt;
  }
  registry = map;
  return map;
}

const bareId = (ref: string) => ref.split("@")[0];

/** Giải phụ thuộc: trả về danh sách skill (đã gồm requires) theo thứ tự ổn định. */
export async function resolveSkills(ids: string[]): Promise<Skill[]> {
  const reg = await loadSkills();
  const out: Skill[] = [];
  const seen = new Set<string>();
  const visit = (ref: string) => {
    const sid = bareId(ref);
    if (seen.has(sid)) return;
    const s = reg.get(sid);
    if (!s) return;
    seen.add(sid);
    s.requires.forEach(visit);
    out.push(s);
  };
  ids.forEach(visit);
  return out;
}

/** Gợi ý app-type theo từ khóa của domain/ý tưởng (dùng khi AI không chọn được). */
export async function suggestAppType(text: string): Promise<string> {
  const reg = await loadSkills();
  const norm = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d");
  let best = "landing-portfolio";
  let bestScore = 0;
  for (const s of reg.values()) {
    if (s.type !== "app-type") continue;
    const score = s.fitsKeywords.filter((k) => norm.includes(k)).length;
    if (score > bestScore) {
      best = s.id;
      bestScore = score;
    }
  }
  return best;
}

export async function getGuide(key: string): Promise<GuideCard | null> {
  const reg = await loadSkills();
  for (const s of reg.values()) if (s.guides[key]) return s.guides[key];
  return null;
}

export function fillTemplate(text: string, vars: Record<string, string>) {
  return text.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);
}
