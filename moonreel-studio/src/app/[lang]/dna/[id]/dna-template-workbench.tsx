"use client";

import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Download,
  GitBranch,
  GitCompare,
  Play,
  ShieldAlert,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  WandSparkles,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Card,
  ErrorNote,
  Field,
  PageHeader,
  SectionTitle,
  inputClass,
} from "@/components/ui";
import { useI18n } from "@/i18n/client";
import type { getDnaTemplateDetail } from "@/lib/video-dna/crud";
import type { DnaProductionRunRecord } from "@/lib/video-dna/production-reuse";
import {
  DNA_16_LAYER_KEYS,
  DNA_LAYER_LABELS,
  type DnaLayerKey,
  type DnaLifecycleStatus,
} from "@/lib/video-dna/schema";
import { apiFetch } from "@/lib/client/api-fetch";
import { trHardcoded } from "@/i18n/hardcoded-tr";

type TemplateDetailPayload = NonNullable<Awaited<ReturnType<typeof getDnaTemplateDetail>>>;

type CanonicalLifecycleSummary = {
  id: string;
  projectId: string | null;
  pinnedDnaVersionId: string | null;
  productionState: string;
  approvalConfirmed: boolean;
  finalVideoStorageKey: string | null;
  lastError: string | null;
  completedSegments: number;
  segmentCount: number;
};

function fileEndpoint(key: string | null | undefined): string | null {
  if (!key) return null;
  return `/api/files/${key.split("/").map(encodeURIComponent).join("/")}`;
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

export function DnaTemplateWorkbenchClient({
  initialDetail,
  initialRuns,
}: {
  initialDetail: TemplateDetailPayload;
  initialRuns: DnaProductionRunRecord[];
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const isVi = locale === "vi";
  const isZh = locale === "zh";
  const tr = (zhText: string, viText: string, enText: string) =>
    trHardcoded(locale, zhText, viText, enText);

  const [detail, setDetail] = useState<TemplateDetailPayload>(initialDetail);
  const [runs] = useState<DnaProductionRunRecord[]>(initialRuns);
  const [selectedLayer, setSelectedLayer] = useState<DnaLayerKey>("visual");
  const [ideaInput, setIdeaInput] = useState("");
  const [canonicalLifecycle, setCanonicalLifecycle] = useState<CanonicalLifecycleSummary | null>(null);

  const [failureType, setFailureType] = useState<string>("PACING_TOO_SLOW");
  const [feedbackText, setFeedbackText] = useState("");

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const tpl = detail.template;
  const effVer = detail.effectiveVersion;
  const activeLayerObj = effVer.sixteenLayers[selectedLayer];

  useEffect(() => {
    const storageKey = `moonreel:canonical-lifecycle:${tpl.id}`;
    const savedLifecycleId = window.localStorage.getItem(storageKey);
    if (!savedLifecycleId) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const refresh = async () => {
      try {
        const res = await apiFetch("/api/orchestration", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "get_lifecycle", lifecycleId: savedLifecycleId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Unable to restore production progress");
        if (cancelled) return;
        const lifecycle = data.lifecycle as CanonicalLifecycleSummary;
        setCanonicalLifecycle(lifecycle);
        if (!["COMPLETED", "FAILED", "CANCELLED", "QC_REJECTED"].includes(lifecycle.productionState)) {
          timer = setTimeout(refresh, 2500);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    };
    void refresh();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [tpl.id]);

  async function transitionStatus(versionId: string, nextStatus: DnaLifecycleStatus) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch(`/api/dna/${tpl.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "lifecycle", versionId, nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lifecycle transition failed");
      if (data.detail) setDetail(data.detail);
      setNotice(`Version transitioned to ${nextStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleForkEditMedianShot(deltaSec: number) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const clone = structuredClone(effVer.sixteenLayers);
      clone.timeline.params.medianShotDurationSec = Number(
        Math.max(1.0, clone.timeline.params.medianShotDurationSec + deltaSec).toFixed(2),
      );
      const res = await apiFetch(`/api/dna/${tpl.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseVersionId: effVer.id,
          sixteenLayers: clone,
          changeSummary: `Adjusted timeline.medianShotDurationSec to ${clone.timeline.params.medianShotDurationSec}s`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Version update failed");
      if (data.detail) setDetail(data.detail);
      setNotice(
        data.createdNewVersion
          ? `Approved version preserved immutably; minted new DRAFT v${data.version.versionNumber}.`
          : `Updated draft v${data.version.versionNumber}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleDuplicate() {
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/dna/${tpl.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "duplicate" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Duplicate failed");
      router.push(`/${locale}/dna/${data.template.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleProduceFromTemplate() {
    if (!ideaInput.trim()) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch("/api/orchestration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start_canonical_production",
          title: `${tpl.name} — Canonical Production`,
          ideaOrScript: ideaInput.trim(),
          dnaTemplateId: tpl.id,
          dnaVersionId: effVer.id,
          genreSlug: tpl.genreSlug,
          aspectRatio: effVer.sixteenLayers.visual.params.aspectRatio,
          language: locale,
          autoApproveProduction: false,
          enqueueDurableWorker: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Canonical production planning failed");
      const lifecycle = data.lifecycle as CanonicalLifecycleSummary;
      setCanonicalLifecycle(lifecycle);
      window.localStorage.setItem(`moonreel:canonical-lifecycle:${tpl.id}`, lifecycle.id);
      setIdeaInput("");
      setNotice(
        tr("标准方案已就绪待审核，未消耗生成额度。", "Kế hoạch canonical đã sẵn sàng để duyệt. Chưa có quota generation nào được sử dụng.", "Canonical plan is ready for review. No generation quota has been used."),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleApproveCanonicalProduction() {
    if (!canonicalLifecycle) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch("/api/orchestration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "approve_lifecycle",
          lifecycleId: canonicalLifecycle.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Production approval failed");
      setCanonicalLifecycle(data.lifecycle as CanonicalLifecycleSummary);
      setNotice(tr("已批准并进入持久化生产队列。", "Đã phê duyệt và đưa production run vào hàng đợi bền vững.", "Approved and queued in the durable production worker."));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitFeedback(verdict: "ACCEPTED" | "REJECTED") {
    const targetRun = runs[0]?.id;
    if (!targetRun) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/dna/${tpl.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "feedback",
          productionRunId: targetRun,
          verdict,
          failureType: verdict === "REJECTED" ? failureType : null,
          ownerFeedback: feedbackText.trim() || (verdict === "ACCEPTED" ? "Approved production fidelity" : "Needs adjustment"),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Feedback submission failed");
      if (data.detail) setDetail(data.detail);
      setFeedbackText("");
      setNotice(
        data.candidateRevision
          ? `Recorded ${verdict} feedback. Active template kept untouched; generated Candidate Revision v${data.candidateRevision.versionNumber} (PENDING_REVIEW) for approval!`
          : `Recorded ${verdict} production evaluation.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  const isImmutable = effVer.lifecycleStatus === "APPROVED" || effVer.lifecycleStatus === "ACTIVE";

  return (
    <div className="flex flex-col gap-7">
      <div>
        <Link
          href={`/${locale}/dna`}
          className="mb-3 inline-flex items-center gap-1.5 text-xs text-muted hover:text-gold"
        >
          <ArrowLeft className="size-3.5" /> {t.dnaLibrary.backToLibrary}
        </Link>
        <PageHeader
          eyebrow={`${tpl.hierarchyLevel} · ${tpl.genreSlug} · ${tpl.maturity}`}
          title={tpl.name}
          description={`${tpl.slug} · Active/Effective v${effVer.versionNumber} [${effVer.lifecycleStatus}] · Checksum ${effVer.checksumSha256.slice(0, 14)}…`}
          actions={
            <div className="flex flex-wrap gap-2">
              {effVer.lifecycleStatus === "DRAFT" || effVer.lifecycleStatus === "ANALYZED" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => transitionStatus(effVer.id, "PENDING_REVIEW")}
                >
                  {t.dnaLibrary.submitReview}
                </Button>
              ) : null}
              {effVer.lifecycleStatus !== "APPROVED" && effVer.lifecycleStatus !== "ACTIVE" && (
                <Button size="sm" disabled={busy} onClick={() => transitionStatus(effVer.id, "APPROVED")}>
                  <CheckCircle2 /> {t.dnaLibrary.approveVersion}
                </Button>
              )}
              {effVer.lifecycleStatus !== "ACTIVE" && (
                <Button size="sm" disabled={busy} onClick={() => transitionStatus(effVer.id, "ACTIVE")}>
                  <Sparkles /> {t.dnaLibrary.activateVersion}
                </Button>
              )}
              <Button size="sm" variant="secondary" disabled={busy} onClick={handleDuplicate}>
                <Copy /> {t.dnaLibrary.duplicate}
              </Button>
              <a
                href={`/api/dna/${tpl.id}/export`}
                className="frost inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium hover:text-gold-light"
              >
                <Download className="size-3.5" /> {t.dnaLibrary.exportBundle}
              </a>
            </div>
          }
        />
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}
      {notice && (
        <div className="rounded-2xl bg-success/10 px-4 py-3 text-sm text-success ring-1 ring-success/25">
          {notice}
        </div>
      )}

      {/* Provider Compatibility Strip */}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div className="flex flex-wrap gap-2">
          {detail.providerCompatibility.map((pc) => (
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
              {pc.displayName}: {pc.score0to100}/100 ({pc.status})
            </Badge>
          ))}
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => transitionStatus(effVer.id, "DEPRECATED")}
          >
            {t.dnaLibrary.deprecate}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => transitionStatus(effVer.id, "ARCHIVED")}
          >
            {t.dnaLibrary.archive}
          </Button>
        </div>
      </Card>

      {/* 1. 16 Independent Executable DNA Layers Explorer */}
      <Card className="p-6">
        <SectionTitle
          aside={
            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => handleForkEditMedianShot(-0.5)}>
                {isImmutable ? "Fork New Version (-0.5s Shot)" : "Adjust Shot -0.5s"}
              </Button>
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => handleForkEditMedianShot(0.5)}>
                {isImmutable ? "Fork New Version (+0.5s Shot)" : "Adjust Shot +0.5s"}
              </Button>
            </div>
          }
        >
          {t.dnaLibrary.layersTitle}
        </SectionTitle>

        <div className="mb-4 flex flex-wrap gap-1.5">
          {DNA_16_LAYER_KEYS.map((key) => {
            const meta = DNA_LAYER_LABELS[key];
            const active = selectedLayer === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedLayer(key)}
                className={`rounded-full px-3 py-1 text-xs transition ${
                  active ? "bg-gold font-semibold text-[#21180a]" : "frost text-muted hover:text-foreground"
                }`}
              >
                {tr(DNA_LAYER_ZH[key] ?? meta.labelEn, meta.labelVi, meta.labelEn)}
              </button>
            );
          })}
        </div>

        <div className="frost grid gap-4 rounded-2xl p-5 text-xs md:grid-cols-2">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-gold">
                {tr(DNA_LAYER_ZH[selectedLayer] ?? DNA_LAYER_LABELS[selectedLayer].labelEn, DNA_LAYER_LABELS[selectedLayer].labelVi, DNA_LAYER_LABELS[selectedLayer].labelEn)}
              </span>
              <Badge tone="info">{tr("置信度：", "Độ tin cậy: ", "Confidence: ")}{Math.round(activeLayerObj.confidence * 100)}%</Badge>
            </div>
            <div>
              <p className="mb-1 font-semibold text-foreground">{tr("结构化可执行参数：", "Tham số Thực thi Có cấu trúc:", "Structured Executable Parameters:")}</p>
              <pre className="overflow-x-auto rounded-xl bg-black/50 p-3 font-mono text-[11px] text-gold-light">
                {JSON.stringify(activeLayerObj.params, null, 2)}
              </pre>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div>
              <p className="font-semibold text-success">{tr("必选规则", "Quy tắc bắt buộc", "Required Rules")}（{activeLayerObj.requiredRules.length}）：</p>
              <ul className="mt-1 flex flex-col gap-1 text-muted">
                {activeLayerObj.requiredRules.length === 0 ? (
                  <li>• {tr("未锁定任何项", "Chưa khóa mục nào", "None locked")}</li>
                ) : (
                  activeLayerObj.requiredRules.map((r) => (
                    <li key={r.ruleId}>
                      • <code>{r.parameter}</code> {r.operator} <code>{JSON.stringify(r.value)}</code> — {r.statement}
                    </li>
                  ))
                )}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-danger">
                {tr("禁止特征", "Đặc điểm bị cấm", "Prohibited Characteristics")}（{activeLayerObj.prohibitedCharacteristics.length}）：
              </p>
              <p className="mt-1 text-muted">
                {activeLayerObj.prohibitedCharacteristics.join(" · ") || tr("无", "Không có", "None")}
              </p>
            </div>
            <div>
              <p className="font-semibold text-info">{tr("允许变体：", "Biến thể được phép:", "Allowed Variations:")}</p>
              <p className="mt-1 text-muted">
                {activeLayerObj.allowedVariations.join(" · ") || tr("在层级范围内可灵活变化", "Linh hoạt trong giới hạn lớp", "Flexible within layer bounds")}
              </p>
            </div>
            {activeLayerObj.providerLimitations.length > 0 && (
              <div>
                <p className="font-semibold text-gold">{tr("服务商限制与变通方案：", "Giới hạn Nhà cung cấp & Cách khắc phục:", "Provider Limitations & Workarounds:")}</p>
                {activeLayerObj.providerLimitations.map((pl, idx) => (
                  <p key={idx} className="mt-1 text-muted">
                    • [{pl.providerId}] {pl.limitation} → <em>{pl.workaround}</em>
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* 2. 5-Level Deterministic Inheritance & Conflict Preview */}
      <Card className="p-6">
        <SectionTitle>{t.dnaLibrary.inheritanceTitle}</SectionTitle>
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
          <GitBranch className="size-4 text-gold" />
          <span className="text-muted">{tr("已应用的继承层级：", "Cấp kế thừa đã áp dụng:", "Lineage levels applied:")}</span>
          {detail.resolvedInheritancePreview.lineageLevelsApplied.map((lvl) => (
            <Badge key={lvl} tone="gold">
              {lvl}
            </Badge>
          ))}
        </div>
        {detail.resolvedInheritancePreview.conflicts.length === 0 ? (
          <p className="text-xs text-success">✓ Zero inheritance rule conflicts detected across lineage.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {detail.resolvedInheritancePreview.conflicts.map((cf, i) => (
              <div
                key={i}
                className="flex items-center gap-2 rounded-xl bg-danger/10 px-3 py-2 text-xs text-danger ring-1 ring-danger/25"
              >
                <ShieldAlert className="size-4 shrink-0" />
                <span>
                  [{cf.code} · {cf.layer}] {cf.message}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* 3. Version History & Merge Candidate Comparison */}
      <Card className="p-6">
        <SectionTitle>{t.dnaLibrary.versionsTitle}</SectionTitle>
        <div className="flex flex-col gap-2.5 text-xs">
          {detail.versions.map((ver) => (
            <div key={ver.id} className="frost flex flex-wrap items-center justify-between gap-2 rounded-xl p-3">
              <div>
                <strong>v{ver.versionNumber}</strong> [{ver.lifecycleStatus}]
                {ver.isCandidateRevision && (
                  <span className="ml-2 rounded bg-gold/20 px-1.5 py-0.5 text-[10px] text-gold-light">
                    CANDIDATE REVISION
                  </span>
                )}
                <p className="text-muted">{ver.changeSummary}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-subtle">{ver.checksumSha256.slice(0, 10)}</span>
                {ver.lifecycleStatus !== "APPROVED" && ver.lifecycleStatus !== "ACTIVE" && (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => transitionStatus(ver.id, "ACTIVE")}
                  >
                    Approve & Activate v{ver.versionNumber}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>

        {detail.mergeComparisons.length > 0 && (
          <div className="mt-5 flex flex-col gap-3">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-gold uppercase">
              <GitCompare className="size-3.5" /> Merge Candidate Layer Diffs
            </h3>
            {detail.mergeComparisons.map((mc) => (
              <div key={mc.candidateVersionId} className="frost rounded-2xl p-4 text-xs">
                <p className="mb-2 font-semibold">
                  Candidate v{mc.candidateVersionNumber} vs Active v{effVer.versionNumber} ({mc.diff.changedLayerCount}{" "}
                  layer(s) changed)
                </p>
                <ul className="flex flex-col gap-1 text-muted">
                  {mc.diff.layerDiffs.map((ld) => (
                    <li key={ld.layer}>
                      • <strong>{ld.layer}</strong>: changed params [{ld.changedParamKeys.join(", ")}]
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* 4. Linked Reference Video Comparison */}
      {detail.linkedReferences.length > 0 && (
        <Card className="p-6">
          <SectionTitle>{t.dnaLibrary.referencesTitle}</SectionTitle>
          <div className="grid gap-3 md:grid-cols-2">
            {detail.linkedReferences.map((lr) => (
              <div key={lr.referenceId} className="frost flex items-center justify-between rounded-2xl p-3.5 text-xs">
                <div>
                  <p className="font-semibold">{lr.title}</p>
                  <p className="text-muted">
                    {lr.aspectRatio} · {lr.durationSec.toFixed(1)}s · role: {lr.linkRole}
                  </p>
                </div>
                {lr.analysisId && (
                  <Link
                    href={`/${locale}/intelligence/${lr.analysisId}`}
                    className="font-semibold text-gold hover:underline"
                  >
                    Inspect Forensics →
                  </Link>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 5. Create Original Video from Approved DNA Template (Section 7) */}
      <Card className="p-6">
        <SectionTitle>{t.dnaLibrary.reuseTitle}</SectionTitle>
        {!isImmutable ? (
          <p className="text-xs text-gold-light">
            Approve or Activate this Video DNA version above before running production reuse.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            <Field
              label={tr("输入全新创意或多行脚本", "Nhập Ý tưởng hoặc Kịch bản Nguyên bản Mới", "Enter a Brand-New Idea or Multi-Line Script")}
              hint={
                tr("系统会生成全新分镜，编译各服务商兼容的提示词，渲染一条原创样片，并与全部 16 层 DNA 逐项对照评分，不抄袭原始内容。", "Hệ thống sẽ lập Storyboard mới, biên dịch Prompt tương thích Provider, dựng video nguyên bản và chấm điểm đối chiếu với 16 lớp DNA mà không sao chép nội dung gốc.", "Generates an original storyboard, compiles provider-compatible prompts, renders an original studio preview video, and compares the result against all 16 DNA layers.")
              }
            >
              <textarea
                rows={4}
                value={ideaInput}
                onChange={(e) => setIdeaInput(e.target.value)}
                placeholder={
                  tr("例如：每个年轻工程师都该自动化的 3 条应急基金规则…", "VD: 3 nguyên tắc quản lý quỹ khẩn cấp cho người đi làm trẻ tại Việt Nam...", "e.g. 3 emergency fund rules every young engineer should automate...")
                }
                className={inputClass}
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button disabled={busy || !ideaInput.trim()} onClick={handleProduceFromTemplate}>
                <WandSparkles /> {tr("生成分镜、提示词与视频", "Sinh Storyboard, Prompt & Video Mới", "Generate Storyboard, Prompts & Video")}
              </Button>
              <Link
                href={`/${locale}/projects/new`}
                className="frost inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-medium hover:text-gold-light"
              >
                <Play className="size-3.5" /> {tr("打开频道项目创建器", "Mở Trình tạo Dự án Kênh", "Open Channel Project Creator")}
              </Link>
            </div>
            {canonicalLifecycle && (
              <div className="rounded-2xl bg-black/30 p-4 text-xs ring-1 ring-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong>{tr("标准生产", "Production canonical", "Canonical production")}</strong>
                    <p className="mt-1 text-muted">
                      {canonicalLifecycle.productionState} · {canonicalLifecycle.completedSegments}/{canonicalLifecycle.segmentCount} {tr("片段", "phân đoạn", "segments")}
                    </p>
                  </div>
                  <Badge tone={canonicalLifecycle.productionState === "COMPLETED" ? "success" : "gold"}>
                    {canonicalLifecycle.productionState}
                  </Badge>
                </div>
                {canonicalLifecycle.productionState === "AWAITING_APPROVAL" && (
                  <Button className="mt-3" disabled={busy} onClick={handleApproveCanonicalProduction}>
                    <CheckCircle2 /> {tr("批准生成", "Phê duyệt Generation", "Approve Generation")}
                  </Button>
                )}
                {canonicalLifecycle.finalVideoStorageKey && canonicalLifecycle.productionState === "COMPLETED" && (
                  <a
                    className="mt-3 inline-flex font-semibold text-gold hover:underline"
                    href={fileEndpoint(canonicalLifecycle.finalVideoStorageKey) ?? undefined}
                  >
                    {tr("打开通过质检的产物", "Mở video đầu ra đã qua QC", "Open QC-approved output")} →
                  </a>
                )}
                {canonicalLifecycle.lastError && <p className="mt-2 text-danger">{canonicalLifecycle.lastError}</p>}
              </div>
            )}
          </div>
        )}

        {runs.length > 0 && (
          <div className="mt-6 flex flex-col gap-4">
            {runs.slice(0, 3).map((r) => {
              const vidUrl = fileEndpoint(r.finalProductionVideoKey ?? r.outputVideoKey ?? r.previewVideoKey);
              return (
                <div key={r.id} className="frost grid gap-4 rounded-2xl p-4 text-xs lg:grid-cols-12">
                  <div className="lg:col-span-4">
                    {vidUrl ? (
                      <video
                        src={vidUrl}
                        controls
                        playsInline
                        className="max-h-64 w-full rounded-xl bg-black object-contain"
                      />
                    ) : null}
                  </div>
                  <div className="flex flex-col gap-2 lg:col-span-8">
                    <div className="flex items-center justify-between">
                      <strong>Pinned DNA v{r.pinnedVersionNumber} · {r.storyboard.length} Scenes</strong>
                      <Badge tone="gold">{r.status.toUpperCase()}</Badge>
                    </div>
                    <p className="text-muted">{r.ideaOrScript}</p>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {r.storyboard.map((sb) => (
                        <div key={sb.sceneIndex} className="rounded-lg bg-black/30 p-2">
                          <strong>#{sb.sceneIndex} {sb.beatRole}</strong> ({sb.durationSec}s · {sb.cameraMove})
                          <p className="truncate text-subtle">{sb.narration}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* 6. Learning from Production Feedback (Section 8) */}
      {runs.length > 0 && (
        <Card className="p-6">
          <SectionTitle>{t.dnaLibrary.feedbackTitle}</SectionTitle>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label={tr("失败类型（拒绝 / 调优时填）", "Loại lỗi (nếu Từ chối / Cần cải tiến)", "Failure Type (when Rejecting / Tuning)")}>
              <select
                value={failureType}
                onChange={(e) => setFailureType(e.target.value)}
                className={inputClass}
              >
                <option value="PACING_TOO_SLOW">{tr("节奏过慢（收紧镜头时长）", "PACING_TOO_SLOW (Siết thời lượng cảnh)", "PACING_TOO_SLOW (Tighten shot duration)")}</option>
                <option value="CHARACTER_DRIFT">{tr("角色漂移（限制链式续接）", "CHARACTER_DRIFT (Giới hạn nối chuỗi)", "CHARACTER_DRIFT (Cap chained continuations)")}</option>
                <option value="BACKGROUND_FLICKER">{tr("背景闪烁（锁定三脚架与画布）", "BACKGROUND_FLICKER (Khóa tripod & canvas)", "BACKGROUND_FLICKER (Lock tripod & canvas)")}</option>
                <option value="TEXT_LEGIBILITY_LOW">{tr("文字可读性低（提高对比度与字号）", "TEXT_LEGIBILITY_LOW (Tăng tương phản & px)", "TEXT_LEGIBILITY_LOW (Boost contrast & px)")}</option>
                <option value="CAMERA_MOTION_UNSTABLE">{tr("镜头运动不稳（限制运动幅度）", "CAMERA_MOTION_UNSTABLE (Hạn chế chuyển động)", "CAMERA_MOTION_UNSTABLE (Restrict moves)")}</option>
              </select>
            </Field>
            <Field label={tr("Owner 反馈备注", "Nhận xét của Chủ dự án", "Owner Feedback Note")}>
              <input
                type="text"
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder={tr("记录生产观察…", "Ghi chú chất lượng thực tế...", "Record production observation...")}
                className={inputClass}
              />
            </Field>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => handleSubmitFeedback("ACCEPTED")}>
              <ThumbsUp /> {tr("记录「已接受」的生成", "Chấp nhận Bản Sinh (ACCEPTED)", "Record ACCEPTED Generation")}
            </Button>
            <Button size="sm" variant="danger" disabled={busy} onClick={() => handleSubmitFeedback("REJECTED")}>
              <ThumbsDown />{" "}
              {tr("拒绝并提出候选修订（保留 ACTIVE）", "Từ chối & Sinh Bản Sửa Ứng viên (Không ghi đè bản ACTIVE)", "Reject & Propose Candidate Revision (Preserves ACTIVE)")}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
