// client/src/components/__tests__/Feed.test.jsx (new, Lecture 22)
//
// Goal 4 (author and date on each post) and the failed-request edge case
// from the review checklist.

import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi, test, expect, beforeEach } from "vitest";
import { Feed } from "../Feed";

beforeEach(() => {
  globalThis.fetch = vi.fn();
});

test("shows each post's author and publish date", async () => {
  globalThis.fetch.mockResolvedValue({
    ok: true,
    json: async () => ({
      posts: [
        {
          id: "p1",
          title: "Hello",
          body: "World",
          publishedAt: "2026-11-30T12:00:00.000Z",
          author: { id: "u1", displayName: "Ada" },
        },
      ],
    }),
  });

  render(<Feed />, { wrapper: MemoryRouter });

  expect(await screen.findByText(/By Ada/)).toBeInTheDocument();
  expect(document.querySelector("time")).toHaveAttribute(
    "datetime",
    "2026-11-30T12:00:00.000Z"
  );
});

test("shows an error instead of loading forever when the request fails", async () => {
  globalThis.fetch.mockResolvedValue({
    ok: false,
    status: 500,
    json: async () => ({ error: { code: "INTERNAL" } }),
  });

  render(<Feed />, { wrapper: MemoryRouter });

  expect(await screen.findByRole("alert")).toHaveTextContent("Could not load posts.");
  expect(screen.queryByText("Loading posts…")).toBeNull();
});
