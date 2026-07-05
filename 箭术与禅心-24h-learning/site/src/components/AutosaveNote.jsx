import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Flex, Input, Space, Typography, message } from "antd";
import { CheckCircleOutlined, CloudSyncOutlined, WarningOutlined } from "@ant-design/icons";
import { useLearningStore } from "../lib/learningStore.js";

const { TextArea } = Input;
const { Text } = Typography;

const statusMeta = {
  saved: { icon: <CheckCircleOutlined />, text: "已自动保存", color: "success" },
  pending: { icon: <CloudSyncOutlined />, text: "等待自动保存", color: "secondary" },
  saving: { icon: <CloudSyncOutlined spin />, text: "正在保存", color: "secondary" },
  error: { icon: <WarningOutlined />, text: "保存失败", color: "danger" },
};

export default function AutosaveNote({
  noteId,
  ariaLabel,
  placeholder,
  rows = 6,
}) {
  const notes = useLearningStore((state) => state.notes);
  const saveNote = useLearningStore((state) => state.saveNote);
  const savedText = notes[noteId]?.text || "";
  const [draft, setDraft] = useState(savedText);
  const [status, setStatus] = useState("saved");
  const timerRef = useRef(null);
  const draftRef = useRef(draft);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    setDraft(savedText);
    setStatus("saved");
  }, [noteId, savedText]);

  const persist = useCallback(async (text = draftRef.current) => {
    if (text === (notes[noteId]?.text || "")) {
      setStatus("saved");
      return;
    }
    setStatus("saving");
    try {
      await saveNote(noteId, text);
      setStatus("saved");
    } catch {
      setStatus("error");
      message.error("笔记保存失败，请稍后重试");
    }
  }, [noteId, notes, saveNote]);

  useEffect(() => {
    if (draft === savedText) {
      setStatus("saved");
      return undefined;
    }
    setStatus("pending");
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => persist(draft), 700);
    return () => window.clearTimeout(timerRef.current);
  }, [draft, persist, savedText]);

  const meta = statusMeta[status];

  return (
    <Space orientation="vertical" size={10} className="full-width">
      <TextArea
        aria-label={ariaLabel}
        value={draft}
        rows={rows}
        maxLength={12000}
        showCount
        placeholder={placeholder}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => persist(draftRef.current)}
      />
      <Flex justify="space-between" align="center" gap={12} wrap>
        <Text type={meta.color} className="autosave-status">{meta.icon} {meta.text}</Text>
        <Button size="small" disabled={status === "saved" || status === "saving"} onClick={() => persist()}>
          立即保存
        </Button>
      </Flex>
    </Space>
  );
}
