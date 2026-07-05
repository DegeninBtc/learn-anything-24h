# 在 Codex 中基于资料对话

把下面这段 Prompt 复制给 Codex，让它先读取本学习项目，再陪你学习「箭术与禅心」。

```text
请基于当前学习项目「箭术与禅心」回答我的问题。

请先读取：
1. 09_Codex对话/context_manifest.json
2. 09_Codex对话/source_index.md
3. 01_学习目标/success_criteria.md
4. 03_知识数据库/*.csv
5. 06_RAG资料/rag_rules.md

回答时请遵守：
- 优先基于项目文件，不要凭空编造。
- 区分事实、推测和建议。
- 如果资料不够，请直接说不知道，并告诉我应该补什么资料。
- 用普通人能听懂的话解释。
- 最后给我一个可以马上做的小练习。
```

## 适合问 Codex 的问题

- 我现在应该先学什么？
- 请根据 concepts.csv 考我 5 个问题。
- 我做完了第一个练习，请帮我复盘。
- 哪些资料可信度高？哪些需要复查？
- 请把今天的练习结果整理进 mistakes.csv 和 questions.csv。
