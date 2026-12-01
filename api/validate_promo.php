<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

require_method('POST');

$body = read_json_body();
$rawCode = strtoupper(trim((string) ($body['code'] ?? '')));
$subtotal = max(0, (int) ($body['subtotal'] ?? 0));

if ($rawCode === '') {
    send_json([
        'success' => false,
        'message' => 'Enter a promo code first (try CRUNCH15).',
    ], 400);
}

try {
    $pdo = get_pdo();
    $stmt = $pdo->prepare('
        SELECT id, code, discount_percent, min_order, is_active
        FROM promo_codes
        WHERE UPPER(code) = :code
        LIMIT 1
    ');
    $stmt->execute([':code' => $rawCode]);
    $promo = $stmt->fetch();

    if (!$promo || (int) $promo['is_active'] !== 1) {
        send_json([
            'success' => false,
            'message' => sprintf('"%s" is not valid or has expired. Try CRUNCH15.', $rawCode),
        ], 404);
    }

    $minOrder = (int) $promo['min_order'];
    if ($subtotal > 0 && $subtotal < $minOrder) {
        send_json([
            'success' => false,
            'message' => sprintf(
                'Code %s requires a minimum subtotal of Rp %s.',
                $promo['code'],
                number_format($minOrder, 0, ',', '.')
            ),
        ], 400);
    }

    $discountPercent = (int) $promo['discount_percent'];
    $discountAmount = (int) round($subtotal * ($discountPercent / 100));

    send_json([
        'success' => true,
        'message' => sprintf('%s applied (%d%% OFF)', $promo['code'], $discountPercent),
        'promo' => [
            'code' => $promo['code'],
            'discount_percent' => $discountPercent,
            'rate' => $discountPercent / 100,
            'label' => $discountPercent . '% OFF',
            'min_order' => $minOrder,
            'discount_amount' => $discountAmount,
        ],
    ], 200);
} catch (Throwable $e) {
    send_json([
        'success' => false,
        'message' => 'Could not validate promo code right now.',
    ], 500);
}
