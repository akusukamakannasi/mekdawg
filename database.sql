-- ============================================================================
-- CRUNCHBITE — Relational MySQL Database Schema & Seed Data (XAMPP / phpMyAdmin)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `crunchbite_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `crunchbite_db`;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `order_items`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `promo_codes`;
DROP TABLE IF EXISTS `menus`;
DROP TABLE IF EXISTS `categories`;
SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. Categories Table
-- ----------------------------------------------------------------------------
CREATE TABLE `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(50) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Menus Table
-- ----------------------------------------------------------------------------
CREATE TABLE `menus` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `description` TEXT NOT NULL,
  `price` INT UNSIGNED NOT NULL,
  `original_price` INT UNSIGNED NULL DEFAULT NULL,
  `savings_badge` VARCHAR(50) NULL DEFAULT NULL,
  `perks_json` TEXT NULL DEFAULT NULL,
  `popularity` TINYINT UNSIGNED NOT NULL DEFAULT 85,
  `badge` VARCHAR(50) NULL DEFAULT NULL,
  `is_spicy` TINYINT(1) NOT NULL DEFAULT 0,
  `is_budget` TINYINT(1) NOT NULL DEFAULT 0,
  `image_url` VARCHAR(500) NOT NULL,
  `is_available` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_menus_category_available` (`category_id`, `is_available`),
  CONSTRAINT `fk_menus_category`
    FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. Promo Codes Table
-- ----------------------------------------------------------------------------
CREATE TABLE `promo_codes` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(32) NOT NULL,
  `discount_percent` TINYINT UNSIGNED NOT NULL,
  `min_order` INT UNSIGNED NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_promo_codes_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. Orders Table
-- ----------------------------------------------------------------------------
CREATE TABLE `orders` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_code` VARCHAR(32) NOT NULL,
  `customer_name` VARCHAR(120) NOT NULL DEFAULT 'Walk-In Guest',
  `notes` VARCHAR(255) NOT NULL DEFAULT '',
  `subtotal` INT UNSIGNED NOT NULL,
  `discount_amount` INT UNSIGNED NOT NULL DEFAULT 0,
  `tax_amount` INT UNSIGNED NOT NULL DEFAULT 0,
  `delivery_fee` INT UNSIGNED NOT NULL DEFAULT 0,
  `total_amount` INT UNSIGNED NOT NULL,
  `promo_code` VARCHAR(32) NULL DEFAULT NULL,
  `status` ENUM('confirmed', 'preparing', 'packing', 'completed') NOT NULL DEFAULT 'confirmed',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_orders_order_code` (`order_code`),
  KEY `idx_orders_status_created` (`status`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Order Items Table
-- ----------------------------------------------------------------------------
CREATE TABLE `order_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` INT UNSIGNED NOT NULL,
  `menu_id` INT UNSIGNED NOT NULL,
  `item_name` VARCHAR(150) NOT NULL,
  `size` VARCHAR(60) NOT NULL,
  `spice_level` VARCHAR(60) NOT NULL,
  `toppings_json` TEXT NOT NULL,
  `item_notes` VARCHAR(255) NOT NULL DEFAULT '',
  `unit_price` INT UNSIGNED NOT NULL,
  `quantity` SMALLINT UNSIGNED NOT NULL,
  `line_total` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_order_items_order_id` (`order_id`),
  KEY `idx_order_items_menu_id` (`menu_id`),
  CONSTRAINT `fk_order_items_order`
    FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
    ON DELETE CASCADE,
  CONSTRAINT `fk_order_items_menu`
    FOREIGN KEY (`menu_id`) REFERENCES `menus` (`id`)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SEED DATA
-- ============================================================================

INSERT INTO `categories` (`id`, `slug`, `name`) VALUES
  (1, 'burger', 'Burgers'),
  (2, 'chicken', 'Crispy Chicken'),
  (3, 'sides', 'Loaded Fries & Sides'),
  (4, 'drinks', 'Shakes & Drinks'),
  (5, 'combo', 'Mega Combos');

INSERT INTO `menus` (
  `id`, `category_id`, `name`, `description`, `price`, `original_price`, `savings_badge`,
  `perks_json`, `popularity`, `badge`, `is_spicy`, `is_budget`, `image_url`, `is_available`
) VALUES
  -- Burgers (5)
  (
    1, 1, 'Double Smash Cheese',
    'Two lacy-edged Australian chuck patties smashed crisp, double aged cheddar, house pickles, and smoky mustard-chili glaze on buttered brioche.',
    48000, NULL, NULL, NULL, 99, 'Bestseller', 0, 0,
    'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80', 1
  ),
  (
    2, 1, 'Crispy Nashville Chicken Burger',
    'Buttermilk-brined chicken thigh dipped in cayenne chili oil, topped with cool dill slaw, bread-and-butter pickles, and comeback sauce.',
    44000, NULL, NULL, NULL, 96, 'Spicy', 1, 0,
    'https://images.unsplash.com/photo-1582196016295-f8c8bd4b3a99?auto=format&fit=crop&w=800&q=80', 1
  ),
  (
    3, 1, 'Truffle Mushroom Swiss',
    'Seared smash patty buried under roasted cremini mushrooms, melted Swiss cheese, caramelized shallots, and black truffle aioli.',
    54000, NULL, NULL, NULL, 92, 'New', 0, 0,
    'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80', 1
  ),
  (
    4, 1, 'BBQ Bacon Stack',
    'Twin smashed beef patties, smoky grilled beef bacon strips, crispy onion tanglers, sharp cheddar, and thick hickory BBQ glaze.',
    56000, NULL, NULL, NULL, 98, 'Loaded', 0, 0,
    'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=800&q=80', 1
  ),
  (
    5, 1, 'Jalapeno Pepper Jack',
    'Torched pepper jack cheese over smashed beef, blistered fresh jalapenos, crispy garlic chips, and chipotle mayo kick.',
    46000, NULL, NULL, NULL, 88, 'Spicy', 1, 0,
    'https://images.unsplash.com/photo-1719787770267-33186517a7e7?auto=format&fit=crop&w=800&q=80', 1
  ),

  -- Crispy Chicken (5)
  (
    6, 2, 'Korean Garlic Glaze Wings (6 Pcs)',
    'Double-fried jumbo wings lacquered in sticky soy-gochujang garlic glaze and finished with toasted sesame seeds and scallions.',
    42000, NULL, NULL, NULL, 95, 'Bestseller', 1, 0,
    'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=800&q=80', 1
  ),
  (
    7, 2, 'Honey Butter Tenders (4 Pcs)',
    'Hand-breaded chicken tenderloins glazed with whipped salted honey butter, served with hot biscuit crunch and mustard dip.',
    39000, NULL, NULL, NULL, 90, 'New', 0, 0,
    'https://images.unsplash.com/photo-1623653387945-2fd25214f8fc?auto=format&fit=crop&w=800&q=80', 1
  ),
  (
    8, 2, 'Extra-Crispy Drumsticks (2 Pcs)',
    '24-hour spiced buttermilk drumsticks double-dredged in seasoned crunch flour for shatteringly crisp skin and juicy meat.',
    35000, NULL, NULL, NULL, 93, 'Bestseller', 0, 1,
    'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=800&q=80', 1
  ),
  (
    9, 2, 'Fiery Buffalo Popcorn Chicken',
    'Bite-sized crispy thigh nuggets tossed in tangy cayenne buffalo butter and served with cool buttermilk herb ranch.',
    34000, NULL, NULL, NULL, 89, 'Spicy', 1, 1,
    'https://images.unsplash.com/photo-1619023459974-dd3a5ff6a81a?auto=format&fit=crop&w=800&q=80', 1
  ),
  (
    10, 2, 'Garlic Parm Crunch Strips (5 Pcs)',
    'Golden chicken strips brushed with roasted garlic butter, snowed in aged parmesan, and paired with creamy aioli.',
    41000, NULL, NULL, NULL, 85, 'Loaded', 0, 0,
    'https://images.unsplash.com/photo-1762631884776-e1a2e5cd6d8d?auto=format&fit=crop&w=800&q=80', 1
  ),

  -- Loaded Fries & Sides (5)
  (
    11, 3, 'Chili Cheese Fries',
    'Crinkle-cut fries smothered in slow-simmered spicy beef chili, molten cheddar sauce, pickled jalapenos, and scallions.',
    32000, NULL, NULL, NULL, 94, 'Loaded', 1, 1,
    'https://images.unsplash.com/photo-1585109649139-366815a0d713?auto=format&fit=crop&w=800&q=80', 1
  ),
  (
    12, 3, 'Truffle Parmesan Curly Fries',
    'Seasoned spiral curly fries tossed warm with black truffle oil, shaved grana parmesan, parsley, and warm cheese dip.',
    30000, NULL, NULL, NULL, 93, 'Bestseller', 0, 1,
    'https://images.unsplash.com/photo-1615485290836-4ebcebf44aaf?auto=format&fit=crop&w=800&q=80', 1
  ),
  (
    13, 3, 'Gooey Mozzarella Sticks (5 Pcs)',
    'Thick-cut whole milk mozzarella batons in seasoned Italian panko crust, fried golden for maximum cheese pull with marinara.',
    29000, NULL, NULL, NULL, 91, 'Loaded', 0, 1,
    'https://images.unsplash.com/photo-1701484185547-a71576b65e1a?auto=format&fit=crop&w=800&q=80', 1
  ),
  (
    14, 3, 'Crispy Golden Onion Rings',
    'Sweet jumbo white onion rings battered in spiced crunch panko, fried blisteringly crisp and paired with roasted garlic dip.',
    24000, NULL, NULL, NULL, 83, NULL, 0, 1,
    'https://images.unsplash.com/photo-1630825533949-74f62f54553a?auto=format&fit=crop&w=800&q=80', 1
  ),
  (
    15, 3, 'Mac & Cheese Crunch Bites',
    'Creamy three-cheese elbow macaroni rolled in crushed cornflakes and fried golden until molten inside and loud outside.',
    28000, NULL, NULL, NULL, 87, 'New', 0, 1,
    'https://images.unsplash.com/photo-1680359808507-0dcbd41d4636?auto=format&fit=crop&w=800&q=80', 1
  ),

  -- Shakes & Drinks (4)
  (
    16, 4, 'Salted Caramel Pretzel Shake',
    'Thick hand-spun vanilla bean ice cream blended with burnt sea-salt caramel and topped with whipped cream and pretzel crunch.',
    29000, NULL, NULL, NULL, 90, 'Loaded', 0, 1,
    'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=80', 1
  ),
  (
    17, 4, 'Double Oreo Crumble Shake',
    'Rich sweet-cream soft serve loaded with crushed dark chocolate sandwich cookies, fudge swirl, and a whole Oreo crown.',
    28000, NULL, NULL, NULL, 94, 'Bestseller', 0, 1,
    'https://images.unsplash.com/photo-1541658016709-82535e94bc69?auto=format&fit=crop&w=800&q=80', 1
  ),
  (
    18, 4, 'Classic Cola Vanilla Float',
    'Ice-cold craft cola poured over a frosty double scoop of Madagascar vanilla ice cream for classic diner fizz.',
    21000, NULL, NULL, NULL, 82, NULL, 0, 1,
    'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80', 1
  ),
  (
    19, 4, 'Passionfruit Chili Fizz',
    'Tart passionfruit puree, sparkling soda, crushed garden mint, and a crisp chili-lime salt rim built to cut through rich burgers.',
    22000, NULL, NULL, NULL, 86, 'New', 1, 1,
    'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80', 1
  ),

  -- Mega Combos (3)
  (
    20, 5, 'Solo Feast Box',
    '1 Double Smash Cheese + 1 Regular Truffle Curly Fries + 1 Classic Cola Float packed in a heat-locked street box.',
    58000, 74000, 'SAVE 22%',
    '["Built for one serious craving","Includes full burger & drink customization"]',
    94, 'Bestseller', 0, 0,
    'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80', 1
  ),
  (
    21, 5, 'Duo Smash Bundle',
    '1 BBQ Bacon Stack + 1 Crispy Nashville Chicken + 1 Chili Cheese Fries + 2 Cold Drinks for late-night sharing.',
    94000, 122000, 'MOST POPULAR',
    '["Feeds two generously","Free truffle cheese dip included"]',
    97, 'Loaded', 0, 0,
    'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=800&q=80', 1
  ),
  (
    22, 5, 'Midnight Party Bucket',
    '2 Double Smash Cheese + 6 Pcs Korean Wings + 5 Pcs Mozzarella Sticks + 2 Large Fries + 4 Drinks in an insulated bucket.',
    155000, 210000, 'SAVE 26%',
    '["Feeds 4–5 hungry legends","Qualifies for FREE delivery automatically"]',
    93, 'New', 1, 0,
    'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=800&q=80', 1
  );

INSERT INTO `promo_codes` (`code`, `discount_percent`, `min_order`, `is_active`) VALUES
  ('CRUNCH15', 15, 0, 1),
  ('LAPAR10', 10, 0, 1);
