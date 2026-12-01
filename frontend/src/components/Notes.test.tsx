import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import Notes from "./Notes";

const wrap = (ui: React.ReactNode) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>
);
const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));

afterEach(() => vi.restoreAllMocks());

describe("Notes", () => {
  it("renders notes from the API", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      json([{ id: 1, patient_id: 1, timestamp: "2025-01-01T10:00:00Z", text: "Checked blood pressure" }]),
    );
    render(wrap(<Notes patientId={1} />));
    expect(await screen.findByText("Checked blood pressure")).toBeInTheDocument();
  });

  it("shows a friendly message on network failure", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("fail"));
    render(wrap(<Notes patientId={1} />));
    expect(await screen.findByRole("alert")).toHaveTextContent(/can't reach the server/i);
  });

  it("disables submit for blank text and posts a new note", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation((_, init) =>
      init?.method === "POST" ? json({ id: 2, patient_id: 1, timestamp: "2025-01-02T10:00:00Z", text: "hi" }, 201) : json([]),
    );
    render(wrap(<Notes patientId={1} />));
    const btn = await screen.findByRole("button", { name: /add note/i });
    expect(btn).toBeDisabled();
    await userEvent.type(screen.getByPlaceholderText(/add a clinical note/i), "hi");
    await userEvent.click(btn);
    await waitFor(() => expect(fetchMock.mock.calls.some(([, i]) => i?.method === "POST")).toBe(true));
  });
});
