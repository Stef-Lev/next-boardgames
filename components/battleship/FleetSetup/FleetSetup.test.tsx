import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import FleetSetup from "./FleetSetup";

it("exposes a layout-neutral wrapper for custom styles", () => {
  const markup = renderToStaticMarkup(<FleetSetup ships={[]} onChange={vi.fn()} onReady={vi.fn()}
    onReset={vi.fn()} readyLabel="Ready" className="custom-fleet" />);
  expect(markup).toMatch(/^<div class="[^"]*custom-fleet/);
  expect(markup).toContain("Ready");
});
