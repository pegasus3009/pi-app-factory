import { handle } from "@/lib/session";
import { loadSkills } from "@/lib/skills";

export const GET = handle(async () => {
  const reg = await loadSkills();
  return { skills: [...reg.values()].map(({ prompt, guides, ...m }) => ({ ...m, guideKeys: Object.keys(guides), promptChars: prompt.length })) };
});
