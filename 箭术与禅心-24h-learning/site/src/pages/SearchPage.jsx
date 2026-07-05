import { useEffect, useState } from "react";
import {
  Button,
  Card,
  Empty,
  Input,
  Select,
  Skeleton,
  Space,
  Tag,
  Typography,
} from "antd";
import { ArrowRightOutlined, LinkOutlined, SearchOutlined } from "@ant-design/icons";
import { useNavigate, useSearchParams } from "react-router-dom";
import { searchLearningContent } from "../lib/searchIndex.js";
import { safeExternalUrl } from "../lib/contentSecurity.js";

const { Title, Paragraph, Text } = Typography;

function highlightText(text, query) {
  const value = String(text || "");
  const cleanQuery = String(query || "").trim();
  if (!cleanQuery) return value;
  const pattern = new RegExp(`(${cleanQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
  return value.split(pattern).map((part, index) => (
    part.toLowerCase() === cleanQuery.toLowerCase()
      ? <mark key={`${part}:${index}`}>{part}</mark>
      : part
  ));
}

export default function SearchPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const [draft, setDraft] = useState(query);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [typeFilter, setTypeFilter] = useState("all");
  const [moduleFilter, setModuleFilter] = useState("all");

  useEffect(() => {
    setDraft(query);
    setTypeFilter("all");
    setModuleFilter("all");
    if (!query) {
      setResults([]);
      return;
    }
    let active = true;
    setLoading(true);
    searchLearningContent(query)
      .then((items) => {
        if (active) setResults(items);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query]);

  const submit = (value) => {
    const clean = String(value || "").trim().slice(0, 100);
    setSearchParams(clean ? { q: clean } : {});
  };
  const typeOptions = [...new Set(results.map((item) => item.type))];
  const moduleOptions = [...new Map(results.map((item) => (
    [item.moduleId, { value: item.moduleId, label: item.moduleTitle }]
  ))).values()];
  const filteredResults = results.filter((item) => (
    (typeFilter === "all" || item.type === typeFilter)
    && (moduleFilter === "all" || item.moduleId === moduleFilter)
  ));

  return (
    <Space orientation="vertical" size={20} className="full-width">
      <Card className="search-hero">
        <Text className="eyebrow">知识库、练习、概念与来源</Text>
        <Title level={1}>搜索全部学习内容</Title>
        <Paragraph>支持中文关键词，例如“无我”“放箭”“分享稿”“过度控制”。</Paragraph>
        <Input.Search
          aria-label="搜索学习内容"
          size="large"
          enterButton={<><SearchOutlined /> 搜索</>}
          value={draft}
          maxLength={100}
          placeholder="输入概念、问题或练习名称"
          onChange={(event) => setDraft(event.target.value)}
          onSearch={submit}
        />
        {!query && (
          <Space wrap className="search-suggestions">
            {["无我", "不放箭的放箭", "靶心", "一页分享稿"].map((item) => (
              <Button key={item} size="small" onClick={() => submit(item)}>{item}</Button>
            ))}
          </Space>
        )}
      </Card>

      <Card
        title={query ? `“${query}”的搜索结果（${filteredResults.length}/${results.length}）` : "等待搜索"}
        className="glass-card search-results-card"
        extra={results.length ? (
          <Space wrap>
            <Select
              aria-label="按内容类型筛选"
              value={typeFilter}
              onChange={setTypeFilter}
              options={[
                { value: "all", label: "全部类型" },
                ...typeOptions.map((type) => ({ value: type, label: type })),
              ]}
            />
            <Select
              aria-label="按学习模块筛选"
              value={moduleFilter}
              onChange={setModuleFilter}
              options={[
                { value: "all", label: "全部模块" },
                ...moduleOptions,
              ]}
            />
          </Space>
        ) : null}
      >
        {loading ? (
          <Skeleton active paragraph={{ rows: 8 }} />
        ) : filteredResults.length ? (
          <div className="search-result-list">
            {filteredResults.map((item) => {
              const externalUrl = safeExternalUrl(item.source);
              return (
                <article className="search-result" data-result-id={item.id} key={item.id}>
                  <div>
                    <Space wrap>
                      <Tag color="volcano">{item.type}</Tag>
                      <Tag>{item.moduleTitle}</Tag>
                      <Text strong>{highlightText(item.title, query)}</Text>
                    </Space>
                    <Space orientation="vertical" size={5}>
                      <Text>{highlightText(item.snippet, query)}</Text>
                      {externalUrl ? (
                        <a href={externalUrl} target="_blank" rel="noopener noreferrer">
                          <LinkOutlined /> 查看外部来源
                        </a>
                      ) : (
                        <Text type="secondary">{item.source}</Text>
                      )}
                    </Space>
                  </div>
                  <Button type="link" icon={<ArrowRightOutlined />} onClick={() => navigate(item.path)}>
                    打开位置
                  </Button>
                </article>
              );
            })}
          </div>
        ) : (
          <Empty description={query ? "当前筛选下没有结果；可以清除筛选或缩短关键词" : "输入关键词开始搜索"} />
        )}
      </Card>
    </Space>
  );
}
