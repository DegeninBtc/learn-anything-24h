# Learn Anything in 24 Hours

> 把一份材料，变成一条真正能学完、练会并产出成果的学习路径。

![折页学习闭环展示](小红书图文/折页-product-launch/contact-sheet.png)

这个仓库是一套本地优先的材料学习系统。它不只替你“总结一篇内容”，而是把 PDF、EPUB、Word、Markdown、TXT、HTML 或公开文章网址，整理成一个包含学习目标、章节导读、概念地图、24 小时路线、刻意练习、测验、资料索引和成果工作台的学习网站。

核心应用叫做 **折页（Material Learning Studio）**。没有配置模型时，它可以离线生成学习内容；配置 OpenAI 兼容接口后可以进行 AI 精读；连接 DeepTutor 后，还能围绕导入材料进行带出处的持续对话。

## 从材料到成果

```mermaid
flowchart LR
  A["导入材料"] --> B["提取与结构化"]
  B --> C["生成学习网站"]
  C --> D["24 小时学习路线"]
  D --> E["练习与测验"]
  E --> F["基于资料的问答"]
  F --> G["完成可展示成果"]
  G --> H["复盘与间隔复习"]
```

学习不是把内容看完，而是留下证据：一次回答、一项练习、一份讲稿或一个能被检验的作品。

## 一个完整例子：《箭术与禅心》

仓库中的 [`箭术与禅心-24h-learning`](箭术与禅心-24h-learning/) 展示了这套方法如何落地。

假设目标不是“读完一本书”，而是理解它为什么借箭术讲禅修，并能向别人讲清楚。那么这份材料会被转化为：

1. **明确成果**：24 小时后完成一页读书分享稿和 3 分钟讲稿。
2. **拆解结构**：从一句话主旨，逐步走到三层结构、五个概念、核心故事线与现实应用。
3. **安排路线**：把 24 小时拆成 21 次可执行会话，每次都记录投入与完成证据。
4. **主动练习**：通过模仿、变式、输出任务和严格掌握度考试检验理解。
5. **回到资料**：关键判断关联资料依据，避免只凭印象生成一段“听起来正确”的总结。
6. **形成作品**：最终交付一页分享稿，并进入间隔复习。

你可以直接查看这个例子的[学习目标](箭术与禅心-24h-learning/01_学习目标/goal.md)、[最终输出路线](箭术与禅心-24h-learning/04_学习地图/final_output_path.md)和[最终项目验收标准](箭术与禅心-24h-learning/05_练习任务/final_project.md)。

## 快速开始

需要提前安装 Python 3、Node.js（`20.19+` 或 `22.12+`）和 npm。

```powershell
git clone git@github.com:DegeninBtc/learn-anything-24h.git
Set-Location learn-anything-24h\material-learning-studio
.\start.ps1
```

也可以在 Windows 中双击 `material-learning-studio/start.cmd`。首次启动会自动创建 Python 虚拟环境并安装前后端依赖，随后在浏览器中访问终端显示的地址，通常是 `http://127.0.0.1:5173`。

打开“新建”，拖入材料或粘贴公开文章网址，然后选择：

- **自动选择**：配置了模型就使用 AI，否则自动离线生成。
- **离线生成**：材料不发送给模型，使用本机提取和关键词分析。
- **AI 精读**：调用 OpenAI 兼容接口增强概念、练习与测验。

生成结果会保存在本机 `material-learning-studio/data/` 中，也可以导出成一个独立 HTML 文件。

## 运行现成示例

```powershell
Set-Location 箭术与禅心-24h-learning\site
npm ci
npm run dev
```

这个示例网站包含学习旅程、概念图谱、全文搜索、练习、测验、闪卡、成果编辑、掌握度统计和本地进度保存。详细说明见[示例项目 README](箭术与禅心-24h-learning/README.md)。

## RedSkill

[`learn24h-studio`](redskill/learn24h-studio/SKILL.md) 将这套完整流程封装成可安装的 Agent Skill：它可以把任意主题或材料转化为包含资料审计、24 小时路线、主动练习、测验、最终作品和本地学习网站的学习项目。

- Skill 名称：`Learn24h`
- Skill ID：`learn24h-studio`
- 小红书 RedSkill 上传文件：`redskill/learn24h-studio/SKILL.md`

## 可选：连接 AI

```powershell
Set-Location material-learning-studio
Copy-Item .env.example .env
```

在 `.env` 中填写 OpenAI 兼容接口：

```dotenv
LLM_API_KEY=你的密钥
LLM_BASE_URL=https://你的接口地址/v1
LLM_MODEL=你的模型名
```

密钥只由本地后端读取，不会写入生成的学习项目。DeepTutor 的连接方式和完整配置见[折页使用说明](material-learning-studio/README.md)。

## 仓库结构

```text
.
├─ material-learning-studio/       # 材料导入与学习网站生成器
├─ 箭术与禅心-24h-learning/         # 一套完整的 24 小时学习示例
├─ research/                       # 示例生成使用的研究数据
├─ redskill/                       # 可上传与安装的 Agent Skill
└─ 小红书图文/                      # 产品介绍、发布图与制作记录
```

## 设计原则

- **输出优先**：先定义 24 小时后的作品，再反推学习内容。
- **证据驱动**：用练习、测验、笔记和资料出处证明“真的学会了”。
- **本地优先**：学习资料、生成结果和进度默认保存在本机。
- **允许离线**：没有模型也能完成基础生成流程。
- **人在回路中**：AI 负责组织和辅助，人负责判断、练习与最终表达。

## 当前边界

- 暂不内置 OCR，扫描版 PDF 需要先转换为可搜索文本。
- 不处理带 DRM 的电子书。
- 示例网站的学习进度保存在当前浏览器，不包含账户和云同步。
- 请只导入你有权使用的材料，不要公开复刻受版权保护的全文。
