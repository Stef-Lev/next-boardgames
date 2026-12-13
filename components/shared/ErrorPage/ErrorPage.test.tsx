// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { render } from "../../../test-utils/intl";
import { afterEach, expect, it, vi } from "vitest";
import Button, { ButtonLink } from "../Button/Button";
import ErrorPage from "./ErrorPage";

afterEach(cleanup);

it("renders a customizable not-found page with a navigation link", () => {
  render(<ErrorPage code={404} title="Page not found" description="Choose another page."
    className="custom-error-page" actions={<ButtonLink href="/">Back to home</ButtonLink>} />);
  expect(screen.getByRole("main").classList.contains("custom-error-page")).toBe(true);
  expect(screen.getByRole("heading", { name: "Page not found", level: 1 })).toBeTruthy();
  expect(screen.getByText("Error 404")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Back to home" }).getAttribute("href")).toBe("/");
});

it("supports a retry action on an error page", () => {
  const retry = vi.fn();
  render(<ErrorPage code={500} title="Something went wrong" description="Try again."
    actions={<Button onClick={retry}>Try again</Button>} />);
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(retry).toHaveBeenCalledOnce();
});
