import {
  BookOpen,
  CalendarClock,
  Compass,
  GraduationCap,
  Sparkles,
  Wallet,
} from "lucide-react";

/**
 * Decorative dashboard hero art. Counts are real values passed from the
 * database-backed dashboard, never placeholder figures.
 */
export function DashboardHeroArt({
  universityCount,
  scholarshipCount,
  applicationCount,
  deadlineCount,
}: {
  universityCount: number;
  scholarshipCount: number;
  applicationCount: number;
  deadlineCount: number;
}) {
  return (
    <div
      role="img"
      aria-label="Visual summary of catalog universities, scholarships, applications, and upcoming deadlines"
      className="relative mx-auto w-full max-w-[25rem] lg:max-w-[27rem]"
    >
      <div
        aria-hidden="true"
        className="border-primary/12 absolute inset-6 rounded-full border border-dashed"
      />
      <div
        aria-hidden="true"
        className="bg-primary/12 absolute top-3 right-10 size-28 rounded-full blur-3xl"
      />
      <div
        aria-hidden="true"
        className="bg-sky-400/12 absolute bottom-8 left-2 size-24 rounded-full blur-3xl"
      />

      <div className="glass-panel relative overflow-hidden rounded-[1.8rem] p-4 sm:p-5">
        <div
          aria-hidden="true"
          className="dot-field pointer-events-none absolute inset-0 opacity-55"
        />
        <div className="relative flex items-center justify-between gap-3">
          <span className="border-primary/15 bg-card/75 text-primary inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9px] font-semibold tracking-[0.14em] uppercase backdrop-blur">
            <Compass aria-hidden="true" className="size-3" />
            Global catalog
          </span>
          <span className="border-success/20 bg-success/10 text-success inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9px] font-semibold tracking-[0.12em] uppercase">
            <span className="bg-success size-1.5 rounded-full" />
            Live data
          </span>
        </div>

        <div className="relative mt-5 flex items-center justify-center py-3">
          <span
            aria-hidden="true"
            className="border-primary/15 absolute size-40 rounded-full border"
          />
          <span
            aria-hidden="true"
            className="border-primary/10 absolute size-56 rounded-full border border-dashed"
          />
          <span
            aria-hidden="true"
            className="bg-primary/10 absolute size-28 rounded-full"
          />
          <span className="from-primary relative grid size-[4.5rem] place-items-center rounded-[1.4rem] bg-gradient-to-br to-indigo-500 text-white shadow-[0_22px_45px_-22px_rgb(86_54_245/0.9)]">
            <GraduationCap aria-hidden="true" className="size-9" />
          </span>
          <span className="border-border bg-card absolute top-0 left-3 grid size-9 place-items-center rounded-xl border shadow-sm">
            <BookOpen aria-hidden="true" className="text-primary size-4" />
          </span>
          <span className="border-border bg-card absolute right-1 bottom-1 grid size-9 place-items-center rounded-xl border shadow-sm">
            <Sparkles aria-hidden="true" className="text-success size-4" />
          </span>
        </div>

        <div className="relative mt-4 grid grid-cols-2 gap-2">
          <div className="border-border/80 bg-card/80 rounded-xl border px-3 py-2.5 backdrop-blur-sm">
            <p className="text-muted-foreground flex items-center gap-1 text-[9.5px] font-medium tracking-wide uppercase">
              <Compass aria-hidden="true" className="size-3" />
              Universities
            </p>
            <p className="mt-1 text-lg leading-none font-semibold tracking-[-0.03em] tabular-nums">
              {universityCount.toLocaleString("en")}
            </p>
          </div>
          <div className="border-border/80 bg-card/80 rounded-xl border px-3 py-2.5 backdrop-blur-sm">
            <p className="text-muted-foreground flex items-center gap-1 text-[9.5px] font-medium tracking-wide uppercase">
              <Wallet aria-hidden="true" className="size-3" />
              Scholarships
            </p>
            <p className="mt-1 text-lg leading-none font-semibold tracking-[-0.03em] tabular-nums">
              {scholarshipCount.toLocaleString("en")}
            </p>
          </div>
        </div>
      </div>

      <div className="border-border bg-card absolute -top-4 -left-2 rounded-xl border px-3 py-2 shadow-[0_18px_40px_-28px_rgb(23_22_56/0.45)] sm:-left-5">
        <p className="text-muted-foreground flex items-center gap-1 text-[9px] font-medium tracking-wide uppercase">
          <GraduationCap aria-hidden="true" className="size-3" />
          Applications
        </p>
        <p className="mt-0.5 text-sm font-semibold tabular-nums">
          {applicationCount.toLocaleString("en")}
        </p>
      </div>

      <div className="border-border bg-card absolute -right-1 -bottom-4 rounded-xl border px-3 py-2 shadow-[0_18px_40px_-28px_rgb(23_22_56/0.45)] sm:-right-4">
        <p className="text-muted-foreground flex items-center gap-1 text-[9px] font-medium tracking-wide uppercase">
          <CalendarClock aria-hidden="true" className="size-3" />
          Deadlines · 30d
        </p>
        <p className="mt-0.5 text-sm font-semibold tabular-nums">
          {deadlineCount.toLocaleString("en")}
        </p>
      </div>
    </div>
  );
}
