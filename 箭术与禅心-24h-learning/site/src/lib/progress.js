export function filterAttemptsByPrefix(attempts = [], prefix = "") {
  if (!prefix) return attempts;
  return attempts.filter((attempt) => String(attempt?.questionId || "").startsWith(prefix));
}

export function latestAttemptsByQuestion(attempts = [], prefix = "") {
  return filterAttemptsByPrefix(attempts, prefix).reduce((latest, attempt) => {
    const previous = latest[attempt.questionId];
    if (!previous || new Date(attempt.answeredAt) > new Date(previous.answeredAt)) {
      latest[attempt.questionId] = attempt;
    }
    return latest;
  }, {});
}

export function calculateLearningProgress({
  completion = {},
  attempts = [],
  moduleIds = [],
  exerciseIds = [],
  questionIds = [],
}) {
  const completionIds = [
    ...moduleIds.map((id) => `module:${id}`),
    ...exerciseIds.map((id) => `exercise:${id}`),
  ];
  const completedItems = completionIds.filter((id) => completion[id]?.completed).length;
  const latestAttempts = latestAttemptsByQuestion(attempts);
  const masteredQuestions = questionIds.filter((id) => (latestAttempts[id]?.rating || 0) >= 3).length;
  const total = completionIds.length + questionIds.length;
  const completed = completedItems + masteredQuestions;

  return {
    completed,
    total,
    completedItems,
    masteredQuestions,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}

export function countDueReviews(reviewCards = {}, now = new Date(), prefix = "") {
  return Object.values(reviewCards).filter((record) => {
    if (prefix && !String(record?.questionId || "").startsWith(prefix)) return false;
    const due = record?.due instanceof Date ? record.due : new Date(record?.due);
    return Number.isFinite(due.getTime()) && due <= now;
  }).length;
}
