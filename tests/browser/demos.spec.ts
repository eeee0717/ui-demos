import { expect, test } from "@playwright/test";

const effects = ["Soft edge", "Decode", "Pixel trail", "Blur in", "Rise"];

for (const width of [960, 1280]) {
  test(`stream panels stay aligned through every effect at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 960 });
    await page.goto("?demo=streamed-text");
    await expect(page.getByRole("button", { name: "Soft edge" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    const preview = page.getByRole("region", { name: "对话预览" });
    const controls = page.getByRole("region", { name: "动效与参数" });
    const original = await preview.boundingBox();
    expect(original).not.toBeNull();
    for (const effect of effects) {
      await page.getByRole("button", { name: effect, exact: true }).click();
      const [left, right] = await Promise.all([preview.boundingBox(), controls.boundingBox()]);
      expect(left?.y).toBeCloseTo(right?.y ?? -1, 0);
      expect(left?.height).toBeCloseTo(right?.height ?? -1, 0);
      expect(left?.height).toBeCloseTo(original?.height ?? -1, 0);
    }
    await page.getByRole("button", { name: "Blur in", exact: true }).click();
    await expect(page.getByRole("button", { name: "逐词", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
}

test("routed demos and back navigation keep the shell mounted and a page visible", async ({
  page,
}) => {
  await page.goto("./");
  await page.evaluate(() => {
    document.documentElement.dataset.auditDocument = "original";
    const content = document.querySelector(".demo-content")!;
    const audit = () => {
      if (!content.firstElementChild) document.documentElement.dataset.auditBlank = "true";
      requestAnimationFrame(audit);
    };
    requestAnimationFrame(audit);
  });

  for (const demo of ["AI 流式文本", "知识库同步", "AI 流式文本"]) {
    await page.getByRole("link", { name: demo, exact: true }).click();
    await expect(page.getByRole("link", { name: "UI Demos", exact: true })).toBeVisible();
    if (demo === "AI 流式文本") {
      await expect(page.getByRole("heading", { name: "流式文本实验室" })).toBeVisible();
    } else {
      await expect(
        page.frameLocator('iframe[title="知识库同步"]').getByTestId("topology-card"),
      ).toBeVisible({ timeout: 30000 });
    }
    await page.goBack();
    await expect(page.getByRole("heading", { name: "Demo 广场" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-audit-document", "original");
    await expect(page.locator("html")).not.toHaveAttribute("data-audit-blank", "true");
  }
});

test("a slow demo download leaves the gallery visible and browser Back still wins", async ({
  page,
}) => {
  let release = () => {};
  const pause = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/assets\/StreamedTextDemo-[^/]+\.js$/, async (route) => {
    await pause;
    await route.continue();
  });

  try {
    await page.goto("?demo=unknown");
    const gallery = page.getByRole("heading", { name: "Demo 广场" });
    const link = page.getByRole("link", { name: "AI 流式文本", exact: true });
    await expect(gallery).toBeVisible();
    await expect(page.getByRole("link", { name: /@枯白/ })).toHaveAttribute(
      "href",
      /^https:\/\/x\.com\/Kubai087\/status\//,
    );
    const requested = page.waitForRequest(/\/assets\/StreamedTextDemo-[^/]+\.js$/);
    await link.click();
    await requested;
    await expect(gallery).toBeVisible();
    await page.goBack();
    release();
    await expect(page).toHaveURL(/\?demo=unknown$/);
    await expect(gallery).toBeVisible();
    await link.click();
    await expect(page.getByRole("heading", { name: "流式文本实验室" })).toBeVisible();
  } finally {
    release();
  }
});

test("the repository link sits before the single cycling theme button on every route", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("./");
  for (const name of [null, "AI 流式文本", "知识库同步"]) {
    if (name) await page.getByRole("link", { name, exact: true }).click();
    const switcher = page.getByRole("button", { name: /^当前主题/ });
    const github = page.getByRole("link", { name: "在 GitHub 上为仓库加星" });
    await expect(switcher).toHaveCount(1);
    await expect(github).toBeVisible();
    await expect(github).toHaveAttribute("href", "https://github.com/eeee0717/ui-demos");
    await expect(github).toHaveAttribute("target", "_blank");
    const githubBounds = (await github.boundingBox())!;
    const switcherBounds = (await switcher.boundingBox())!;
    expect(githubBounds.x + githubBounds.width).toBeLessThan(switcherBounds.x);
    for (const [label, resolved] of [
      ["跟随系统", "light"],
      ["深色", "dark"],
      ["浅色", "light"],
    ]) {
      await expect(switcher).toHaveAccessibleName(new RegExp(`^当前主题：${label}，`));
      await expect(page.locator("html")).toHaveAttribute("data-theme", resolved);
      await switcher.click();
    }
    if (name) await page.getByRole("link", { name: "UI Demos", exact: true }).click();
  }
});

test("knowledge cards align and queued sources finish and reset as a group", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 960 });
  await page.goto("?demo=knowledge-index");
  const frame = page.frameLocator('iframe[title="知识库同步"]');
  const topology = frame.getByTestId("topology-card");
  const sources = frame.getByTestId("sources-card");
  const count = frame.getByTestId("source-count");
  const total = frame.getByTestId("chunk-count");
  const connect = frame.getByRole("button", { name: "全部连接", exact: true });
  const reset = frame.getByRole("button", { name: "重置", exact: true });

  const assertAligned = async () => {
    const [left, right] = await Promise.all([topology.boundingBox(), sources.boundingBox()]);
    expect(left?.y).toBeCloseTo(right?.y ?? -1, 0);
    expect(left?.height).toBeCloseTo(right?.height ?? -1, 0);
  };

  await expect(count).toHaveText("0 / 4", { timeout: 30000 });
  await assertAligned();
  await connect.click();
  await expect(connect).toBeDisabled();
  await expect(count).toHaveText("4 / 4", { timeout: 12000 });
  await expect(total).toHaveText("4,064");
  await assertAligned();
  await reset.click();
  await expect(count).toHaveText("0 / 4");
  await expect(total).toHaveText("0");
  await expect(connect).toBeEnabled();
});

test("switching effects and restarting preserves the exact final response", async ({ page }) => {
  await page.goto("?demo=streamed-text");
  const response = "one  two 你好。 Éclair 👩🏽‍💻";
  const output = page.locator(".stream-output");
  const status = page.getByText("回答已生成。", { exact: true });
  await expect(status).toBeAttached({ timeout: 12000 });
  await page.getByRole("textbox", { name: "自定义文字" }).fill(response);
  await page.getByRole("button", { name: "播放", exact: true }).click();
  for (const effect of effects) {
    await page.getByRole("button", { name: effect, exact: true }).click();
    await expect(page.locator(".stream-paper")).toHaveAttribute("data-phase", "thinking");
    await expect(status).toBeAttached();
    await expect(output).toHaveJSProperty("textContent", response);
  }
});
