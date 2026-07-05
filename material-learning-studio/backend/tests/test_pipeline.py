import unittest

from backend.extractors import extract_bytes
from backend.pipeline import generate_offline


SAMPLE = """# 专注练习

专注不是强迫自己一直用力，而是持续把注意力带回当前任务。环境中的干扰会消耗重新进入任务的时间。

## 建立可见的起点

开始之前先把任务缩小成一个可以立即执行的动作。模糊的目标容易让人拖延，清晰的下一步会降低启动成本。

## 使用短周期

短周期练习把工作和休息分开。每轮结束后记录完成了什么，而不是只评价自己是否足够努力。

## 复盘

复盘要记录事实、偏差和下一次调整。稳定进步来自重复的小实验，而不是一次性的意志爆发。
"""


class PipelineTests(unittest.TestCase):
    def test_markdown_to_learning_contract(self):
        document = extract_bytes(SAMPLE.encode("utf-8"), "专注练习.md")
        result = generate_offline(document)
        self.assertEqual(result["title"], "专注练习")
        self.assertGreaterEqual(len(result["chapters"]), 3)
        self.assertGreaterEqual(len(result["concepts"]), 3)
        self.assertTrue(result["overview"]["summary"])
        self.assertEqual(result["generationMode"], "offline")

    def test_rejects_empty_document(self):
        with self.assertRaises(ValueError):
            extract_bytes(b"hello", "tiny.txt")


if __name__ == "__main__":
    unittest.main()

