import { asc, desc, eq, sql } from "drizzle-orm";
import {
  CheckCheck,
  Clapperboard,
  Clock,
  Film,
  Languages,
  Loader,
  Monitor,
  Palette,
  Plus,
  ScrollText,
  Settings2,
  Smartphone,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/db";
import { projectCharacters, projects, scenes, type Niche } from "@/db/schema";
import { NichePicker } from "@/components/niche-picker";
import { StatusBadge } from "@/components/status-badge";
import { Chip, Empty, Eyebrow, LinkButton, Loading, SectionTitle, Stat } from "@/components/ui";
import type { Dictionary } from "@/i18n/dictionaries";
import { getDictionary } from "@/i18n/server";
import { getActiveNiche } from "@/lib/active-niche";
import { fileUrl } from "@/lib/storage";

export default function HomePage() {
  return (
    <Suspense fallback={<Loading />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  const niche = await getActiveNiche();
  if (!niche) return <NichePicker welcome />;
  return <Dashboard niche={niche} />;
}

async function Dashboard({ niche }: { niche: Niche }) {
  const [[stats], rows, t] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::int`,
        done: sql<number>`count(*) filter (where ${projects.status} = 'done')::int`,
        working: sql<number>`count(*) filter (where ${projects.status} in ('scripting','producing','rendering'))::int`,
        review: sql<number>`count(*) filter (where ${projects.status} = 'script_ready')::int`,
      })
      .from(projects)
      .where(eq(projects.nicheId, niche.id)),
    db.query.projects.findMany({
      where: eq(projects.nicheId, niche.id),
      orderBy: [desc(projects.createdAt)],
      limit: 60,
      with: {
        cast: {
          orderBy: [asc(projectCharacters.position)],
          with: { character: { columns: { name: true } } },
        },
        // Only the opening scene, as the card thumbnail.
        scenes: {
          columns: { keyframePath: true, updatedAt: true },
          where: eq(scenes.index, 0),
          limit: 1,
        },
      },
    }),
    getDictionary(),
  ]);

  return (
    <div className="flex flex-col gap-10">
      <NicheHero niche={niche} t={t} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={t.dashboard.stats.total} value={stats?.total ?? 0} icon={<Film />} />
        <Stat label={t.dashboard.stats.done} value={stats?.done ?? 0} icon={<CheckCheck />} />
        <Stat label={t.dashboard.stats.working} value={stats?.working ?? 0} icon={<Loader />} />
        <Stat label={t.dashboard.stats.review} value={stats?.review ?? 0} icon={<ScrollText />} />
      </div>

      <section>
        <SectionTitle
          aside={
            rows.length > 0 && (
              <LinkButton href="/projects/new" variant="secondary" size="sm">
                <Plus /> {t.dashboard.addVideo}
              </LinkButton>
            )
          }
        >
          {t.dashboard.listTitle}
        </SectionTitle>

        {rows.length === 0 ? (
          <Empty icon={<Clapperboard />} title={t.dashboard.emptyTitle}>
            <p>{t.dashboard.emptyBody}</p>
            <LinkButton href="/projects/new" className="mt-5">
              <Plus /> {t.dashboard.firstVideo}
            </LinkButton>
          </Empty>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map((p) => {
              const opening = p.scenes[0];
              const thumb = fileUrl(opening?.keyframePath ?? null, opening?.updatedAt);
              return (
                <Link
                  key={p.id}
                  href={`/projects/${p.id}`}
                  className="glass group flex flex-col overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-0.5 glass-hover"
                >
                  <div className="relative aspect-video overflow-hidden bg-black">
                    {thumb ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={thumb} alt="" className="absolute inset-0 size-full scale-110 object-cover opacity-40 blur-xl" />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={thumb}
                          alt=""
                          className="relative mx-auto h-full object-contain transition duration-500 group-hover:scale-[1.03]"
                        />
                      </>
                    ) : (
                      <div className="flex size-full items-center justify-center bg-gradient-to-br from-gold/10 via-transparent to-transparent text-4xl">
                        {niche.icon}
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      <span className="rounded-md bg-black/70 px-2 py-0.5 font-mono text-[11px] text-foreground/90 backdrop-blur">
                        {p.aspectRatio}
                      </span>
                    </div>
                    <div className="absolute top-3 right-3">
                      <StatusBadge status={p.status} />
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <h3 className="line-clamp-2 font-semibold leading-snug transition group-hover:text-gold-light">
                      {p.title}
                    </h3>
                    <div className="mt-auto flex items-center gap-3 text-xs text-subtle">
                      {p.cast.length > 0 && (
                        <span className="flex min-w-0 items-center gap-1">
                          <UserRound className="size-3.5 shrink-0" />
                          <span className="truncate">{p.cast.map((c) => c.character.name).join(", ")}</span>
                        </span>
                      )}
                      <span>{p.createdAt.toLocaleDateString(t.meta.dateLocale)}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function NicheHero({ niche, t }: { niche: Niche; t: Dictionary }) {
  return (
    <section className="glass gold-ring relative overflow-hidden rounded-[32px] p-6 md:p-10">
      {/* Quiet top-left sheen behind the glass. */}
      <div className="pointer-events-none absolute -top-32 -left-24 size-96 rounded-full bg-[radial-gradient(circle,rgb(255_255_255/0.07),transparent_65%)]" />

      <div className="relative flex flex-col gap-5">
        <Eyebrow>{t.dashboard.activeNiche}</Eyebrow>
        <div className="flex items-center gap-4">
          <span className="flex size-16 items-center justify-center rounded-2xl frost shadow-[inset_0_0_0_1px_rgb(255_119_71/0.3),0_0_40px_-10px_rgb(255_119_71/0.45)] text-4xl">
            {niche.icon}
          </span>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">{niche.name}</h1>
            {niche.description && <p className="mt-1 max-w-xl text-sm text-muted">{niche.description}</p>}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Chip icon={<Clock />}>
            {t.dashboard.duration(niche.sceneCount, niche.sceneSeconds)}
          </Chip>
          <Chip icon={niche.defaultAspectRatio === "9:16" ? <Smartphone /> : <Monitor />}>
            {t.dashboard.defaultFormat(niche.defaultAspectRatio)}
          </Chip>
          <Chip icon={<Languages />}>{niche.language}</Chip>
          {niche.visualStyle && (
            <Chip icon={<Palette />}>
              <span className="max-w-64 truncate">{niche.visualStyle}</span>
            </Chip>
          )}
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <LinkButton href="/projects/new" size="lg">
            <Plus /> {t.dashboard.newVideo}
          </LinkButton>
          <LinkButton href={`/niches/${niche.id}`} variant="secondary" size="lg">
            <Settings2 /> {t.dashboard.nicheSettings}
          </LinkButton>
        </div>
      </div>
    </section>
  );
}

