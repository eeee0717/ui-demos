import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const app = join(root, "src", "demos", "knowledge-index", "native");
const command = process.argv[2];
const commands = {
  check: ["check", app, "--tsc", join(root, "node_modules", ".bin", "tsc")],
  dev: ["run", app, "--target", "web"],
  package: ["package", app, "--target", "web", "--out", join(root, "public")],
};
const args = commands[command];
if (!args) {
  throw new Error("Expected check, dev, or package.");
}

const env = { ...process.env };
if (process.platform === "darwin" && command !== "check") {
  const llvm = ["/opt/homebrew/opt/llvm/bin", "/usr/local/opt/llvm/bin"].find((path) =>
    existsSync(join(path, "clang")),
  );
  if (llvm) {
    env.CC_wasm32_unknown_unknown ??= join(llvm, "clang");
    env.AR_wasm32_unknown_unknown ??= join(llvm, "llvm-ar");
    env.PATH = `${llvm}:${env.PATH ?? ""}`;
  }
}

const result = Bun.spawnSync(["nsh", ...args, ...process.argv.slice(3)], {
  cwd: root,
  env,
  stdin: "inherit",
  stdout: "inherit",
  stderr: "inherit",
});
process.exit(result.exitCode);
