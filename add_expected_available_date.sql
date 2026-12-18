-- Run once on an existing defaultdb.food_items table to add optional restock dates.
USE defaultdb;

ALTER TABLE food_items
  ADD COLUMN expected_available_date DATE NULL AFTER is_available;
