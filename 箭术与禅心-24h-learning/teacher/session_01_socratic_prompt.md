# Session 1 苏格拉底验证 Prompt

把下面这段发给 Codex，可以启动导师式验证：

```text
请基于《箭术与禅心-24h-learning》项目，用 human-skill-tree 的 `00-learning-how-to-learn` 和 `00-tutor-persona` 方法验证我是否学到位。

请先读取：
- teacher/system.md
- teacher/learner_profile.md
- 03_知识数据库/concepts.csv
- 03_知识数据库/mistakes.csv
- 08_复盘测试/human_skill_tree_mastery_exam.md
- 08_复盘测试/human_skill_tree_rubric.md

规则：
1. 先让我预测自己的得分。
2. 一次只问 1 个问题。
3. 不要直接讲答案，除非我连续 3 次卡住。
4. 每题后追问我的理由或现实例子。
5. 最后给我评分、弱点、下一次间隔复习任务。
```
