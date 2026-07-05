# 折页 · 材料学习网页生成器

把 PDF、EPUB、Word、Markdown、TXT、HTML 或文章网址转换成带有概览、章节导读、概念地图、学习路线、练习、测验和出处索引的学习网站。

## 直接运行

在 Windows 中双击：

```text
start.cmd
```

也可以在 PowerShell 中运行：

```powershell
.\start.ps1
```

首次启动会自动创建本地 Python 环境并安装前后端依赖。终端随后会显示实际访问地址，通常是：

```text
http://127.0.0.1:5173
```

如果 5173 已被占用，脚本会自动改用下一个空闲端口。按 `Ctrl+C` 停止服务。

## 使用方法

1. 打开“新建”，拖入材料或粘贴公开文章网址。
2. 选择生成方式：
   - **自动选择**：配置了模型就使用 AI，否则自动离线生成。
   - **离线生成**：材料不发送给模型，使用本机提取与关键词分析。
   - **AI 精读**：通过 OpenAI 兼容接口改进概念、练习和测验。
3. 点击“生成学习网站”。
4. 在书库中继续学习，或点击“导出独立网页”得到一个可单独打开的 HTML 文件。

如果本机同时运行了 DeepTutor，材料还会自动建立 RAG 知识库，“AI 导师”页签会变成可持续、可续接的实时对话。DeepTutor 没有运行时，生成器会安静地回退到原有离线/Codex 提示词流程。

生成结果会保存到：

```text
data/
├─ library/                 # 书库索引数据
└─ projects/
   └─ {材料-id}/
      ├─ index.html         # 可独立打开的学习网页
      ├─ content.json       # 完整结构化学习数据
      ├─ source/
      │  ├─ 原始上传文件
      │  └─ rag-source.md   # 带章节/页码标记的 DeepTutor 建库文本
      └─ 09_Codex对话/
         ├─ ask_codex.md
         ├─ context_manifest.json
         └─ source_index.md
```

## 可选：连接 AI 模型

复制配置文件：

```powershell
Copy-Item .env.example .env
```

编辑 `.env`：

```dotenv
LLM_API_KEY=你的密钥
LLM_BASE_URL=https://你的接口地址/v1
LLM_MODEL=你的模型名
```

接口需兼容 `POST /chat/completions`。密钥只由本地后端读取，不会写入生成项目。

## 可选：连接 DeepTutor 实时导师

DeepTutor 作为独立服务运行，折页仍负责材料解析、学习网站、进度和静态导出；DeepTutor 负责 RAG、会话与动态辅导。推荐使用独立 Python 环境：

```powershell
New-Item -ItemType Directory -Force ..\deeptutor-home
Set-Location ..\deeptutor-home
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -U deeptutor
.\.venv\Scripts\deeptutor.exe init
.\.venv\Scripts\deeptutor.exe serve --host 127.0.0.1 --port 8001
```

首次配置时需要设置 LLM；要使用材料 RAG，还需要配置 embedding 模型。保持该终端运行，再启动折页。新材料会自动同步；旧材料可在“AI 导师”页点击“重新连接并同步”。

默认配置已经写在 `.env.example`：

```dotenv
DEEPTUTOR_ENABLED=auto
DEEPTUTOR_BASE_URL=http://127.0.0.1:8001
DEEPTUTOR_API_TOKEN=
DEEPTUTOR_TIMEOUT_SECONDS=30
```

- `auto`：检测到服务就同步，未检测到则保留离线功能。
- `false`：完全关闭 DeepTutor 探测。
- DeepTutor 开启认证时，将 JWT 写入 `DEEPTUTOR_API_TOKEN`。
- 独立导出的 HTML 不携带后端服务，因此仍使用静态学习内容，不包含实时导师。

## 支持范围

- PDF：按页提取文字并保留页码。
- EPUB：按电子书章节提取。
- DOCX：识别 Word 标题层级。
- Markdown / TXT：识别标题和章节标记。
- HTML / 文章网址：优先提取 `article` 或 `main` 正文。
- 默认单文件上限为 25 MB，可在 `.env` 中修改 `MAX_UPLOAD_MB`。

目前不内置 OCR。扫描版 PDF 需要先用 OCR 工具转换成可搜索文本；带 DRM 的电子书也需要先获得可读取的个人副本。生成网站用于个人学习，不应公开复刻受版权保护的全文。

## 开发与验证

后端测试：

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s backend\tests -v
```

前端构建：

```powershell
Set-Location frontend
npm run build
```

构建完成后，FastAPI 会直接托管 `frontend/dist`。单独启动生产式预览：

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.app:app --host 127.0.0.1 --port 8765
```

然后访问 `http://127.0.0.1:8765`。

## 项目结构

```text
backend/
├─ app.py          # API 与文件上传
├─ deeptutor_client.py # DeepTutor 知识库同步与 WebSocket 代理
├─ extractors.py   # 多格式解析
├─ pipeline.py     # 离线学习内容生成
├─ ai_provider.py  # 可选模型增强
├─ store.py        # 书库和独立项目保存
└─ exporter.py     # 单文件网页导出

frontend/src/
├─ App.jsx
├─ api.js
├─ components/
│  ├─ UploadStudio.jsx
│  ├─ LibraryView.jsx
│  ├─ LearningSite.jsx
│  ├─ TutorChat.jsx
│  └─ ConceptMap.jsx
└─ styles.css
```
