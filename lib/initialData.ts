export interface UserPermission {
  module:
    | "DASHBOARD"
    | "SALES_LOG"
    | "MAIN_ACCOUNTS"
    | "TRANSACTIONS"
    | "MERCHANTS"
    | "PNL_REPORTS"
    | "LEDGER"
    | "USER_MANAGEMENT"
    | "SETTINGS";
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  roleSlug: string;
  avatar: string;
  status: "ACTIVE" | "INACTIVE";
  permissions: UserPermission[];
}

export interface Company {
  id: string;
  code: string;
  name: string;
  contactEmail: string;
  contactPhone: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
}

export interface Bank {
  id: string;
  bankName: string;
  accountTitle: string;
  accountNumberIban: string;
  currency: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
}

export interface PaymentProcessor {
  id: string;
  name: string;
  linkedCompanyId: string;
  linkedCompanyName: string;
  type: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
}

export interface Client {
  id: string;
  clientCode: string;
  name: string;
  phone: string;
  email: string;
  feesBear: "Yes" | "No";
  commissionPercent: string;
  commissionStructure?: "ONE_PARTY" | "TWO_PARTY" | string;
  thirdPartyCommissionPercent?: string;
  thirdPartyName?: string;
  reservePercent: string;
  securityDeposit: number;
  previousBalance?: number;
  refundTermPercent?: string;
  refundMethod: "METHOD_1" | "METHOD_2" | "METHOD_3" | string;
  processorChargebackFee: number;
  paymentProcessorId?: string;
  paymentProcessorName?: string;
  loginEmail?: string;
  loginPassword?: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  description: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
}

export interface PayoutMethod {
  id: string;
  name: string;
  description: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
}

export interface ExpenseAccount {
  id: string;
  accountCode: string;
  name: string;
  description: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
}

export interface SalesLog {
  id: string;
  voucherNumber: string;
  transactionDate: string;
  direction: "Received" | "Sent";
  paymentProcessorId?: string;
  paymentProcessorName?: string;
  clientId?: string;
  clientName?: string;
  customerName?: string;
  amount: number;
  additionalFee: number;
  commissionPercent?: string;
  commissionStructure?: "ONE_PARTY" | "TWO_PARTY" | string;
  thirdPartyCommissionPercent?: string;
  thirdPartyName?: string;
  reservePercent?: string;
  reserveAmount?: number;
  externalReference?: string;
  paymentMethodId?: string;
  paymentMethodName?: string;
  payoutMethodId?: string;
  payoutMethodName?: string;
  bankId?: string;
  bankName?: string;
  status: "Captured" | "Pending" | "Hold" | "Refunded" | "Chargeback";
  depositedStatus?: "Deposited" | "Hold" | "" | null;
  releaseStatus?: "Released" | "Unreleased" | "" | null;
  notificationCharges?: number;
  notes?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export const INITIAL_COMPANIES: Company[] = [
  {
    id: "comp-1",
    code: "CORP-01",
    name: "Global Financial Holdings LLC",
    contactEmail: "finance@globalholdings.com",
    contactPhone: "+1 (555) 234-5678",
    status: "ACTIVE",
    createdAt: "2026-10-01",
  },
  {
    id: "comp-2",
    code: "CORP-02",
    name: "Vanguard Payment Systems Inc",
    contactEmail: "ops@vanguardpay.com",
    contactPhone: "+1 (555) 876-5432",
    status: "ACTIVE",
    createdAt: "2026-10-05",
  },
  {
    id: "comp-3",
    code: "CORP-03",
    name: "Apex Settlement Partners",
    contactEmail: "settlements@apexsettle.com",
    contactPhone: "+1 (555) 345-6789",
    status: "INACTIVE",
    createdAt: "2026-10-10",
  },
];

export const INITIAL_BANKS: Bank[] = [
  {
    id: "bank-1",
    bankName: "JPMorgan Chase Bank",
    accountTitle: "Primary Operations Clearing",
    accountNumberIban: "US89CHAS12345678901234",
    currency: "USD",
    status: "ACTIVE",
    createdAt: "2026-10-01",
  },
  {
    id: "bank-2",
    bankName: "Bank of America",
    accountTitle: "Client Settlement Reserve",
    accountNumberIban: "US44BOFA98765432109876",
    currency: "USD",
    status: "ACTIVE",
    createdAt: "2026-10-02",
  },
  {
    id: "bank-3",
    bankName: "Citibank N.A.",
    accountTitle: "International Wire Escrow",
    accountNumberIban: "US22CITI55443322110099",
    currency: "EUR",
    status: "ACTIVE",
    createdAt: "2026-10-03",
  },
  {
    id: "bank-4",
    bankName: "Wells Fargo Bank",
    accountTitle: "Tax & Compliance Hold",
    accountNumberIban: "US11WFBI66778899001122",
    currency: "USD",
    status: "INACTIVE",
    createdAt: "2026-10-04",
  },
];

export const INITIAL_PROCESSORS: PaymentProcessor[] = [
  {
    id: "proc-1",
    name: "Stripe Gateway",
    linkedCompanyId: "comp-1",
    linkedCompanyName: "Global Financial Holdings LLC",
    type: "Credit Card / Debit Gateway",
    status: "ACTIVE",
    createdAt: "2026-10-01",
  },
  {
    id: "proc-2",
    name: "Adyen Global Checkout",
    linkedCompanyId: "comp-1",
    linkedCompanyName: "Global Financial Holdings LLC",
    type: "Multi-Currency Gateway",
    status: "ACTIVE",
    createdAt: "2026-10-02",
  },
  {
    id: "proc-3",
    name: "PayPal B2B Commerce",
    linkedCompanyId: "comp-2",
    linkedCompanyName: "Vanguard Payment Systems Inc",
    type: "Digital Wallet",
    status: "ACTIVE",
    createdAt: "2026-10-03",
  },
  {
    id: "proc-4",
    name: "Direct Bank Wire / SWIFT",
    linkedCompanyId: "comp-1",
    linkedCompanyName: "Global Financial Holdings LLC",
    type: "Wire Clearing",
    status: "ACTIVE",
    createdAt: "2026-10-04",
  },
  {
    id: "proc-5",
    name: "Legacy POS Terminal (Offline)",
    linkedCompanyId: "comp-2",
    linkedCompanyName: "Vanguard Payment Systems Inc",
    type: "Terminal POS",
    status: "INACTIVE",
    createdAt: "2026-10-05",
  },
];

export const INITIAL_CLIENTS: Client[] = [
  {
    id: "cli-1",
    clientCode: "CLI-900",
    name: "Apex Logistics International",
    phone: "+1 (555) 111-2233",
    email: "billing@apex.com",
    feesBear: "Yes",
    commissionPercent: "1.5%",
    commissionStructure: "ONE_PARTY",
    reservePercent: "5.0%",
    securityDeposit: 5000,
    previousBalance: 1250,
    refundTermPercent: "2.0%",
    refundMethod: "METHOD_1",
    processorChargebackFee: 15,
    paymentProcessorId: "proc-1",
    paymentProcessorName: "Stripe Gateway",
    loginEmail: "billing@apex.com",
    loginPassword: "Password123!",
    status: "ACTIVE",
    createdAt: "2026-10-01",
  },
  {
    id: "cli-901",
    clientCode: "CLI-901",
    name: "lucky Star",
    phone: "+1 (555) 777-9001",
    email: "billing@luckystar.com",
    feesBear: "Yes",
    commissionPercent: "5.0%",
    commissionStructure: "TWO_PARTY",
    thirdPartyCommissionPercent: "1.5%",
    thirdPartyName: "Star Alliance Agent",
    reservePercent: "5.0%",
    securityDeposit: 5000,
    previousBalance: 0,
    refundTermPercent: "2.0%",
    refundMethod: "METHOD_1",
    processorChargebackFee: 15,
    paymentProcessorId: "proc-2",
    paymentProcessorName: "Adyen Global Checkout",
    loginEmail: "billing@luckystar.com",
    loginPassword: "Password123!",
    status: "ACTIVE",
    createdAt: "2026-11-01",
  },
  {
    id: "cli-2",
    clientCode: "CLI-902",
    name: "Vanguard Retail Superstores",
    phone: "+1 (555) 222-3344",
    email: "accounts@vanguardretail.com",
    feesBear: "No",
    commissionPercent: "0.30%",
    reservePercent: "10.0%",
    securityDeposit: 10000,
    refundTermPercent: "3.0%",
    refundMethod: "METHOD_2",
    processorChargebackFee: 0,
    paymentProcessorId: "proc-2",
    paymentProcessorName: "Adyen Global Checkout",
    loginEmail: "vanguard.auth@vanguardretail.com",
    loginPassword: "Password123!",
    status: "ACTIVE",
    createdAt: "2026-10-02",
  },
  {
    id: "cli-3",
    clientCode: "CLI-903",
    name: "Kestrel Bio Medical Corp",
    phone: "+1 (555) 333-4455",
    email: "finance@kestrelbio.org",
    feesBear: "Yes",
    commissionPercent: "2.0%",
    reservePercent: "5.0%",
    securityDeposit: 2500,
    refundTermPercent: "2.5%",
    refundMethod: "METHOD_1",
    processorChargebackFee: 20,
    paymentProcessorId: "proc-3",
    paymentProcessorName: "PayPal B2B Commerce",
    loginEmail: "kestrel.finance@kestrelbio.org",
    loginPassword: "Password123!",
    status: "ACTIVE",
    createdAt: "2026-10-03",
  },
  {
    id: "cli-4",
    clientCode: "CLI-904",
    name: "Nexus Horizon Capital Ltd",
    phone: "+1 (555) 444-5566",
    email: "invest@nexuscapital.com",
    feesBear: "No",
    commissionPercent: "0.85%",
    reservePercent: "5.0%",
    securityDeposit: 7500,
    refundTermPercent: "2.0%",
    refundMethod: "METHOD_3",
    processorChargebackFee: 25,
    paymentProcessorId: "proc-1",
    paymentProcessorName: "Stripe Gateway",
    loginEmail: "nexus.auth@nexuscapital.com",
    loginPassword: "Password123!",
    status: "ACTIVE",
    createdAt: "2026-10-04",
  },
  {
    id: "cli-5",
    clientCode: "CLI-905",
    name: "Doha Trading Partners",
    phone: "+974 4412 3456",
    email: "treasury@dohatrading.qa",
    feesBear: "Yes",
    commissionPercent: "1.0%",
    reservePercent: "0.0%",
    securityDeposit: 0,
    refundTermPercent: "1.0%",
    refundMethod: "METHOD_1",
    processorChargebackFee: 0,
    paymentProcessorId: "proc-4",
    paymentProcessorName: "Direct Bank Wire / SWIFT",
    loginEmail: "doha.login@dohatrading.qa",
    loginPassword: "Password123!",
    status: "ACTIVE",
    createdAt: "2026-10-05",
  },
  {
    id: "cli-6",
    clientCode: "CLI-906",
    name: "Old Horizon Freight (Archived)",
    phone: "+1 (555) 999-0000",
    email: "discontinued@horizon.com",
    feesBear: "No",
    commissionPercent: "30%",
    reservePercent: "0.0%",
    securityDeposit: 0,
    refundTermPercent: "0.0%",
    refundMethod: "METHOD_2",
    processorChargebackFee: 0,
    paymentProcessorId: "proc-5",
    paymentProcessorName: "Legacy POS Terminal (Offline)",
    loginEmail: "horizon.login@horizon.com",
    loginPassword: "Password123!",
    status: "INACTIVE",
    createdAt: "2026-10-06",
  },
  {
    id: "cli-7",
    clientCode: "CLI-907",
    name: "Ajazz",
    phone: "+1 (555) 777-8899",
    email: "ajax@lve.com",
    feesBear: "Yes",
    commissionPercent: "1.5%",
    commissionStructure: "TWO_PARTY",
    thirdPartyCommissionPercent: "1.0%",
    thirdPartyName: "Affiliate Partner",
    reservePercent: "5.0%",
    securityDeposit: 5000,
    previousBalance: -10000,
    refundTermPercent: "2.0%",
    refundMethod: "METHOD_1",
    processorChargebackFee: 15,
    paymentProcessorId: "proc-2",
    paymentProcessorName: "Adyen Global Checkout",
    loginEmail: "ajax@lve.com",
    loginPassword: "Password123!",
    status: "ACTIVE",
    createdAt: "2026-11-01",
  },
  {
    id: "cli-8",
    clientCode: "CLI-908",
    name: "Lucky Steel",
    phone: "+1 (555) 888-9900",
    email: "info@steel.com",
    feesBear: "Yes",
    commissionPercent: "10.0%",
    commissionStructure: "TWO_PARTY",
    thirdPartyCommissionPercent: "2.0%",
    thirdPartyName: "Referral Partner",
    reservePercent: "10.0%",
    securityDeposit: 5000,
    previousBalance: 0,
    refundTermPercent: "5.0%",
    refundMethod: "METHOD_1",
    processorChargebackFee: 15,
    paymentProcessorId: "proc-2",
    paymentProcessorName: "Adyen Global Checkout",
    loginEmail: "info@steel.com",
    loginPassword: "Password123!",
    status: "ACTIVE",
    createdAt: "2026-11-08",
  },
  {
    id: "cli-9",
    clientCode: "CLI-909",
    name: "Amce Crop",
    phone: "+1 (555) 999-1122",
    email: "info@amcecrop.com",
    feesBear: "Yes",
    commissionPercent: "10.0%",
    commissionStructure: "TWO_PARTY",
    thirdPartyCommissionPercent: "2.0%",
    thirdPartyName: "Agent Partner",
    reservePercent: "5.0%",
    securityDeposit: 5000,
    previousBalance: 0,
    refundTermPercent: "2.0%",
    refundMethod: "METHOD_1",
    processorChargebackFee: 15,
    paymentProcessorId: "proc-2",
    paymentProcessorName: "Adyen Global Checkout",
    loginEmail: "info@amcecrop.com",
    loginPassword: "Password123!",
    status: "ACTIVE",
    createdAt: "2026-11-10",
  },
  {
    id: "cli-10",
    clientCode: "CLI-910",
    name: "Acme Corp",
    phone: "+1 (555) 999-3344",
    email: "info@acmecorp.com",
    feesBear: "Yes",
    commissionPercent: "10.0%",
    commissionStructure: "TWO_PARTY",
    thirdPartyCommissionPercent: "2.0%",
    thirdPartyName: "Agent Partner",
    reservePercent: "5.0%",
    securityDeposit: 5000,
    previousBalance: 0,
    refundTermPercent: "2.0%",
    refundMethod: "METHOD_1",
    processorChargebackFee: 15,
    paymentProcessorId: "proc-2",
    paymentProcessorName: "Adyen Global Checkout",
    loginEmail: "info@acmecorp.com",
    loginPassword: "Password123!",
    status: "ACTIVE",
    createdAt: "2026-11-10",
  },
];

export const INITIAL_PAYMENT_METHODS: PaymentMethod[] = [
  { id: "pm-1", name: "ACH", description: "Automated Clearing House electronic direct debit/credit", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "pm-2", name: "Wire Transfer", description: "Domestic and international bank wire transfer", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "pm-3", name: "Credit Card", description: "Major credit card authorization (Visa, MC, Amex)", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "pm-4", name: "Debit Card", description: "Direct debit bank card payment", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "pm-5", name: "Cheque", description: "Paper or digital bank check deposit", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "pm-6", name: "Zelle", description: "Direct bank-to-bank peer-to-peer instant payment", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "pm-7", name: "Venmo", description: "Venmo mobile balance or linked account payment", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "pm-8", name: "PayPal", description: "PayPal digital wallet and gateway checkout", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "pm-9", name: "Cash App", description: "Square Cash App mobile balance transfer", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "pm-10", name: "Cash", description: "Physical cash branch or vault counter receipt", status: "ACTIVE", createdAt: "2026-10-01" },
];

export const INITIAL_PAYOUT_METHODS: PayoutMethod[] = [
  { id: "pout-1", name: "ACH", description: "Automated Clearing House direct bank disbursement", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "pout-2", name: "Wire Transfer", description: "Immediate bank-to-bank electronic wire payout", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "pout-3", name: "Cheque", description: "Negotiable physical or cashier check payable to client", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "pout-4", name: "Zelle", description: "Instant Zelle disbursement to registered client phone/email", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "pout-5", name: "Venmo", description: "Venmo merchant payout disbursement", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "pout-6", name: "PayPal", description: "PayPal mass payment / direct wallet payout", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "pout-7", name: "Cash App", description: "Cash App business payout to $cashtag", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "pout-8", name: "Cash", description: "Direct branch or counter physical cash disbursement", status: "ACTIVE", createdAt: "2026-10-01" },
];

export const INITIAL_EXPENSE_ACCOUNTS: ExpenseAccount[] = [
  { id: "exp-1", accountCode: "5010-GATEWAY-FEES", name: "Payment Processor & Interchange Costs", description: "Direct transaction clearing and card brand interchange fees", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "exp-2", accountCode: "5020-WIRE-FEES", name: "Bank Wire & Transfer Commissions", description: "Charges levied by partner banks on outgoing wires and swift transfers", status: "ACTIVE", createdAt: "2026-10-01" },
  { id: "exp-3", accountCode: "5030-CHARGEBACK-LOSS", name: "Dispute & Chargeback Deductions", description: "Losses incurred from disputed client transactions and arbitration", status: "ACTIVE", createdAt: "2026-10-02" },
  { id: "exp-4", accountCode: "5040-FOREIGN-EXCHANGE", name: "FX Conversion & Hedging Spread", description: "Currency conversion loss on cross-border transactions", status: "ACTIVE", createdAt: "2026-10-03" },
];

export const INITIAL_SALES_LOGS: SalesLog[] = [
  {
    id: "TXN-20261021-0081",
    voucherNumber: "VCH-20261021-0081",
    transactionDate: "2026-10-21",
    direction: "Received",
    paymentProcessorId: "proc-1",
    paymentProcessorName: "Stripe Gateway",
    clientId: "cli-1",
    clientName: "Apex Logistics International",
    customerName: "Nordic Freight AS",
    amount: 14500,
    additionalFee: 362.5,
    reservePercent: "5.0%",
    reserveAmount: 725,
    externalReference: "STRIPE-PI-8920194",
    paymentMethodId: "pm-3",
    paymentMethodName: "Credit Card",
    status: "Captured",
    depositedStatus: "Deposited",
    releaseStatus: "Released",
    notes: "Invoice #INV-2026-1001 payment received via Stripe checkout",
    createdBy: "Master Administrator",
    createdAt: "2026-10-21 08:30:15",
    updatedAt: "2026-10-21 08:30:15",
  },
  {
    id: "TXN-20261105-0091",
    voucherNumber: "VCH-20261105-0091",
    transactionDate: "2026-11-05",
    direction: "Received",
    paymentProcessorId: "proc-1",
    paymentProcessorName: "Stripe Gateway",
    clientId: "cli-1",
    clientName: "Apex Logistics International",
    customerName: "Global Maritime Logistics",
    amount: 9400,
    additionalFee: 235,
    reservePercent: "5.0%",
    reserveAmount: 458.25,
    externalReference: "STRIPE-PI-992104",
    paymentMethodId: "pm-3",
    paymentMethodName: "Credit Card",
    status: "Captured",
    depositedStatus: "Deposited",
    releaseStatus: "Released",
    notes: "Freight clearing settlement order #FC-882",
    createdBy: "Master Administrator",
    createdAt: "2026-11-05 11:20:00",
    updatedAt: "2026-11-05 11:20:00",
  },
  {
    id: "TXN-20261021-0082",
    voucherNumber: "VCH-20261021-0082",
    transactionDate: "2026-10-21",
    direction: "Received",
    paymentProcessorId: "proc-2",
    paymentProcessorName: "Adyen Global Checkout",
    clientId: "cli-2",
    clientName: "Vanguard Retail Superstores",
    customerName: "Metro Mart Stores",
    amount: 8250,
    additionalFee: 206.25,
    reservePercent: "10.0%",
    reserveAmount: 825,
    externalReference: "ADYEN-PAY-771203",
    paymentMethodId: "pm-1",
    paymentMethodName: "ACH",
    status: "Captured",
    depositedStatus: "Deposited",
    releaseStatus: "Released",
    notes: "Batch settlement for supply order #SO-9821",
    createdBy: "Master Administrator",
    createdAt: "2026-10-21 09:15:22",
    updatedAt: "2026-10-21 09:15:22",
  },
  {
    id: "TXN-20261106-0092",
    voucherNumber: "VCH-20261106-0092",
    transactionDate: "2026-11-06",
    direction: "Received",
    paymentProcessorId: "proc-2",
    paymentProcessorName: "Adyen Global Checkout",
    clientId: "cli-2",
    clientName: "Vanguard Retail Superstores",
    customerName: "Supermarket Distribution Direct",
    amount: 11200,
    additionalFee: 280,
    reservePercent: "10.0%",
    reserveAmount: 1092,
    externalReference: "ADYEN-PAY-882194",
    paymentMethodId: "pm-1",
    paymentMethodName: "ACH",
    status: "Captured",
    depositedStatus: "Deposited",
    releaseStatus: "Released",
    notes: "Wholesale retail order settlement #WH-441",
    createdBy: "Master Administrator",
    createdAt: "2026-11-06 14:10:00",
    updatedAt: "2026-11-06 14:10:00",
  },
  {
    id: "TXN-20261022-0085",
    voucherNumber: "VCH-20261022-0085",
    transactionDate: "2026-10-22",
    direction: "Received",
    paymentProcessorId: "proc-1",
    paymentProcessorName: "Stripe Gateway",
    clientId: "cli-4",
    clientName: "Nexus Horizon Capital Ltd",
    amount: 19500,
    additionalFee: 487.5,
    reservePercent: "5.0%",
    reserveAmount: 975,
    externalReference: "STRIPE-PI-9901431",
    paymentMethodId: "pm-2",
    paymentMethodName: "Wire Transfer",
    status: "Hold",
    depositedStatus: "Hold",
    releaseStatus: "Unreleased",
    notes: "Compliance hold: awaiting secondary bank settlement confirmation",
    createdBy: "Master Administrator",
    createdAt: "2026-10-22 11:20:00",
    updatedAt: "2026-10-22 11:20:00",
  },
  {
    id: "TXN-20261021-0083",
    voucherNumber: "VCH-20261021-0083",
    transactionDate: "2026-10-21",
    direction: "Received",
    paymentProcessorId: "proc-4",
    paymentProcessorName: "Direct Bank Wire / SWIFT",
    clientId: "cli-3",
    clientName: "Kestrel Bio Medical Corp",
    amount: 5000,
    additionalFee: 25,
    reservePercent: "5.0%",
    reserveAmount: 250,
    externalReference: "WIRE-IN-449102",
    paymentMethodId: "pm-2",
    paymentMethodName: "Wire Transfer",
    bankId: "bank-1",
    bankName: "JPMorgan Chase Bank",
    status: "Captured",
    depositedStatus: "Deposited",
    releaseStatus: "Released",
    notes: "Client payment settlement via verified IBAN wire",
    createdBy: "Alexander Wright (Finance)",
    createdAt: "2026-10-21 09:45:00",
    updatedAt: "2026-10-21 09:45:00",
  },
  {
    id: "TXN-20261020-0078",
    voucherNumber: "VCH-20261020-0078",
    transactionDate: "2026-10-20",
    direction: "Received",
    paymentProcessorId: "proc-1",
    paymentProcessorName: "Stripe Gateway",
    clientId: "cli-4",
    clientName: "Nexus Horizon Capital Ltd",
    amount: 45000,
    additionalFee: 1125,
    externalReference: "STRIPE-PI-8911029",
    paymentMethodId: "pm-2",
    paymentMethodName: "Wire Transfer",
    status: "Captured",
    notes: "Advisory and transaction clearing deposit",
    createdBy: "Master Administrator",
    createdAt: "2026-10-20 14:10:45",
    updatedAt: "2026-10-20 14:10:45",
  },
  {
    id: "TXN-20261020-0079",
    voucherNumber: "VCH-20261020-0079",
    transactionDate: "2026-10-20",
    direction: "Received",
    paymentProcessorId: "proc-3",
    paymentProcessorName: "PayPal B2B Commerce",
    clientId: "cli-5",
    clientName: "Doha Trading Partners",
    amount: 3200,
    additionalFee: 45,
    externalReference: "PP-PAY-00129",
    paymentMethodId: "pm-3",
    paymentMethodName: "PayPal",
    status: "Captured",
    notes: "Customer settlement payment via PayPal Commerce",
    createdBy: "Master Administrator",
    createdAt: "2026-10-20 16:20:10",
    updatedAt: "2026-10-20 16:20:10",
  },
  {
    id: "TXN-20261109-5667",
    voucherNumber: "VCH-20261109-5667",
    transactionDate: "2026-11-09",
    direction: "Received",
    paymentProcessorId: "proc-2",
    paymentProcessorName: "Adyen Global Checkout",
    clientId: "cli-7",
    clientName: "Ajazz",
    customerName: "Nordic Consumer Direct",
    amount: 5000,
    additionalFee: 125,
    reservePercent: "5.0%",
    reserveAmount: 243.75,
    commissionPercent: "1.5%",
    externalReference: "EXT-REF-559102",
    paymentMethodId: "pm-1",
    paymentMethodName: "ACH",
    status: "Captured",
    depositedStatus: "Deposited",
    releaseStatus: "Released",
    notes: "Cleared settlement payment via ACH rails",
    createdBy: "Master Administrator",
    createdAt: "2026-11-09 10:15:00",
    updatedAt: "2026-11-09 10:15:00",
  },
  {
    id: "TXN-20261111-5074",
    voucherNumber: "VCH-20261111-7831",
    transactionDate: "2026-11-11",
    direction: "Received",
    paymentProcessorId: "proc-2",
    paymentProcessorName: "Adyen Global Checkout",
    clientId: "cli-8",
    clientName: "Lucky Steel",
    customerName: "omer",
    amount: 125,
    additionalFee: 4.17,
    reservePercent: "10.0%",
    reserveAmount: 12.08,
    commissionPercent: "10.0%",
    commissionStructure: "TWO_PARTY",
    thirdPartyCommissionPercent: "2.0%",
    thirdPartyName: "Referral Partner",
    externalReference: "EXT-REF-887419",
    paymentMethodId: "pm-1",
    paymentMethodName: "ACH",
    status: "Captured",
    depositedStatus: "Deposited",
    releaseStatus: "Released",
    notes: "Settlement capture processed via console",
    createdBy: "Harry Kennedy",
    createdAt: "2026-11-11 21:07:47",
    updatedAt: "2026-11-11 21:07:47",
  },
  {
    id: "TXN-20261108-5022",
    voucherNumber: "VCH-20261108-5022",
    transactionDate: "2026-11-08",
    direction: "Received",
    paymentProcessorId: "proc-2",
    paymentProcessorName: "Adyen Global Checkout",
    clientId: "cli-8",
    clientName: "Lucky Steel",
    customerName: "Midwest Fabrication Supplies",
    amount: 3500,
    additionalFee: 87.5,
    reservePercent: "10.0%",
    reserveAmount: 341.25,
    commissionPercent: "10.0%",
    commissionStructure: "TWO_PARTY",
    thirdPartyCommissionPercent: "2.0%",
    thirdPartyName: "Referral Partner",
    externalReference: "EXT-STEEL-4401",
    paymentMethodId: "pm-1",
    paymentMethodName: "ACH",
    status: "Captured",
    depositedStatus: "Deposited",
    releaseStatus: "Released",
    notes: "Direct B2B equipment settlement",
    createdBy: "Harry Kennedy",
    createdAt: "2026-11-08 11:20:00",
    updatedAt: "2026-11-08 11:20:00",
  },
  {
    id: "TXN-20261105-5011",
    voucherNumber: "VCH-20261105-5011",
    transactionDate: "2026-11-05",
    direction: "Received",
    paymentProcessorId: "proc-2",
    paymentProcessorName: "Adyen Global Checkout",
    clientId: "cli-8",
    clientName: "Lucky Steel",
    customerName: "Precision Metal Supply",
    amount: 250,
    additionalFee: 6.25,
    reservePercent: "10.0%",
    reserveAmount: 24.38,
    commissionPercent: "10.0%",
    commissionStructure: "TWO_PARTY",
    thirdPartyCommissionPercent: "2.0%",
    thirdPartyName: "Referral Partner",
    notificationCharges: 40,
    externalReference: "EXT-REF-REFUND-01",
    paymentMethodId: "pm-1",
    paymentMethodName: "ACH",
    status: "Refunded",
    depositedStatus: "Deposited",
    releaseStatus: "Released",
    notes: "Refund processed on order cancellation",
    createdBy: "Harry Kennedy",
    createdAt: "2026-11-05 09:30:00",
    updatedAt: "2026-11-05 09:30:00",
  },
  {
    id: "TXN-20261112-7019",
    voucherNumber: "VCH-20261112-7019",
    transactionDate: "2026-11-12",
    direction: "Received",
    paymentProcessorId: "proc-2",
    paymentProcessorName: "Adyen Global Checkout",
    clientId: "cli-9",
    clientName: "Amce Crop",
    customerName: "Retail Storefront Distribution",
    amount: 2500,
    additionalFee: 62.5,
    reservePercent: "5.0%",
    reserveAmount: 121.88,
    commissionPercent: "10.0%",
    commissionStructure: "TWO_PARTY",
    thirdPartyCommissionPercent: "2.0%",
    thirdPartyName: "Agent Partner",
    externalReference: "EXT-AMCE-9921",
    paymentMethodId: "pm-1",
    paymentMethodName: "ACH",
    status: "Captured",
    depositedStatus: "Deposited",
    releaseStatus: "Released",
    notes: "Inbound sales settlement credited to client ledger",
    createdBy: "Harry Kennedy",
    createdAt: "2026-11-12 14:30:00",
    updatedAt: "2026-11-12 14:30:00",
  },
  {
    id: "TXN-20261110-7012",
    voucherNumber: "VCH-20261110-7012",
    transactionDate: "2026-11-10",
    direction: "Received",
    paymentProcessorId: "proc-2",
    paymentProcessorName: "Adyen Global Checkout",
    clientId: "cli-9",
    clientName: "Amce Crop",
    customerName: "Green Harvest Logistics LLC",
    amount: 6400,
    additionalFee: 160,
    reservePercent: "5.0%",
    reserveAmount: 312,
    commissionPercent: "10.0%",
    commissionStructure: "TWO_PARTY",
    thirdPartyCommissionPercent: "2.0%",
    thirdPartyName: "Agent Partner",
    externalReference: "EXT-AMCE-8840",
    paymentMethodId: "pm-3",
    paymentMethodName: "Credit Card",
    status: "Captured",
    depositedStatus: "Deposited",
    releaseStatus: "Released",
    notes: "Wholesale grain supply batch settlement",
    createdBy: "Harry Kennedy",
    createdAt: "2026-11-10 16:15:00",
    updatedAt: "2026-11-10 16:15:00",
  },
  {
    id: "TXN-20261107-7005",
    voucherNumber: "VCH-20261107-7005",
    transactionDate: "2026-11-07",
    direction: "Received",
    paymentProcessorId: "proc-2",
    paymentProcessorName: "Adyen Global Checkout",
    clientId: "cli-9",
    clientName: "Amce Crop",
    customerName: "Continental Foods Group",
    amount: 500,
    additionalFee: 12.5,
    reservePercent: "5.0%",
    reserveAmount: 24.38,
    commissionPercent: "10.0%",
    commissionStructure: "TWO_PARTY",
    thirdPartyCommissionPercent: "2.0%",
    thirdPartyName: "Agent Partner",
    notificationCharges: 90,
    externalReference: "EXT-AMCE-CB-01",
    paymentMethodId: "pm-1",
    paymentMethodName: "ACH",
    status: "Chargeback",
    depositedStatus: "Deposited",
    releaseStatus: "Released",
    notes: "Customer disputed batch delivery - arbitration dispute fee applied",
    createdBy: "Harry Kennedy",
    createdAt: "2026-11-07 10:45:00",
    updatedAt: "2026-11-07 10:45:00",
  },
  {
    id: "TXN-20261111-9011",
    voucherNumber: "VCH-20261111-9011",
    transactionDate: "2026-11-11",
    direction: "Received",
    paymentProcessorId: "proc-2",
    paymentProcessorName: "Adyen Global Checkout",
    clientId: "cli-901",
    clientName: "lucky Star",
    customerName: "Super Star Enterprise Ltd",
    amount: 4800,
    additionalFee: 120,
    reservePercent: "5.0%",
    reserveAmount: 234,
    commissionPercent: "5.0%",
    commissionStructure: "TWO_PARTY",
    thirdPartyCommissionPercent: "1.5%",
    thirdPartyName: "Star Alliance Agent",
    externalReference: "EXT-STAR-7711",
    paymentMethodId: "pm-1",
    paymentMethodName: "ACH",
    status: "Captured",
    depositedStatus: "Deposited",
    releaseStatus: "Released",
    notes: "Inbound supply order settlement",
    createdBy: "Harry Kennedy",
    createdAt: "2026-11-11 15:40:00",
    updatedAt: "2026-11-11 15:40:00",
  },
  {
    id: "TXN-20261106-5650",
    voucherNumber: "VCH-20261106-5650",
    transactionDate: "2026-11-06",
    direction: "Received",
    paymentProcessorId: "proc-2",
    paymentProcessorName: "Adyen Global Checkout",
    clientId: "cli-7",
    clientName: "Ajazz",
    customerName: "Scandinavia Retail Direct",
    amount: 7500,
    additionalFee: 187.5,
    reservePercent: "5.0%",
    reserveAmount: 365.63,
    commissionPercent: "1.5%",
    commissionStructure: "TWO_PARTY",
    thirdPartyCommissionPercent: "1.0%",
    thirdPartyName: "Affiliate Partner",
    externalReference: "EXT-AJAZZ-3320",
    paymentMethodId: "pm-1",
    paymentMethodName: "ACH",
    status: "Captured",
    depositedStatus: "Deposited",
    releaseStatus: "Released",
    notes: "Inbound settlement cleared via Adyen rails",
    createdBy: "Harry Kennedy",
    createdAt: "2026-11-06 13:20:00",
    updatedAt: "2026-11-06 13:20:00",
  },
];

export const DEFAULT_USERS: User[] = [
  {
    id: 1,
    name: "Harry Kennedy",
    email: "harrykennedy.cs@gmail.com",
    role: "Master Admin",
    roleSlug: "master-admin",
    avatar: "HK",
    status: "ACTIVE",
    permissions: [
      { module: "DASHBOARD", canView: true, canEdit: true, canDelete: true },
      { module: "SALES_LOG", canView: true, canEdit: true, canDelete: true },
      { module: "MAIN_ACCOUNTS", canView: true, canEdit: true, canDelete: true },
      { module: "TRANSACTIONS", canView: true, canEdit: true, canDelete: true },
      { module: "MERCHANTS", canView: true, canEdit: true, canDelete: true },
      { module: "PNL_REPORTS", canView: true, canEdit: true, canDelete: true },
      { module: "LEDGER", canView: true, canEdit: true, canDelete: true },
      { module: "USER_MANAGEMENT", canView: true, canEdit: true, canDelete: true },
      { module: "SETTINGS", canView: true, canEdit: true, canDelete: true },
    ],
  },
  {
    id: 2,
    name: "Director",
    email: "director@settleguardco.tech",
    role: "Master Admin",
    roleSlug: "master-admin",
    avatar: "DS",
    status: "ACTIVE",
    permissions: [
      { module: "DASHBOARD", canView: true, canEdit: true, canDelete: true },
      { module: "SALES_LOG", canView: true, canEdit: true, canDelete: true },
      { module: "MAIN_ACCOUNTS", canView: true, canEdit: true, canDelete: true },
      { module: "TRANSACTIONS", canView: true, canEdit: true, canDelete: true },
      { module: "MERCHANTS", canView: true, canEdit: true, canDelete: true },
      { module: "PNL_REPORTS", canView: true, canEdit: true, canDelete: true },
      { module: "LEDGER", canView: true, canEdit: true, canDelete: true },
      { module: "USER_MANAGEMENT", canView: true, canEdit: true, canDelete: true },
      { module: "SETTINGS", canView: true, canEdit: true, canDelete: true },
    ],
  },
];

export const CLEAN_SLATE_VERSION = "erp_clean_slate_20261030_v2";

export function initializeStorageCleanSlate() {
  if (typeof window === "undefined") return false;
  try {
    if (localStorage.getItem("erp_data_clean_version") !== CLEAN_SLATE_VERSION) {
      localStorage.removeItem("erp_sales_logs");
      localStorage.removeItem("erp_master_clients");
      localStorage.removeItem("erp_master_companies");
      localStorage.removeItem("erp_master_banks");
      localStorage.removeItem("erp_master_processors");
      localStorage.removeItem("erp_master_expense_accounts");
      localStorage.setItem("erp_data_clean_version", CLEAN_SLATE_VERSION);
      return true;
    }
  } catch (e) {
    console.error("Failed to apply clean slate:", e);
  }
  return false;
}

export function wipeAllLocalData() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem("erp_sales_logs");
    localStorage.removeItem("erp_master_clients");
    localStorage.removeItem("erp_master_companies");
    localStorage.removeItem("erp_master_banks");
    localStorage.removeItem("erp_master_processors");
    localStorage.removeItem("erp_master_expense_accounts");
    localStorage.setItem("erp_data_clean_version", CLEAN_SLATE_VERSION);
  } catch (e) {
    console.error("Failed to clear app store data:", e);
  }
}

export function restoreDemoData() {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("erp_sales_logs", JSON.stringify(INITIAL_SALES_LOGS));
    localStorage.setItem("erp_master_clients", JSON.stringify(INITIAL_CLIENTS));
    localStorage.setItem("erp_master_companies", JSON.stringify(INITIAL_COMPANIES));
    localStorage.setItem("erp_master_banks", JSON.stringify(INITIAL_BANKS));
    localStorage.setItem("erp_master_processors", JSON.stringify(INITIAL_PROCESSORS));
    localStorage.setItem("erp_master_expense_accounts", JSON.stringify(INITIAL_EXPENSE_ACCOUNTS));
    localStorage.setItem("erp_data_clean_version", "demo_seeded");
  } catch (e) {
    console.error("Failed to load demo data:", e);
  }
}
