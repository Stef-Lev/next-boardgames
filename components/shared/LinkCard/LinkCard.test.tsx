import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LinkCard from "./LinkCard";

describe("LinkCard", () => {
  it("renders a navigable card and hides the decorative order number", () => {
    const markup = renderToStaticMarkup(
      <LinkCard
        href="/yahtzee/single"
        mode="dark"
        aboveTitle="JUST YOU & THE CPU"
        title="Play solo"
        subtitle="Play against the CPU."
        orderNumber="01"
      />,
    );

    expect(markup).toContain('href="/yahtzee/single"');
    expect(markup).toContain("Play solo");
    expect(markup).toContain("Play against the CPU.");
    expect(markup).toContain('aria-hidden="true">01</span>');
  });
});
