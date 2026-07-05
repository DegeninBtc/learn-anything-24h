import { create, insertMultiple, search } from "@orama/orama";
import { learningData } from "../learningData.js";
import { flashcards } from "../flashcards.js";
import { learningHtmlToText } from "./contentSecurity.js";
import { documentAnchor } from "./mermaidContent.js";

let searchIndexPromise;

function createChineseTokenizer() {
  return {
    language: "zh-CN",
    normalizationCache: new Map(),
    tokenize(raw) {
      const normalized = String(raw || "").normalize("NFKC").toLowerCase();
      const tokens = [];
      const latinTokens = normalized.match(/[a-z0-9_-]+/g) || [];
      tokens.push(...latinTokens);

      for (const segment of normalized.match(/[\u3400-\u9fff]+/g) || []) {
        tokens.push(segment);
        for (let index = 0; index < segment.length; index += 1) {
          tokens.push(segment[index]);
          if (index < segment.length - 1) tokens.push(segment.slice(index, index + 2));
          if (index < segment.length - 2) tokens.push(segment.slice(index, index + 3));
        }
      }
      return [...new Set(tokens)];
    },
  };
}

function searchableDocuments() {
  const docs = [];

  learningData.modules.forEach((module) => {
    module.docs.forEach((doc) => {
      docs.push({
        id: `doc:${module.id}:${doc.path}`,
        type: "学习资料",
        title: `${module.title} · ${doc.path.split("/").pop()}`,
        body: learningHtmlToText(doc.html),
        keywords: `${module.title} ${module.description} ${doc.path}`,
        path: `/module/${module.id}#${documentAnchor(doc.path)}`,
        source: doc.path,
        moduleId: module.id,
        moduleTitle: module.title,
      });
    });
  });

  (learningData.databases.concepts || []).forEach((item) => {
    docs.push({
      id: `concept:${item.concept}`,
      type: "核心概念",
      title: item.concept,
      body: `${item.plain_language_explanation} ${item.why_it_matters} ${item.practice_task}`,
      keywords: item.related_concepts || "",
      path: `/module/module-03#${documentAnchor("03_知识数据库/concepts.csv")}`,
      source: item.source || "知识数据库",
      moduleId: "module-03",
      moduleTitle: "知识数据库",
    });
  });

  (learningData.databases.exercises || []).forEach((item) => {
    docs.push({
      id: `exercise:${item.exercise_name}`,
      type: "练习任务",
      title: item.exercise_name,
      body: `${item.instructions} ${item.success_criteria} ${item.common_mistakes} ${item.feedback_method}`,
      keywords: `${item.target_skill} ${item.difficulty}`,
      path: `/dashboard?exercise=${encodeURIComponent(item.exercise_name)}#exercise-workbench`,
      source: item.source || "练习数据库",
      moduleId: "module-05",
      moduleTitle: "练习任务",
    });
  });

  (learningData.databases.resources || []).forEach((item) => {
    docs.push({
      id: `resource:${item.resource_title}`,
      type: "资料来源",
      title: item.resource_title,
      body: `${item.summary} ${item.why_useful} ${item.best_for}`,
      keywords: `${item.resource_type} ${item.author_or_publisher}`,
      path: `/module/module-03#${documentAnchor("03_知识数据库/resources.csv")}`,
      source: item.link_or_file || item.source || "资料库",
      moduleId: "module-03",
      moduleTitle: "知识数据库",
    });
  });

  (learningData.databases.examples || []).forEach((item, index) => {
    docs.push({
      id: `example:${index}`,
      type: "迁移案例",
      title: item.example_title || item.title || `案例 ${index + 1}`,
      body: Object.values(item).join(" "),
      keywords: `${item.related_concept || ""} ${item.skill || ""}`,
      path: "/practice",
      source: item.source || "案例数据库",
      moduleId: "module-05",
      moduleTitle: "刻意练习",
    });
  });

  (learningData.databases.mistakes || []).forEach((item, index) => {
    docs.push({
      id: `mistake:${index}`,
      type: "反误读",
      title: item.mistake || `常见错误 ${index + 1}`,
      body: `${item.why_it_happens} ${item.how_to_notice} ${item.how_to_fix} ${item.practice_to_correct}`,
      keywords: item.related_concept || "",
      path: "/mastery",
      source: item.source || "错误数据库",
      moduleId: "module-08",
      moduleTitle: "掌握度考试",
    });
  });

  (learningData.databases.questions || []).forEach((item, index) => {
    docs.push({
      id: `question:${index}`,
      type: "测试问题",
      title: item.question,
      body: `${item.expected_answer} ${item.follow_up_question}`,
      keywords: `${item.question_type} ${item.related_concept} ${item.what_it_tests}`,
      path: `/quiz?question=${index + 1}`,
      source: item.source || "问题数据库",
      moduleId: "module-08",
      moduleTitle: "测验与复习",
    });
  });

  flashcards.forEach((item, index) => {
    docs.push({
      id: `flashcard:${item.id}`,
      type: "闪卡",
      title: item.front,
      body: item.back,
      keywords: `${item.tag} ${item.skill}`,
      path: `/flashcards?card=${index + 1}`,
      source: "人工精炼闪卡",
      moduleId: "module-08",
      moduleTitle: "闪卡复习",
    });
  });

  return docs;
}

async function getSearchIndex() {
  if (!searchIndexPromise) {
    searchIndexPromise = Promise.resolve().then(async () => {
      const index = create({
        schema: {
          id: "string",
          type: "string",
          title: "string",
          body: "string",
          keywords: "string",
          path: "string",
          source: "string",
          moduleId: "string",
          moduleTitle: "string",
        },
        components: { tokenizer: createChineseTokenizer() },
      });
      await insertMultiple(index, searchableDocuments());
      return index;
    });
  }
  return searchIndexPromise;
}

export async function searchLearningContent(term) {
  const query = String(term || "").trim().slice(0, 100);
  if (!query) return [];
  const index = await getSearchIndex();
  const results = await search(index, {
    term: query,
    properties: ["title", "keywords", "body"],
    boost: { title: 3, keywords: 2, body: 1 },
    tolerance: 0,
    limit: 30,
  });
  const mapped = results.hits.map((hit) => ({ score: hit.score, ...hit.document }));
  const normalizedQuery = query.toLowerCase();
  const exactMatches = mapped.filter((item) => (
    `${item.title} ${item.keywords} ${item.body}`.toLowerCase().includes(normalizedQuery)
  ));
  const candidates = exactMatches.length ? exactMatches : mapped;
  return candidates
    .map((item) => {
      const title = item.title.toLowerCase();
      const keywords = item.keywords.toLowerCase();
      const body = item.body;
      const bodyIndex = body.toLowerCase().indexOf(normalizedQuery);
      const start = bodyIndex >= 0 ? Math.max(0, bodyIndex - 72) : 0;
      const end = Math.min(body.length, start + 240);
      const exactWeight = title === normalizedQuery
        ? 1000
        : title.includes(normalizedQuery)
          ? 600
          : keywords.includes(normalizedQuery)
            ? 300
            : bodyIndex >= 0
              ? 100
              : 0;
      return {
        ...item,
        snippet: `${start > 0 ? "…" : ""}${body.slice(start, end)}${end < body.length ? "…" : ""}`,
        rank: exactWeight + item.score,
      };
    })
    .sort((a, b) => b.rank - a.rank || a.title.localeCompare(b.title, "zh-CN"))
    .slice(0, 30);
}
