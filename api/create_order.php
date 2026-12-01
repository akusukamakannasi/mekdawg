<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

require_method('POST');

$body = read_json_body();
$rawItems = $body['items'] ?? null;

if (!is_array($rawItems) || count($rawItems) === 0) {
    send_json([
        'success' => false,
        'message' => 'Your bag is empty. Add at least one item before checking out.',
    ], 400);
}

$customerName = trim((string) ($body['customer_name'] ?? 'Walk-In Guest'));
if ($customerName === '') {
    $customerName = 'Walk-In Guest';
}
$customerName = mb_substr($customerName, 0, 120);
$orderNotes = mb_substr(trim((string) ($body['notes'] ?? '')), 0, 255);
$rawPromoCode = strtoupper(trim((string) ($body['promo_code'] ?? '')));

try {
    $pdo = get_pdo();
    $matrix = get_customization_matrix();

    $pdo->beginTransaction();

    $menuLookupStmt = $pdo->prepare('
        SELECT m.id, m.name, m.price, m.is_available, c.slug AS category_slug
        FROM menus m
        INNER JOIN categories c ON m.category_id = c.id
        WHERE m.id = :id
        LIMIT 1
    ');

    $verifiedItems = [];
    $subtotal = 0;

    foreach ($rawItems as $entry) {
        if (!is_array($entry)) {
            $pdo->rollBack();
            send_json(['success' => false, 'message' => 'Invalid cart item structure.'], 400);
        }

        $menuId = (int) ($entry['menu_id'] ?? $entry['productId'] ?? 0);
        $quantity = (int) ($entry['quantity'] ?? 1);
        if ($menuId <= 0 || $quantity < 1 || $quantity > 99) {
            $pdo->rollBack();
            send_json(['success' => false, 'message' => 'Invalid menu ID or quantity (1–99).'], 400);
        }

        $menuLookupStmt->execute([':id' => $menuId]);
        $menuRow = $menuLookupStmt->fetch();

        if (!$menuRow) {
            $pdo->rollBack();
            send_json(['success' => false, 'message' => 'One or more menu items no longer exist.'], 404);
        }

        if ((int) $menuRow['is_available'] !== 1) {
            $pdo->rollBack();
            send_json([
                'success' => false,
                'message' => sprintf('"%s" is currently sold out. Please remove it from your bag.', $menuRow['name']),
            ], 409);
        }

        $catSlug = (string) $menuRow['category_slug'];
        $catOptions = $matrix[$catSlug] ?? $matrix['burger'];

        // Verify size server-side
        $sizeId = (string) ($entry['size_id'] ?? $entry['sizeId'] ?? '');
        $sizesMap = $catOptions['sizes'];
        if (!isset($sizesMap[$sizeId])) {
            $firstKey = array_key_first($sizesMap);
            $sizeId = (string) $firstKey;
        }
        $sizeObj = $sizesMap[$sizeId];

        // Verify spice/style level server-side
        $spiceId = (string) ($entry['spice_id'] ?? $entry['spiceId'] ?? '');
        $spicesMap = $catOptions['spices'];
        if (!isset($spicesMap[$spiceId])) {
            $firstSpiceKey = array_key_first($spicesMap);
            $spiceId = (string) $firstSpiceKey;
        }
        $spiceLabel = (string) $spicesMap[$spiceId];

        // Verify toppings server-side (deduplicated)
        $rawToppingIds = $entry['topping_ids'] ?? $entry['toppingIds'] ?? [];
        $toppingLabels = [];
        $toppingsCost = 0;
        if (is_array($rawToppingIds)) {
            $seenToppings = [];
            foreach ($rawToppingIds as $tId) {
                $tKey = (string) $tId;
                if (isset($catOptions['toppings'][$tKey]) && !isset($seenToppings[$tKey])) {
                    $seenToppings[$tKey] = true;
                    $toppingLabels[] = $catOptions['toppings'][$tKey]['label'];
                    $toppingsCost += (int) $catOptions['toppings'][$tKey]['add_price'];
                }
            }
        }

        $itemNotes = mb_substr(trim((string) ($entry['item_notes'] ?? $entry['notes'] ?? '')), 0, 120);
        $unitPrice = (int) $menuRow['price'] + (int) $sizeObj['add_price'] + $toppingsCost;
        $lineTotal = $unitPrice * $quantity;
        $subtotal += $lineTotal;

        $verifiedItems[] = [
            'menu_id' => (int) $menuRow['id'],
            'item_name' => $menuRow['name'],
            'size' => $sizeObj['label'],
            'spice_level' => $spiceLabel,
            'topping_labels' => $toppingLabels,
            'toppings_json' => json_encode($toppingLabels, JSON_UNESCAPED_UNICODE),
            'item_notes' => $itemNotes,
            'unit_price' => $unitPrice,
            'quantity' => $quantity,
            'line_total' => $lineTotal,
        ];
    }

    // Re-validate promo code server-side inside transaction
    $promoRow = null;
    $appliedPromoCode = null;
    if ($rawPromoCode !== '') {
        $promoStmt = $pdo->prepare('
            SELECT id, code, discount_percent, min_order, is_active
            FROM promo_codes
            WHERE UPPER(code) = :code AND is_active = 1
            LIMIT 1
        ');
        $promoStmt->execute([':code' => $rawPromoCode]);
        $foundPromo = $promoStmt->fetch();

        if ($foundPromo && $subtotal >= (int) $foundPromo['min_order']) {
            $promoRow = $foundPromo;
            $appliedPromoCode = $foundPromo['code'];
        }
    }

    $totals = calculate_order_totals($subtotal, $promoRow);

    // Generate unique order_code (CB-YYYY-XXXX)
    $checkCodeStmt = $pdo->prepare('SELECT id FROM orders WHERE order_code = :code LIMIT 1');
    $orderCode = '';
    for ($attempt = 0; $attempt < 8; $attempt++) {
        $candidate = sprintf('CB-%s-%04d', date('Y'), random_int(1000, 9999));
        $checkCodeStmt->execute([':code' => $candidate]);
        if (!$checkCodeStmt->fetch()) {
            $orderCode = $candidate;
            break;
        }
    }
    if ($orderCode === '') {
        $orderCode = sprintf('CB-%s-%s', date('Y'), strtoupper(substr(bin2hex(random_bytes(3)), 0, 6)));
    }

    // Insert into orders
    $insertOrderStmt = $pdo->prepare('
        INSERT INTO orders (
            order_code, customer_name, notes, subtotal, discount_amount,
            tax_amount, delivery_fee, total_amount, promo_code, status
        ) VALUES (
            :order_code, :customer_name, :notes, :subtotal, :discount_amount,
            :tax_amount, :delivery_fee, :total_amount, :promo_code, :status
        )
    ');
    $insertOrderStmt->execute([
        ':order_code' => $orderCode,
        ':customer_name' => $customerName,
        ':notes' => $orderNotes,
        ':subtotal' => $totals['subtotal'],
        ':discount_amount' => $totals['discount_amount'],
        ':tax_amount' => $totals['tax_amount'],
        ':delivery_fee' => $totals['delivery_fee'],
        ':total_amount' => $totals['total_amount'],
        ':promo_code' => $appliedPromoCode,
        ':status' => 'confirmed',
    ]);

    $orderId = (int) $pdo->lastInsertId();

    // Insert order_items
    $insertItemStmt = $pdo->prepare('
        INSERT INTO order_items (
            order_id, menu_id, item_name, size, spice_level,
            toppings_json, item_notes, unit_price, quantity, line_total
        ) VALUES (
            :order_id, :menu_id, :item_name, :size, :spice_level,
            :toppings_json, :item_notes, :unit_price, :quantity, :line_total
        )
    ');

    foreach ($verifiedItems as $vItem) {
        $insertItemStmt->execute([
            ':order_id' => $orderId,
            ':menu_id' => $vItem['menu_id'],
            ':item_name' => $vItem['item_name'],
            ':size' => $vItem['size'],
            ':spice_level' => $vItem['spice_level'],
            ':toppings_json' => $vItem['toppings_json'],
            ':item_notes' => $vItem['item_notes'],
            ':unit_price' => $vItem['unit_price'],
            ':quantity' => $vItem['quantity'],
            ':line_total' => $vItem['line_total'],
        ]);
    }

    $pdo->commit();

    send_json([
        'success' => true,
        'message' => 'Order placed successfully.',
        'order' => [
            'id' => $orderId,
            'order_code' => $orderCode,
            'customer_name' => $customerName,
            'status' => 'confirmed',
            'created_at' => date('Y-m-d H:i:s'),
            'promo_code' => $appliedPromoCode,
            'promo_discount_percent' => $promoRow ? (int) $promoRow['discount_percent'] : 0,
            'items' => array_map(static function (array $item): array {
                return [
                    'menu_id' => $item['menu_id'],
                    'name' => $item['item_name'],
                    'sizeLabel' => $item['size'],
                    'spiceLabel' => $item['spice_level'],
                    'toppingLabels' => $item['topping_labels'],
                    'notes' => $item['item_notes'],
                    'unitPrice' => $item['unit_price'],
                    'quantity' => $item['quantity'],
                    'lineTotal' => $item['line_total'],
                ];
            }, $verifiedItems),
            'summary' => [
                'subtotal' => $totals['subtotal'],
                'discount' => $totals['discount_amount'],
                'tax' => $totals['tax_amount'],
                'delivery' => $totals['delivery_fee'],
                'isFreeDelivery' => $totals['is_free_delivery'],
                'grandTotal' => $totals['total_amount'],
                'promoObj' => $promoRow ? [
                    'code' => $promoRow['code'],
                    'rate' => ((int) $promoRow['discount_percent']) / 100,
                    'label' => ((int) $promoRow['discount_percent']) . '% OFF',
                ] : null,
            ],
        ],
    ], 201);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    send_json([
        'success' => false,
        'message' => 'Failed to create order. Please try again.',
    ], 500);
}
