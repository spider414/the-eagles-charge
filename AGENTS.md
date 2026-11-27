# Architecture rules

- Business invoice previews read the selected invoice from the existing loaded list by ID; this avoids extra requests and keeps payment status current after list refreshes.
- Bulk airtime reuses useWalletPayment for each recipient rather than calling vtu-service directly; the shared wallet gateway applies payment checks, atomic debits, and refunds.
- Recharge PIN previews use loaded service-order data and a shared voucher layout; print cloned DOM in explicit 30-voucher A4 groups (3 columns, 27mm rows, 8mm margins) to avoid HTML injection, split vouchers, and wasted pages.