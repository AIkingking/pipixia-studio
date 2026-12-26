"use client";

import {
  Dna,
  FileUp,
  FolderTree,
  Palette,
  Plus,
  Search,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorNote,
  Field,
  SectionTitle,
  Tone,
  inputClass,
} from "@/components/ui";
import { useI18n } from "@/i18n/client";
import type { ReferenceAnalysisRecord } from "@/lib/video-intelligence/schema";
import type {
  DnaTemplateWithLatest,
  GenreTaxonomyNodeRecord,
  StylePresetRecord,
} from "@/lib/video-dna/crud";
import {
  DNA_LIFECYCLE_STATUSES,
  type DnaLifecycleStatus,
  type GenreMaturityLevel,
  type TemplateHierarchyLevel,
} from "@/lib/video-dna/schema";
import { apiFetch } from "@/lib/client/api-fetch";
import { trHardcoded } from "@/i18n/hardcoded-tr";

function statusTone(status: DnaLifecycleStatus): Tone {
  switch (status) {
    case "ACTIVE":
    case "APPROVED":
      return "success";
    case "PENDING_REVIEW":
    case "ANALYZED":
      return "gold";
    case "DEPRECATED":
    case "ARCHIVED":
      return "danger";
    default:
      return "info";
  }
}

const GENRE_ZH: Record<string, string> = {
  adventure: "冒险",
  ambient: "氛围 / 循环背景",
  "analog-horror": "模拟录像恐怖",
  asmr: "ASMR 与微距音效",
  business: "商业与策略",
  comedy: "喜剧",
  documentary: "纪录片",
  drama: "剧情 / 社会心理",
  education: "科普 / 讲解",
  "experimental-film": "实验电影",
  fantasy: "奇幻",
  finance: "个人理财与投资",
  "folk-horror": "民俗恐怖",
  "historical-storytelling": "历史故事",
  horror: "恐怖",
  lifestyle: "生活方式 / Vlog",
  "music-video": "音乐 MV",
  mystery: "悬疑 / 推理",
  "product-promotion": "产品推广",
  "psychological-horror": "心理恐怖",
  romance: "浪漫 / 情感",
  science: "科学",
  "science-fiction": "科幻",
  technology: "科技与 AI",
  thriller: "惊悚",
  "urban-supernatural": "都市灵异",
};

const DNA_LAYER_ZH: Record<string, string> = {
  content: "1. 内容 DNA",
  narrative: "2. 叙事 DNA",
  emotion: "3. 情绪 DNA",
  visual: "4. 视觉 DNA",
  character: "5. 角色 DNA",
  world: "6. 世界观与场景 DNA",
  colorAndLighting: "7. 色彩与光影 DNA",
  camera: "8. 摄影机 DNA",
  motion: "9. 运动 DNA",
  timeline: "10. 时长与节奏 DNA",
  editing: "11. 剪辑 DNA",
  voice: "12. 配音 DNA",
  sound: "13. 音效与配乐 DNA",
  typography: "14. 字体与字幕 DNA",
  generation: "15. AI 生成与引擎 DNA",
  quality: "16. 质检 DNA",
};

export function DnaLibraryHubClient({
  initialTemplates,
  genres,
  presets,
  readyAnalyses,
}: {
  initialTemplates: DnaTemplateWithLatest[];
  genres: GenreTaxonomyNodeRecord[];
  presets: StylePresetRecord[];
  readyAnalyses: ReferenceAnalysisRecord[];
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const isVi = locale === "vi";
  const isZh = locale === "zh";
  const tr = (zhText: string, viText: string, enText: string) =>
    trHardcoded(locale, zhText, viText, enText);

  const [templates, setTemplates] = useState<DnaTemplateWithLatest[]>(initialTemplates);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<DnaLifecycleStatus | "ALL">("ALL");
  const [maturityFilter, setMaturityFilter] = useState<GenreMaturityLevel | "ALL">("ALL");
  const [genreFilter, setGenreFilter] = useState<string>("ALL");
  const [providerFilter, setProviderFilter] = useState<string>("ALL");

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newGenre, setNewGenre] = useState("education");
  const [newLevel, setNewLevel] = useState<TemplateHierarchyLevel>("STYLE");
  const [newParentId, setNewParentId] = useState("");
  const [newPresetId, setNewPresetId] = useState("");
  const [newHybridPresetId, setNewHybridPresetId] = useState("");
  const [fromAnalysisId, setFromAnalysisId] = useState("");

  const [showImport, setShowImport] = useState(false);
  const [importJsonText, setImportJsonText] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function applySearchFilters(overrides?: {
    q?: string;
    status?: DnaLifecycleStatus | "ALL";
    maturity?: GenreMaturityLevel | "ALL";
    genre?: string;
    provider?: string;
  }) {
    const q = overrides?.q ?? query;
    const st = overrides?.status ?? statusFilter;
    const mat = overrides?.maturity ?? maturityFilter;
    const gen = overrides?.genre ?? genreFilter;
    const prov = overrides?.provider ?? providerFilter;

    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (st !== "ALL") params.set("status", st);
    if (mat !== "ALL") params.set("maturity", mat);
    if (gen !== "ALL") params.set("genre", gen);
    if (prov !== "ALL") params.set("provider", prov);

    const res = await apiFetch(`/api/dna?${params.toString()}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setTemplates(data.templates ?? []);
    }
  }

  async function handleCreateTemplate() {
    setBusy(true);
    setError(null);
    try {
      const body = fromAnalysisId
        ? {
            action: "from_analysis",
            analysisId: fromAnalysisId,
            name: newName.trim() || undefined,
            slug: newSlug.trim() || undefined,
            stylePresetId: newPresetId || null,
          }
        : {
            action: "create",
            name: newName.trim() || "New Video DNA Template",
            slug: newSlug.trim() || newName.trim(),
            genreSlug: newGenre.trim() || "education",
            hierarchyLevel: newLevel,
            parentTemplateId: newParentId || null,
            stylePresetId: newPresetId || null,
            secondaryStylePresetId: newHybridPresetId || null,
          };

      const res = await apiFetch("/api/dna", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create template");
      setShowCreate(false);
      router.push(`/${locale}/dna/${data.template.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleImportBundle() {
    setBusy(true);
    setError(null);
    try {
      const parsed = JSON.parse(importJsonText);
      const res = await apiFetch("/api/dna", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "import_bundle", bundle: parsed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      setShowImport(false);
      setImportJsonText("");
      router.push(`/${locale}/dna/${data.template.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  const rootGenres = genres.filter((g) => !g.parentSlug || g.axis === "mainGenre");

  return (
    <div className="flex flex-col gap-8">
      {/* 1. Top Search, Filters & Creation / Import Actions */}
      <Card className="flex flex-col gap-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[260px] flex-1">
            <Search className="pointer-events-none absolute top-3 left-3.5 size-4 text-subtle" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                void applySearchFilters({ q: e.target.value });
              }}
              placeholder={t.dnaLibrary.searchPlaceholder}
              className={`${inputClass} pl-10`}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setShowImport((v) => !v)}>
              <FileUp /> {t.dnaLibrary.importBundle}
            </Button>
            <Button onClick={() => setShowCreate((v) => !v)}>
              <Plus /> {t.dnaLibrary.createTemplate}
            </Button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={maturityFilter}
            onChange={(e) => {
              const v = e.target.value as GenreMaturityLevel | "ALL";
              setMaturityFilter(v);
              void applySearchFilters({ maturity: v });
            }}
            className={inputClass}
          >
            <option value="ALL">{tr("全部成熟度", "Mọi mức trưởng thành", "All Maturity Tiers")}</option>
            <option value="APPROVED_PRODUCTION">{t.dnaLibrary.approvedProdBadge}</option>
            <option value="EXPERIMENTAL">{t.dnaLibrary.experimentalBadge}</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              const v = e.target.value as DnaLifecycleStatus | "ALL";
              setStatusFilter(v);
              void applySearchFilters({ status: v });
            }}
            className={inputClass}
          >
            <option value="ALL">{tr("全部生命周期状态", "Mọi trạng thái vòng đời (7 cấp)", "All Lifecycle States")}</option>
            {DNA_LIFECYCLE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            value={genreFilter}
            onChange={(e) => {
              setGenreFilter(e.target.value);
              void applySearchFilters({ genre: e.target.value });
            }}
            className={inputClass}
          >
            <option value="ALL">{tr("全部类型", "Mọi thể loại", "All Genres")}</option>
            {genres.map((g) => (
              <option key={g.slug} value={g.slug}>
                {tr(GENRE_ZH[g.slug] ?? g.labelEn, g.labelVi, g.labelEn)} ({g.maturity === "EXPERIMENTAL" ? "EXP" : "PROD"})
              </option>
            ))}
          </select>

          <select
            value={providerFilter}
            onChange={(e) => {
              setProviderFilter(e.target.value);
              void applySearchFilters({ provider: e.target.value });
            }}
            className={inputClass}
          >
            <option value="ALL">{tr("全部服务商", "Mọi nhà cung cấp (Provider)", "All Providers")}</option>
            <option value="muse2api">{tr("Muse（muse2api）", "Muse (muse2api)", "Muse (muse2api)")}</option>
            <option value="code-motion">{tr("本地确定性代码引擎", "Bộ máy Code Tất định nội bộ", "Local Deterministic Code Engine")}</option>
            <option value="comfyui-external">{tr("外部 ComfyUI GPU", "ComfyUI GPU ngoài", "External ComfyUI GPU")}</option>
          </select>
        </div>

        {error && <ErrorNote>{error}</ErrorNote>}

        {/* Create New 16-Layer Template Drawer */}
        {showCreate && (
          <div className="frost flex flex-col gap-4 rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-gold">{t.dnaLibrary.createTemplate}</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label={tr("从参考分析派生（可选）", "Trích xuất từ Video Đã Phân tích (Tùy chọn)", "Derive from a Reference Analysis (Optional)")}>
                <select
                  value={fromAnalysisId}
                  onChange={(e) => setFromAnalysisId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">{tr("— 新建 16 层模板 —", "— Tạo mới từ khung 16 lớp —", "— Create Fresh 16-Layer Template —")}</option>
                  {readyAnalyses.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title} ({a.shots.length} {tr("个镜头", "cú máy", "shots")})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={tr("模板名称", "Tên Khuôn mẫu DNA", "Template Name")}>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={tr("例如：越南语理财蜡笔讲解", "VD: Giải thích Tài chính bằng Bút sáp", "e.g. Vietnamese Finance Crayon Explainer")}
                  className={inputClass}
                />
              </Field>
              <Field label={tr("短链标识（Slug）", "Slug", "Slug")}>
                <input
                  type="text"
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value)}
                  placeholder="finance-crayon-explainer"
                  className={`${inputClass} font-mono`}
                />
              </Field>
              {!fromAnalysisId && (
                <>
                  <Field label={tr("类型 slug（实验性类型请输入新 slug）", "Thể loại (nhập mã mới để tạo Thể loại Thử nghiệm)", "Genre Slug (enter new slug for Experimental Genre)")}>
                    <input
                      type="text"
                      value={newGenre}
                      onChange={(e) => setNewGenre(e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Field label={tr("继承层级", "Cấp độ Kế thừa", "Inheritance Hierarchy Level")}>
                    <select
                      value={newLevel}
                      onChange={(e) => setNewLevel(e.target.value as TemplateHierarchyLevel)}
                      className={inputClass}
                    >
                      <option value="GENRE">{tr("1. 类型模板（GENRE）", "1. Mẫu GENRE", "1. GENRE Template")}</option>
                      <option value="SUBGENRE">{tr("2. 子类型模板（SUBGENRE）", "2. Mẫu SUBGENRE", "2. SUBGENRE Template")}</option>
                      <option value="STYLE">{tr("3. 风格模板（STYLE）", "3. Mẫu STYLE", "3. STYLE Template")}</option>
                    </select>
                  </Field>
                  <Field label={tr("要继承的父模板（可选）", "Kế thừa từ Khuôn mẫu Cha (Tùy chọn)", "Parent Template to Inherit From (Optional)")}>
                    <select
                      value={newParentId}
                      onChange={(e) => setNewParentId(e.target.value)}
                      className={inputClass}
                    >
                      <option value="">{tr("— 无 —", "— Không —", "— None —")}</option>
                      {templates.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          [{tpl.hierarchyLevel}] {tpl.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                </>
              )}
              <Field label={tr("主视觉风格预设", "Style Preset Thị giác Chính", "Primary Visual Style Preset")}>
                <select
                  value={newPresetId}
                  onChange={(e) => setNewPresetId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">{tr("— 默认层级视觉 —", "— Hình ảnh lớp mặc định —", "— Default Layer Visuals —")}</option>
                  {presets.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {isVi ? sp.nameVi : sp.nameEn}
                    </option>
                  ))}
                </select>
              </Field>
              {!fromAnalysisId && (
                <Field label={tr("混合副风格预设（可选）", "Style Preset Lai Ghép Thứ hai (Hybrid không phá hủy)", "Hybrid Secondary Style Preset (Optional)")}>
                  <select
                    value={newHybridPresetId}
                    onChange={(e) => setNewHybridPresetId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">{tr("— 单一风格 —", "— Một phong cách —", "— Single Style —")}</option>
                    {presets
                      .filter((sp) => sp.id !== newPresetId)
                      .map((sp) => (
                        <option key={sp.id} value={sp.id}>
                          {isVi ? sp.nameVi : sp.nameEn}
                        </option>
                      ))}
                  </select>
                </Field>
              )}
            </div>
            <div className="flex gap-2">
              <Button disabled={busy} onClick={handleCreateTemplate}>
                <Plus /> {t.dnaLibrary.createTemplate}
              </Button>
              <Button variant="ghost" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Import Bundle Drawer */}
        {showImport && (
          <div className="frost flex flex-col gap-3 rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-gold">{t.dnaLibrary.importBundle}</h3>
            <input
              type="file"
              accept=".json,application/json"
              className={inputClass}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setImportJsonText(await f.text());
              }}
            />
            <textarea
              rows={6}
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              placeholder='{"bundleFormat":"moonreel-video-dna-bundle","bundleVersion":"3.0",...}'
              className={`${inputClass} font-mono text-xs`}
            />
            <div className="flex gap-2">
              <Button disabled={busy || !importJsonText.trim()} onClick={handleImportBundle}>
                <FileUp /> {t.dnaLibrary.importBundle}
              </Button>
              <Button variant="ghost" onClick={() => setShowImport(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* 2. Genre Tree (Distinguishing Experimental Learned Genres vs Approved Production Genres) */}
      <Card className="p-6">
        <SectionTitle>{t.dnaLibrary.genreTreeTitle}</SectionTitle>
        <div className="flex flex-wrap gap-2">
          {rootGenres.slice(0, 18).map((g) => {
            const isExp = g.maturity === "EXPERIMENTAL";
            const active = genreFilter === g.slug;
            return (
              <button
                key={g.slug}
                type="button"
                onClick={() => {
                  const next = active ? "ALL" : g.slug;
                  setGenreFilter(next);
                  void applySearchFilters({ genre: next });
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition ${
                  active
                    ? "bg-gold font-semibold text-[#21180a]"
                    : "frost text-foreground hover:text-gold-light"
                }`}
              >
                <FolderTree className="size-3.5" />
                {tr(GENRE_ZH[g.slug] ?? g.labelEn, g.labelVi, g.labelEn)}
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[9px] font-bold ${
                    isExp ? "bg-info/25 text-info" : "bg-success/25 text-success"
                  }`}
                >
                  {isExp ? "EXP" : "PROD"}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* 3. Reusable Visual Style Presets Preview Shelf */}
      <div>
        <SectionTitle>{t.dnaLibrary.stylePresetsTitle}</SectionTitle>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {presets.map((sp) => (
            <Card key={sp.id} className="flex flex-col justify-between gap-3 p-4">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-sm font-semibold">
                    <Palette className="size-4 text-gold" />
                    {isVi ? sp.nameVi : sp.nameEn}
                  </span>
                  <Badge tone="muted">{sp.visualFamilySlug}</Badge>
                </div>
                <p className="text-xs text-muted">{isVi ? sp.descriptionVi : sp.descriptionEn}</p>
              </div>
              <div className="flex items-center gap-1.5 pt-1">
                {sp.payload.previewPaletteHexes.map((hx) => (
                  <span
                    key={hx}
                    title={hx}
                    className="size-5 rounded-full ring-1 ring-white/25"
                    style={{ backgroundColor: hx }}
                  />
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* 4. Video DNA Templates Grid */}
      <div>
        <SectionTitle>{t.dnaLibrary.templatesTitle}</SectionTitle>
        {templates.length === 0 ? (
          <Empty icon={<Dna />} title={t.dnaLibrary.emptyTemplates} />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {templates.map((tpl) => {
              const layers = tpl.effectiveVersion.sixteenLayers;
              const palette = layers.colorAndLighting.params.paletteHexAnchors;
              return (
                <Card key={tpl.id} className="flex flex-col justify-between gap-4 p-5">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/${locale}/dna/${tpl.id}`}
                        className="text-base font-semibold hover:text-gold-light"
                      >
                        {tpl.name}
                      </Link>
                      <Badge tone={statusTone(tpl.lifecycleStatus)}>
                        {tpl.lifecycleStatus} · v{tpl.effectiveVersion.versionNumber}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone={tpl.maturity === "APPROVED_PRODUCTION" ? "success" : "info"}>
                        {tpl.maturity === "APPROVED_PRODUCTION" ? (
                          t.dnaLibrary.approvedProdBadge
                        ) : (
                          <>
                            <Sparkles className="size-3" /> {t.dnaLibrary.experimentalBadge}
                          </>
                        )}
                      </Badge>
                      <Badge tone="muted">{tpl.hierarchyLevel}</Badge>
                      <Badge tone="muted">{tpl.genreSlug}</Badge>
                      <Badge tone="gold">{layers.visual.params.aspectRatio}</Badge>
                    </div>

                    {/* Visual Style Preview Swatch Strip */}
                    <div className="frost flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs">
                      <span className="truncate text-muted">
                        {layers.visual.params.visualFamilySlug} · median {layers.timeline.params.medianShotDurationSec}s
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        {palette.slice(0, 4).map((hx) => (
                          <span
                            key={hx}
                            className="size-3.5 rounded-full ring-1 ring-white/20"
                            style={{ backgroundColor: hx }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Provider Compatibility Indicators */}
                    <div className="flex flex-wrap gap-1.5">
                      {tpl.providerCompatibility.map((pc) => (
                        <Badge
                          key={pc.providerId}
                          tone={
                            pc.status === "compatible"
                              ? "success"
                              : pc.status === "compatible_with_workarounds"
                                ? "gold"
                                : "danger"
                          }
                        >
                          {pc.providerId}: {pc.score0to100}%
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                    <span className="text-subtle">
                      {tpl.linkedReferencesCount} ref(s) · 16 layers
                    </span>
                    <Link
                      href={`/${locale}/dna/${tpl.id}`}
                      className="font-semibold text-gold hover:underline"
                    >
                      {tr("打开 DNA 并制作 →", "Mở Khuôn mẫu & Sản xuất →", "Open DNA & Produce →")}
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
