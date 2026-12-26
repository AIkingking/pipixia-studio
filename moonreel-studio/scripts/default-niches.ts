import type { niches } from "@/db/schema";

/**
 * 皮皮虾 自带的示例赛道。中文示例，可直接改。
 */
export const DEFAULT_NICHES: (typeof niches.$inferInsert)[] = [
  {
    slug: "personal-finance",
    thumbnailStyle: "boxed",
    thumbnailAccent: "#34D399",
    thumbnailBrand: "",
    icon: "💰",
    name: "个人理财",
    description: "给职场年轻人的实用金钱知识。",
    scriptInstructions: [
      "- 开场用一个让人一惊的数字或常见误区切入。",
      "- 每个场景只讲一个点，并给出具体的人民币例子。",
      "- 不承诺快速致富，不推荐具体股票或加密货币。",
      "- 结尾：请观众关注，获取下一条实用技巧。",
    ].join("\n"),
    tone: "亲切、清楚，像一位走过弯路的前辈",
    visualStyle: "clean modern 3D animation, soft warm lighting, pastel colors",
    sceneCount: 6,
    sceneSeconds: 10,
    language: "中文",
  },
  {
    slug: "did-you-know",
    thumbnailStyle: "impact",
    thumbnailAccent: "#FFD23F",
    thumbnailBrand: "",
    icon: "🔭",
    name: "冷知识",
    description: "关于科学、历史与世界的意外事实。",
    scriptInstructions: [
      "- 第一句用「你知道吗？」引出一个人难以置信的事实。",
      "- 简短解释为什么这是真的，只使用经过验证的信息。",
      "- 最后一个场景抛出问题，引导观众评论。",
    ].join("\n"),
    tone: "好奇、兴奋",
    visualStyle: "vibrant stylized 3D, cinematic lighting, rich detail",
    sceneCount: 5,
    sceneSeconds: 10,
    language: "中文",
  },
  {
    slug: "night-stories",
    thumbnailStyle: "cinematic",
    thumbnailAccent: "#9DB8FF",
    thumbnailBrand: "",
    icon: "🌙",
    name: "深夜故事",
    description: "轻悬疑 / 微惊悚，第一人称讲述。",
    scriptInstructions: [
      "- 按主线讲：场景 → 异常 → 高潮 → 开放结局。",
      "- 不写血腥，不写详细暴力。",
      "- 最后一个场景邀请观众在评论区猜结局。",
    ].join("\n"),
    tone: "低声细语、缓慢、紧张",
    visualStyle: "moody cinematic, low key lighting, blue and amber tones, light fog",
    sceneCount: 6,
    sceneSeconds: 10,
    language: "中文",
  },
  {
    slug: "ai-tech-tips",
    thumbnailStyle: "boxed",
    thumbnailAccent: "#FFC23D",
    thumbnailBrand: "",
    icon: "🤖",
    name: "AI 与科技技巧",
    description: "快速上手 AI 工具与马上能用的科技小技巧。",
    scriptInstructions: [
      "- 开场先讲具体好处（省多少时间 / 多少钱）。",
      "- 按顺序分步骤，每个场景讲一步。",
      "- 结尾：让观众收藏视频并关注。",
    ].join("\n"),
    tone: "有活力、自信、通俗易懂",
    visualStyle: "sleek futuristic office, neon accent lighting, crisp 3D render",
    sceneCount: 6,
    sceneSeconds: 10,
    language: "中文",
  },
];

export const DEFAULT_NICHE_SLUGS = new Set(DEFAULT_NICHES.map((n) => n.slug));
