import { useMemo, useState } from "react";
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Clock3,
  Download,
  FileSearch,
  Footprints,
  GraduationCap,
  Lightbulb,
  ListTree,
  MessageCircleMore,
  Search,
  Target,
} from "lucide-react";
import { api } from "../api.js";
import ConceptMap from "./ConceptMap.jsx";
import TutorChat from "./TutorChat.jsx";

const TABS = [
  ["overview", "概览", BookOpen],
  ["route", "学习路线", Footprints],
  ["chapters", "章节导读", ListTree],
  ["concepts", "概念地图", Lightbulb],
  ["practice", "练习", Target],
  ["quiz", "测验", CircleHelp],
  ["evidence", "出处", FileSearch],
  ["coach", "AI 导师", MessageCircleMore],
];

function useProgress(id) {
  const key = `fold-learning-progress:${id}`;
  const [progress, setProgress] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) || { chapters: [], exercises: [] };
    } catch {
      return { chapters: [], exercises: [] };
    }
  });
  const toggle = (group, item) => {
    setProgress((current) => {
      const present = current[group].includes(item);
      const next = {
        ...current,
        [group]: present
          ? current[group].filter((value) => value !== item)
          : [...current[group], item],
      };
      localStorage.setItem(key, JSON.stringify(next));
      return next;
    });
  };
  return [progress, toggle];
}

function Overview({ data }) {
  return (
    <div className="learning-section overview-section">
      <div className="learning-intro-grid">
        <article className="statement-card">
          <span>一句话主线</span>
          <h2>{data.overview.oneSentence}</h2>
          <p>{data.overview.summary}</p>
        </article>
        <article className="reading-card">
          <BookMarked size={24} />
          <h3>怎么读这张网页</h3>
          <p>{data.overview.readingGuide}</p>
          <div className="reading-stat">
            <Clock3 size={17} />
            预计 {data.overview.estimatedMinutes} 分钟
          </div>
        </article>
      </div>
      <div className="section-title">
        <div>
          <small>THE BIG PICTURE</small>
          <h2>材料的三组视角</h2>
        </div>
      </div>
      <div className="theme-grid">
        {data.themes.map((theme, index) => (
          <article key={`${theme.title}-${index}`}>
            <span className="theme-number">0{index + 1}</span>
            <h3>{theme.title}</h3>
            <p>{theme.description}</p>
            <div>{theme.concepts?.map((item) => <span key={item}>{item}</span>)}</div>
          </article>
        ))}
      </div>
      {data.reviewQuestions?.length > 0 && (
        <article className="question-board">
          <div>
            <GraduationCap size={25} />
            <span>开始之前</span>
          </div>
          <h2>先带着问题进去</h2>
          <ol>{data.reviewQuestions.slice(0, 4).map((question) => <li key={question}>{question}</li>)}</ol>
        </article>
      )}
    </div>
  );
}

function Route({ data }) {
  return (
    <div className="learning-section route-section">
      <div className="section-title">
        <div>
          <small>LEARNING ROUTE</small>
          <h2>一条从理解到迁移的路线</h2>
        </div>
        <p>时间只是建议；真正的完成标志，是每一阶段留下了可观察的产出。</p>
      </div>
      <div className="route-line">
        {data.roadmap.map((phase, index) => (
          <article key={phase.phase}>
            <div className="route-node">{index + 1}</div>
            <span>{phase.minutes} 分钟</span>
            <h3>{phase.phase}</h3>
            <strong>{phase.goal}</strong>
            <ul>{phase.tasks.map((task) => <li key={task}>{task}</li>)}</ul>
          </article>
        ))}
      </div>
    </div>
  );
}

function Chapters({ data, progress, toggle }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(data.chapters[0]?.id || "");
  const chapters = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return data.chapters;
    return data.chapters.filter((chapter) =>
      `${chapter.title} ${chapter.summary} ${chapter.takeaways.join(" ")}`
        .toLowerCase()
        .includes(needle),
    );
  }, [data.chapters, query]);
  return (
    <div className="learning-section chapter-section">
      <div className="section-title">
        <div>
          <small>CHAPTER GUIDE</small>
          <h2>章节不是目录，是一串问题</h2>
        </div>
        <div className="mini-search">
          <Search size={17} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索章节内容" />
        </div>
      </div>
      <div className="chapter-list">
        {chapters.map((chapter, index) => {
          const complete = progress.chapters.includes(chapter.id);
          return (
            <article className={`${open === chapter.id ? "open" : ""} ${complete ? "complete" : ""}`} key={chapter.id}>
              <button className="chapter-head" onClick={() => setOpen(open === chapter.id ? "" : chapter.id)}>
                <span className="chapter-index">{String(index + 1).padStart(2, "0")}</span>
                <span>
                  <small>{chapter.sourceRef}</small>
                  <strong>{chapter.title}</strong>
                </span>
                {complete && <CheckCircle2 className="complete-icon" size={19} />}
                <ChevronDown className="chevron" size={20} />
              </button>
              {open === chapter.id && (
                <div className="chapter-content">
                  <p>{chapter.summary}</p>
                  <h4>读完应该带走</h4>
                  <ul>{chapter.takeaways.map((item) => <li key={item}>{item}</li>)}</ul>
                  <button className="complete-button" onClick={() => toggle("chapters", chapter.id)}>
                    {complete ? <><Check size={16} /> 已读完，点击撤销</> : "标记为已读"}
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

function Concepts({ data }) {
  const [selected, setSelected] = useState(data.concepts[0]?.name || "");
  const current = data.concepts.find((concept) => concept.name === selected) || data.concepts[0];
  return (
    <div className="learning-section concepts-section">
      <div className="section-title">
        <div>
          <small>CONCEPT MAP</small>
          <h2>把关键词放回关系里</h2>
        </div>
      </div>
      <ConceptMap title={data.title} concepts={data.concepts} />
      <div className="concept-layout">
        <div className="concept-pills">
          {data.concepts.map((concept) => (
            <button
              key={concept.name}
              className={selected === concept.name ? "active" : ""}
              onClick={() => setSelected(concept.name)}
            >
              {concept.name}
            </button>
          ))}
        </div>
        {current && (
          <article className="concept-detail">
            <span>CORE CONCEPT</span>
            <h2>{current.name}</h2>
            <p>{current.explanation}</p>
            <div>
              <small>相关概念</small>
              {current.connections.map((name) => <button key={name} onClick={() => setSelected(name)}>{name}</button>)}
            </div>
            <footer>出处：{current.sourceRef}</footer>
          </article>
        )}
      </div>
    </div>
  );
}

function Practice({ data, progress, toggle }) {
  return (
    <div className="learning-section practice-section">
      <div className="section-title">
        <div>
          <small>MAKE IT YOURS</small>
          <h2>不只读懂，还要做出东西</h2>
        </div>
      </div>
      <div className="practice-grid">
        {data.exercises.map((exercise, index) => {
          const id = `${index}-${exercise.title}`;
          const complete = progress.exercises.includes(id);
          return (
            <article className={complete ? "complete" : ""} key={id}>
              <header>
                <span>{exercise.type}</span>
                <small><Clock3 size={14} /> {exercise.duration} 分钟</small>
              </header>
              <h3>{exercise.title}</h3>
              <p>{exercise.instruction}</p>
              <div className="evidence-box">
                <strong>完成证据</strong>
                <span>{exercise.evidence}</span>
              </div>
              <button onClick={() => toggle("exercises", id)}>
                {complete ? <><Check size={16} /> 已完成</> : "完成后打勾"}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function Quiz({ data }) {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const score = data.quiz.reduce((total, item, index) => total + (answers[index] === item.answer ? 1 : 0), 0);
  if (!data.quiz.length) return <div className="empty-page"><h2>这份材料暂未生成选择题</h2></div>;
  return (
    <div className="learning-section quiz-section">
      <div className="section-title">
        <div>
          <small>CHECK YOUR MODEL</small>
          <h2>测的不是记忆，是语境</h2>
        </div>
        {submitted && <div className="score-badge">{score} / {data.quiz.length}</div>}
      </div>
      <div className="quiz-list">
        {data.quiz.map((item, index) => (
          <article key={`${item.question}-${index}`}>
            <span className="quiz-number">问题 {index + 1}</span>
            <h3>{item.question}</h3>
            <div className="option-list">
              {item.options.map((option, optionIndex) => {
                const selected = answers[index] === optionIndex;
                const correct = submitted && optionIndex === item.answer;
                const wrong = submitted && selected && optionIndex !== item.answer;
                return (
                  <button
                    key={`${optionIndex}-${option}`}
                    disabled={submitted}
                    className={`${selected ? "selected" : ""} ${correct ? "correct" : ""} ${wrong ? "wrong" : ""}`}
                    onClick={() => setAnswers({ ...answers, [index]: optionIndex })}
                  >
                    <span>{String.fromCharCode(65 + optionIndex)}</span>
                    {option}
                  </button>
                );
              })}
            </div>
            {submitted && (
              <div className="quiz-explanation">
                <strong>{answers[index] === item.answer ? "理解到位" : "回到原文再看一眼"}</strong>
                <p>{item.explanation}</p>
                <small>出处：{item.sourceRef}</small>
              </div>
            )}
          </article>
        ))}
      </div>
      {!submitted ? (
        <button className="button primary submit-quiz" disabled={Object.keys(answers).length < data.quiz.length} onClick={() => setSubmitted(true)}>
          提交答案
        </button>
      ) : (
        <button className="button secondary submit-quiz" onClick={() => { setSubmitted(false); setAnswers({}); }}>
          重新测试
        </button>
      )}
    </div>
  );
}

function Evidence({ data }) {
  return (
    <div className="learning-section evidence-section">
      <div className="section-title">
        <div>
          <small>SOURCE INDEX</small>
          <h2>每个判断，都应该有回去的路</h2>
        </div>
        <p>这里保留的是短摘录与位置索引，不复刻整份原文。</p>
      </div>
      <div className="evidence-list">
        {data.citations.map((citation, index) => (
          <article key={`${citation.locator}-${index}`}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <div>
              <small>{citation.locator}</small>
              <h3>{citation.title}</h3>
              <p>{citation.excerpt}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export default function LearningSite({ data, onBack }) {
  const [tab, setTab] = useState("overview");
  const [progress, toggle] = useProgress(data.id);
  const done = progress.chapters.length + progress.exercises.length;
  const total = data.chapters.length + data.exercises.length;
  const percent = total ? Math.round((done / total) * 100) : 0;

  return (
    <div className="learning-site">
      <header className="learning-hero">
        <button className="back-button" onClick={onBack}><ArrowLeft size={17} /> 返回书库</button>
        <div className="learning-meta">
          <span>{data.source.type}</span>
          <span>{data.source.characters.toLocaleString()} 字</span>
          <span>{data.generationMode === "ai" ? "AI 精读" : "离线生成"}</span>
        </div>
        <h1>{data.title}</h1>
        <p>{data.subtitle}</p>
        <div className="hero-actions">
          <a className="button light" href={api.exportUrl(data.id)}>
            <Download size={17} /> 导出独立网页
          </a>
          <div className="progress-ring" style={{ "--progress": `${percent * 3.6}deg` }}>
            <span>{percent}%</span>
          </div>
          <small>已完成 {done}/{total} 个学习动作</small>
        </div>
      </header>

      {data.source.warnings?.length > 0 && (
        <div className="warning-strip">
          <strong>生成提醒</strong>
          <span>{data.source.warnings.join(" ")}</span>
        </div>
      )}

      <nav className="learning-nav" aria-label="学习模块">
        {TABS.map(([key, label, Icon]) => (
          <button key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>
            <Icon size={17} /> {label}
          </button>
        ))}
      </nav>

      {tab === "overview" && <Overview data={data} />}
      {tab === "route" && <Route data={data} />}
      {tab === "chapters" && <Chapters data={data} progress={progress} toggle={toggle} />}
      {tab === "concepts" && <Concepts data={data} />}
      {tab === "practice" && <Practice data={data} progress={progress} toggle={toggle} />}
      {tab === "quiz" && <Quiz data={data} />}
      {tab === "evidence" && <Evidence data={data} />}
      {tab === "coach" && <TutorChat data={data} />}

      <footer className="learning-footer">
        <span>折页 · 从材料到理解</span>
        <small>重要结论请回到原材料核验。生成内容仅供个人学习。</small>
      </footer>
    </div>
  );
}
