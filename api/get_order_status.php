<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

require_method('GET');

$orderCode = strtoupper(trim((string) ($_GET['order_code'] ?? '')));
if ($orderCode === '') {
    send_json([
        'success' => false,
        'message' => 'Missing required query parameter: order_code.',
    ], 400);
}

try {
    $pdo = get_pdo();

    $orderStmt = $pdo->prepare('
        SELECT
            id, order_code, customer_name, notes, subtotal, discount_amount,
            tax_amount, delivery_fee, total_amount, promo_code, status, created_at
        FROM orders
        WHERE UPPER(order_code) = :order_code
        LIMIT 1
    ');
    $orderStmt->execute([':order_code' => $orderCode]);
    $order = $orderStmt->fetch();

    if (!$order) {
        send_json([
            'success' => false,
            'message' => 'Order not found.',
        ], 404);
    }

    $itemsStmt = $pdo->prepare('
        SELECT
            menu_id, item_name, size, spice_level, toppings_json,
            item_notes, unit_price, quantity, line_total
        FROM order_items
        WHERE order_id = :order_id
        ORDER BY id ASC
    ');
    $itemsStmt->execute([':order_id' => (int) $order['id']]);
    $rawItems = $itemsStmt->fetchAll();

    $items = array_map(static function (array $row): array {
        $toppings = json_decode((string) $row['toppings_json'], true);
        if (!is_array($toppings)) {
            $toppings = [];
        }

        return [
            'menu_id' => (int) $row['menu_id'],
            'name' => $row['item_name'],
            'sizeLabel' => $row['size'],
            'spiceLabel' => $row['spice_level'],
            'toppingLabels' => $toppings,
            'notes' => $row['item_notes'],
            'unitPrice' => (int) $row['unit_price'],
            'quantity' => (int) $row['quantity'],
            'lineTotal' => (int) $row['line_total'],
        ];
    }, $rawItems);

    send_json([
        'success' => true,
        'order' => [
            'id' => (int) $order['id'],
            'order_code' => $order['order_code'],
            'customer_name' => $order['customer_name'],
            'notes' => $order['notes'],
            'status' => $order['status'],
            'promo_code' => $order['promo_code'],
            'created_at' => $order['created_at'],
            'items' => $items,
            'summary' => [
                'subtotal' => (int) $order['subtotal'],
                'discount' => (int) $order['discount_amount'],
                'tax' => (int) $order['tax_amount'],
                'delivery' => (int) $order['delivery_fee'],
                'isFreeDelivery' => (int) $order['delivery_fee'] === 0 && (int) $order['subtotal'] >= ORDER_FREE_DELIVERY_THRESHOLD,
                'grandTotal' => (int) $order['total_amount'],
                'promoObj' => $order['promo_code'] ? ['code' => $order['promo_code'], 'label' => 'Applied'] : null,
            ],
        ],
    ], 200);
} catch (Throwable $e) {
    send_json([
        'success' => false,
        'message' => 'Failed to fetch order status.',
    ], 500);
}
