ALTER TABLE sales_logs
  ADD COLUMN account_title VARCHAR(255) DEFAULT NULL AFTER bank_id;
