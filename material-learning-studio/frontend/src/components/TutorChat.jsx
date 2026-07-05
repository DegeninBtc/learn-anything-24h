import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Copy,
  LoaderCircle,
  PlugZap,
  RotateCcw,
  Send,
  WifiOff,
} from "lucide-react";
import { api } from "../api.js";

const TERMINAL_EVENTS = new Set(["done", "error", "cancelled"]);
const INPUT_EVENTS = new Set(["ask_user", "awaiting_user", "user_input_required"]);

function readStored(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function websocketUrl(path) {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}${path}`;
}

export default function TutorChat({ data }) {
  const storageKey = `fold-deeptutor:${data.id}`;
  const initial = readStored(storageKey, {});
  const [tutor, setTutor] = useState(data.tutor || {});
  const [messages, setMessages] = useState(initial.messages || []);
  const [sessionId, setSessionId] = useState(initial.sessionId || "");
  const [connection, setConnection] = useState("idle");
  const [activity, setActivity] = useState("");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const socketRef = useRef(null);
  const assistantIdRef = useRef("");
  const pendingTurnRef = useRef("");
  const transcriptRef = useRef(null);

  const canConnect = ["ready", "indexing"].includes(tutor.state);

  useEffect(() => {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        sessionId,
        messages: messages.slice(-60),
      }),
    );
  }, [messages, sessionId, storageKey]);

  useEffect(() => {
    transcriptRef.current?.scrollTo({
      top: transcriptRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, activity]);

  useEffect(() => {
    if (!canConnect) return undefined;
    setConnection("connecting");
    setError("");
    const socket = new WebSocket(websocketUrl(api.tutorSocketPath(data.id)));
    socketRef.current = socket;

    socket.onopen = () => setConnection("connecting");
    socket.onmessage = (messageEvent) => {
      let event;
      try {
        event = JSON.parse(messageEvent.data);
      } catch {
        return;
      }

      if (event.type === "connected") {
        setConnection("online");
        return;
      }

      if (event.type === "content" && event.content) {
        const messageId = assistantIdRef.current || `assistant-${Date.now()}`;
        assistantIdRef.current = messageId;
        setMessages((current) => {
          const found = current.find((item) => item.id === messageId);
          if (!found) {
            return [
              ...current,
              { id: messageId, role: "assistant", text: String(event.content) },
            ];
          }
          return current.map((item) =>
            item.id === messageId
              ? { ...item, text: `${item.text}${event.content}` }
              : item,
          );
        });
      }

      if (event.type === "tool_call") {
        setActivity("导师正在查阅材料与调用工具……");
      } else if (event.type === "stage_start") {
        setActivity(event.stage ? `正在进行：${event.stage}` : "导师正在思考……");
      } else if (event.type === "tool_result" || event.type === "stage_end") {
        setActivity("正在整理回答……");
      }

      if (INPUT_EVENTS.has(event.type)) {
        pendingTurnRef.current = event.turn_id || event.metadata?.turn_id || "";
        setBusy(false);
        setActivity("导师正在等你的回答。");
      }

      if (TERMINAL_EVENTS.has(event.type)) {
        const nextSession =
          event.session_id ||
          event.metadata?.session_id ||
          sessionId;
        if (nextSession) setSessionId(nextSession);
        assistantIdRef.current = "";
        pendingTurnRef.current = "";
        setBusy(false);
        setActivity("");
        if (event.type === "error") {
          const message = event.content || "DeepTutor 返回了一个错误。";
          setError(message);
        }
      }
    };
    socket.onerror = () => setError("无法建立 DeepTutor 实时连接。");
    socket.onclose = () => {
      socketRef.current = null;
      setConnection("offline");
      setBusy(false);
    };

    return () => {
      socket.close();
      socketRef.current = null;
    };
  }, [canConnect, data.id]);

  const syncTutor = async () => {
    setSyncing(true);
    setError("");
    try {
      const result = await api.syncTutor(data.id);
      setTutor(result);
    } catch (syncError) {
      setError(syncError.message);
    } finally {
      setSyncing(false);
    }
  };

  const send = () => {
    const text = input.trim();
    const socket = socketRef.current;
    if (!text || !socket || socket.readyState !== WebSocket.OPEN || busy) return;

    setMessages((current) => [
      ...current,
      { id: `user-${Date.now()}`, role: "user", text },
    ]);
    setInput("");
    setError("");
    setBusy(true);
    setActivity("导师正在阅读你的问题……");

    if (pendingTurnRef.current) {
      socket.send(
        JSON.stringify({
          type: "submit_user_reply",
          turn_id: pendingTurnRef.current,
          text,
        }),
      );
      return;
    }

    assistantIdRef.current = `assistant-${Date.now()}`;
    socket.send(
      JSON.stringify({
        type: "start_turn",
        content: text,
        capability: "chat",
        session_id: sessionId || null,
        language: "zh",
      }),
    );
  };

  const resetConversation = () => {
    setSessionId("");
    setMessages([]);
    setError("");
    setActivity("");
    assistantIdRef.current = "";
    pendingTurnRef.current = "";
  };

  const copyFallbackPrompt = async () => {
    await navigator.clipboard.writeText(
      data.codexPrompt || `请作为我的学习教练，围绕《${data.title}》提问并纠正我的理解。`,
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  if (!canConnect) {
    return (
      <div className="learning-section coach-section">
        <div className="section-title">
          <div>
            <small>DEEPTUTOR COACH</small>
            <h2>把网页变成持续的学习对话</h2>
          </div>
        </div>
        <div className="tutor-unavailable">
          <WifiOff size={30} />
          <h3>DeepTutor 暂未就绪</h3>
          <p>{tutor.message || "启动 DeepTutor 后，再为这份材料建立知识库。"}</p>
          {error && <div className="tutor-error">{error}</div>}
          <div className="tutor-actions">
            <button className="button primary" onClick={syncTutor} disabled={syncing}>
              {syncing ? <LoaderCircle className="spin" size={17} /> : <PlugZap size={17} />}
              {syncing ? "正在连接" : "重新连接并同步"}
            </button>
            <button className="button secondary" onClick={copyFallbackPrompt}>
              <Copy size={17} />
              {copied ? "已复制" : "仍用 Codex 提示词"}
            </button>
          </div>
          <small>
            默认检测 http://127.0.0.1:8001；可通过 DEEPTUTOR_BASE_URL 修改。
          </small>
        </div>
      </div>
    );
  }

  return (
    <div className="learning-section coach-section">
      <div className="section-title">
        <div>
          <small>DEEPTUTOR COACH</small>
          <h2>基于原材料的实时导师</h2>
        </div>
        <div className={`tutor-connection ${connection}`}>
          <span />
          {connection === "online" ? "已连接" : connection === "connecting" ? "连接中" : "连接断开"}
        </div>
      </div>

      {tutor.state === "indexing" && (
        <div className="tutor-notice">
          DeepTutor 正在建立材料索引；现在可以对话，但最初几分钟的原文检索可能不完整。
        </div>
      )}

      <div className="tutor-shell">
        <div className="tutor-transcript" ref={transcriptRef} aria-live="polite">
          {!messages.length && (
            <div className="tutor-welcome">
              <Bot size={28} />
              <h3>从你现在真正卡住的地方开始</h3>
              <p>可以让我检查理解、解释某个章节、追问一个概念，或根据错题继续出题。</p>
            </div>
          )}
          {messages.map((message) => (
            <article className={`tutor-message ${message.role}`} key={message.id}>
              <strong>{message.role === "user" ? "你" : "导师"}</strong>
              <p>{message.text}</p>
            </article>
          ))}
          {activity && (
            <div className="tutor-activity">
              <LoaderCircle className="spin" size={15} />
              {activity}
            </div>
          )}
        </div>

        {error && <div className="tutor-error">{error}</div>}

        <div className="tutor-composer">
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                send();
              }
            }}
            placeholder="写下你的问题或当前理解；Enter 发送，Shift+Enter 换行"
            rows={3}
            disabled={connection !== "online"}
          />
          <button
            className="button primary"
            onClick={send}
            disabled={!input.trim() || busy || connection !== "online"}
          >
            {busy ? <LoaderCircle className="spin" size={17} /> : <Send size={17} />}
            {busy ? "回答中" : "发送"}
          </button>
        </div>

        <footer className="tutor-footer">
          <span>知识库：{tutor.kbName}</span>
          <button onClick={resetConversation}>
            <RotateCcw size={14} />
            新对话
          </button>
        </footer>
      </div>
    </div>
  );
}
