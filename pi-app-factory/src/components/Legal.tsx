import Link from "next/link";

export type Section = { h: string; p: (string | string[])[] };

/** Trang pháp lý song ngữ: tiếng Việt trước, English bên dưới. */
export default function Legal({ title, titleEn, updated, vi, en }: { title: string; titleEn: string; updated: string; vi: Section[]; en: Section[] }) {
  const render = (s: Section[]) =>
    s.map((sec) => (
      <section key={sec.h} className="space-y-2">
        <h3 className="font-semibold text-violet-950">{sec.h}</h3>
        {sec.p.map((x, i) =>
          Array.isArray(x) ? (
            <ul key={i} className="list-disc space-y-1 pl-5">
              {x.map((li) => (
                <li key={li}>{li}</li>
              ))}
            </ul>
          ) : (
            <p key={i}>{x}</p>
          ),
        )}
      </section>
    ));
  return (
    <article className="card mx-auto max-w-3xl space-y-6 text-sm leading-relaxed text-violet-950/85">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-violet-950">{title}</h1>
        <p className="text-violet-900/60">
          {titleEn} · Cập nhật / Last updated: {updated}
        </p>
        <p>
          <a href="#en" className="text-violet-700 underline">
            English version below
          </a>
        </p>
      </header>
      {render(vi)}
      <hr className="border-violet-100" />
      <h2 id="en" className="text-xl font-bold text-violet-950">
        {titleEn}
      </h2>
      {render(en)}
      <p className="pt-2">
        <Link href="/" className="text-violet-700 underline">
          ← Trang chủ / Home
        </Link>
      </p>
    </article>
  );
}
