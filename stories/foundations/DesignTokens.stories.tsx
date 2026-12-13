import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const colors = [
  "background",
  "surface",
  "surface-raised",
  "surface-light",
  "border",
  "text",
  "text-strong",
  "text-muted",
  "text-dark",
  "text-dark-muted",
  "accent",
  "accent-muted",
];

const fontSizes = [9, 10, 11, 12, 13, 14, 15, 16, 17, 21, 22, 25];
const fontWeights = ["regular", "medium", "bold", "extrabold"];
const spaces = [4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 40, 48];

const meta = {
  title: "Main elements/Foundations/Design tokens",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Reference: Story = {
  render: () => (
    <main style={{
      padding: "var(--ui-space-24)",
      color: "var(--ui-color-text-dark)",
      background: "var(--ui-color-surface-light)",
      fontFamily: "var(--ui-font-body)",
      lineHeight: "var(--ui-line-height-body)",
    }}>
      <h1 style={{ fontFamily: "var(--ui-font-display)" }}>Design tokens</h1>
      <p>Shared foundations drawn from the four games.</p>

      <section aria-labelledby="token-colors">
        <h2 id="token-colors">Colors</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--ui-space-16)" }}>
          {colors.map((color) => (
            <div key={color} style={{ width: "12rem" }}>
              <div
                aria-hidden="true"
                style={{
                  height: "4rem",
                  border: "1px solid var(--ui-color-border)",
                  background: `var(--ui-color-${color})`,
                }}
              />
              <code>--ui-color-{color}</code>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="token-type">
        <h2 id="token-type">Typography</h2>
        <p style={{ fontFamily: "var(--ui-font-body)" }}>Body: Arial, Helvetica, sans-serif</p>
        <p style={{ fontFamily: "var(--ui-font-body-system)" }}>Body alternative: system sans-serif</p>
        <p style={{ fontFamily: "var(--ui-font-display)" }}>Display: Georgia, serif</p>
        {fontSizes.map((size) => (
          <p key={size} style={{ fontSize: `var(--ui-font-size-${size})` }}>
            --ui-font-size-{size}: The quick brown fox
          </p>
        ))}
        <p style={{ fontSize: "var(--ui-font-size-heading)" }}>--ui-font-size-heading</p>
        {fontWeights.map((weight) => (
          <p key={weight} style={{ fontWeight: `var(--ui-font-weight-${weight})` }}>
            --ui-font-weight-{weight}
          </p>
        ))}
      </section>

      <section aria-labelledby="token-spacing">
        <h2 id="token-spacing">Spacing</h2>
        {spaces.map((space) => (
          <div key={space} style={{ display: "flex", alignItems: "center", gap: "var(--ui-space-12)" }}>
            <code>--ui-space-{space}</code>
            <span
              aria-hidden="true"
              style={{
                display: "inline-block",
                width: `var(--ui-space-${space})`,
                height: "var(--ui-space-8)",
                background: "var(--ui-color-surface-raised)",
              }}
            />
          </div>
        ))}
      </section>
    </main>
  ),
};
