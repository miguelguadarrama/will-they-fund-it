"use client";

import { Icon } from "./icon";
import { scrollToSection } from "./scroll";

export function Footer() {
  return (
    <footer className="border-t border-line bg-card">
      <div className="site-footer">
        <p className="max-w-2xl">
          Independent and free. Not connected to or endorsed by any fund.
          Every rule links to the published page it came from.
        </p>
        <button type="button" className="btn-quiet shrink-0 gap-2"
          onClick={() => scrollToSection("top")}>
          Back to top <Icon name="up" className="size-4" />
        </button>
      </div>
    </footer>
  );
}
