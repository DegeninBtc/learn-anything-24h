const MASTERY_SECTION_IDS = ["A", "B", "C", "D", "E", "F"];
const MIN_MASTERY_ANSWER_LENGTH = 20;

function hasLength(value, minimum) {
  return String(value || "").trim().length >= minimum;
}

export function evaluateMastery({ answers = {}, scores = {} } = {}) {
  const missingSections = MASTERY_SECTION_IDS.filter((id) => (
    !hasLength(answers[id], MIN_MASTERY_ANSWER_LENGTH)
  ));
  const total = MASTERY_SECTION_IDS.reduce(
    (sum, id) => sum + Number(scores[id] || 0),
    0,
  );
  const answersReady = missingSections.length === 0;
  return {
    answersReady,
    missingSections,
    passed: answersReady
      && total >= 80
      && Number(scores.D || 0) >= 15
      && Number(scores.F || 0) >= 8,
    total,
  };
}

export function evaluateArtifact(artifact = {}) {
  const checks = [
    { id: "title", label: "标题", complete: hasLength(artifact.title, 5) },
    { id: "thesis", label: "一句话主旨", complete: hasLength(artifact.thesis, 12) },
    {
      id: "structure",
      label: "表层、中层和深层结构",
      complete: ["surface", "middle", "deep"].every((key) => hasLength(artifact[key], 20)),
    },
    { id: "story", label: "作者故事线", complete: hasLength(artifact.story, 80) },
    {
      id: "concepts",
      label: "五个核心概念",
      complete: Array.isArray(artifact.concepts) && artifact.concepts.length >= 5,
    },
    { id: "application", label: "现实迁移", complete: hasLength(artifact.application, 60) },
    { id: "speech", label: "三分钟讲稿", complete: hasLength(artifact.speech, 300) },
    { id: "closing", label: "收束句", complete: hasLength(artifact.closing, 12) },
    {
      id: "sources",
      label: "至少两项资料依据",
      complete: Array.isArray(artifact.sources) && artifact.sources.length >= 2,
    },
  ];
  const completed = checks.filter((check) => check.complete).length;
  return {
    checks,
    complete: completed === checks.length,
    missing: checks.filter((check) => !check.complete).map((check) => check.label),
    percent: Math.round((completed / checks.length) * 100),
  };
}
