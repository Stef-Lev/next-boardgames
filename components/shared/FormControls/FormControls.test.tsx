import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Select from "./Select";
import TextField from "./TextField";

describe("shared form controls", () => {
  it("associates the text field with its label, hint, and validation message", () => {
    const markup = renderToStaticMarkup(
      <TextField id="player" label="Player name" hint="Visible to your opponent."
        error="Enter a name." aria-describedby="external-help" required />,
    );

    expect(markup).toContain('for="player"');
    expect(markup).toContain('aria-invalid="true"');
    expect(markup).toContain('aria-describedby="external-help player-hint player-error"');
    expect(markup).toContain('id="player-hint"');
    expect(markup).toContain('id="player-error"');
  });

  it("renders a labeled disabled select with its options", () => {
    const markup = renderToStaticMarkup(
      <Select id="game" label="Game" disabled defaultValue="othello">
        <option value="othello">Othello</option>
      </Select>,
    );

    expect(markup).toContain('for="game"');
    expect(markup).toContain('id="game"');
    expect(markup).toContain("disabled");
    expect(markup).toContain('value="othello" selected');
  });
});
