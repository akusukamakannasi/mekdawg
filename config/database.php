<?php
declare(strict_types=1);

/**
 * CRUNCHBITE — Database Connection & Shared API Helpers (XAMPP / PHP 8+)
 */

const DB_HOST = '127.0.0.1';
const DB_PORT = '3306';
const DB_NAME = 'crunchbite_db';
const DB_USER = 'root';
const DB_PASS = '';

const ORDER_TAX_RATE = 0.10;
const ORDER_DELIVERY_FEE = 10000;
const ORDER_FREE_DELIVERY_THRESHOLD = 100000;

/**
 * Returns a shared PDO instance connected to crunchbite_db.
 */
function get_pdo(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
        DB_HOST,
        DB_PORT,
        DB_NAME
    );

    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];

    $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
    return $pdo;
}

/**
 * Emits a clean JSON response with proper HTTP status code and terminates execution.
 */
function send_json(array $payload, int $statusCode = 200): void
{
    if (!headers_sent()) {
        http_response_code($statusCode);
        header('Content-Type: application/json; charset=utf-8');
        header('X-Content-Type-Options: nosniff');
    }

    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/**
 * Validates the HTTP request method.
 */
function require_method(string $expectedMethod): void
{
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    if ($method === 'OPTIONS') {
        http_response_code(204);
        exit;
    }

    if ($method !== strtoupper($expectedMethod)) {
        send_json([
            'success' => false,
            'message' => 'Method not allowed. Expected ' . strtoupper($expectedMethod) . '.',
        ], 405);
    }
}

/**
 * Parses and validates the raw JSON request body.
 */
function read_json_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }

    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        send_json([
            'success' => false,
            'message' => 'Invalid JSON payload.',
        ], 400);
    }

    return $decoded;
}

/**
 * Authoritative server-side customization matrix mirrored from js/menu-data.js.
 * Used during order creation so client-supplied variant prices are never trusted.
 */
function get_customization_matrix(): array
{
    return [
        'burger' => [
            'sizes' => [
                'single' => ['label' => 'Single Smash', 'add_price' => 0],
                'double' => ['label' => 'Double Stack', 'add_price' => 12000],
                'triple' => ['label' => 'Triple Monster', 'add_price' => 22000],
            ],
            'spices' => [
                'original' => 'Original',
                'spicy' => 'Street Spicy',
                'inferno' => 'Inferno',
            ],
            'toppings' => [
                'cheddar' => ['label' => 'Extra Aged Cheddar', 'add_price' => 5000],
                'bacon' => ['label' => 'Smoked Beef Bacon', 'add_price' => 8000],
                'jalapeno' => ['label' => 'Pickled Jalapenos', 'add_price' => 4000],
                'truffle-dip' => ['label' => 'Truffle Cheese Sauce', 'add_price' => 6000],
            ],
        ],
        'chicken' => [
            'sizes' => [
                'regular' => ['label' => 'Standard Pack', 'add_price' => 0],
                'large' => ['label' => 'Jumbo Pack', 'add_price' => 14000],
                'xl' => ['label' => 'Crew Bucket', 'add_price' => 28000],
            ],
            'spices' => [
                'original' => 'Original Crunch',
                'spicy' => 'Nashville Hot',
                'inferno' => 'Scorched Chili',
            ],
            'toppings' => [
                'honey-mustard' => ['label' => 'Honey Mustard Glaze', 'add_price' => 4000],
                'cheese-dip' => ['label' => 'Molten Cheddar Dip', 'add_price' => 5000],
                'garlic-aioli' => ['label' => 'Roasted Garlic Aioli', 'add_price' => 4000],
                'ranch' => ['label' => 'Buttermilk Herb Ranch', 'add_price' => 4000],
            ],
        ],
        'sides' => [
            'sizes' => [
                'regular' => ['label' => 'Regular Box', 'add_price' => 0],
                'large' => ['label' => 'Loaded Large', 'add_price' => 8000],
                'tray' => ['label' => 'Share Tray', 'add_price' => 16000],
            ],
            'spices' => [
                'original' => 'Sea Salt',
                'spicy' => 'Cajun Dust',
                'inferno' => 'Ghost Chili',
            ],
            'toppings' => [
                'cheese-sauce' => ['label' => 'Warm Cheese Sauce', 'add_price' => 5000],
                'beef-chili' => ['label' => 'Spicy Beef Chili', 'add_price' => 9000],
                'bacon-bits' => ['label' => 'Crispy Beef Bits', 'add_price' => 7000],
                'truffle-mayo' => ['label' => 'Black Truffle Mayo', 'add_price' => 5000],
            ],
        ],
        'drinks' => [
            'sizes' => [
                'regular' => ['label' => 'Regular 16oz', 'add_price' => 0],
                'large' => ['label' => 'Large 22oz', 'add_price' => 6000],
                'jug' => ['label' => 'Mega 32oz', 'add_price' => 12000],
            ],
            'spices' => [
                'original' => 'Regular Ice',
                'light-ice' => 'Less Ice',
                'extra-fizz' => 'Extra Whip / Fizz',
            ],
            'toppings' => [
                'ice-cream' => ['label' => 'Vanilla Bean Scoop', 'add_price' => 6000],
                'oreo-dust' => ['label' => 'Double Oreo Crumble', 'add_price' => 5000],
                'pretzel' => ['label' => 'Salted Pretzel Crunch', 'add_price' => 5000],
                'caramel' => ['label' => 'Salted Caramel Swirl', 'add_price' => 4000],
            ],
        ],
        'combo' => [
            'sizes' => [
                'regular' => ['label' => 'Standard Crate', 'add_price' => 0],
                'upsize' => ['label' => 'Upsize Fries & Drinks', 'add_price' => 12000],
                'feast' => ['label' => 'Feast Upgrade', 'add_price' => 24000],
            ],
            'spices' => [
                'original' => 'Original',
                'spicy' => 'Street Spicy',
                'inferno' => 'Inferno',
            ],
            'toppings' => [
                'cheddar' => ['label' => 'Extra Cheddar Slice', 'add_price' => 5000],
                'truffle-dip' => ['label' => 'Truffle Cheese Dip', 'add_price' => 6000],
                'bacon' => ['label' => 'Smoked Beef Bacon', 'add_price' => 8000],
                'jalapeno' => ['label' => 'Pickled Jalapenos', 'add_price' => 4000],
            ],
        ],
    ];
}

/**
 * Computes authoritative order totals given a verified subtotal and optional promo row.
 */
function calculate_order_totals(int $subtotal, ?array $promoRow = null): array
{
    $discountAmount = 0;
    if ($promoRow !== null && $subtotal >= (int) $promoRow['min_order']) {
        $discountAmount = (int) round($subtotal * ((int) $promoRow['discount_percent'] / 100));
    }

    $afterDiscount = max(0, $subtotal - $discountAmount);
    $taxAmount = $subtotal > 0 ? (int) round($afterDiscount * ORDER_TAX_RATE) : 0;
    $isFreeDelivery = $subtotal >= ORDER_FREE_DELIVERY_THRESHOLD && $subtotal > 0;
    $deliveryFee = $subtotal === 0 ? 0 : ($isFreeDelivery ? 0 : ORDER_DELIVERY_FEE);
    $totalAmount = $afterDiscount + $taxAmount + $deliveryFee;

    return [
        'subtotal' => $subtotal,
        'discount_amount' => $discountAmount,
        'tax_amount' => $taxAmount,
        'delivery_fee' => $deliveryFee,
        'is_free_delivery' => $isFreeDelivery,
        'total_amount' => $totalAmount,
    ];
}

/**
 * Allowed order statuses in progression order.
 */
function get_allowed_order_statuses(): array
{
    return ['confirmed', 'preparing', 'packing', 'completed'];
}
