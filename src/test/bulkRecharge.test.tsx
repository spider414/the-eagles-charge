import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BulkRecharge from "@/pages/BulkRecharge";

const mocks = vi.hoisted(() => ({
  pay: vi.fn(), refresh: vi.fn(), toast: vi.fn(), invoke: vi.fn(),
  user: { id: "owner" }, profile: { wallet_balance: 5000 },
}));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({
  user: mocks.user, profile: mocks.profile, isLoading: false, refreshProfile: mocks.refresh,
}) }));
vi.mock("@/contexts/LanguageContext", () => ({ useLanguage: () => ({ formatCurrency: (value: number) => `₦${value}` }) }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock("@/hooks/useWalletPayment", () => ({ useWalletPayment: () => ({ payWithWallet: mocks.pay }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  functions: { invoke: mocks.invoke },
  from: () => ({ select: () => ({ eq: () => ({ order: async () => ({ data: [{
    id: "group", name: "Family", service_type: "airtime", schedule_frequency: "none", next_run_date: null,
    recipients: [
      { name: "First", phone: "08012345678", network: "mtn", amount: 500 },
      { name: "Second", phone: "08087654321", network: "airtel", amount: 200 },
    ],
  }] }) }) }) }),
} }));

describe("bulk airtime wallet routing", () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.pay.mockResolvedValue(true); });

  it("pays for every recipient through the shared wallet flow, not the unsupported VTU action", async () => {
    render(<MemoryRouter><BulkRecharge /></MemoryRouter>);
    fireEvent.click(await screen.findByRole("button", { name: /Send Airtime Now/ }));
    await waitFor(() => expect(mocks.pay).toHaveBeenCalledTimes(2));
    expect(mocks.pay).toHaveBeenNthCalledWith(1, {
      amount: 500, metadata: { transaction_type: "airtime", network: "mtn", phone_number: "08012345678" },
    });
    expect(mocks.pay).toHaveBeenNthCalledWith(2, {
      amount: 200, metadata: { transaction_type: "airtime", network: "airtel", phone_number: "08087654321" },
    });
    expect(mocks.invoke).not.toHaveBeenCalled();
    await waitFor(() => expect(mocks.refresh).toHaveBeenCalledTimes(1));
  });
});