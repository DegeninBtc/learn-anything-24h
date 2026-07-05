# Skill-Anything 生成记录

## 工具版本

```text
Skill-Anything v0.3.0
```

## 输入文件

### 原始 EPUB 提取文本

```text
06_RAG资料/箭术与禅心_epub_extracted_for_skill_anything.txt
```

结果目录：

```text
skill_anything_output/
```

备注：这一版保留为实验结果，但分段不理想，不建议作为主要学习入口。

### 精炼学习源

```text
06_RAG资料/skill_anything_curated_source.md
```

结果目录：

```text
skill_anything_curated_output/
```

这一版推荐使用。它生成了：

- `skill-pack.yaml`
- `skill-pack.md`
- `skill-pack/SKILL.md`
- `skill-pack/assets/quiz.yaml`
- `skill-pack/assets/flashcards.yaml`
- `skill-pack/assets/exercises.yaml`
- `skill-pack/references/detailed-notes.md`

## 推荐命令

```powershell
python -m skill_anything.cli quiz "C:\Users\inlif\Documents\辅助学习\箭术与禅心-24h-learning\skill_anything_curated_output\skill-pack.yaml" -n 8
python -m skill_anything.cli review "C:\Users\inlif\Documents\辅助学习\箭术与禅心-24h-learning\skill_anything_curated_output\skill-pack.yaml" -n 10
```
