import type { Metadata } from "next";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Circle,
  Compass,
  FileText,
  Globe2,
  GraduationCap,
  LibraryBig,
  NotebookPen,
  Search,
  Sparkles,
  Wallet,
} from "lucide-react";
import Link from "next/link";

import { CatalogBenchmarkPanel } from "@/components/catalog/catalog-benchmark-panel";
import { FavoriteButton } from "@/components/catalog/favorite-button";
import { DashboardHeroArt } from "@/components/dashboard/dashboard-hero-art";
import { DashboardProfileCard } from "@/components/dashboard/dashboard-profile-card";
import { EducationalBackdrop } from "@/components/dashboard/educational-backdrop";
import { ProfileCompletionRing } from "@/components/dashboard/profile-completion";
import { DashboardScholarships } from "@/components/dashboard/dashboard-scholarships";
import { GateBanner } from "@/components/dashboard/gate-banner";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import {
  StudyCardBackdrop,
  StudyCardHeading,
  StudySectionHeading,
} from "@/components/dashboard/study-decor";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getWorkspaceStatus, requireUser } from "@/lib/auth/dal";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { getCatalogBenchmarks } from "@/lib/catalog/benchmarks";
import {
  dashboardScholarshipSearchHref,
  hasActiveScholarshipFilters,
  parseScholarshipFilters,
} from "@/lib/catalog/filters";
import { parseUniversityDiscoveryFilters } from "@/lib/catalog/discovery-filters";
import { listUniversityDiscovery } from "@/lib/catalog/discovery-queries";
import { formatMoney } from "@/lib/catalog/format";
import { listScholarships } from "@/lib/catalog/queries";
import { countryName, formatLocation } from "@/lib/data/countries";
import { degreeLabel } from "@/lib/data/fields";
import { firstName, formatDate, relativeTime } from "@/lib/format";
import {
  getCalendarApplications,
  getWorkspaceAnalytics,
} from "@/lib/workspace/service";
import { APPLICATION_STATUS_LABELS } from "@/lib/workspace/constants";
import {
  URGENCY_LABELS,
  deadlineDistanceLabel,
  getDeadlineUrgency,
  isClosedStatus,
  type DeadlineUrgency,
} from "@/lib/workspace/application-board";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

const STAGE_COLORS = [
  "bg-primary",
  "bg-sky-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-violet-500",
  "bg-rose-500",
  "bg-teal-500",
  "bg-indigo-400",
  "bg-slate-400",
] as const;

const URGENCY_TONES: Record<
  DeadlineUrgency,
  "warning" | "brand" | "secondary" | "muted"
> = {
  overdue: "warning",
  "due-soon": "warning",
  upcoming: "brand",
  later: "secondary",
  "no-deadline": "muted",
  closed: "muted",
};

function deadlineParts(date: Date) {
  return {
    month: new Intl.DateTimeFormat("en", {
      month: "short",
      timeZone: "UTC",
    })
      .format(date)
      .toUpperCase(),
    day: new Intl.DateTimeFormat("en", {
      day: "2-digit",
      timeZone: "UTC",
    }).format(date),
  };
}

function previewDeadline(label: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(label)) {
    return formatDate(new Date(`${label}T00:00:00Z`));
  }
  return label;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string }>;
}) {
  const session = await requireUser();
  const params = await searchParams;
  const status = await getWorkspaceStatus(session.user);
  const profile = status.profile;
  const profileCompletionPercent = Math.round(
    [
      Boolean(profile?.nationality),
      Boolean(profile?.residenceCountry),
      Boolean(profile?.targetDegree),
      Boolean(profile?.fieldsOfStudy.length),
    ].filter(Boolean).length * 25,
  );

  const scholarshipFilters = parseScholarshipFilters({});
  if (profile?.nationality) {
    scholarshipFilters.nationalities = [profile.nationality];
  }
  if (profile?.targetDegree) {
    scholarshipFilters.degrees = [profile.targetDegree];
  }
  // Scholarship field labels come from each provider, so an exact field filter
  // can hide every lead even when nationality and degree match. The dashboard
  // therefore personalizes by nationality and degree; the Explore page still
  // offers the narrower field filter.

  const universityFilters = parseUniversityDiscoveryFilters({});
  const [benchmarks, universityDiscovery, scholarships, workspaceData] =
    await Promise.all([
      getCatalogBenchmarks(),
      listUniversityDiscovery(universityFilters, session.user.id),
      listScholarships(scholarshipFilters, session.user.id),
      status.canUseWorkspace
        ? Promise.all([
            getWorkspaceAnalytics(session.user.id),
            getCalendarApplications(session.user.id),
          ])
        : Promise.resolve(null),
    ]);

  const [analytics, calendarApplications] = workspaceData ?? [null, []];
  const now = new Date();
  const todayUtc = new Date(now);
  todayUtc.setUTCHours(0, 0, 0, 0);
  const deadlineWindowUtc = new Date(todayUtc.getTime() + 30 * 86400000);
  const upcomingDeadlineCount = calendarApplications.filter(
    (application) =>
      application.deadline &&
      application.deadline >= todayUtc &&
      application.deadline <= deadlineWindowUtc &&
      !["ACCEPTED", "REJECTED"].includes(application.status),
  ).length;

  const steps = [
    {
      label: "Add your study preferences",
      done: status.profileComplete,
      href: "/dashboard/profile",
    },
    ...(status.isMinor
      ? [
          {
            label: "Record guardian consent",
            done: status.guardianConsentGranted,
            href: "/dashboard/guardian-consent",
          },
        ]
      : []),
  ];

  const completed = steps.filter((step) => step.done).length;
  const upcoming = calendarApplications
    .filter(
      (application) => application.deadline && application.deadline >= todayUtc,
    )
    .slice(0, 5);
  const universityPreview = universityDiscovery.items.slice(0, 3);
  const activeApplications = analytics?.activeApplications ?? 0;
  const totalApplications = analytics?.totalApplications ?? 0;

  const quickLinks = [
    {
      href: "/dashboard/universities",
      label: "Discover universities",
      description: "Search verified catalog records",
      kicker: "Research",
      icon: Compass,
      tone: "bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300",
    },
    {
      href: "/dashboard/scholarships",
      label: "Explore scholarships",
      description: "Funding matched to your profile",
      kicker: "Funding",
      icon: Wallet,
      tone: "bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300",
    },
    {
      href: "/dashboard/applications",
      label: "My applications",
      description: "Track stages and deadlines",
      kicker: "Progress",
      icon: GraduationCap,
      tone: "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
    },
    {
      href: "/dashboard/advisor",
      label: "Ask the AI advisor",
      description: "Grounded in your workspace",
      kicker: "Guidance",
      icon: Sparkles,
      tone: "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
    },
  ];

  return (
    <div className="relative isolate space-y-6 lg:space-y-8">
      <EducationalBackdrop />
      {params.registered === "1" ? (
        <Alert variant="success">
          Your account is ready. Add your study preferences to personalize your
          workspace.
        </Alert>
      ) : null}

      <section className="hero-aurora border-primary/15 relative overflow-hidden rounded-[2rem] border p-5 shadow-[0_34px_90px_-58px_rgb(86_54_245/0.6)] sm:p-7 lg:p-9">
        <div
          aria-hidden="true"
          className="mesh-grid pointer-events-none absolute inset-0 opacity-55"
        />
        <div
          aria-hidden="true"
          className="bg-primary/12 pointer-events-none absolute -top-24 -left-16 size-72 rounded-full blur-3xl"
        />
        <div className="relative grid gap-9 xl:grid-cols-[minmax(0,1.16fr)_minmax(19rem,0.84fr)] xl:items-center">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">
                <Sparkles aria-hidden="true" className="size-3" />
                Student workspace · {formatDate(now)}
              </p>
              <Badge
                variant="outline"
                className="bg-card/60 border-primary/15 backdrop-blur-sm"
              >
                {ROLE_LABELS[session.user.role]}
              </Badge>
            </div>
            <h1 className="mt-3 text-3xl leading-[1.08] font-semibold tracking-[-0.045em] text-balance sm:text-4xl lg:text-[2.7rem]">
              Welcome back,{" "}
              <span className="text-gradient">
                {firstName(session.user.name)}
              </span>
            </h1>
            <p className="text-muted-foreground mt-3 max-w-xl text-sm leading-6 sm:text-[15px]">
              Explore universities, find funding, and keep every application
              moving — all from one private workspace.
            </p>

            <form
              action="/dashboard/universities"
              method="get"
              role="search"
              className="mt-6 max-w-xl"
            >
              <label htmlFor="dashboard-university-search" className="sr-only">
                Explore universities
              </label>
              <div className="glass-panel flex items-center gap-1.5 rounded-2xl p-1.5">
                <Search
                  aria-hidden="true"
                  className="text-primary ml-2 size-4 shrink-0"
                />
                <input
                  id="dashboard-university-search"
                  name="q"
                  type="search"
                  placeholder="Explore universities by name…"
                  maxLength={80}
                  className="placeholder:text-muted-foreground/75 min-w-0 flex-1 bg-transparent px-1 py-2.5 text-[13px] outline-none sm:text-sm"
                />
                <Button type="submit" size="sm" className="h-9 shrink-0">
                  Search
                  <ArrowRight aria-hidden="true" />
                </Button>
              </div>
              <div className="text-muted-foreground mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px]">
                <span className="font-medium">Try</span>
                {[
                  { label: "Germany", country: "DE" },
                  { label: "Netherlands", country: "NL" },
                  { label: "United Kingdom", country: "GB" },
                  { label: "Canada", country: "CA" },
                ].map((term) => (
                  <Link
                    key={term.country}
                    href={{
                      pathname: "/dashboard/universities",
                      query: { country: term.country },
                    }}
                    className="text-primary/85 hover:text-primary font-medium underline-offset-2 hover:underline"
                  >
                    {term.label}
                  </Link>
                ))}
              </div>
            </form>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <Button asChild size="sm">
                <Link href="/dashboard/scholarships">
                  Explore scholarships <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/dashboard/profile">
                  <Sparkles aria-hidden="true" />
                  Complete profile
                </Link>
              </Button>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <Badge
                variant="outline"
                className="bg-card/65 border-primary/15 gap-1.5 backdrop-blur-sm"
              >
                <Globe2 aria-hidden="true" />
                {profile?.nationality
                  ? countryName(profile.nationality)
                  : "Add nationality"}
              </Badge>
              <Badge
                variant="outline"
                className="bg-card/65 border-primary/15 gap-1.5 backdrop-blur-sm"
              >
                <GraduationCap aria-hidden="true" />
                {profile?.targetDegree
                  ? degreeLabel(profile.targetDegree)
                  : "Set target degree"}
              </Badge>
              <Badge
                variant="outline"
                className="bg-card/65 border-primary/15 gap-1.5 backdrop-blur-sm"
              >
                <BookOpen aria-hidden="true" />
                {profile?.fieldsOfStudy.length
                  ? `${profile.fieldsOfStudy.length} field${
                      profile.fieldsOfStudy.length === 1 ? "" : "s"
                    } selected`
                  : "Choose study fields"}
              </Badge>
            </div>
          </div>

          <div className="relative pb-5 xl:pb-0">
            <DashboardHeroArt
              universityCount={universityDiscovery.total}
              scholarshipCount={scholarships.total}
              applicationCount={totalApplications}
              deadlineCount={upcomingDeadlineCount}
            />
          </div>
        </div>
      </section>

      <GateBanner status={status} />

      <section aria-label="Your workspace statistics">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Universities in catalog"
            value={universityDiscovery.total.toLocaleString("en")}
            detail="Verified and review-visible records"
            icon={Compass}
            tone="violet"
            href="/dashboard/universities"
          />
          <StatCard
            label="Scholarship matches"
            value={scholarships.total.toLocaleString("en")}
            detail="Based on your study profile"
            icon={Wallet}
            tone="blue"
            href="/dashboard/scholarships"
          />
          <StatCard
            label="Active applications"
            value={activeApplications.toLocaleString("en")}
            detail={`${totalApplications.toLocaleString("en")} tracked in total`}
            icon={GraduationCap}
            tone="emerald"
            progress={
              totalApplications
                ? (activeApplications / totalApplications) * 100
                : 0
            }
            href="/dashboard/applications"
          />
          <StatCard
            label="Deadlines in 30 days"
            value={upcomingDeadlineCount.toLocaleString("en")}
            detail="From dates you saved"
            icon={CalendarClock}
            tone="amber"
            progress={
              totalApplications
                ? (upcomingDeadlineCount / totalApplications) * 100
                : 0
            }
            href="/dashboard/calendar"
          />
        </div>
      </section>

      <section aria-label="Quick actions" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-primary/80 font-mono text-[10px] font-semibold tracking-[0.17em] uppercase">
              Quick actions
            </p>
            <h2 className="mt-1 text-lg font-semibold tracking-[-0.025em]">
              Keep moving forward
            </h2>
          </div>
          <p className="text-muted-foreground hidden text-[12px] sm:block">
            From research to application
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickLinks.map(
            ({ href, label, description, kicker, icon: Icon, tone }) => (
              <Link
                key={href}
                href={href}
                className="surface-card surface-card-hover group relative overflow-hidden p-4"
              >
                <span
                  aria-hidden="true"
                  className="bg-primary/[0.04] group-hover:bg-primary/[0.07] absolute inset-x-0 top-0 h-full transition-colors"
                />
                <div className="relative flex items-start justify-between gap-2">
                  <span
                    className={`grid size-10 place-items-center rounded-xl ${tone}`}
                  >
                    <Icon aria-hidden="true" className="size-[18px]" />
                  </span>
                  <span className="text-muted-foreground/40 font-mono text-[9px] font-semibold tracking-[0.16em] uppercase">
                    {kicker}
                  </span>
                </div>
                <div className="relative mt-3">
                  <p className="text-[13px] font-semibold">{label}</p>
                  <p className="text-muted-foreground mt-0.5 text-[11.5px]">
                    {description}
                  </p>
                </div>
                <div className="relative mt-3 flex items-center gap-2">
                  <span className="border-border/80 flex-1 border-t border-dashed" />
                  <ArrowRight
                    aria-hidden="true"
                    className="text-muted-foreground group-hover:text-primary size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
                  />
                </div>
              </Link>
            ),
          )}
        </div>
      </section>

      <section
        aria-labelledby="discovery-preview-heading"
        className="space-y-4"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-primary/80 font-mono text-[10px] font-semibold tracking-[0.17em] uppercase">
              University discovery
            </p>
            <h2
              id="discovery-preview-heading"
              className="mt-1 text-lg font-semibold tracking-[-0.025em]"
            >
              Explore the global catalog
            </h2>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link href="/dashboard/universities">
              See all universities <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {universityPreview.map((university) => (
            <article
              key={university.id}
              className="surface-card surface-card-hover group relative flex flex-col overflow-hidden p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="border-primary/12 bg-accent text-primary grid size-11 shrink-0 place-items-center rounded-xl border">
                  <GraduationCap aria-hidden="true" className="size-5" />
                </span>
                <FavoriteButton
                  entityType="UNIVERSITY"
                  id={university.id}
                  saved={university.isFavorite}
                  signedIn
                  returnTo="/dashboard"
                  compact
                />
              </div>
              <h3 className="mt-4 line-clamp-2 text-[14px] font-semibold tracking-[-0.02em]">
                <Link
                  href={`/dashboard/universities/${university.slug}`}
                  className="hover:text-primary transition-colors"
                >
                  {university.name}
                </Link>
              </h3>
              <p className="text-muted-foreground mt-1 text-[12px]">
                {formatLocation(university.city, university.countryCode)}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {university.rankingDisplay ? (
                  <Badge variant="outline">
                    Ranking {university.rankingDisplay}
                  </Badge>
                ) : null}
                {university.scholarshipAvailable ? (
                  <Badge variant="brand">Linked scholarship</Badge>
                ) : null}
                {university.continent ? (
                  <Badge variant="muted">{university.continent}</Badge>
                ) : null}
              </div>
              <dl className="border-border/70 text-muted-foreground mt-4 grid gap-1.5 border-t border-dashed pt-3 text-[11.5px]">
                <div className="flex justify-between gap-3">
                  <dt>Tuition per year</dt>
                  <dd className="text-foreground text-right font-medium">
                    {university.tuitionAmountMinor === null
                      ? "Not reported"
                      : formatMoney(
                          university.tuitionAmountMinor,
                          university.tuitionCurrency,
                        )}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>Nearest deadline</dt>
                  <dd className="text-foreground text-right font-medium">
                    {university.nearestDeadline
                      ? previewDeadline(university.nearestDeadline.label)
                      : "Not reported"}
                  </dd>
                </div>
              </dl>
              <div className="mt-auto pt-4">
                <Link
                  href={`/dashboard/universities/${university.slug}`}
                  className="text-primary inline-flex items-center gap-1.5 text-[12px] font-semibold hover:underline"
                >
                  View university
                  <ArrowRight
                    aria-hidden="true"
                    className="size-3.5 transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.5fr)]">
        <section
          aria-labelledby="checklist-heading"
          className="surface-card relative overflow-hidden p-5 sm:p-6"
        >
          <div
            aria-hidden="true"
            className="dot-field pointer-events-none absolute inset-0 opacity-45"
          />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-primary/80 font-mono text-[10px] font-semibold tracking-[0.16em] uppercase">
                Student progress
              </p>
              <h2
                id="checklist-heading"
                className="mt-1 text-lg font-semibold tracking-[-0.025em]"
              >
                Your workspace is taking shape
              </h2>
              <p className="text-muted-foreground mt-1 max-w-xl text-[12.5px] leading-6">
                Complete the essentials so your matches and advisor guidance get
                sharper.
              </p>
              <ul className="mt-4 space-y-2.5">
                {steps.map((step) => (
                  <li key={step.label} className="flex items-start gap-2.5">
                    {step.done ? (
                      <CheckCircle2
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                      />
                    ) : (
                      <Circle
                        aria-hidden="true"
                        className="text-muted-foreground mt-0.5 size-4 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-[13px] font-medium ${step.done ? "text-muted-foreground line-through" : ""}`}
                      >
                        {step.label}
                      </p>
                      {!step.done ? (
                        <Link
                          href={step.href}
                          className="text-primary text-[11.5px] font-medium underline-offset-2 hover:underline"
                        >
                          Finish this step
                        </Link>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:text-center">
              <ProfileCompletionRing
                value={profileCompletionPercent}
                size="lg"
              />
              <div>
                <p className="text-[13px] font-semibold">
                  {completed}/{steps.length} essentials done
                </p>
                <p className="text-muted-foreground mt-0.5 text-[11px]">
                  {profileCompletionPercent}% profile complete
                </p>
                <Button asChild size="sm" variant="outline" className="mt-2">
                  <Link href="/dashboard/profile">Edit profile</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <PageHeader
          eyebrow="Need help?"
          title="Ask your AI advisor"
          description="Get grounded next steps using your saved universities, applications, notes, and documents."
          icon={Sparkles}
          className="h-full"
          actions={
            <Button asChild size="sm">
              <Link href="/dashboard/advisor">
                Open advisor <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          }
        />
      </div>

      <DashboardProfileCard
        user={session.user}
        profile={profile}
        completionPercent={profileCompletionPercent}
      />

      {analytics ? (
        <>
          <section aria-labelledby="workspace-heading" className="space-y-4">
            <StudySectionHeading
              id="workspace-heading"
              index="01"
              eyebrow="Study tracker"
              title="Your application workspace"
              description="Private tracker data — your own notes, statuses, and saved deadlines."
              icon={NotebookPen}
            />
          </section>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <Card className="surface-card relative flex flex-col overflow-hidden">
              <StudyCardBackdrop
                icon={BarChart3}
                pattern="blueprint"
                formula="f(x)"
              />
              <CardHeader className="relative pb-3">
                <StudyCardHeading
                  icon={BarChart3}
                  kicker="Progress ledger"
                  title="Application stages"
                  description={`${analytics.totalApplications} tracked applications · based on your saved tracker data.`}
                />
              </CardHeader>
              <CardContent className="relative flex flex-1 flex-col justify-between gap-4">
                {analytics.statusCounts.length ? (
                  <>
                    <div
                      className="bg-muted flex h-2.5 w-full overflow-hidden rounded-full"
                      role="img"
                      aria-label="Distribution of applications across stages"
                    >
                      {analytics.statusCounts.map(
                        ({ status: itemStatus, count }, index) => (
                          <div
                            key={itemStatus}
                            className={
                              STAGE_COLORS[index % STAGE_COLORS.length]
                            }
                            style={{
                              width: `${(count / analytics.totalApplications) * 100}%`,
                            }}
                            title={`${APPLICATION_STATUS_LABELS[itemStatus]}: ${count}`}
                          />
                        ),
                      )}
                    </div>
                    <ul className="flex flex-wrap gap-x-5 gap-y-2.5">
                      {analytics.statusCounts.map(
                        ({ status: itemStatus, count }, index) => (
                          <li
                            key={itemStatus}
                            className="flex items-center gap-2 text-xs"
                          >
                            <span
                              className={`size-2 rounded-full ${STAGE_COLORS[index % STAGE_COLORS.length]}`}
                              aria-hidden="true"
                            />
                            <span className="font-medium">
                              {APPLICATION_STATUS_LABELS[itemStatus]}
                            </span>
                            <span className="text-muted-foreground">
                              {count}
                            </span>
                          </li>
                        ),
                      )}
                    </ul>
                  </>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    Add a university to start tracking applications.
                  </p>
                )}
                <Button asChild size="sm" variant="outline" className="w-fit">
                  <Link href="/dashboard/applications">
                    Open application board <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="surface-card relative flex flex-col overflow-hidden">
              <StudyCardBackdrop
                icon={CalendarDays}
                pattern="dots"
                formula="∑ t"
              />
              <CardHeader className="relative pb-3">
                <StudyCardHeading
                  icon={CalendarClock}
                  kicker="Study planner"
                  title="Upcoming deadlines"
                  description="Dates you added to your applications, soonest first."
                />
              </CardHeader>
              <CardContent className="relative flex flex-1 flex-col justify-between gap-4">
                {upcoming.length ? (
                  <ul className="divide-border divide-y">
                    {upcoming.map((application) => {
                      const parts = application.deadline
                        ? deadlineParts(application.deadline)
                        : null;
                      const urgency = getDeadlineUrgency(
                        application.deadline,
                        application.status,
                        now,
                      );

                      return (
                        <li key={application.id}>
                          <Link
                            href={`/dashboard/applications/${application.id}`}
                            className="group flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                          >
                            {parts && application.deadline ? (
                              <span className="border-border bg-card group-hover:border-primary/30 border-t-primary/45 flex size-11 shrink-0 flex-col items-center justify-center rounded-xl border border-t-2 shadow-sm transition-colors">
                                <span className="text-muted-foreground text-[9px] font-semibold tracking-wide">
                                  {parts.month}
                                </span>
                                <span className="text-sm leading-none font-semibold">
                                  {parts.day}
                                </span>
                              </span>
                            ) : null}
                            <span className="min-w-0 flex-1">
                              <span className="group-hover:text-primary block truncate text-[13px] font-medium transition-colors">
                                {application.university.name}
                              </span>
                              <span className="text-muted-foreground block truncate text-[11px]">
                                {APPLICATION_STATUS_LABELS[application.status]}
                              </span>
                            </span>
                            <span className="shrink-0 text-right">
                              <Badge variant={URGENCY_TONES[urgency]}>
                                {URGENCY_LABELS[urgency]}
                              </Badge>
                              <span className="text-muted-foreground mt-1 block text-[10px]">
                                {isClosedStatus(application.status)
                                  ? "Outcome recorded"
                                  : deadlineDistanceLabel(
                                      application.deadline,
                                      now,
                                    )}
                              </span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    No upcoming dates. Add one to an application.
                  </p>
                )}
                <Button asChild size="sm" variant="outline" className="w-fit">
                  <Link href="/dashboard/calendar">
                    Open calendar <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {analytics.recentEvents.length ? (
              <Card className="surface-card relative overflow-hidden lg:col-span-2">
                <CardHeader className="relative pb-3">
                  <StudyCardHeading
                    icon={NotebookPen}
                    kicker="Research log"
                    title="Recent application activity"
                    description="Status changes in your tracker, newest first."
                  />
                </CardHeader>
                <CardContent className="relative">
                  <ul className="divide-border divide-y">
                    {analytics.recentEvents.map((event) => (
                      <li
                        key={event.id}
                        className="flex items-center gap-3 py-2.5"
                      >
                        <span className="bg-muted flex size-7 shrink-0 items-center justify-center rounded-lg">
                          <ArrowRight
                            aria-hidden="true"
                            className="text-muted-foreground size-3.5"
                          />
                        </span>
                        <Link
                          href={`/dashboard/applications/${event.application.id}`}
                          className="min-w-0 flex-1 truncate text-[13px] font-medium hover:underline"
                        >
                          {event.application.university.name}
                          <span className="text-muted-foreground font-normal">
                            {" "}
                            → {APPLICATION_STATUS_LABELS[event.toStatus]}
                          </span>
                        </Link>
                        <time
                          className="text-muted-foreground shrink-0 text-[11px]"
                          dateTime={event.createdAt.toISOString()}
                          title={formatDate(event.createdAt)}
                        >
                          {relativeTime(event.createdAt)}
                        </time>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </>
      ) : null}

      <section aria-labelledby="benchmarks-heading" className="space-y-4">
        <StudySectionHeading
          id="benchmarks-heading"
          index="02"
          eyebrow="Reference desk"
          title="What the catalog can estimate"
          description="Derived estimates from source-bearing catalog records, not university-specific offers."
          icon={LibraryBig}
          action={
            <Button asChild size="sm" variant="outline">
              <Link href="/dashboard/universities">
                Explore universities <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          }
        />
        <CatalogBenchmarkPanel benchmarks={benchmarks} variant="compact" />
      </section>

      <DashboardScholarships
        items={scholarships.items.slice(0, 3)}
        total={scholarships.total}
        searchHref={dashboardScholarshipSearchHref(scholarshipFilters)}
        personalized={hasActiveScholarshipFilters(scholarshipFilters)}
      />

      <section className="surface-card flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span className="border-primary/15 bg-accent text-primary grid size-10 shrink-0 place-items-center rounded-xl border">
            <FileText aria-hidden="true" className="size-4" />
          </span>
          <div>
            <p className="text-[13px] font-semibold">
              Keep your documents ready
            </p>
            <p className="text-muted-foreground mt-0.5 text-[12px]">
              Upload transcripts, essays, and supporting files in your private
              document library.
            </p>
          </div>
        </div>
        <Button asChild size="sm" variant="outline" className="shrink-0">
          <Link href="/dashboard/documents">
            Open documents <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </section>
    </div>
  );
}
