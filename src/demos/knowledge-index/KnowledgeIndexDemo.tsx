import { useEffect, useRef, useState } from "react";

export function KnowledgeIndexDemo() {
  const [ready, setReady] = useState(false);
  const observer = useRef<MutationObserver | null>(null);

  useEffect(() => () => observer.current?.disconnect(), []);

  function watchFirstScreen(frame: HTMLIFrameElement) {
    observer.current?.disconnect();

    const page = frame.contentDocument;
    const status = page?.getElementById("status");
    if (!page || !status) {
      setReady(true);
      return;
    }

    setReady(false);
    function reveal() {
      if (
        page?.querySelector('[data-testid="topology-card"]') ||
        status?.classList.contains("failed")
      ) {
        observer.current?.disconnect();
        setReady(true);
      }
    }

    observer.current = new MutationObserver(reveal);
    observer.current.observe(page.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "data-testid"],
    });
    reveal();
  }

  return (
    <main className="demo-embedded-page">
      <iframe
        className={`block size-full border-0${ready ? "" : " invisible"}`}
        src="./knowledge-index/index.html"
        title="知识库同步"
        aria-busy={!ready}
        onLoad={(event) => watchFirstScreen(event.currentTarget)}
      />
      {!ready && (
        <div className="demo-embedded-loading" role="status">
          正在加载知识库…
        </div>
      )}
    </main>
  );
}
