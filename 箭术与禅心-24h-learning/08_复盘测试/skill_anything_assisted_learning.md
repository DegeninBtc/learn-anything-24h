# Skill-Anything 辅助学习流程

## 已生成的学习包

本项目已经用 `Skill-Anything v0.3.0` 生成了两版学习包：

1. `skill_anything_output/`：直接从 EPUB 提取文本生成。可作为原始实验结果保留，但分段不理想，不建议作为主要学习入口。
2. `skill_anything_curated_output/`：基于精炼学习源生成。推荐使用这一版。

推荐学习包：

```text
C:\Users\inlif\Documents\辅助学习\箭术与禅心-24h-learning\skill_anything_curated_output\skill-pack.yaml
```

## 为什么用第二版

直接喂 EPUB 时，`Skill-Anything` 会把中文章节切成大段文本，题卡容易变成“解释这段文字”。第二版先把书整理成学习目标、主旨、结构、概念、反误读和迁移方法，再让 `Skill-Anything` 生成题卡，更适合验证你是否学到位。

## 三步学习法

### 1. 先看学习包信息

```powershell
python -m skill_anything.cli info "C:\Users\inlif\Documents\辅助学习\箭术与禅心-24h-learning\skill_anything_curated_output\skill-pack.yaml"
```

你应该确认它包含：

- 10 个核心概念
- 16 道测验题
- 23 张闪卡
- 10 个练习

### 2. 做交互测验

```powershell
python -m skill_anything.cli quiz "C:\Users\inlif\Documents\辅助学习\箭术与禅心-24h-learning\skill_anything_curated_output\skill-pack.yaml" -n 8
```

规则：

- 第一次做不要看一页分享稿。
- 答错的题记录到 `teacher/progress.md`。
- 如果题目太容易，不要停在选择题，继续做 `human_skill_tree_mastery_exam.md` 的开放题。

### 3. 做闪卡复习

```powershell
python -m skill_anything.cli review "C:\Users\inlif\Documents\辅助学习\箭术与禅心-24h-learning\skill_anything_curated_output\skill-pack.yaml" -n 10
```

闪卡复习规则：

- 先闭眼或遮住答案，用自己的话讲。
- 如果只是“看了觉得懂”，不算掌握。
- 每张卡至少补一个自己的现实例子。

## 和 Human Skill Tree 的组合用法

`Skill-Anything` 负责快速生成题卡和练习，`human-skill-tree` 负责防止学习错觉。顺序如下：

1. 用 `Skill-Anything review` 热身。
2. 用 `Skill-Anything quiz` 做快速测验。
3. 用 `human_skill_tree_mastery_exam.md` 做开放题验证。
4. 把错题交给 Codex，用 `teacher/session_01_socratic_prompt.md` 启动苏格拉底追问。

## 通过标准

只有满足下面三条，才算这本书学到位：

- `Skill-Anything quiz` 正确率至少 80%。
- `human_skill_tree_mastery_exam.md` 总分至少 80。
- 能闭卷讲出 3 分钟分享，并回答三个反误读问题：
  - 放下控制是不是不努力？
  - 靶心不是目的，是不是结果不重要？
  - 无艺之艺是不是不要技术？
