import type { MouseEventHandler } from "react";
import { ThemeToggle } from "./ThemeToggle";

export function DemoNavigation({
  onNavigate,
}: {
  onNavigate: MouseEventHandler<HTMLAnchorElement>;
}) {
  return (
    <header className="demo-topbar">
      <div className="demo-topbar-inner">
        <a className="demo-brand" href="?" title="返回广场" onClick={onNavigate}>
          <img className="demo-brand-icon" src="./favicon.png" alt="" width={30} height={30} />
          UI Demos
        </a>
        <ThemeToggle />
      </div>
    </header>
  );
}
