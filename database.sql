-- ==============================================================================
-- CoreERP Financial Operations, Client Transactions & Settlement Console
-- Target DBMS: MySQL 5.7 / 8.0+ / MariaDB 10.3+
-- Encoding: UTF-8 Unicode (utf8mb4)
-- Description: Complete Relational Schema & Seed Data for CoreERP CRM
-- ==============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";

-- ------------------------------------------------------------------------------
-- Database Initialization
-- ------------------------------------------------------------------------------
CREATE DATABASE IF NOT EXISTS `u157846609_portal` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `u157846609_portal`;

-- ------------------------------------------------------------------------------
-- Table structure for `companies` (Legal Entities / Holding Companies)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS `companies`;
CREATE TABLE `companies` (
  `id` VARCHAR(50) NOT NULL,
  `code` VARCHAR(50) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `contact_email` VARCHAR(255) DEFAULT NULL,
  `contact_phone` VARCHAR(50) DEFAULT NULL,
  `status` ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `created_at` DATE NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_company_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- Dumping data for table `companies`
-- ------------------------------------------------------------------------------
INSERT INTO `companies` (`id`, `code`, `name`, `contact_email`, `contact_phone`, `status`, `created_at`) VALUES
('comp-1', 'CORP-01', 'Global Financial Holdings LLC', 'finance@globalholdings.com', '+1 (555) 234-5678', 'ACTIVE', '2026-10-01'),
('comp-2', 'CORP-02', 'Vanguard Payment Systems Inc', 'ops@vanguardpay.com', '+1 (555) 876-5432', 'ACTIVE', '2026-10-05'),
('comp-3', 'CORP-03', 'Apex Settlement Partners', 'settlements@apexsettle.com', '+1 (555) 345-6789', 'INACTIVE', '2026-10-10');

-- ------------------------------------------------------------------------------
-- Table structure for `banks` (Clearing & Settlement Banking Accounts)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS `banks`;
CREATE TABLE `banks` (
  `id` VARCHAR(50) NOT NULL,
  `bank_name` VARCHAR(255) NOT NULL,
  `account_title` VARCHAR(255) NOT NULL,
  `account_number_iban` VARCHAR(100) NOT NULL,
  `currency` VARCHAR(10) NOT NULL DEFAULT 'USD',
  `status` ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `created_at` DATE NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- Dumping data for table `banks`
-- ------------------------------------------------------------------------------
INSERT INTO `banks` (`id`, `bank_name`, `account_title`, `account_number_iban`, `currency`, `status`, `created_at`) VALUES
('bank-1', 'JPMorgan Chase Bank', 'Primary Operations Clearing', 'US89CHAS12345678901234', 'USD', 'ACTIVE', '2026-10-01'),
('bank-2', 'Bank of America', 'Client Settlement Reserve', 'US44BOFA98765432109876', 'USD', 'ACTIVE', '2026-10-02'),
('bank-3', 'Citibank N.A.', 'International Wire Escrow', 'US22CITI55443322110099', 'EUR', 'ACTIVE', '2026-10-03'),
('bank-4', 'Wells Fargo Bank', 'Tax & Compliance Hold', 'US11WFBI66778899001122', 'USD', 'INACTIVE', '2026-10-04');

-- ------------------------------------------------------------------------------
-- Table structure for `payment_processors` (Gateway Aggregators)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS `payment_processors`;
CREATE TABLE `payment_processors` (
  `id` VARCHAR(50) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `linked_company_id` VARCHAR(50) NOT NULL,
  `type` VARCHAR(100) NOT NULL,
  `status` ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `created_at` DATE NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_processors_company` (`linked_company_id`),
  CONSTRAINT `fk_processors_company` FOREIGN KEY (`linked_company_id`) REFERENCES `companies` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- Dumping data for table `payment_processors`
-- ------------------------------------------------------------------------------
INSERT INTO `payment_processors` (`id`, `name`, `linked_company_id`, `type`, `status`, `created_at`) VALUES
('proc-1', 'Stripe Gateway', 'comp-1', 'Credit Card / Debit Gateway', 'ACTIVE', '2026-10-01'),
('proc-2', 'Adyen Global Checkout', 'comp-1', 'Multi-Currency Gateway', 'ACTIVE', '2026-10-02'),
('proc-3', 'PayPal B2B Commerce', 'comp-2', 'Digital Wallet', 'ACTIVE', '2026-10-03'),
('proc-4', 'Direct Bank Wire / SWIFT', 'comp-1', 'Wire Clearing', 'ACTIVE', '2026-10-04'),
('proc-5', 'Legacy POS Terminal (Offline)', 'comp-2', 'Terminal POS', 'INACTIVE', '2026-10-05');

-- ------------------------------------------------------------------------------
-- Table structure for `payment_methods` (Customer Inbound Payment Channels)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS `payment_methods`;
CREATE TABLE `payment_methods` (
  `id` VARCHAR(50) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `status` ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `created_at` DATE NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_payment_method_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- Dumping data for table `payment_methods`
-- ------------------------------------------------------------------------------
INSERT INTO `payment_methods` (`id`, `name`, `description`, `status`, `created_at`) VALUES
('pm-1', 'ACH', 'Automated Clearing House electronic direct debit/credit', 'ACTIVE', '2026-10-01'),
('pm-2', 'Wire Transfer', 'Domestic and international bank wire transfer', 'ACTIVE', '2026-10-01'),
('pm-3', 'Credit Card', 'Major credit card authorization (Visa, MC, Amex)', 'ACTIVE', '2026-10-01'),
('pm-4', 'Debit Card', 'Direct debit bank card payment', 'ACTIVE', '2026-10-01'),
('pm-5', 'Cheque', 'Paper or digital bank check deposit', 'ACTIVE', '2026-10-01'),
('pm-6', 'Zelle', 'Direct bank-to-bank peer-to-peer instant payment', 'ACTIVE', '2026-10-01'),
('pm-7', 'Venmo', 'Venmo mobile balance or linked account payment', 'ACTIVE', '2026-10-01'),
('pm-8', 'PayPal', 'PayPal digital wallet and gateway checkout', 'ACTIVE', '2026-10-01'),
('pm-9', 'Cash App', 'Square Cash App mobile balance transfer', 'ACTIVE', '2026-10-01'),
('pm-10', 'Cash', 'Physical cash branch or vault counter receipt', 'ACTIVE', '2026-10-01');

-- ------------------------------------------------------------------------------
-- Table structure for `payout_methods` (Outbound Client Disbursement Rails)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS `payout_methods`;
CREATE TABLE `payout_methods` (
  `id` VARCHAR(50) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `status` ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `created_at` DATE NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_payout_method_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- Dumping data for table `payout_methods`
-- ------------------------------------------------------------------------------
INSERT INTO `payout_methods` (`id`, `name`, `description`, `status`, `created_at`) VALUES
('pout-1', 'ACH', 'Automated Clearing House direct bank disbursement', 'ACTIVE', '2026-10-01'),
('pout-2', 'Wire Transfer', 'Immediate bank-to-bank electronic wire payout', 'ACTIVE', '2026-10-01'),
('pout-3', 'Cheque', 'Negotiable physical or cashier check payable to client', 'ACTIVE', '2026-10-01'),
('pout-4', 'Zelle', 'Instant Zelle disbursement to registered client phone/email', 'ACTIVE', '2026-10-01'),
('pout-5', 'Venmo', 'Venmo merchant payout disbursement', 'ACTIVE', '2026-10-01'),
('pout-6', 'PayPal', 'PayPal mass payment / direct wallet payout', 'ACTIVE', '2026-10-01'),
('pout-7', 'Cash App', 'Cash App business payout to $cashtag', 'ACTIVE', '2026-10-01'),
('pout-8', 'Cash', 'Direct branch or counter physical cash disbursement', 'ACTIVE', '2026-10-01');

-- ------------------------------------------------------------------------------
-- Table structure for `expense_accounts` (Chart of Accounts / Cost Centers)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS `expense_accounts`;
CREATE TABLE `expense_accounts` (
  `id` VARCHAR(50) NOT NULL,
  `account_code` VARCHAR(50) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `status` ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `created_at` DATE NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_account_code` (`account_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- Dumping data for table `expense_accounts`
-- ------------------------------------------------------------------------------
INSERT INTO `expense_accounts` (`id`, `account_code`, `name`, `description`, `status`, `created_at`) VALUES
('exp-1', '5010-GATEWAY-FEES', 'Payment Processor & Interchange Costs', 'Direct transaction clearing and card brand interchange fees', 'ACTIVE', '2026-10-01'),
('exp-2', '5020-WIRE-FEES', 'Bank Wire & Transfer Commissions', 'Charges levied by partner banks on outgoing wires and swift transfers', 'ACTIVE', '2026-10-01'),
('exp-3', '5030-CHARGEBACK-LOSS', 'Dispute & Chargeback Deductions', 'Losses incurred from disputed client transactions and arbitration', 'ACTIVE', '2026-10-02'),
('exp-4', '5040-FOREIGN-EXCHANGE', 'FX Conversion & Hedging Spread', 'Currency conversion loss on cross-border transactions', 'ACTIVE', '2026-10-03');

-- ------------------------------------------------------------------------------
-- Table structure for `clients` (Merchant Counterparty Accounts)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS `clients`;
CREATE TABLE `clients` (
  `id` VARCHAR(50) NOT NULL,
  `client_code` VARCHAR(50) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(50) DEFAULT NULL,
  `email` VARCHAR(255) DEFAULT NULL,
  `fees_bear` ENUM('Yes','No') NOT NULL DEFAULT 'Yes',
  `commission_percent` VARCHAR(20) NOT NULL DEFAULT '1.5%',
  `reserve_percent` VARCHAR(20) NOT NULL DEFAULT '5.0%',
  `security_deposit` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `previous_balance` DECIMAL(15,2) DEFAULT 0.00,
  `refund_term_percent` VARCHAR(20) DEFAULT '2.0%',
  `refund_method` ENUM('METHOD_1','METHOD_2','METHOD_3') NOT NULL DEFAULT 'METHOD_1',
  `processor_chargeback_fee` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `payment_processor_id` VARCHAR(50) DEFAULT NULL,
  `login_email` VARCHAR(255) DEFAULT NULL,
  `login_password` VARCHAR(255) DEFAULT NULL,
  `status` ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `created_at` DATE NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_client_code` (`client_code`),
  KEY `fk_clients_processor` (`payment_processor_id`),
  CONSTRAINT `fk_clients_processor` FOREIGN KEY (`payment_processor_id`) REFERENCES `payment_processors` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- Dumping data for table `clients`
-- ------------------------------------------------------------------------------
INSERT INTO `clients` (`id`, `client_code`, `name`, `phone`, `email`, `fees_bear`, `commission_percent`, `reserve_percent`, `security_deposit`, `previous_balance`, `refund_term_percent`, `refund_method`, `processor_chargeback_fee`, `payment_processor_id`, `login_email`, `login_password`, `status`, `created_at`) VALUES
('cli-1', 'CLI-901', 'Apex Logistics International', '+1 (555) 111-2233', 'billing@apexlogistics.com', 'Yes', '1.5%', '5.0%', 5000.00, 1250.00, '2.0%', 'METHOD_1', 15.00, 'proc-1', 'apex.portal@apexlogistics.com', 'Password123!', 'ACTIVE', '2026-10-01'),
('cli-2', 'CLI-902', 'Vanguard Retail Superstores', '+1 (555) 222-3344', 'accounts@vanguardretail.com', 'No', '0.30%', '10.0%', 10000.00, 0.00, '3.0%', 'METHOD_2', 0.00, 'proc-2', 'vanguard.auth@vanguardretail.com', 'Password123!', 'ACTIVE', '2026-10-02'),
('cli-3', 'CLI-903', 'Kestrel Bio Medical Corp', '+1 (555) 333-4455', 'finance@kestrelbio.org', 'Yes', '2.0%', '5.0%', 2500.00, 850.00, '2.5%', 'METHOD_1', 20.00, 'proc-3', 'kestrel.finance@kestrelbio.org', 'Password123!', 'ACTIVE', '2026-10-03'),
('cli-4', 'CLI-904', 'Nexus Horizon Capital Ltd', '+1 (555) 444-5566', 'invest@nexuscapital.com', 'No', '0.85%', '5.0%', 7500.00, 0.00, '2.0%', 'METHOD_3', 25.00, 'proc-1', 'nexus.auth@nexuscapital.com', 'Password123!', 'ACTIVE', '2026-10-04'),
('cli-5', 'CLI-905', 'Doha Trading Partners', '+974 4412 3456', 'treasury@dohatrading.qa', 'Yes', '1.0%', '0.0%', 0.00, 0.00, '1.0%', 'METHOD_1', 0.00, 'proc-4', 'doha.login@dohatrading.qa', 'Password123!', 'ACTIVE', '2026-10-05'),
('cli-6', 'CLI-906', 'Old Horizon Freight (Archived)', '+1 (555) 999-0000', 'discontinued@horizon.com', 'No', '30%', '0.0%', 0.00, 0.00, '0.0%', 'METHOD_2', 0.00, 'proc-5', 'horizon.login@horizon.com', 'Password123!', 'INACTIVE', '2026-10-06');

-- ------------------------------------------------------------------------------
-- Table structure for `users` (Console Operators & Root Administrators)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `password` VARCHAR(255) NOT NULL DEFAULT 'admin123',
  `role` VARCHAR(100) NOT NULL DEFAULT 'Master Admin',
  `role_slug` VARCHAR(100) NOT NULL DEFAULT 'master-admin',
  `avatar` VARCHAR(10) NOT NULL DEFAULT 'HK',
  `status` ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_user_email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- Dumping data for table `users`
-- ------------------------------------------------------------------------------
INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `role_slug`, `avatar`, `status`, `created_at`) VALUES
(1, 'Harry Kennedy', 'harrykennedy.cs@gmail.com', '$2b$10$SGb3cVoB7/T6RqcGscSo4urXkgwVqqnYd3XD04/DU47wYdRdtQ50O', 'Master Admin', 'master-admin', 'HK', 'ACTIVE', '2026-10-01 00:00:00'),
(2, 'Director', 'director@settleguardco.tech', '$2b$10$OggrVGOukuANbMjSal6HoO22KvPcViU/8WUWcATaPxn5dvdo4r9ku', 'Master Admin', 'master-admin', 'DS', 'ACTIVE', '2026-11-26 15:22:00');

-- ------------------------------------------------------------------------------
-- Table structure for `user_permissions` (Granular 9-Module RBAC Matrix)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS `user_permissions`;
CREATE TABLE `user_permissions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `module` ENUM('DASHBOARD','SALES_LOG','MAIN_ACCOUNTS','TRANSACTIONS','MERCHANTS','PNL_REPORTS','LEDGER','USER_MANAGEMENT','SETTINGS') NOT NULL,
  `can_view` TINYINT(1) NOT NULL DEFAULT 1,
  `can_edit` TINYINT(1) NOT NULL DEFAULT 1,
  `can_delete` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_user_module` (`user_id`, `module`),
  CONSTRAINT `fk_permissions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- Dumping data for table `user_permissions`
-- ------------------------------------------------------------------------------
INSERT INTO `user_permissions` (`user_id`, `module`, `can_view`, `can_edit`, `can_delete`) VALUES
(1, 'DASHBOARD', 1, 1, 1),
(1, 'SALES_LOG', 1, 1, 1),
(1, 'MAIN_ACCOUNTS', 1, 1, 1),
(1, 'TRANSACTIONS', 1, 1, 1),
(1, 'MERCHANTS', 1, 1, 1),
(1, 'PNL_REPORTS', 1, 1, 1),
(1, 'LEDGER', 1, 1, 1),
(1, 'USER_MANAGEMENT', 1, 1, 1),
(1, 'SETTINGS', 1, 1, 1),
(2, 'DASHBOARD', 1, 1, 1),
(2, 'SALES_LOG', 1, 1, 1),
(2, 'MAIN_ACCOUNTS', 1, 1, 1),
(2, 'TRANSACTIONS', 1, 1, 1),
(2, 'MERCHANTS', 1, 1, 1),
(2, 'PNL_REPORTS', 1, 1, 1),
(2, 'LEDGER', 1, 1, 1),
(2, 'USER_MANAGEMENT', 1, 1, 1),
(2, 'SETTINGS', 1, 1, 1);

-- ------------------------------------------------------------------------------
-- Table structure for `sales_logs` (Double-Entry Financial Transactions)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS `sales_logs`;
CREATE TABLE `sales_logs` (
  `id` VARCHAR(50) NOT NULL,
  `voucher_number` VARCHAR(50) NOT NULL,
  `transaction_date` DATE NOT NULL,
  `direction` ENUM('Received','Sent') NOT NULL DEFAULT 'Received',
  `payment_processor_id` VARCHAR(50) DEFAULT NULL,
  `client_id` VARCHAR(50) DEFAULT NULL,
  `customer_name` VARCHAR(255) DEFAULT NULL,
  `amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `additional_fee` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `reserve_percent` VARCHAR(20) DEFAULT NULL,
  `reserve_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `external_reference` VARCHAR(100) DEFAULT NULL,
  `payment_method_id` VARCHAR(50) DEFAULT NULL,
  `payout_method_id` VARCHAR(50) DEFAULT NULL,
  `bank_id` VARCHAR(50) DEFAULT NULL,
  `status` ENUM('Captured','Pending','Hold','Refunded','Chargeback') NOT NULL DEFAULT 'Captured',
  `deposited_status` VARCHAR(20) DEFAULT NULL,
  `release_status` VARCHAR(20) DEFAULT 'Unreleased',
  `notification_charges` DECIMAL(10,2) DEFAULT 0.00,
  `notes` TEXT DEFAULT NULL,
  `created_by` VARCHAR(255) DEFAULT 'Master Administrator',
  `created_at` DATETIME NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_voucher_number` (`voucher_number`),
  KEY `idx_txn_date` (`transaction_date`),
  KEY `fk_sales_processor` (`payment_processor_id`),
  KEY `fk_sales_client` (`client_id`),
  KEY `fk_sales_pm` (`payment_method_id`),
  KEY `fk_sales_pout` (`payout_method_id`),
  KEY `fk_sales_bank` (`bank_id`),
  CONSTRAINT `fk_sales_processor` FOREIGN KEY (`payment_processor_id`) REFERENCES `payment_processors` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_sales_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_sales_pm` FOREIGN KEY (`payment_method_id`) REFERENCES `payment_methods` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_sales_pout` FOREIGN KEY (`payout_method_id`) REFERENCES `payout_methods` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_sales_bank` FOREIGN KEY (`bank_id`) REFERENCES `banks` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- Dumping data for table `sales_logs`
-- ------------------------------------------------------------------------------
INSERT INTO `sales_logs` (`id`, `voucher_number`, `transaction_date`, `direction`, `payment_processor_id`, `client_id`, `customer_name`, `amount`, `additional_fee`, `reserve_percent`, `reserve_amount`, `external_reference`, `payment_method_id`, `payout_method_id`, `bank_id`, `status`, `notes`, `created_by`, `created_at`, `updated_at`) VALUES
('TXN-20261021-0081', 'VCH-20261021-0081', '2026-10-21', 'Received', 'proc-1', 'cli-1', 'Nordic Freight AS', 14500.00, 362.50, '5.0%', 725.00, 'STRIPE-PI-8920194', 'pm-3', NULL, NULL, 'Captured', 'Invoice #INV-2026-1001 payment received via Stripe checkout', 'Master Administrator', '2026-10-21 08:30:15', '2026-10-21 08:30:15'),
('TXN-20261021-0082', 'VCH-20261021-0082', '2026-10-21', 'Received', 'proc-2', 'cli-2', 'Metro Mart Stores', 8250.00, 206.25, '10.0%', 825.00, 'ADYEN-PAY-771203', 'pm-1', NULL, NULL, 'Captured', 'Batch settlement for supply order #SO-9821', 'Master Administrator', '2026-10-21 09:15:22', '2026-10-21 09:15:22'),
('TXN-20261022-0085', 'VCH-20261022-0085', '2026-10-22', 'Received', 'proc-1', 'cli-4', NULL, 19500.00, 487.50, '5.0%', 975.00, 'STRIPE-PI-9901431', 'pm-2', NULL, NULL, 'Hold', 'Compliance hold: awaiting secondary bank settlement confirmation', 'Master Administrator', '2026-10-22 11:20:00', '2026-10-22 11:20:00'),
('TXN-20261021-0083', 'VCH-20261021-0083', '2026-10-21', 'Sent', 'proc-4', 'cli-3', NULL, 5000.00, 25.00, '5.0%', 250.00, 'WIRE-OUT-449102', NULL, 'pout-2', 'bank-1', 'Captured', 'Weekly merchant payout settlement to verified IBAN', 'Alexander Wright (Finance)', '2026-10-21 09:45:00', '2026-10-21 09:45:00'),
('TXN-20261020-0078', 'VCH-20261020-0078', '2026-10-20', 'Received', 'proc-1', 'cli-4', NULL, 45000.00, 1125.00, NULL, 0.00, 'STRIPE-PI-8911029', 'pm-2', NULL, NULL, 'Captured', 'Advisory and transaction clearing deposit', 'Master Administrator', '2026-10-20 14:10:45', '2026-10-20 14:10:45'),
('TXN-20261020-0079', 'VCH-20261020-0079', '2026-10-20', 'Sent', 'proc-3', 'cli-5', NULL, 3200.00, 45.00, NULL, 0.00, 'PP-REFUND-00129', NULL, 'pout-6', NULL, 'Refunded', 'Partial refund on canceled logistics consignment', 'Master Administrator', '2026-10-20 16:20:10', '2026-10-20 16:20:10');

-- ------------------------------------------------------------------------------
-- Table structure for `payout_records` (Disbursement Audit & Clearance Ledger)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS `payout_records`;
CREATE TABLE `payout_records` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `sales_log_id` VARCHAR(50) NOT NULL,
  `client_id` VARCHAR(50) NOT NULL,
  `gross_amount` DECIMAL(15,2) NOT NULL,
  `merchant_fee` DECIMAL(15,2) NOT NULL,
  `client_payout` DECIMAL(15,2) NOT NULL,
  `reserve_held` DECIMAL(15,2) NOT NULL,
  `our_commission` DECIMAL(15,2) NOT NULL,
  `is_paid` TINYINT(1) NOT NULL DEFAULT 0,
  `paid_at` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_payouts_sales_log` (`sales_log_id`),
  KEY `fk_payouts_client` (`client_id`),
  CONSTRAINT `fk_payouts_sales_log` FOREIGN KEY (`sales_log_id`) REFERENCES `sales_logs` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_payouts_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- Dumping initial calculated settlement records
-- ------------------------------------------------------------------------------
INSERT INTO `payout_records` (`sales_log_id`, `client_id`, `gross_amount`, `merchant_fee`, `client_payout`, `reserve_held`, `our_commission`, `is_paid`, `paid_at`) VALUES
('TXN-20261021-0081', 'cli-1', 14500.00, 362.50, 13195.00, 725.00, 217.50, 0, NULL),
('TXN-20261021-0082', 'cli-2', 8250.00, 206.25, 7400.25, 825.00, 24.75, 0, NULL),
('TXN-20261022-0085', 'cli-4', 19500.00, 487.50, 18359.25, 975.00, 165.75, 0, NULL),
('TXN-20261021-0083', 'cli-3', 5000.00, 25.00, 4625.00, 250.00, 100.00, 1, '2026-10-21 09:45:00'),
('TXN-20261020-0078', 'cli-4', 45000.00, 1125.00, 43492.50, 0.00, 382.50, 0, NULL),
('TXN-20261020-0079', 'cli-5', 3200.00, 45.00, 3123.00, 0.00, 32.00, 1, '2026-10-20 16:20:10');

-- ------------------------------------------------------------------------------
-- Useful Reporting Views
-- ------------------------------------------------------------------------------

-- View: Executive Dashboard Totals
CREATE OR REPLACE VIEW `view_executive_dashboard_kpis` AS
SELECT
  COALESCE(SUM(CASE WHEN `direction` = 'Received' THEN `amount` ELSE 0 END), 0) AS `total_inbound_received`,
  COALESCE(SUM(CASE WHEN `direction` = 'Sent' THEN `amount` ELSE 0 END), 0) AS `total_outbound_payouts`,
  COALESCE(SUM(CASE WHEN `direction` = 'Received' THEN `amount` ELSE -`amount` END), 0) AS `net_settlement_volume`,
  COALESCE(SUM(`additional_fee`), 0) AS `total_merchant_fees`,
  COUNT(CASE WHEN `direction` = 'Received' THEN 1 END) AS `received_count`,
  COUNT(CASE WHEN `direction` = 'Sent' THEN 1 END) AS `sent_count`,
  COUNT(CASE WHEN `status` = 'Captured' THEN 1 END) AS `captured_count`,
  COUNT(CASE WHEN `status` = 'Pending' THEN 1 END) AS `pending_count`,
  COUNT(CASE WHEN `status` = 'Hold' THEN 1 END) AS `hold_count`,
  COUNT(CASE WHEN `status` = 'Refunded' THEN 1 END) AS `refunded_count`
FROM `sales_logs`;

-- View: Client Counterparty Volume & Reserve Summary
CREATE OR REPLACE VIEW `view_client_settlement_summary` AS
SELECT
  c.`id` AS `client_id`,
  c.`client_code`,
  c.`name` AS `client_name`,
  c.`fees_bear`,
  c.`commission_percent`,
  c.`reserve_percent`,
  c.`security_deposit`,
  c.`refund_method`,
  COALESCE(SUM(CASE WHEN sl.`direction` = 'Received' AND sl.`status` = 'Captured' THEN sl.`amount` ELSE 0 END), 0) AS `total_gross_received`,
  COALESCE(SUM(CASE WHEN sl.`direction` = 'Received' AND pr.`is_paid` = 0 THEN pr.`client_payout` ELSE 0 END), 0) AS `pending_client_payouts`,
  COALESCE(SUM(CASE WHEN sl.`direction` = 'Received' THEN pr.`reserve_held` ELSE 0 END), 0) AS `total_reserves_held`,
  COALESCE(SUM(CASE WHEN sl.`direction` = 'Received' AND pr.`is_paid` = 0 THEN pr.`our_commission` ELSE 0 END), 0) AS `our_pending_profit`
FROM `clients` c
LEFT JOIN `sales_logs` sl ON sl.`client_id` = c.`id`
LEFT JOIN `payout_records` pr ON pr.`sales_log_id` = sl.`id`
GROUP BY c.`id`, c.`client_code`, c.`name`, c.`fees_bear`, c.`commission_percent`, c.`reserve_percent`, c.`security_deposit`, c.`refund_method`;

SET FOREIGN_KEY_CHECKS = 1;
COMMIT;
