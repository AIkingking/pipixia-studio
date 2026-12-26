<div align="center">

# 🦐 皮皮虾 · AI 短视频工坊

**本地部署、全中文界面的 AI 短视频创作流水线**

输入一个想法，得到一条成片：按赛道生成脚本、角色一致性、分镜导演、逐镜头生成、字幕合成 MP4，并自动切出 3 条可直接发布的竖屏短视频。支持 **中文 / English / Tiếng Việt / ไทย / Bahasa Melayu** 五种界面语言。

[Studio 文档](moonreel-studio/README.md) · [架构说明](moonreel-studio/docs/ARCHITECTURE.md) · [参与贡献](CONTRIBUTING.md)

</div>

## 这是什么

皮皮虾是基于开源项目 **MoonReel**（MIT，作者 siri2moon）二次开发的本地化衍生版本，面向中文用户重新设计了品牌、界面、语言与配色：

- **五语界面**：中文、英文、越南语、泰语、马来语，可随时在侧栏一键切换。
- **原创视觉**：石墨深色专业主题、橙色品牌强调、购物袋 + 虾的原创 Logo 与站点图标。
- **全链路工作台**：赛道管理 → 新建项目 → AI 脚本与分镜 → 导演工作室 → 提示词与服务商 → 后期与批量 → 质检与发布 → 视频 DNA 库 → 视频智能解析。
- **多账号顺序调用**：muse.ai 账号池按加入顺序优先使用，单个账号视频额度冷却后自动切换到下一个。
- **完整多语言**：界面文案、按钮、下拉选项、状态标签、示例内容均有中文与东南亚语言版本。

## 目录结构

| 目录 | 说明 |
| --- | --- |
| [`moonreel-studio`](moonreel-studio) | Web 工作台：Next.js 16、PostgreSQL、pg-boss、FFmpeg，通过 muse2api 调用视频生成 |
| [`docs`](docs) | 项目文档与截图 |

## 快速开始

完整步骤见 **[moonreel-studio/README.md](moonreel-studio/README.md)**。简要流程：

```bash
cd moonreel-studio
cp .env.example .env   # 填入数据库地址与 muse2api 地址
corepack pnpm install
corepack pnpm db:push
corepack pnpm dev      # http://localhost:3000
corepack pnpm worker   # 另开终端启动任务 worker
```

> [!IMPORTANT]
> 视频生成经由 [muse2api](https://github.com/bynne2602/muse2api)（MIT，非官方桥接）使用你的 muse.ai 账号会话 Cookie。请使用备用账号，切勿提交 Cookie 或 `.env` 文件。

## 算力来源

- **脚本 / 文案 / 分镜**：本地规则引擎，可选接入云端大模型。
- **视频 / 图片生成**：本机 muse2api 桥接你的 muse.ai 账号额度；可选连接本地 ComfyUI。
- **渲染与后期**：本机 FFmpeg / sharp，纯本地 CPU 处理。

## 文档

- [Studio README](moonreel-studio/README.md)：安装、配置、使用与排障
- [架构说明](moonreel-studio/docs/ARCHITECTURE.md)：数据模型、任务流水线、设计语言
- [Studio 模块](moonreel-studio/docs/STUDIO_MODULES.md)：视频智能解析、Video DNA、导演工作室、后期与质检
- [第三方声明](THIRD_PARTY_NOTICES.md)：内置代码与适配思路及其许可证
- [衍生说明](NOTICE.md)：本仓库与上游的关系

## 许可与致谢

本项目基于 [siri2moon/moonreel](https://github.com/siri2moon/moonreel) 衍生，遵循 **MIT License**，原始版权声明保留于 [`LICENSE`](LICENSE)。

- 视频生成桥接：[bynne2602/muse2api](https://github.com/bynne2602/muse2api)（MIT）
- 第三方组件与许可见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)
- 上游项目原作者与所有贡献者奠定了整个工作台的架构与能力，本衍生版本主要做了中文化、多语言、品牌视觉与账号调度方面的改动。

本项目与 Meta / Muse 无关联，也未获其背书。
