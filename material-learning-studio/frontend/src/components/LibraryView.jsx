import { ArrowRight, BookOpen, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { api } from "../api.js";

export default function LibraryView({ items, onOpen, onNew, onDeleted }) {
  const [query, setQuery] = useState("");
  const [deleting, setDeleting] = useState("");
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((item) =>
      `${item.title} ${item.source.name}`.toLowerCase().includes(needle),
    );
  }, [items, query]);

  const remove = async (event, item) => {
    event.stopPropagation();
    if (!window.confirm(`从书库移除“${item.title}”？`)) return;
    setDeleting(item.id);
    try {
      await api.remove(item.id);
      await onDeleted();
    } finally {
      setDeleting("");
    }
  };

  return (
    <div className="library-page">
      <header className="library-header">
        <div>
          <span className="eyebrow-mini">你的材料，已经有了结构</span>
          <h1>学习书库</h1>
          <p>{items.length} 份材料 · 所有生成结果都保存在本机</p>
        </div>
        <button className="button primary" onClick={onNew}>
          <Plus size={18} /> 新建学习网页
        </button>
      </header>

      <div className="library-search">
        <Search size={19} />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="按标题或原文件名搜索"
        />
      </div>

      {filtered.length ? (
        <div className="library-grid">
          {filtered.map((item, index) => (
            <article
              className={`library-card tone-${index % 4}`}
              key={item.id}
              onClick={() => onOpen(item.id)}
            >
              <div className="book-spine">
                <BookOpen size={22} />
                <span>{item.source.type}</span>
              </div>
              <div className="library-card-body">
                <div className="card-kicker">
                  <span>{item.generationMode === "ai" ? "AI 精读" : "离线生成"}</span>
                  <button
                    aria-label={`删除 ${item.title}`}
                    className="icon-button danger"
                    disabled={deleting === item.id}
                    onClick={(event) => remove(event, item)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <h2>{item.title}</h2>
                <p>{item.overview.oneSentence}</p>
                <div className="library-stats">
                  <span><strong>{item.chapterCount}</strong> 章节</span>
                  <span><strong>{item.conceptCount}</strong> 概念</span>
                  <span><strong>{item.overview.estimatedMinutes}</strong> 分钟</span>
                </div>
                <footer>
                  <small>{item.source.name}</small>
                  <ArrowRight size={19} />
                </footer>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-library">
          <BookOpen size={38} />
          <h2>{items.length ? "没有匹配的材料" : "书库还是空的"}</h2>
          <p>{items.length ? "换个关键词试试。" : "放进第一份材料，学习路径就会从这里展开。"}</p>
          {!items.length && <button className="button primary" onClick={onNew}>开始生成</button>}
        </div>
      )}
    </div>
  );
}

