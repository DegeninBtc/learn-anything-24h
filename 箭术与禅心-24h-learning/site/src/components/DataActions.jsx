import { useRef, useState } from "react";
import { Button, Descriptions, Modal, Popconfirm, Radio, Space, Typography, message } from "antd";
import { DeleteOutlined, DownloadOutlined, UploadOutlined } from "@ant-design/icons";
import { useLearningStore } from "../lib/learningStore.js";
import { parseLearningBackup, summarizeLearningBackup } from "../lib/learningBackup.js";

const { Paragraph, Text } = Typography;

function downloadJson(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `箭术与禅心-学习记录-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function DataActions() {
  const exportData = useLearningStore((state) => state.exportData);
  const importBackup = useLearningStore((state) => state.importBackup);
  const resetAll = useLearningStore((state) => state.resetAll);
  const fileRef = useRef(null);
  const [pendingBackup, setPendingBackup] = useState(null);
  const [restoreMode, setRestoreMode] = useState("merge");
  const [restoring, setRestoring] = useState(false);
  const summary = pendingBackup ? summarizeLearningBackup(pendingBackup) : null;

  return (
    <>
      <input
        ref={fileRef}
        className="visually-hidden-input"
        type="file"
        accept="application/json,.json"
        aria-label="选择学习记录备份"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          if (file.size > 5 * 1024 * 1024) {
            message.error("备份文件不能超过 5MB");
            return;
          }
          try {
            const backup = parseLearningBackup(await file.text());
            setPendingBackup(backup);
            setRestoreMode("merge");
          } catch (error) {
            message.error(error.message || "无法读取备份文件");
          }
        }}
      />
      <Space wrap>
        <Button icon={<DownloadOutlined />} onClick={() => downloadJson(exportData())}>
          导出
        </Button>
        <Button icon={<UploadOutlined />} onClick={() => fileRef.current?.click()}>
          恢复
        </Button>
        <Popconfirm
          title="清空本机学习记录？"
          description="完成状态、笔记、答题和复习计划都会被删除。"
          okText="确认清空"
          cancelText="取消"
          onConfirm={async () => {
            await resetAll();
            message.success("学习记录已清空");
          }}
        >
          <Button danger className="reset-data-button" icon={<DeleteOutlined />}>重置</Button>
        </Popconfirm>
      </Space>
      <Modal
        open={Boolean(pendingBackup)}
        title="恢复学习记录"
        okText={restoreMode === "merge" ? "合并恢复" : "覆盖恢复"}
        cancelText="取消"
        confirmLoading={restoring}
        onCancel={() => setPendingBackup(null)}
        onOk={async () => {
          setRestoring(true);
          try {
            await importBackup(pendingBackup, restoreMode);
            message.success("学习记录已恢复");
            setPendingBackup(null);
          } catch (error) {
            message.error(error.message || "恢复失败");
          } finally {
            setRestoring(false);
          }
        }}
      >
        {summary && (
          <Space orientation="vertical" size={14} className="full-width">
            <Paragraph>请确认备份内容和恢复方式。导入前不会修改当前记录。</Paragraph>
            <Descriptions
              size="small"
              column={2}
              items={[
                { key: "progress", label: "完成记录", children: `${summary.progress} 项` },
                { key: "notes", label: "笔记", children: `${summary.notes} 条` },
                { key: "attempts", label: "答题历史", children: `${summary.attempts} 次` },
                { key: "reviews", label: "复习卡片", children: `${summary.reviews} 张` },
              ]}
            />
            <Text type="secondary">
              导出时间：{summary.exportedAt.toLocaleString("zh-CN")}
            </Text>
            <Radio.Group
              value={restoreMode}
              onChange={(event) => setRestoreMode(event.target.value)}
              options={[
                { value: "merge", label: "合并：保留较新的记录" },
                { value: "replace", label: "覆盖：先清空当前记录" },
              ]}
            />
          </Space>
        )}
      </Modal>
    </>
  );
}
