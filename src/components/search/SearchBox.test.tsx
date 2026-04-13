import "@testing-library/jest-dom/vitest";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() })
}));

import { SearchBox } from "./SearchBox";

describe("SearchBox", () => {
  it("normalizes the plate and submits valid input", () => {
    const onSearch = vi.fn();

    render(<SearchBox onSearch={onSearch} />);

    fireEvent.change(screen.getByLabelText("Biển số xe"), {
      target: { value: "51a12345" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Tra cứu" }));

    expect(onSearch).toHaveBeenCalledWith("51A-12345");
  });

  it("shows validation feedback for invalid input", () => {
    const onSearch = vi.fn();

    render(<SearchBox onSearch={onSearch} />);

    fireEvent.change(screen.getByLabelText("Biển số xe"), {
      target: { value: "abc" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Tra cứu" }));

    expect(onSearch).not.toHaveBeenCalled();
    expect(screen.getByText(/biển số chưa đúng định dạng/i)).toBeInTheDocument();
  });
});
