import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const useAuth = vi.hoisted(() => vi.fn());

vi.mock("@/features/auth/hooks", () => ({ useAuth }));

describe("HomePage", () => {
  beforeEach(() => {
    useAuth.mockReturnValue({ user: { name: "Alex Kim", email: "alex@example.com" } });
  });

  afterEach(() => cleanup());

  it("renders the student dashboard journey", async () => {
    const { HomePage } = await import("./home-page");
    render(<HomePage />, { wrapper: ({ children }) => <MemoryRouter>{children}</MemoryRouter> });

    expect(screen.getByText("Welcome, Alex")).toBeInTheDocument();
    expect(screen.getAllByText("Explore clubs").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Upcoming events").length).toBeGreaterThan(0);
    expect(screen.getAllByText("My registrations").length).toBeGreaterThan(0);
    expect(screen.queryByText("Active members")).not.toBeInTheDocument();
    expect(screen.queryByText("Engagement progress")).not.toBeInTheDocument();
  });
});
