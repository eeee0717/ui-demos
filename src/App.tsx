import {
  lazy,
  startTransition,
  Suspense,
  useEffect,
  useState,
  type MouseEventHandler,
} from "react";
import knowledgeIndexCover from "./assets/demo-previews/knowledge-index.webp";
import streamedTextCover from "./assets/demo-previews/streamed-text.webp";
import { DemoNavigation } from "./DemoNavigation";
import { KnowledgeIndexDemo } from "./demos/knowledge-index/KnowledgeIndexDemo";

const StreamedTextDemo = lazy(() => import("./demos/streamed-text/StreamedTextDemo"));

const demos = [
  {
    key: "streamed-text",
    name: "AI 流式文本",
    description: "在同一段模拟回答上试用五种流式文字动效。",
    cover: streamedTextCover,
    coverAlt: "生成中的文本带着绿色渐变前缘，右侧是动效调参面板。",
    source: {
      author: "枯白 Kubai",
      url: "https://x.com/Kubai087/status/2132276886772269225?a=dw2uH2UlxrMLBAVNtRA&s=20",
    },
    Component: StreamedTextDemo,
  },
  {
    key: "knowledge-index",
    name: "知识库同步",
    description: "资料源并行索引、动态拓扑和实时分块计数。",
    cover: knowledgeIndexCover,
    coverAlt: "四条彩色连线通往索引拓扑，右侧显示每个资料源的索引进度。",
    source: {
      author: "Maxim Kuznetsov",
      url: "https://x.com/disarto_max/status/2131796022523539636?s=20",
    },
    Component: KnowledgeIndexDemo,
  },
];

function readDemoKey() {
  return new URLSearchParams(window.location.search).get("demo");
}

export function App() {
  const [key, setKey] = useState(readDemoKey);
  const entry = demos.find((demo) => demo.key === key);

  useEffect(() => {
    const sync = () => startTransition(() => setKey(readDemoKey()));
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const navigate: MouseEventHandler<HTMLAnchorElement> = (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    const next = new URL(event.currentTarget.href);
    const nextKey = next.searchParams.get("demo");
    if (nextKey !== readDemoKey()) {
      window.history.pushState(null, "", next.pathname + next.search);
      startTransition(() => setKey(nextKey));
      window.scrollTo(0, 0);
    }
  };

  return (
    <div className="demo-shell">
      <DemoNavigation onNavigate={navigate} />
      <div className="demo-content">
        <Suspense
          fallback={
            <div className="demo-embedded-page">
              <div className="demo-embedded-loading" role="status">
                正在加载 Demo…
              </div>
            </div>
          }
        >
          {entry ? <entry.Component /> : <DemoGallery onNavigate={navigate} />}
        </Suspense>
      </div>
    </div>
  );
}

function DemoGallery({ onNavigate }: { onNavigate: MouseEventHandler<HTMLAnchorElement> }) {
  return (
    <main className="demo-container">
      <h1 className="mb-5 text-3xl font-black tracking-tight">Demo 广场</h1>
      <ul className="grid gap-6 sm:grid-cols-2">
        {demos.map((demo) => (
          <li key={demo.key} className="min-w-0">
            <article className="demo-frame demo-card">
              <a
                className="demo-card-link"
                href={`?demo=${demo.key}`}
                aria-labelledby={`${demo.key}-title`}
                onClick={onNavigate}
              >
                <img
                  className="demo-card-cover"
                  src={demo.cover}
                  alt={demo.coverAlt}
                  width={1090}
                  height={614}
                  decoding="async"
                />
                <div className="demo-card-caption">
                  <h2 id={`${demo.key}-title`}>{demo.name}</h2>
                  <span className="demo-card-arrow" aria-hidden="true">
                    →
                  </span>
                  <p>{demo.description}</p>
                </div>
              </a>
              <footer className="demo-card-source">
                <a href={demo.source.url} target="_blank" rel="noopener noreferrer">
                  @{demo.source.author}
                </a>
              </footer>
            </article>
          </li>
        ))}
      </ul>
    </main>
  );
}
