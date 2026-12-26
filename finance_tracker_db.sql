CREATE DATABASE IF NOT EXISTS finance_tracker_db;
USE finance_tracker_db;

CREATE TABLE IF NOT EXISTS transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  type ENUM('income', 'expense') NOT NULL,
  category VARCHAR(80) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  transaction_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'iyong_root_password';
FLUSH PRIVILEGES;

USE finance_tracker_db;

SELECT id, title, type, category, amount, transaction_date, notes, created_at
FROM transactions
ORDER BY id DESC;