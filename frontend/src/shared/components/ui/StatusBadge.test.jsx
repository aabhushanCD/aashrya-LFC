import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusBadge } from "./StatusBadge";

describe("StatusBadge", () => {
  it("renders a readable status label", () => {
    render(<StatusBadge status="under_review" />);
    expect(screen.getByText("under review")).toBeInTheDocument();
  });

  it("uses an explicit label when supplied", () => {
    render(<StatusBadge status="pending" label="Waiting for review" />);
    expect(screen.getByText("Waiting for review")).toBeInTheDocument();
  });
});
