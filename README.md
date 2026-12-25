# 🧅 onion-skills

把工程记录写成能核对的开发手记，再从一篇 Markdown 排出 X 横图和小红书竖图。

**[写手记](skills/writing/onion-devlog/SKILL.md) · [排图卡](skills/design/xiaohongshu-card-generator/SKILL.md) · [看示例原稿](examples/one-post.md) · [许可](LICENSE)**

| 分类 | 想做什么 | 数量 |
|---|---|---:|
| [工程开发](skills/engineering/) | 代码改动、任务交接、评审和项目文档 | 4 |
| [选题调研](skills/research/) | 收集线索、核对原话、找到选题角度 | 5 |
| [写作润色](skills/writing/) | 开发手记、长文、开场和短视频脚本 | 11 |
| [视觉排版](skills/design/) | 封面、流程图、图文卡片和公众号 HTML | 7 |
| [音视频制作](skills/video/) | 转录、配音、剪辑、字幕和渲染 | 9 |
| [发布分发](skills/publishing/) | 平台草稿、投稿和搜索展示 | 8 |

共 **44 项**。本仓提供 2 个自制 Skill，另有 42 个外部条目。外部链接指向核对过名称和路径的版本，实际使用请查看上游最新说明。目录收录不代表逐一实测。

## 同一段文字，换个画幅

下面是[示例原稿](examples/one-post.md)的第 3 页。横图把步骤移到右侧，竖图按阅读顺序往下排。点图可以看原尺寸。

<table>
<tr><th width="70%">X · 1600 × 900</th><th width="30%">小红书 · 1242 × 1660</th></tr>
<tr><td><a href="examples/x.png"><img src="examples/x.png" alt="X 横图，左侧是问题，右侧列出三条排版说明"></a></td><td><a href="examples/xhs.png"><img src="examples/xhs.png" alt="小红书竖图，相同文字改为从上到下排列"></a></td></tr>
</table>

## 只装用得上的那一个

在目标项目中运行，以下命令使用 [Skills CLI](https://github.com/vercel-labs/skills)。两个 Skill 相互独立。

**写手记** · [onion-devlog](skills/writing/onion-devlog/) 从日志中分清做了什么、测过什么、还有什么不确定。[查看输入和成稿](examples/devlog.md)。

```sh
npx skills add LiWeny16/onion-skills --skill onion-devlog -a codex
```

> 用 $onion-devlog 把这份测试记录写成一条中文 X 草稿。保留复现条件，另列一句目前还不能下的结论。

**排图卡** · [xiaohongshu-card-generator](skills/design/xiaohongshu-card-generator/) 将结构化 Markdown 和本地素材排成两套 PNG，附离线预览和素材清单。渲染需要下文的 Node 依赖、浏览器和中文字体。

```sh
npx skills add LiWeny16/onion-skills --skill xiaohongshu-card-generator -a codex
```

> 用 $xiaohongshu-card-generator 把这份笔记拆成封面和三页图卡。先保留原稿，另存排版稿，然后在本地输出两种画幅。

如果本机已有同名 Skill，先核对路径和版本。装好后按需重新打开会话。

## 直接跑示例

无需配置模型密钥。准备 Node.js 20 或更新版本，以及 Noto Sans SC 或微软雅黑。第一次装依赖和浏览器需要联网。下面从新的工作目录开始。

```sh
git clone https://github.com/LiWeny16/onion-skills.git
cd onion-skills/skills/design/xiaohongshu-card-generator
npm ci --ignore-scripts
npx playwright install chromium
node scripts/cards.mjs ../../../examples/one-post.md ../../../output/demo
```

已有 Chrome 时，可跳过下载浏览器，在运行最后一行前设置环境变量。PowerShell 用 `$env:ONIO_BROWSER = 'chrome'`，macOS / Linux 用 `export ONIO_BROWSER=chrome`。

打开仓库内的 `output/demo/index.html` 看全部 8 张图。PNG 分别在 `x/` 和 `xhs/`，`manifest.json` 记录尺寸和素材摘要。重跑请换新目录，例如 `output/demo-2`。

示例只支持[说明中的 Markdown 子集](skills/design/xiaohongshu-card-generator/SKILL.md)。`#` 写封面，`##` 换页，`>` 放提醒。修改署名时一并检查首行的 `brand`、`credit` 和 `disclosure`。仅处理自己信任且有权使用的文件。两个自制 Skill 都不负责登录或发布。

## 来源与许可

本仓原创内容采用 [MIT + NO CLAUDE · MITNC-1.0](LICENSE)，标识为 `LicenseRef-MITNC-1.0`。使用[上游保留的 1.0 文本](https://github.com/the-shop/mitnc/blob/v1.1/versions/MITNC-1.0/LICENSE)。该许可对特定主体有限制，属于源码可用许可（source-available），不符合 [OSI 开源定义第 5 条](https://opensource.org/osd)。独立用户的工具选择见第 2(c) 条。

外部目录只含链接和选用建议。上游 Skill、数据服务和 npm 依赖各自适用原许可，部分项目仅允许个人非商业使用。
