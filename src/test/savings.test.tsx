import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Savings from "@/pages/Savings";

const mocks = vi.hoisted(() => ({ insert: vi.fn(), toast: vi.fn(), user: { id: "owner" } }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: mocks.user, profile: {}, isLoading: false, refreshProfile: vi.fn() }) }));
vi.mock("@/contexts/LanguageContext", () => ({ useLanguage: () => ({ formatCurrency: (n: number) => `₦${n}` }) }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock("@/components/PageTransition", () => ({ default: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({
  insert: mocks.insert,
  select: () => ({ eq: () => ({ order: async () => ({ data: [] }) }) }),
}) } }));

async function fillForm(amount = "500", members = "Chidi\nTunde") {
  render(<MemoryRouter><Savings /></MemoryRouter>);
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Digital Ajo" }), { button: 0, ctrlKey: false });
  fireEvent.change(await screen.findByLabelText("Group name"), { target: { value: "Office Ajo" } });
  fireEvent.change(screen.getByLabelText("Amount per member (₦)"), { target: { value: amount } });
  fireEvent.change(screen.getByLabelText("Member names"), { target: { value: members } });
  fireEvent.click(screen.getByRole("button", { name: "Create Ajo Circle" }));
}

describe("Ajo group form", () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.insert.mockResolvedValue({ error: null }); });
  afterEach(cleanup);

  it.each(["Chidi\nTunde", " Chidi, Tunde, ", "Chidi; Tunde", "Chidi\r\nTunde"])("accepts separate member names: %s", async (members) => {
    await fillForm("500", members);
    await waitFor(() => expect(mocks.insert).toHaveBeenCalledWith({
      user_id: "owner", name: "Office Ajo", contribution_amount: 500,
      members: ["Chidi", "Tunde"].map((name) => ({ name, phone: "", paid: false, collected: false })),
    }));
  });

  it("rejects contributions below ₦500", async () => {
    await fillForm("499");
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Amount per member (₦)")).toHaveAttribute("aria-invalid", "true");
  });

  it("requires at least two nonempty member names", async () => {
    await fillForm("500", "Chidi, ;\n");
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Member names")).toHaveAttribute("aria-invalid", "true");
  });
});