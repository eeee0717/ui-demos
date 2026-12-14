export type SourceId = "docs" | "repo" | "help" | "notes" | "files";

export type Source = {
  id: SourceId;
  name: string;
  detail: string;
  chunks: number;
  duration: number;
  color: string;
  darkColor: string;
};

export const demoSources: Source[] = [
  {
    id: "docs",
    name: "产品文档",
    detail: "docs.example.com / 指南",
    chunks: 1248,
    duration: 2750,
    color: "#087951",
    darkColor: "#00dc82",
  },
  {
    id: "repo",
    name: "代码仓库",
    detail: "studio/platform / README + docs",
    chunks: 768,
    duration: 3050,
    color: "#147773",
    darkColor: "#6cddc7",
  },
  {
    id: "help",
    name: "帮助中心",
    detail: "326 篇已发布文章",
    chunks: 1536,
    duration: 3200,
    color: "#006abe",
    darkColor: "#79c9fb",
  },
  {
    id: "notes",
    name: "团队笔记",
    detail: "Workspace / Research",
    chunks: 512,
    duration: 2350,
    color: "#855617",
    darkColor: "#f0c66e",
  },
];

export type Jobs = Partial<Record<SourceId, number>>;

export function indexSource(source: Source, jobs: Jobs, now: number) {
  const start = jobs[source.id];
  const progress =
    start === undefined ? 0 : Math.max(0, Math.min(1, (now - start) / source.duration));
  const status =
    start === undefined ? "idle" : now < start ? "queued" : progress === 1 ? "ready" : "syncing";

  return { ...source, progress, status, indexed: Math.floor(progress * source.chunks) } as const;
}

export type IndexedSource = ReturnType<typeof indexSource>;
