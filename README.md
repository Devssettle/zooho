# CoreERP | Client Transactions, Merchant Detailing & P&L Console

Enterprise self-hosted financial ERP for client transactions, merchant detailing, double-entry bookkeeping, and profit-and-loss management.

## 🚀 Quick Start

```bash
# Navigate to project
cd "/Users/mc/Desktop/CRM INFO"

# Install dependencies (if not already copied)
npm install

# Run the development server
npm run dev

# Or build for production
npm run build
npm run start
```

Open [http://localhost:3000](http://localhost:3000) with your browser.

---

## 🔐 Master Administrator Credentials

| Field | Value |
|---|---|
| **Email** | `harrykennedy.cs@gmail.com` |
| **Password** | `admin123` |
| **Role** | Master Admin (Full Unrestricted Root Access) |

---

## 🛠 Features & Capabilities

- **Executive Financial Dashboard (`/`)**:
  - Live KPIs: Total Inbound Received, Total Outbound Payouts, Net Settlement Volume, Platform & Gateway Fees.
  - Interactive SVG Cumulative Net Settlement Trajectory chart.
  - Counterparty ranking and relative volume progress breakdown.
- **Sales & Payments Ledger (`/sales-log`)**:
  - Double-entry settlement vouchers ledger.
  - Multi-parameter filtering: direction, status, payment processor, client, date range, search query.
  - Add & Edit modal with automatic voucher numbering and FoundaPay fee calculation.
  - Export visible records to CSV.
  - Full audit voucher view modal.
- **Main Accounts Registry (`/main-accounts/*`)**:
  - **Companies (`/main-accounts/companies`)**: Corporate holding entities and legal registrations.
  - **Banks Name (`/main-accounts/banks`)**: Settlement clearing banks, IBANs, and currencies.
  - **Payment Processor (`/main-accounts/payment-processors`)**: Gateways (Stripe, Adyen, PayPal, Wire, POS).
  - **Clients Name (`/main-accounts/clients`)**: Merchant counterparty directories with agreed commissions, reserve rates, security deposit collateral, fee absorption policies, and refund recovery methods.
  - **Payouts (`/main-accounts/payouts`)**: Client-specific disbursement ledgers, pending payout calculations, reserve tracking, and paid/unpaid disbursement toggles.
  - **Payment Method (`/main-accounts/payment-methods`)**: Customer inbound payment rails (ACH, Wire, Card, Zelle, etc.).
  - **Payout Method (`/main-accounts/payout-methods`)**: Client outbound payout channels.
  - **Expense Account (`/main-accounts/expense-accounts`)**: Chart of accounts GL cost centers and interchange fees.
- **User Management & RBAC (`/users`)**:
  - Granular permissions matrix across 9 ERP modules (`DASHBOARD`, `SALES_LOG`, `MAIN_ACCOUNTS`, `TRANSACTIONS`, `MERCHANTS`, `PNL_REPORTS`, `LEDGER`, `USER_MANAGEMENT`, `SETTINGS`).
  - Read, write, and delete toggles per operator.
  - Password management and active/inactive status switches.
- **Session Security & Timing**:
  - 8-hour maximum session lifetime timeline.
  - 30-minute inactivity auto-logout with idle warning countdown dialog.
- **Dual-Mode Cloud / Local Storage**:
  - Instant local offline persistence via browser LocalStorage.
  - Optional Google Cloud Firestore synchronization via the Cloud Sync modal or `.env.local`.
