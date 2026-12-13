import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { faRobot } from "@fortawesome/free-solid-svg-icons";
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

  it("supports an icon instead of an order number", () => {
    const markup = renderToStaticMarkup(
      <LinkCard href="/connect-4/single" mode="light" aboveTitle="SOLO"
        title="Play solo" subtitle="Play against the CPU." icon={faRobot} />,
    );
    expect(markup).toContain('href="/connect-4/single"');
    expect(markup).toContain('data-icon="robot"');
    expect(markup).toContain('data-icon="arrow-right"');
  });
});
