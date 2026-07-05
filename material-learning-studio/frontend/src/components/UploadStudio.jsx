import { useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  FileText,
  Globe2,
  LibraryBig,
  LoaderCircle,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { api } from "../api.js";

const modeCopy = {
  auto: ["自动选择", "有模型就使用 AI，否则离线生成"],
  offline: ["离线生成", "更快、更私密，使用原文提取"],
  ai: ["AI 精读", "概念与练习质量更高，需要模型配置"],
};

export default function UploadStudio({
  health,
  recent,
  onGenerated,
  onOpen,
  onLibrary,
}) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState("");
  const [sourceMode, setSourceMode] = useState("file");
  const [mode, setMode] = useState("auto");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const acceptFile = (candidate) => {
    if (!candidate) return;
    const extension = `.${candidate.name.split(".").pop()?.toLowerCase()}`;
    if (health && !health.supportedExtensions.includes(extension)) {
      setError(`暂不支持 ${extension}，请选择 ${health.supportedExtensions.join("、")}`);
      return;
    }
    setError("");
    setFile(candidate);
  };

  const submit = async () => {
    if (sourceMode === "file" && !file) {
      setError("先选择一份材料。");
      return;
    }
    if (sourceMode === "url" && !url.trim()) {
      setError("先粘贴文章网址。");
      return;
    }
    if (mode === "ai" && !health?.ai?.configured) {
      setError("AI 模式尚未配置。可以先选“自动选择”或“离线生成”。");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result =
        sourceMode === "file"
          ? await api.generateFile(file, mode)
          : await api.generateUrl(url.trim(), mode);
      onGenerated(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="studio-page">
      <section className="studio-hero">
        <div className="eyebrow">
          <span />
          让材料长成一张可以行走的地图
        </div>
        <h1>
          放进一本书，
          <br />
          带走一座<span>学习网站。</span>
        </h1>
        <p>
          PDF、EPUB、Word、文章或论文，会被拆成主线、章节、概念、练习、测验与出处。
          不是一团摘要，而是一条能真正走完的学习路径。
        </p>
        <div className="hero-proof">
          <span><Check size={15} /> 原文出处可追溯</span>
          <span><Check size={15} /> 无 API 也能运行</span>
          <span><Check size={15} /> 可导出独立网页</span>
        </div>
      </section>

      <section className="generator-card">
        <div className="source-tabs">
          <button
            className={sourceMode === "file" ? "active" : ""}
            onClick={() => setSourceMode("file")}
          >
            <FileText size={18} /> 上传文件
          </button>
          <button
            className={sourceMode === "url" ? "active" : ""}
            onClick={() => setSourceMode("url")}
          >
            <Globe2 size={18} /> 文章网址
          </button>
        </div>

        {sourceMode === "file" ? (
          <div
            className={`dropzone ${dragging ? "dragging" : ""} ${file ? "has-file" : ""}`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              acceptFile(event.dataTransfer.files[0]);
            }}
            onClick={() => inputRef.current?.click()}
          >
            <input
              ref={inputRef}
              hidden
              type="file"
              accept=".pdf,.epub,.docx,.txt,.md,.html,.htm"
              onChange={(event) => acceptFile(event.target.files[0])}
            />
            {file ? (
              <>
                <div className="file-icon"><FileText size={28} /></div>
                <div>
                  <strong>{file.name}</strong>
                  <small>{(file.size / 1024 / 1024).toFixed(2)} MB · 点击可更换</small>
                </div>
                <Check className="file-check" size={24} />
              </>
            ) : (
              <>
                <div className="upload-orbit">
                  <UploadCloud size={30} />
                </div>
                <strong>把材料拖到这里</strong>
                <span>或点击选择文件</span>
                <small>PDF · EPUB · DOCX · Markdown · TXT · HTML</small>
              </>
            )}
          </div>
        ) : (
          <div className="url-field">
            <Globe2 size={23} />
            <input
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://example.com/article"
              type="url"
            />
          </div>
        )}

        <div className="mode-section">
          <div className="section-label">
            <span>生成方式</span>
            <small>
              {health?.ai?.configured
                ? `已连接 ${health.ai.model}`
                : "当前无需模型即可使用"}
            </small>
          </div>
          <div className="mode-grid">
            {Object.entries(modeCopy).map(([key, [title, description]]) => (
              <button
                key={key}
                className={mode === key ? "selected" : ""}
                onClick={() => setMode(key)}
              >
                <span className="radio"><i /></span>
                <span>
                  <strong>{title}</strong>
                  <small>{description}</small>
                </span>
                {key === "ai" && <Sparkles size={17} />}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="form-error" role="alert">{error}</div>}

        <button className="generate-button" onClick={submit} disabled={busy}>
          {busy ? (
            <>
              <LoaderCircle className="spin" size={20} />
              正在读材料并搭建网页……
            </>
          ) : (
            <>
              生成学习网站
              <ArrowRight size={20} />
            </>
          )}
        </button>
        <p className="privacy-note">
          离线模式下，文件只在你的电脑上解析。扫描版 PDF 需要先做 OCR。
        </p>
      </section>

      <section className="process-strip" aria-label="生成流程">
        {[
          ["01", "解析", "识别章节、正文与出处"],
          ["02", "建模", "提炼主线和概念关系"],
          ["03", "设计", "生成路线、练习与测验"],
          ["04", "成站", "得到可交互学习网页"],
        ].map(([number, title, copy]) => (
          <div key={number}>
            <span>{number}</span>
            <strong>{title}</strong>
            <small>{copy}</small>
          </div>
        ))}
      </section>

      {recent.length > 0 && (
        <section className="recent-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow-mini">继续上次的思路</span>
              <h2>最近生成</h2>
            </div>
            <button className="text-button" onClick={onLibrary}>
              查看全部 <ArrowRight size={16} />
            </button>
          </div>
          <div className="recent-grid">
            {recent.map((item, index) => (
              <button
                className={`recent-card tone-${index % 3}`}
                key={item.id}
                onClick={() => onOpen(item.id)}
              >
                <div>
                  <BookOpen size={21} />
                  <span>{item.source.type}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.overview.oneSentence}</p>
                <footer>
                  <span>{item.chapterCount} 个章节单元</span>
                  <ArrowRight size={18} />
                </footer>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

