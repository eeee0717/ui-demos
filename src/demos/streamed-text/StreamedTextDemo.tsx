import { useEffect, useRef, useState, type CSSProperties } from "react";
import { playStream, type StreamPhase } from "./playback";
import { samples } from "./samples";
import {
  defaults,
  descriptions,
  effectIds,
  labels,
  sliderConfig,
  sliders,
  type Effect,
  type Tuning,
  type Unit,
} from "./settings";
import "./streamed-text.css";

const units: Record<Unit, string> = { letter: "逐字符", word: "逐词", phrase: "逐短句" };
const languages = { en: "EN", zh: "中文" };
const languageIds = Object.keys(languages) as (keyof typeof languages)[];
const effectSliderRows = Math.max(...Object.values(sliders).map((settings) => settings.length));
const statusLabels: Record<StreamPhase, string> = {
  waiting: "等待首段",
  thinking: "等待首段",
  streaming: "生成中",
  complete: "已完成",
  stopped: "已停止",
};

export default function StreamedTextDemo() {
  const outputRef = useRef<HTMLDivElement>(null);
  const roseRef = useRef<HTMLCanvasElement>(null);
  const pixelsRef = useRef<HTMLCanvasElement>(null);
  const playbackRef = useRef<ReturnType<typeof playStream>>(null);
  const [phase, setPhase] = useState<StreamPhase>("waiting");
  const [effect, setEffect] = useState<Effect>("soft");
  const [settings, setSettings] = useState(defaults);
  const [language, setLanguage] = useState<keyof typeof samples>("en");
  const [draft, setDraft] = useState("");
  const [custom, setCustom] = useState("");
  const [run, setRun] = useState(0);
  const tuning = settings[effect];
  const response = custom || samples[language].response;
  const active = phase !== "complete" && phase !== "stopped";

  useEffect(() => {
    const output = outputRef.current;
    const rose = roseRef.current;
    const pixels = pixelsRef.current;
    if (!output || !rose || !pixels) {
      return;
    }

    const playback = playStream(output, rose, pixels, response, effect, tuning, setPhase);
    playbackRef.current = playback;
    return playback.cancel;
  }, [response, effect, tuning, run]);

  function change<K extends keyof Tuning>(key: K, value: Tuning[K]) {
    setSettings((previous) => ({
      ...previous,
      [effect]: { ...previous[effect], [key]: value },
    }));
  }

  return (
    <main className="stream-lab">
      <div className="demo-container">
        <header className="demo-hero demo-frame mb-6">
          <h1>流式文本实验室</h1>
          <p className="mt-2 text-sm leading-relaxed">用同一段模拟回答，试出适合它的文字动效。</p>
        </header>

        <div className="stream-workbench">
          <section className="demo-frame demo-panel stream-stage" aria-labelledby="stream-preview">
            <div className="stream-paper" data-phase={phase}>
              <div className="stream-paper-header">
                <div>
                  <h2 id="stream-preview">对话预览</h2>
                  <span className="stream-state" aria-hidden="true">
                    {statusLabels[phase]}
                  </span>
                </div>
                <div className="stream-picker stream-language" role="group" aria-label="示例语言">
                  {languageIds.map((choice) => (
                    <button
                      type="button"
                      key={choice}
                      aria-pressed={language === choice}
                      onClick={() => {
                        setLanguage(choice);
                        setCustom("");
                        setRun((current) => current + 1);
                      }}
                    >
                      {languages[choice]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="stream-log" role="region" aria-label="对话内容" tabIndex={0}>
                <div className="stream-prompt" lang={custom ? undefined : language}>
                  {custom ? "预览自定义文字" : samples[language].prompt}
                </div>
                <div className="stream-response">
                  <div className="stream-thinking" aria-hidden="true">
                    <canvas ref={roseRef} />
                    <span className="stream-thinking-label" lang="en">
                      Thinking
                    </span>
                  </div>
                  <div
                    ref={outputRef}
                    className="stream-output"
                    aria-busy={active}
                    lang={custom ? undefined : language}
                  />
                  <canvas ref={pixelsRef} className="stream-pixels" aria-hidden="true" />
                </div>
              </div>

              <form
                className="stream-composer"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!active && draft.trim()) {
                    setCustom(draft.trim());
                    setDraft("");
                    setRun((current) => current + 1);
                  }
                }}
              >
                <input
                  aria-label="自定义文字"
                  placeholder="输入一段文字试试"
                  value={draft}
                  maxLength={600}
                  onChange={(event) => setDraft(event.currentTarget.value)}
                />
                {active ? (
                  <button
                    type="button"
                    className="demo-button demo-button-primary"
                    onClick={() => playbackRef.current?.stop()}
                  >
                    <span className="stream-stop-mark" aria-hidden="true" />
                    停止
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="demo-button demo-button-primary"
                    disabled={!draft.trim()}
                  >
                    播放
                  </button>
                )}
              </form>
            </div>
          </section>

          <section
            className="demo-frame demo-panel stream-controls"
            aria-labelledby="stream-controls-title"
          >
            <h2 id="stream-controls-title">动效与参数</h2>
            <div className="stream-effects" role="group" aria-label="动效">
              {effectIds.map((choice) => (
                <button
                  type="button"
                  className="demo-button"
                  key={choice}
                  aria-pressed={effect === choice}
                  onClick={() => {
                    setEffect(choice);
                    setRun((current) => current + 1);
                  }}
                >
                  {labels[choice]}
                </button>
              ))}
            </div>

            <div className="stream-description">
              {effectIds.map((choice) => (
                <p key={choice} className={effect === choice ? undefined : "invisible"}>
                  {descriptions[choice]}
                </p>
              ))}
            </div>
            <div className="stream-parameters">
              <div
                className="stream-slider-list"
                style={{ "--stream-slider-rows": effectSliderRows } as CSSProperties}
              >
                {[...sliders[effect], "speed" as const].map((key) => {
                  const { label, min, max, suffix, step } = sliderConfig[key];
                  return (
                    <label
                      key={key}
                      className={
                        key === "speed" ? "stream-slider stream-slider-common" : "stream-slider"
                      }
                    >
                      <span>{label}</span>
                      <output>
                        {tuning[key]}
                        {suffix}
                      </output>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        step={step ?? 1}
                        value={tuning[key]}
                        style={
                          {
                            "--stream-fill": `${((tuning[key] - min) / (max - min)) * 100}%`,
                          } as CSSProperties
                        }
                        aria-label={label}
                        aria-valuetext={`${tuning[key]}${suffix}`}
                        onChange={(event) => change(key, event.currentTarget.valueAsNumber)}
                      />
                    </label>
                  );
                })}
              </div>
              <div className="stream-unit-row">
                <span>呈现单位</span>
                <div className="stream-picker stream-units" role="group" aria-label="呈现单位">
                  {(Object.keys(units) as Unit[]).map((unit) => (
                    <button
                      type="button"
                      key={unit}
                      aria-pressed={tuning.unit === unit}
                      onClick={() => change("unit", unit)}
                    >
                      {units[unit]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="stream-controls-actions">
              <button
                type="button"
                className="demo-button demo-button-primary"
                onClick={() => setRun((current) => current + 1)}
              >
                重播
              </button>
              <button
                type="button"
                className="demo-button"
                onClick={() => {
                  setSettings((previous) => ({ ...previous, [effect]: defaults[effect] }));
                  setRun((current) => current + 1);
                }}
              >
                恢复默认
              </button>
            </div>
          </section>
        </div>
      </div>
      <div className="sr-only" role="status" aria-atomic="true">
        {phase === "thinking" && <span lang="en">Thinking</span>}
        {phase === "complete" && "回答已生成。"}
        {phase === "stopped" && "已停止生成。"}
      </div>
    </main>
  );
}
