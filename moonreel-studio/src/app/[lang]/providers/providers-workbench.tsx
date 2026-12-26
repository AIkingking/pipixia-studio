"use client";

import { useState } from "react";
import type { Locale } from "@/i18n/config";
import type {
  ComfyModelLicenseEntry,
  ComfyWorkflowTemplate,
  CompiledGenerationPacket,
  GenerationJobRecord,
  GenerationPacketVersionRecord,
  MusePromptGrammarRule,
  VerifiedProviderModelCapabilities,
} from "@/lib/generation/schema";
import { apiFetch } from "@/lib/client/api-fetch";
import { trHardcoded } from "@/i18n/hardcoded-tr";

interface PacketWithHistory {
  packet: CompiledGenerationPacket;
  versionHistory: GenerationPacketVersionRecord[];
}

interface ProvidersWorkbenchProps {
  lang: Locale;
  initialProfiles: VerifiedProviderModelCapabilities[];
  grammars: MusePromptGrammarRule[];
  initialPackets: PacketWithHistory[];
  initialJobs: GenerationJobRecord[];
  initialComfyTemplates: ComfyWorkflowTemplate[];
  comfyModelLicenses: ComfyModelLicenseEntry[];
}

const STATUS_ZH: Record<string, string> = {
  VERIFIED: "已验证",
  APPROVED: "已批准",
  COMPLETED: "已完成",
  DOCUMENTED: "有文档",
  COMPILED: "已编译",
  POLLING: "轮询中",
  UNVERIFIED: "未验证",
  EDITED_DRAFT: "已改草稿",
  PAUSED_QUOTA: "配额暂停",
  PENDING: "待处理",
  QUEUED: "排队中",
  RUNNING: "运行中",
  FAILED: "失败",
  CANCELLED: "已取消",
  DOC: "仅文档",
  BLOCKED: "已阻止",
  SUPPORTED: "支持",
  UNSUPPORTED: "不支持",
  PARTIAL: "部分支持",
  CONDITIONAL: "有条件支持",
  UNKNOWN: "未知",
};

function statusLabel(status: string, zh: boolean, locale = "zh") {
  if (locale === "th" || locale === "ms") {
    return trHardcoded(locale, STATUS_ZH[status] ?? status, status, status);
  }
  return zh ? (STATUS_ZH[status] ?? status) : status;
}

const GRAMMAR_TITLES_ZH: Record<string, string> = {
  "GRM-01-REFERENCE-SHEET-COMPOSITE": "单槽合成参考图架构",
  "GRM-02-MASTER-CHARACTER-LOCK": "逐字主角色身份锁定块",
  "GRM-03-MULTI-CLIP-CONTINUITY": "多片段接力与边界姿态连续性",
  "GRM-04-TIMED-ACTION-BLOCKS": "按秒分配的分段动作块",
  "GRM-05-CAMERA-INSTRUCTION": "景别-焦段-运镜-轴线摄影语法",
  "GRM-06-MOTION-I2V-SUBTRACTION": "图生视频静态描述减法原则",
  "GRM-07-AUDIO-DIALOGUE-POLICY": "前置音频与口型纪律",
  "GRM-08-FORMAT-ASPECT-LOCK": "画幅比例与 API 字符预算硬锁",
  "GRM-09-NEGATIVE-CONSTRAINTS": "六类具体失败模式抑制",
  "GRM-10-BEAT-TEMPO-EDITING": "BPM 节拍锁定与重拍剪辑同步",
  "GRM-11-CAUSAL-OPTICAL-REALISM": "因果物理机制与自然光学质感规则",
  "GRM-12-GENRE-TECHNIQUE-ADAPTATION": "按类型适配的视觉与节奏提示词",
};

function providerLabelZh(profileId: string, fallback: string) {
  if (profileId.startsWith("comfyui-external") && profileId.includes("wan")) return "ComfyUI 外部 GPU · Wan 2.1 视频（T2V / I2V）";
  if (profileId.startsWith("comfyui-external")) return "ComfyUI 外部 GPU 服务 · 关键帧（T2I / I2I）";
  if (profileId.startsWith("apimodels")) return "apimodels.app 商用网关（付费 · 已禁用）";
  if (profileId.startsWith("muse-web")) return "Muse 网页 / CLI（仅参考文档）";
  if (profileId.startsWith("mock")) return "本地确定性模拟（零额度彩排）";
  if (profileId.includes("v1.6.4") || profileId.includes("multi-ref")) return "Muse 多参考图桥接（muse2api v1.6.4 · 选用）";
  if (profileId.startsWith("muse2api")) return "Muse 视频生成（muse2api 自托管桥接）";
  return fallback;
}

function statusBadgeClass(status: string) {
  if (status === "VERIFIED" || status === "APPROVED" || status === "COMPLETED") {
    return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
  }
  if (status === "DOCUMENTED" || status === "COMPILED" || status === "POLLING") {
    return "bg-sky-500/15 text-sky-300 border-sky-500/30";
  }
  if (status === "UNVERIFIED" || status === "EDITED_DRAFT" || status === "PAUSED_QUOTA") {
    return "bg-amber-500/15 text-amber-300 border-amber-500/30";
  }
  return "bg-rose-500/15 text-rose-300 border-rose-500/30";
}

export function ProvidersWorkbench({
  lang,
  initialProfiles,
  grammars,
  initialPackets,
  initialJobs,
  initialComfyTemplates,
  comfyModelLicenses,
}: ProvidersWorkbenchProps) {
  const vi = lang === "vi";
  const zh = lang === "zh";
  const tr = (zhText: string, viText: string, enText: string) =>
    trHardcoded(lang, zhText, viText, enText);
  const [activeTab, setActiveTab] = useState<
    "INSPECTOR" | "CAPABILITIES" | "GRAMMARS" | "COMFYUI" | "JOBS"
  >("INSPECTOR");

  const [profiles] = useState(initialProfiles);
  const [packets, setPackets] = useState<PacketWithHistory[]>(initialPackets);
  const [jobs, setJobs] = useState<GenerationJobRecord[]>(initialJobs);
  const [comfyTemplates, setComfyTemplates] = useState(initialComfyTemplates);

  const [selectedProfileId, setSelectedProfileId] = useState("muse2api:muse-spark-v1.5");
  const [shotId, setShotId] = useState("shot_01_compass");
  const [aspectRatio, setAspectRatio] = useState<"9:16" | "16:9" | "1:1">("9:16");
  const [durationSec, setDurationSec] = useState(6);
  const [styleEngine, setStyleEngine] = useState("CINEMATIC_ENGINE");
  const [visualSummary, setVisualSummary] = useState(() =>
    tr(
      "阿明俯身面向胡桃木书桌，用右手拇指拨开黄铜罗盘的盖子，望向雨痕斑驳的窗户",
      "Minh leans toward the walnut study desk, unlatches the brass compass lid with his right thumb, and glances toward the rain-streaked window",
      "Minh leans toward the walnut study desk, unlatches the brass compass lid with his right thumb, and glances toward the rain-streaked window",
    ),
  );
  const [primaryMotion, setPrimaryMotion] = useState(() =>
    tr(
      "阿明用右手拇指拨开黄铜罗盘盖（0-2.5 秒），指针在灯光映照玻璃时稳定指向北方（2.5-4.5 秒），他抬眼望向雨窗并保持静止（4.5-6.0 秒）",
      "Minh unlatches the brass compass lid with his right thumb (0-2.5s), needle settles north as lamplight glints off glass (2.5-4.5s), he raises gaze toward rain window and holds still (4.5-6.0s)",
      "Minh unlatches the brass compass lid with his right thumb (0-2.5s), needle settles north as lamplight glints off glass (2.5-4.5s), he raises gaze toward rain window and holds still (4.5-6.0s)",
    ),
  );
  const [refKeysText, setRefKeysText] = useState(
    "references/char_minh_sheet.png, references/env_study_desk.png",
  );
  const [requiresLastFrameLock, setRequiresLastFrameLock] = useState(true);
  const [requiresDeterministicSeed, setRequiresDeterministicSeed] = useState(false);

  const [selectedPacketId, setSelectedPacketId] = useState<string | null>(
    initialPackets[0]?.packet.packetId ?? null,
  );
  const [editPromptText, setEditPromptText] = useState(
    initialPackets[0]?.packet.normalizedPrompt ?? "",
  );
  const [editNegativesText, setEditNegativesText] = useState(
    initialPackets[0]?.packet.negativeConstraints.compiledNegativeString ?? "",
  );
  const [editReason, setEditReason] = useState("");

  const [comfyEndpoint, setComfyEndpoint] = useState("http://127.0.0.1:8188");
  const [comfyDiscovery, setComfyDiscovery] = useState<Record<string, unknown> | null>(null);
  const [workflowImportJson, setWorkflowImportJson] = useState("");
  const [workflowImportSlug, setWorkflowImportSlug] = useState("comfy-custom-keyframe");

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedPacketEntry =
    packets.find((p) => p.packet.packetId === selectedPacketId) ?? packets[0] ?? null;

  async function refreshState() {
    const res = await apiFetch("/api/generation");
    const data = (await res.json()) as {
      ok?: boolean;
      packets?: PacketWithHistory[];
      jobs?: GenerationJobRecord[];
      comfyTemplates?: ComfyWorkflowTemplate[];
    };
    if (data.ok) {
      if (data.packets) setPackets(data.packets);
      if (data.jobs) setJobs(data.jobs);
      if (data.comfyTemplates) setComfyTemplates(data.comfyTemplates);
    }
  }

  async function handleCompileShot() {
    setBusy(true);
    setFeedback(null);
    try {
      const referenceAssetKeys = refKeysText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await apiFetch("/api/generation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "compile_shot",
          providerProfileId: selectedProfileId,
          shotId,
          aspectRatio,
          durationSec,
          styleEngine,
          visualSummary,
          primaryMotion,
          referenceAssetKeys,
          requiresLastFrameLock,
          requiresDeterministicSeed,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        videoPacket?: CompiledGenerationPacket;
      };
      if (!data.ok) throw new Error(data.error ?? tr("编译失败", "Biên dịch thất bại", "Compilation failed"));
      await refreshState();
      if (data.videoPacket) {
        setSelectedPacketId(data.videoPacket.packetId);
        setEditPromptText(data.videoPacket.normalizedPrompt);
        setEditNegativesText(data.videoPacket.negativeConstraints.compiledNegativeString);
      }
      setFeedback(
        tr(
          "已成功编译 19 段 KEYFRAME + VIDEO 双包！",
          "Đã biên dịch thành công cặp gói KEYFRAME + VIDEO 19 mục!",
          "Compiled separate 19-section KEYFRAME + VIDEO packets!",
        ),
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleSavePromptEdit() {
    if (!selectedPacketEntry) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await apiFetch("/api/generation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "edit_packet",
          packetId: selectedPacketEntry.packet.packetId,
          normalizedPrompt: editPromptText,
          negativeConstraints: editNegativesText,
          editReason: editReason || "Manual studio inspection refinement",
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!data.ok) throw new Error(data.error ?? tr("保存失败", "Chỉnh sửa thất bại", "Edit failed"));
      await refreshState();
      setFeedback(
        tr(
          "已保存新的 Prompt 不可变版本（待审批）。",
          "Đã lưu phiên bản chỉnh sửa Prompt mới (chờ phê duyệt).",
          "Saved new immutable prompt version prior to approval.",
        ),
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleApprovePacket() {
    if (!selectedPacketEntry) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await apiFetch("/api/generation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "approve_packet",
          packetId: selectedPacketEntry.packet.packetId,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!data.ok) throw new Error(data.error ?? tr("审批失败", "Phê duyệt thất bại", "Approval failed"));
      await refreshState();
      setFeedback(
        tr("生成包已批准（APPROVED），可进入生产！", "Đã phê duyệt Gói Sinh tạo (APPROVED)!", "Packet marked APPROVED for production!"),
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitIdempotentJob(executeMockNow: boolean) {
    if (!selectedPacketEntry) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await apiFetch("/api/generation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit_job",
          packetId: selectedPacketEntry.packet.packetId,
          executeImmediately:
            executeMockNow && selectedPacketEntry.packet.providerId === "mock-deterministic",
          explicitUserApprovedProviderSwitch: true,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        deduplicated?: boolean;
        job?: GenerationJobRecord;
      };
      if (!data.ok) throw new Error(data.error ?? tr("任务提交失败", "Gửi Job thất bại", "Job submission failed"));
      await refreshState();
      setActiveTab("JOBS");
      setFeedback(
        data.deduplicated
          ? tr(
              `幂等保护已拦截重复提交（复用任务 ${data.job?.jobId.slice(0, 8)}）。`,
              `Đã chặn gửi trùng Idempotent (giữ nguyên Job ${data.job?.jobId.slice(0, 8)}).`,
              `Idempotency guard prevented duplicate job (reused ${data.job?.jobId.slice(0, 8)}).`,
            )
          : tr(
              `已提交任务 ${data.job?.jobId.slice(0, 8)}（${statusLabel(data.job?.status ?? "", true)}）。`,
              `Đã ghi sổ Job ${data.job?.jobId.slice(0, 8)} (${data.job?.status}).`,
              `Submitted job ${data.job?.jobId.slice(0, 8)} (${data.job?.status}).`,
            ),
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleJobAction(jobId: string, action: "cancel_job" | "regenerate_shot") {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await apiFetch("/api/generation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, jobId }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!data.ok) throw new Error(data.error ?? tr("任务操作失败", "Thao tác Job thất bại", "Job action failed"));
      await refreshState();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleTestComfyConnection() {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await apiFetch("/api/generation/comfyui", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test_connection", baseUrl: comfyEndpoint }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        discovery?: Record<string, unknown>;
        error?: string;
      };
      if (!data.ok) throw new Error(data.error ?? tr("连接测试失败", "Lỗi kiểm tra kết nối", "Connection test error"));
      setComfyDiscovery(data.discovery ?? null);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleImportComfyWorkflow() {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await apiFetch("/api/generation/comfyui", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "import_workflow",
          templateSlug: workflowImportSlug,
          name: workflowImportSlug,
          packetKind: "KEYFRAME",
          workflowJson: workflowImportJson,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!data.ok) throw new Error(data.error ?? tr("工作流未通过允许列表校验", "Workflow bị từ chối bởi allowlist", "Workflow rejected by allowlist"));
      await refreshState();
      setFeedback(
        tr(
          "ComfyUI 工作流已通过节点允许列表校验并保存！",
          "Workflow ComfyUI đã vượt qua kiểm định Allowlist và lưu thành công!",
          "ComfyUI workflow passed node allowlist validation and saved!",
        ),
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
        {(
          [
            ["INSPECTOR", tr("1. 提示词编译与检查", "1. Biên dịch & Kiểm định Prompt", "1. Prompt Compiler & Inspector")],
            ["CAPABILITIES", tr("2. 21 维能力矩阵", "2. Ma trận Năng lực 21 Chiều", "2. 21-Dim Capability Registry")],
            ["GRAMMARS", tr("3. 12 条 Muse 提示词语法", "3. 12 Ngữ pháp Prompt Muse", "3. 12 Muse Prompt Grammars")],
            ["COMFYUI", tr("4. 外部 ComfyUI GPU 适配器", "4. Cầu nối ComfyUI GPU Ngoài", "4. External ComfyUI Adapter")],
            ["JOBS", tr(`5. 可靠任务账本（${jobs.length}）`, `5. Sổ cái Job Tin cậy (${jobs.length})`, `5. Reliability Job Ledger (${jobs.length})`)],
          ] as const
        ).map(([tabKey, label]) => (
          <button
            key={tabKey}
            type="button"
            onClick={() => setActiveTab(tabKey)}
            className={`rounded-xl border px-4 py-2 text-xs font-semibold transition ${
              activeTab === tabKey
                ? "border-gold/60 bg-gold/15 text-gold-light"
                : "border-white/10 bg-white/[0.03] text-muted hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="border-gold/30 bg-gold/10 text-gold-light rounded-xl border px-4 py-3 text-xs">
          {feedback}
        </div>
      )}

      {activeTab === "INSPECTOR" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5 lg:col-span-5">
            <h2 className="font-serif text-lg">
              {tr("镜头生成包编译器（Muse 优先）", "Trình biên dịch Gói Keyframe & Video", "Shot Packet Compiler (Muse-First)")}
            </h2>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="text-muted">{tr("服务商与模型配置", "Nhà cung cấp & Mô hình", "Provider & Model Profile")}</span>
                <select
                  value={selectedProfileId}
                  onChange={(e) => setSelectedProfileId(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs"
                >
                  {profiles
                    .filter((p) => p.isCallable)
                    .map((p) => (
                      <option key={p.profileId} value={p.profileId}>
                        {zh ? providerLabelZh(p.profileId, p.displayName) : p.displayName} {p.isDefault ? tr("（默认）", "(MẶC ĐỊNH)", "(DEFAULT)") : ""}
                      </option>
                    ))}
                </select>
              </label>

              <div className="grid grid-cols-3 gap-2">
                <label className="block space-y-1">
                  <span className="text-muted">{tr("镜头 ID", "Shot ID", "Shot ID")}</span>
                  <input
                    value={shotId}
                    onChange={(e) => setShotId(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-muted">{tr("画幅比例", "Tỷ lệ", "Aspect")}</span>
                  <select
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value as "9:16" | "16:9" | "1:1")}
                    className="w-full rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5"
                  >
                    <option value="9:16">9:16 (720x1280)</option>
                    <option value="16:9">16:9 (1280x720)</option>
                    <option value="1:1">1:1 (1024x1024)</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-muted">{tr("时长（秒）", "Thời lượng (s)", "Duration (s)")}</span>
                  <input
                    type="number"
                    min={2}
                    max={30}
                    value={durationSec}
                    onChange={(e) => setDurationSec(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-muted">{tr("风格引擎", "Động cơ Phong cách", "Style Engine")}</span>
                <select
                  value={styleEngine}
                  onChange={(e) => setStyleEngine(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-1.5"
                >
                  <option value="CINEMATIC_ENGINE">{tr("电影级引擎（CINEMATIC_ENGINE）", "CINEMATIC_ENGINE", "CINEMATIC_ENGINE")}</option>
                  <option value="HAND_DRAWN_ENGINE">{tr("手绘引擎（HAND_DRAWN_ENGINE · 纸色 #F8F6EF）", "HAND_DRAWN_ENGINE (#F8F6EF)", "HAND_DRAWN_ENGINE (#F8F6EF)")}</option>
                  <option value="STICKMAN_ENGINE">{tr("火柴人引擎（STICKMAN_ENGINE · 2D 赛璐珞）", "STICKMAN_ENGINE (2D Cel)", "STICKMAN_ENGINE (2D Cel)")}</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-muted">{tr("静态画面摘要（关键帧）", "Mô tả Cảnh tĩnh (Keyframe)", "Static Visual Summary (Keyframe)")}</span>
                <textarea
                  rows={3}
                  value={visualSummary}
                  onChange={(e) => setVisualSummary(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-black/40 p-2.5"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-muted">{tr("按秒动作序列（图生视频 I2V）", "Diễn biến Chuyển động theo Giây (I2V Motion)", "Timed Motion Sequence (I2V)")}</span>
                <textarea
                  rows={3}
                  value={primaryMotion}
                  onChange={(e) => setPrimaryMotion(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-black/40 p-2.5"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-muted">{tr("参考素材键（逗号分隔）", "Tài sản Tham chiếu (phân cách dấu phẩy)", "Reference Asset Keys (comma-separated)")}</span>
                <input
                  value={refKeysText}
                  onChange={(e) => setRefKeysText(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5"
                />
              </label>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={requiresLastFrameLock}
                    onChange={(e) => setRequiresLastFrameLock(e.target.checked)}
                  />
                  <span>{tr("要求锁定尾帧", "Yêu cầu khóa Last-Frame", "Request Last-Frame Lock")}</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={requiresDeterministicSeed}
                    onChange={(e) => setRequiresDeterministicSeed(e.target.checked)}
                  />
                  <span>{tr("要求锁定随机种子", "Yêu cầu khóa Seed", "Request Seed Lock")}</span>
                </label>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleCompileShot}
                className="bg-gold text-background hover:bg-gold-light w-full rounded-xl px-4 py-2.5 text-xs font-bold transition disabled:opacity-50"
              >
                {tr(
                  "编译 KEYFRAME & VIDEO 双包（19 段）",
                  "Biên dịch Gói KEYFRAME & VIDEO (19 Mục)",
                  "Compile Separate KEYFRAME & VIDEO Packets",
                )}
              </button>
            </div>

            <div className="space-y-2 border-t border-white/10 pt-4">
              <p className="text-muted text-xs font-semibold uppercase">
                {tr(`已编译的生成包（${packets.length}）`, `Danh sách Gói đã biên dịch (${packets.length})`, `Compiled Packets (${packets.length})`)}
              </p>
              <div className="max-h-64 space-y-1.5 overflow-y-auto">
                {packets.map(({ packet }) => (
                  <button
                    key={packet.packetId}
                    type="button"
                    onClick={() => {
                      setSelectedPacketId(packet.packetId);
                      setEditPromptText(packet.normalizedPrompt);
                      setEditNegativesText(packet.negativeConstraints.compiledNegativeString);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                      selectedPacketEntry?.packet.packetId === packet.packetId
                        ? "border-gold/50 bg-gold/10"
                        : "border-white/10 bg-black/20 hover:bg-white/[0.04]"
                    }`}
                  >
                    <div>
                      <span className="font-mono font-semibold">{packet.shotId}</span>
                      <span className="text-muted ml-2">
                        [{packet.packetKind} · v{packet.versionNumber}]
                      </span>
                    </div>
                    <span className={`rounded border px-1.5 py-0.5 text-[10px] ${statusBadgeClass(packet.status)}`}>
                      {statusLabel(packet.status, zh, lang)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5 lg:col-span-7">
            {selectedPacketEntry ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <h3 className="font-serif text-lg">
                      {selectedPacketEntry.packet.shotId} · {selectedPacketEntry.packet.packetKind}{" "}
                      <span className="text-gold text-xs font-mono">
                        v{selectedPacketEntry.packet.versionNumber}
                      </span>
                    </h3>
                    <p className="text-muted text-xs">
                      {tr("服务商：", "Nhà cung cấp: ", "Provider: ")}
                      <span className="font-mono">{selectedPacketEntry.packet.providerProfileId}</span> ·{" "}
                      {selectedPacketEntry.packet.format.aspectRatio} (
                      {selectedPacketEntry.packet.format.targetWidth}x
                      {selectedPacketEntry.packet.format.targetHeight}) ·{" "}
                      {selectedPacketEntry.packet.estimatedRequirements.promptCharCount}/
                      {selectedPacketEntry.packet.estimatedRequirements.maxPromptCharBudget}{" "}
                      {tr("字符", "ký tự", "chars")} · {tr("预计", "Ước tính", "Est.")}{" "}
                      {selectedPacketEntry.packet.estimatedRequirements.estimatedWallTimeSeconds}s
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleApprovePacket}
                      className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200"
                    >
                      {tr("批准此生成包", "Phê duyệt Prompt", "Approve Packet")}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSubmitIdempotentJob(true)}
                      className="border-gold/50 bg-gold/15 text-gold-light rounded-lg border px-3 py-1.5 text-xs font-semibold"
                    >
                      {tr("提交幂等任务", "Gửi Job Idempotent", "Dispatch Idempotent Job")}
                    </button>
                  </div>
                </div>

                {selectedPacketEntry.packet.capabilityWarnings.length > 0 && (
                  <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs">
                    <p className="font-semibold text-amber-200">
                      {tr(
                        "能力限制警告与 Muse 优先兼容方案",
                        "Cảnh báo Giới hạn Năng lực & Giải pháp Tương thích Muse-First",
                        "Capability Warnings & Muse-First Compatible Techniques",
                      )}
                    </p>
                    {selectedPacketEntry.packet.capabilityWarnings.map((w) => (
                      <div key={w.code} className="space-y-1 border-t border-amber-500/20 pt-2">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-amber-100">{w.requestedFeature}</span>
                          <span className={`rounded border px-1.5 py-0.5 text-[10px] ${statusBadgeClass(w.epistemicStatus)}`}>
                            {statusLabel(w.epistemicStatus, zh, lang)}
                          </span>
                        </div>
                        <p className="text-amber-100/80">{w.explanation}</p>
                        <p className="text-emerald-300">
                          ✓ {tr("选用兼容技术：", "Kỹ thuật tương thích đã chọn:", "Compatible technique:")}{" "}
                          <span className="font-mono">{w.selectedCompatibleTechnique}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-1">
                    <p className="text-muted text-[11px] font-semibold uppercase">
                      {tr("原始提示词（模型无关）", "Raw Prompt (Trước Trừ Tĩnh I2V)", "Raw Model-Agnostic Prompt")}
                    </p>
                    <pre className="max-h-52 overflow-auto rounded-xl border border-white/10 bg-black/50 p-3 font-mono text-[11px] whitespace-pre-wrap text-slate-300">
                      {selectedPacketEntry.packet.rawPrompt}
                    </pre>
                  </div>
                  <div className="space-y-1">
                    <p className="text-gold text-[11px] font-semibold uppercase">
                      {tr(
                        "标准化服务商提示词（批准前可编辑）",
                        "Normalized Prompt (Chỉnh sửa trước khi Duyệt)",
                        "Normalized Provider Prompt (Editable Before Approval)",
                      )}
                    </p>
                    <textarea
                      rows={9}
                      value={editPromptText}
                      onChange={(e) => setEditPromptText(e.target.value)}
                      className="border-gold/30 w-full rounded-xl border bg-black/60 p-3 font-mono text-[11px] text-amber-50"
                    />
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <label className="block space-y-1 text-xs">
                    <span className="text-muted">
                      {tr("已编译的负面约束（6 类）", "Ràng buộc Phủ định (6 Nhóm)", "Compiled Negative Constraints (6 Categories)")}
                    </span>
                    <input
                      value={editNegativesText}
                      onChange={(e) => setEditNegativesText(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 font-mono text-[11px]"
                    />
                  </label>
                  <div className="flex items-end gap-2">
                    <input
                      placeholder={tr("修改说明…", "Lý do chỉnh sửa...", "Edit note...")}
                      value={editReason}
                      onChange={(e) => setEditReason(e.target.value)}
                      className="flex-1 rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSavePromptEdit}
                      className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/15"
                    >
                      {tr("保存修改", "Lưu Bản sửa", "Save Edit")}
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 rounded-xl border border-white/10 bg-black/30 p-3.5 text-xs md:grid-cols-3">
                  <div>
                    <p className="text-muted font-semibold">{tr("参考素材策略", "Tài sản Tham chiếu", "Reference Strategy")}</p>
                    <p className="font-mono text-[11px] text-sky-300">
                      {selectedPacketEntry.packet.referenceAssets.strategy}
                    </p>
                    <p className="text-muted mt-1 truncate font-mono text-[10px]">
                      {selectedPacketEntry.packet.referenceAssets.attachedKeys.join(", ") || tr("无", "không", "none")}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted font-semibold">{tr("运动与对白策略", "Chế độ Chuyển động & Âm thanh", "Motion & Dialogue Policy")}</p>
                    <p className="font-mono text-[11px] text-emerald-300">
                      {selectedPacketEntry.packet.motion.mode}
                    </p>
                    <p className="text-muted mt-1 font-mono text-[10px]">
                      {selectedPacketEntry.packet.dialogueOrSilencePolicy.policy}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted font-semibold">
                      {tr(
                        `版本历史（${selectedPacketEntry.versionHistory.length}）`,
                        `Lịch sử Phiên bản (${selectedPacketEntry.versionHistory.length})`,
                        `Version History (${selectedPacketEntry.versionHistory.length})`,
                      )}
                    </p>
                    {selectedPacketEntry.versionHistory.slice(-3).map((vh) => (
                      <p key={vh.versionNumber} className="text-muted truncate text-[10px]">
                        v{vh.versionNumber} · {vh.editedBy}: {vh.editReason}
                      </p>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <p className="text-muted py-12 text-center text-sm">
                {tr(
                  "在左侧点击「编译」生成第一组 KEYFRAME & VIDEO 生成包后即可在此查看。",
                  "Nhấn Biên dịch ở cột trái để tạo cặp gói KEYFRAME & VIDEO đầu tiên.",
                  "Compile a shot on the left to inspect its 19-section KEYFRAME & VIDEO packets.",
                )}
              </p>
            )}
          </div>
        </div>
      )}

      {activeTab === "CAPABILITIES" && (
        <div className="grid gap-4 md:grid-cols-2">
          {profiles.map((p) => (
            <div key={p.profileId} className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-serif text-base">{zh ? providerLabelZh(p.profileId, p.displayName) : p.displayName}</h3>
                  <p className="text-muted font-mono text-[11px]">{p.profileId}</p>
                </div>
                <span
                  className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                    p.isDefault
                      ? "border-gold/50 bg-gold/15 text-gold-light"
                      : p.isCallable
                        ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                        : "border-rose-500/30 bg-rose-500/15 text-rose-300"
                  }`}
                >
                  {p.isDefault
                    ? tr("默认（MUSE 优先）", "MẶC ĐỊNH (MUSE-FIRST)", "DEFAULT (MUSE-FIRST)")
                    : p.isCallable
                      ? tr("可调用", "CÓ THỂ GỌI", "CALLABLE")
                      : tr("仅文档 / 已禁用", "TÀI LIỆU / CHẶN", "DOC / BLOCKED")}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                {(() => {
                  const yesNo = (b: boolean) => (b ? tr("是", "CÓ", "YES") : tr("否", "KHÔNG", "NO"));
                  const rows: Array<[string, string]> = [
                    [tr("文生图 / 图生图", "T2I / I2I", "T2I / I2I"), `${statusLabel(p.textToImage.status, zh, lang)} / ${statusLabel(p.imageToImage.status, zh, lang)}`],
                    [tr("文生视频 / 图生视频", "T2V / I2V", "T2V / I2V"), `${statusLabel(p.textToVideo.status, zh, lang)} / ${statusLabel(p.imageToVideo.status, zh, lang)}`],
                    [tr("首帧", "First-Frame", "First-Frame"), `${yesNo(p.firstFrameSupport.supported)} (${statusLabel(p.firstFrameSupport.status, zh, lang)})`],
                    [tr("尾帧", "Last-Frame", "Last-Frame"), `${yesNo(p.lastFrameSupport.supported)} (${statusLabel(p.lastFrameSupport.status, zh, lang)})`],
                    [tr("最多参考图", "Max Ref Images", "Max Ref Images"), `${p.multipleReferenceImages.maxCount} (${statusLabel(p.multipleReferenceImages.status, zh, lang)})`],
                    [tr("最长片段时长", "Max Clip Duration", "Max Clip Duration"), `${p.maxClipDuration.maxSeconds}s (${statusLabel(p.maxClipDuration.status, zh, lang)})`],
                    [tr("随机种子", "Seeds", "Seeds"), `${yesNo(p.seeds.supported)} (${statusLabel(p.seeds.status, zh, lang)})`],
                    [
                      tr("负面提示词", "Negatives", "Negatives"),
                      p.negativePrompts.nativeFieldSupported ? tr("原生字段", "Trường gốc", "Native Field") : tr("内联 Avoid:", "Inline Avoid:", "Inline Avoid:"),
                    ],
                    [tr("原生对白", "Native Dialogue", "Native Dialogue"), `${yesNo(p.nativeDialogue.supported)} (${statusLabel(p.nativeDialogue.status, zh, lang)})`],
                    [tr("强制取消", "Hard Cancel", "Hard Cancel"), p.cancellation.hardServerCancelSupported ? yesNo(true) : tr("排队 / 中止", "Hàng đợi / Hủy", "Queue / Abort")],
                  ];
                  return rows.map(([k, v]) => (
                    <div key={k} className="flex justify-between rounded bg-black/30 px-2.5 py-1">
                      <span className="text-muted">{k}</span>
                      <span className="font-mono">{v}</span>
                    </div>
                  ));
                })()}
              </div>
              <p className="text-muted text-[11px]">{p.rateAndQuotaLimitations.notes}</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === "GRAMMARS" && (
        <div className="grid gap-4 md:grid-cols-2">
          {grammars.map((g) => (
            <div key={g.grammarId} className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-gold font-mono text-[11px] font-semibold">{g.grammarId}</span>
                <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300">
                  {g.provenance.classification} · {tr("零逐字创作者提示词", "0 Prompt Nguyên văn", "0 Verbatim Creator Prompts")}
                </span>
              </div>
              <h3 className="font-serif text-base">
                {tr(GRAMMAR_TITLES_ZH[g.grammarId] ?? g.titleEn, g.titleVi, g.titleEn)}
              </h3>
              <pre className="overflow-x-auto rounded-lg border border-white/10 bg-black/40 p-2.5 font-mono text-[11px] whitespace-pre-wrap text-amber-100">
                {g.structuralSyntaxTemplate}
              </pre>
              <ul className="text-muted list-disc space-y-1 pl-4">
                {g.invariantRules.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              <p className="text-[11px] text-sky-300">muse2api: {g.muse2ApiCompatibilityNote}</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === "COMFYUI" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-xs">
            <h2 className="font-serif text-lg">
              {tr(
                "外部 ComfyUI 服务连接与 GPU 资源发现",
                "Kiểm tra Kết nối & Khám phá Tài nguyên GPU ComfyUI Ngoài",
                "External ComfyUI Service Connection & GPU Resource Discovery",
              )}
            </h2>
            <p className="text-muted">
              {tr(
                "通过独立 HTTP REST 边界集成（不将 GPL-3.0 代码合入 Next.js，不自动安装自定义节点）。",
                "Tích hợp qua biên HTTP REST độc lập (không trộn mã GPL-3.0 vào Next.js, không tự cài custom node).",
                "Isolated external HTTP boundary (zero GPL-3.0 code merged in-process; zero automatic custom-node installation).",
              )}
            </p>
            <div className="flex gap-2">
              <input
                value={comfyEndpoint}
                onChange={(e) => setComfyEndpoint(e.target.value)}
                className="flex-1 rounded-lg border border-white/15 bg-black/40 px-3 py-2 font-mono"
              />
              <button
                type="button"
                disabled={busy}
                onClick={handleTestComfyConnection}
                className="bg-gold text-background rounded-lg px-4 py-2 font-bold"
              >
                {tr("测试连接", "Kiểm tra Kết nối", "Test Connection")}
              </button>
            </div>
            {comfyDiscovery && (
              <pre className="max-h-56 overflow-auto rounded-xl border border-white/10 bg-black/50 p-3 font-mono text-[11px]">
                {JSON.stringify(comfyDiscovery, null, 2)}
              </pre>
            )}

            <div className="space-y-2 border-t border-white/10 pt-4">
              <p className="font-semibold">
                {tr("导入工作流 JSON（强制节点允许列表校验）", "Nhập Workflow JSON (Kiểm định Allowlist Node)", "Import Workflow JSON (Node Allowlist Enforced)")}
              </p>
              <input
                value={workflowImportSlug}
                onChange={(e) => setWorkflowImportSlug(e.target.value)}
                placeholder="workflow-slug"
                className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 font-mono"
              />
              <textarea
                rows={5}
                value={workflowImportJson}
                onChange={(e) => setWorkflowImportJson(e.target.value)}
                placeholder='{"1": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": "sd_xl_base_1.0.safetensors"}}}'
                className="w-full rounded-lg border border-white/15 bg-black/40 p-2.5 font-mono text-[11px]"
              />
              <button
                type="button"
                disabled={busy || !workflowImportJson.trim()}
                onClick={handleImportComfyWorkflow}
                className="rounded-lg border border-white/20 bg-white/10 px-4 py-2 font-semibold disabled:opacity-40"
              >
                {tr("校验允许列表并保存工作流", "Kiểm định Allowlist & Lưu Workflow", "Validate Allowlist & Import Workflow")}
              </button>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-xs">
            <h2 className="font-serif text-lg">
              {tr(
                "已验证的工作流模板与独立模型权重许可登记",
                "Khuôn mẫu Workflow Đã Kiểm định & Sổ Giấy phép Trọng số Mô hình",
                "Validated Workflow Templates & Separate Model License Registry",
              )}
            </h2>
            <div className="space-y-2">
              {comfyTemplates.map((tpl) => (
                <div key={tpl.templateSlug} className="rounded-xl border border-white/10 bg-black/30 p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{tpl.name}</span>
                    <span className="text-gold font-mono text-[10px]">{tpl.packetKind}</span>
                  </div>
                  <p className="text-muted mt-1">{tpl.description}</p>
                  <p className="mt-1 font-mono text-[10px] text-emerald-300">
                    {tr("节点：", "Nodes: ", "Nodes: ")}{tpl.requiredNodes.join(", ")}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-white/10 pt-3">
              <p className="font-semibold">
                {tr("模型权重许可（与 GPL-3.0 分开记录）", "Giấy phép Trọng số Mô hình (Tách biệt khỏi GPL-3.0)", "Model Weights Licenses (Documented Separately)")}
              </p>
              {comfyModelLicenses.map((lic) => (
                <div key={lic.modelFilenamePattern} className="rounded-lg border border-white/10 bg-black/25 p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{lic.family}</span>
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] ${
                        lic.commercialUseAllowed
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                          : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                      }`}
                    >
                      {lic.spdxOrLicenseName}
                    </span>
                  </div>
                  <p className="text-muted mt-0.5 text-[11px]">{lic.notes}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "JOBS" && (
        <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-xs">
          <h2 className="font-serif text-lg">
            {tr(
              "幂等与可检查点的生成任务账本（幂等键 · 断点任务 ID · 额度保护）",
              "Sổ cái Job Sinh tạo (Idempotency · Checkpoint Task ID · Bảo vệ Quota)",
              "Idempotent & Checkpointed Generation Job Ledger",
            )}
          </h2>
          {jobs.length === 0 ? (
            <p className="text-muted py-8 text-center">
              {tr("尚未提交任何生成任务。", "Chưa có Job nào được gửi.", "No generation jobs submitted yet.")}
            </p>
          ) : (
            <div className="space-y-2">
              {jobs.map((job) => (
                <div
                  key={job.jobId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 p-3.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold">{job.shotId}</span>
                      <span className="text-muted font-mono">
                        [{job.packetKind} · regen#{job.regenerationSeq}]
                      </span>
                      <span className={`rounded border px-2 py-0.5 text-[10px] ${statusBadgeClass(job.status)}`}>
                        {statusLabel(job.status, zh, lang)}
                      </span>
                    </div>
                    <p className="text-muted font-mono text-[10px]">
                      {tr("服务商：", "Nhà cung cấp: ", "Provider: ")}{job.providerId} · {tr("任务 ID：", "TaskID: ", "TaskID: ")}
                      {job.providerTaskId ?? tr("等待中", "chờ", "pending")} · {tr("检查点：", "Checkpoint: ", "Checkpoint: ")}
                      {statusLabel(job.checkpointStage, zh, lang)} · {tr("幂等键：", "Idempotency: ", "Idempotency: ")}
                      {job.idempotencyKey.slice(0, 14)}...
                    </p>
                    {job.outputArtifactKey && (
                      <p className="font-mono text-[10px] text-emerald-300">
                        {tr("产出文件：", "Artifact: ", "Artifact: ")}{job.outputArtifactKey} ({job.artifactValidation?.width}x
                        {job.artifactValidation?.height})
                      </p>
                    )}
                    {job.lastErrorMessage && (
                      <p className="text-[11px] text-amber-300">
                        [{job.lastErrorCategory}] {job.lastErrorMessage}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {job.status !== "COMPLETED" && job.status !== "CANCELLED" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleJobAction(job.jobId, "cancel_job")}
                        className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-[11px] text-rose-200"
                      >
                        {tr("安全取消", "Hủy An toàn", "Safe Cancel")}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleJobAction(job.jobId, "regenerate_shot")}
                      className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-[11px]"
                    >
                      {tr("重新生成镜头", "Sinh lại Cảnh (Regen)", "Regenerate Shot")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
