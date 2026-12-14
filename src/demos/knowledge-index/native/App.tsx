import {
  announce,
  batch,
  Canvas,
  cleanup,
  colorScheme,
  computed,
  effect,
  mount,
  Picker,
  reduceMotion,
  Scroll,
  signal,
  Text,
  View,
  windowSize,
} from "nsh";
import { Badge } from "nsh-neobrutalism/badge";
import { Button } from "nsh-neobrutalism/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "nsh-neobrutalism/card";
import { Progress } from "nsh-neobrutalism/progress";
import { applyTheme } from "nsh-neobrutalism/theme";
import { accent, accentInk, palette } from "./palette";
import {
  demoSources,
  indexSource,
  type IndexedSource,
  type Jobs,
  type Source,
  type SourceId,
} from "./sources";
import { drawTopology } from "./topology";

const counts = new Intl.NumberFormat("en-US");
const staggerMs = 640;

function SourceRow(props: { source: () => IndexedSource; connect: (id: SourceId) => void }) {
  const { source } = props;
  const progressLabel = () => `${Math.floor(source().progress * 100)}%`;
  return (
    <View class="relative border-t-2 border-border py-3">
      <View class="flex-row items-center justify-between gap-3">
        <View class="min-w-0 flex-1 flex-row items-center gap-2.5">
          <View
            class="size-3 shrink-0 border-2 border-border"
            style={{
              backgroundColor: colorScheme() === "dark" ? source().darkColor : source().color,
            }}
            accessibilityElementsHidden={true}
          />
          <View class="min-w-0 flex-1 gap-1">
            <Text class="text-sm font-bold text-foreground">{source().name}</Text>
            <Text class="text-xs text-foreground" style={{ numberOfLines: 1 }}>
              {source().detail}
            </Text>
          </View>
        </View>
        <If
          when={source().status === "idle"}
          else={
            <Badge variant={source().status === "ready" ? "neutral" : "default"}>
              <Text class="text-xs font-bold text-foreground">
                {source().status === "ready"
                  ? `${counts.format(source().indexed)} 块`
                  : source().status === "queued"
                    ? "已排队"
                    : progressLabel()}
              </Text>
            </Badge>
          }
        >
          <Button
            variant="neutral"
            size="xs"
            label="连接"
            accessibilityLabel={`连接${source().name}`}
            onPress={() => props.connect(source().id)}
          />
        </If>
      </View>
      <If when={source().status === "syncing"}>
        <View class="absolute inset-x-0 bottom-1">
          <Progress
            max={1}
            value={source().progress}
            trackClass="h-2"
            accessibilityLabel={`${source().name}索引进度`}
          />
        </View>
      </If>
    </View>
  );
}

function App() {
  const jobs = signal<Jobs>({});
  const upload = signal<Source | undefined>(undefined);
  const now = signal(0);
  const picking = signal(false);
  const pickError = signal("");
  const sources = computed(() => {
    const local = upload();
    return local ? [...demoSources, local] : demoSources;
  });
  const indexed = computed(() => sources().map((source) => indexSource(source, jobs(), now())));
  const ready = computed(() => indexed().filter((source) => source.status === "ready").length);
  const pending = computed(
    () =>
      indexed().filter((source) => source.status === "queued" || source.status === "syncing")
        .length,
  );
  const chunks = computed(() => indexed().reduce((total, source) => total + source.indexed, 0));
  const hasIdle = computed(() => indexed().some((source) => source.status === "idle"));
  const wide = computed(() => windowSize().width >= 830);
  let frame: number | undefined;
  let pickVersion = 0;

  function animate() {
    frame ??= requestAnimationFrame(tick);
  }

  function tick() {
    frame = undefined;
    const time = performance.now();
    if (time - now() >= 32) {
      now.set(time);
    }
    if (pending()) {
      animate();
    }
  }

  function connect(ids: SourceId[]) {
    const start = performance.now();
    const next = { ...jobs() };
    ids
      .filter((id) => next[id] === undefined)
      .forEach((id, index) => {
        next[id] = start + index * staggerMs;
      });
    batch(() => {
      now.set(start);
      jobs.set(next);
    });
    animate();
  }

  async function pickFiles() {
    const version = ++pickVersion;
    picking.set(true);
    pickError.set("");
    try {
      const files = await Picker.pickFiles({ multiple: true, maxSize: 1 });
      if (version !== pickVersion || !files.length) {
        return;
      }
      const start = performance.now();
      batch(() => {
        upload.set({
          id: "files",
          name: "本地样本",
          detail:
            files.length === 1 ? files[0].name : `${files.length} 个文件 · ${files[0].name} 等`,
          chunks: files.reduce(
            (total, file) => total + Math.max(1, Math.ceil(file.size / 4096)),
            0,
          ),
          duration: 1800,
          color: "#a55832",
          darkColor: "#f3b48f",
        });
        now.set(start);
        jobs.update((previous) => ({ ...previous, files: start }));
      });
      animate();
    } catch {
      if (version === pickVersion) {
        pickError.set("无法打开文件选择器，请再试一次。");
      }
    } finally {
      if (version === pickVersion) {
        picking.set(false);
      }
    }
  }

  function reset() {
    pickVersion += 1;
    cancelAnimationFrame(frame);
    frame = undefined;
    batch(() => {
      jobs.set({});
      upload.set(undefined);
      picking.set(false);
      pickError.set("");
    });
  }

  let wasPending = false;
  effect(() => {
    const active = pending() > 0;
    if (wasPending && !active && ready()) {
      announce(`索引完成，已连接 ${ready()} 个资料源，共 ${counts.format(chunks())} 块。`);
    }
    wasPending = active;
  });
  cleanup(() => {
    pickVersion += 1;
    cancelAnimationFrame(frame);
  });

  return (
    <Scroll class="flex-1 bg-secondary">
      <View class="w-full max-w-[1140px] self-center gap-6 p-5 md:p-9">
        <View class="gap-3 rounded-(--radius) border-2 border-border bg-background p-5 shadow-[4px_4px_0_0_var(--border)] md:p-7">
          <View class="flex-row flex-wrap items-center justify-between gap-3">
            <Text
              role="header"
              class="shrink font-black text-foreground"
              style={{ fontSize: wide() ? 44 : 30 }}
            >
              知识库同步
            </Text>
            <Button
              variant="neutral"
              size="sm"
              label="重置"
              disabled={!ready() && !pending() && !picking()}
              onPress={reset}
            />
          </View>
          <Text class="text-sm font-medium text-foreground">
            连接资料源，观察并行索引和分块入库。
          </Text>
        </View>

        <View class={wide() ? "flex-row items-stretch gap-6" : "flex-col gap-6"}>
          <Card class={wide() ? "min-w-0 flex-[1.2]" : "w-full"} size="sm" testID="topology-card">
            <CardHeader class="min-h-9">
              <CardTitle role="header">索引拓扑</CardTitle>
              <CardAction>
                <Badge variant={pending() ? "default" : "neutral"}>
                  <Text class="text-xs font-bold text-foreground">
                    {pending() ? "索引中" : ready() ? "可搜索" : "等待连接"}
                  </Text>
                </Badge>
              </CardAction>
            </CardHeader>
            <CardContent class="flex-1 gap-4">
              <View class="overflow-hidden rounded-(--radius) border-2 border-border bg-secondary">
                <Canvas
                  class="w-full"
                  style={{ aspectRatio: 520 / 280 }}
                  accessibilityElementsHidden={true}
                  draw={(context) =>
                    drawTopology(context, indexed(), now(), reduceMotion(), colorScheme())
                  }
                />
              </View>
              <View class="mt-auto flex-row flex-wrap gap-3">
                <View class="min-w-[110px] flex-1 gap-1 rounded-(--radius) border-2 border-border bg-secondary p-3">
                  <Text class="text-xs font-bold text-foreground">已连接资料源</Text>
                  <Text class="text-2xl font-black text-foreground" testID="source-count">
                    {`${ready()} / ${sources().length}`}
                  </Text>
                </View>
                <View class="min-w-[110px] flex-1 gap-1 rounded-(--radius) border-2 border-border bg-secondary p-3">
                  <Text class="text-xs font-bold text-foreground">已索引分块</Text>
                  <Text class="text-2xl font-black text-foreground" testID="chunk-count">
                    {counts.format(chunks())}
                  </Text>
                </View>
              </View>
            </CardContent>
          </Card>

          <Card class={wide() ? "min-w-0 flex-1" : "w-full"} size="sm" testID="sources-card">
            <CardHeader class="min-h-9">
              <CardTitle role="header">资料源</CardTitle>
              <CardAction>
                <Button
                  label="全部连接"
                  size="sm"
                  disabled={!hasIdle()}
                  onPress={() => connect(sources().map((source) => source.id))}
                />
              </CardAction>
            </CardHeader>
            <CardContent class="flex-1 gap-3">
              <View>
                <Each of={indexed()} key={(source) => source.id}>
                  {(source) => <SourceRow source={source} connect={(id) => connect([id])} />}
                </Each>
              </View>
              <View class="mt-auto flex-row flex-wrap items-center justify-between gap-3 rounded-(--radius) border-2 border-border bg-secondary p-3">
                <View class="min-w-0 gap-1">
                  <Text class="text-sm font-bold text-foreground">本地文件</Text>
                  <Text class="text-xs text-foreground">使用文件大小模拟分块。</Text>
                  <If when={pickError()}>
                    <Text class="text-xs font-bold text-foreground">{pickError()}</Text>
                  </If>
                </View>
                <Button
                  label="选择文件"
                  variant="neutral"
                  size="xs"
                  disabled={picking()}
                  onPress={() => void pickFiles()}
                />
              </View>
            </CardContent>
          </Card>
        </View>
      </View>
    </Scroll>
  );
}

applyTheme(
  { main: accent, bg: palette.light.paper, darkBg: palette.dark.paper },
  {
    foreground: palette.light.ink,
    border: "#000000",
    mainForeground: accentInk,
    secondaryBackground: palette.light.background,
    dark: {
      foreground: palette.dark.ink,
      border: "#000000",
      ring: "#ffffff",
      main: accent,
      mainForeground: accentInk,
      secondaryBackground: palette.dark.background,
    },
  },
);
mount(App);
