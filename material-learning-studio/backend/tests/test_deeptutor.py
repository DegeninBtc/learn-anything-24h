import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from backend import store
from backend.deeptutor_client import (
    _prepare_client_message,
    build_kb_name,
    sync_material,
)


class DeepTutorClientTests(unittest.IsolatedAsyncioTestCase):
    def test_kb_name_is_stable_and_ascii(self):
        first = build_kb_name("箭术与禅心-abc123")
        second = build_kb_name("箭术与禅心-abc123")
        self.assertEqual(first, second)
        self.assertRegex(first, r"^fold-[0-9a-f]{16}$")

    def test_chat_payload_is_scoped_to_material_kb(self):
        raw = json.dumps(
            {
                "type": "start_turn",
                "content": "解释核心概念",
                "knowledge_bases": ["other-kb"],
            }
        )
        payload = json.loads(_prepare_client_message(raw, "fold-safe"))
        self.assertEqual(payload["knowledge_bases"], ["fold-safe"])
        self.assertEqual(payload["capability"], "chat")
        self.assertEqual(payload["language"], "zh")

    async def test_disabled_integration_does_not_touch_network(self):
        with patch.dict(os.environ, {"DEEPTUTOR_ENABLED": "false"}):
            result = await sync_material("material-123", Path("missing.md"))
        self.assertEqual(result["state"], "disabled")
        self.assertEqual(result["kbName"], build_kb_name("material-123"))


class SourceArchiveTests(unittest.TestCase):
    def test_source_paths_stay_inside_material_project(self):
        with tempfile.TemporaryDirectory() as temporary:
            projects_dir = Path(temporary)
            with patch.object(store, "PROJECTS_DIR", projects_dir):
                archive = store.save_source_file(
                    "material-123",
                    "../../教材.md",
                    "正文".encode("utf-8"),
                )
                data = {
                    "id": "material-123",
                    "source": {"ragArchive": archive},
                }
                resolved = store.resolve_source_file(data)
        self.assertEqual(resolved.name, "教材.md")


if __name__ == "__main__":
    unittest.main()
