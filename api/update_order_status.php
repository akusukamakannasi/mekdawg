<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

require_method('POST');

$body = read_json_body();
$orderCode = strtoupper(trim((string) ($body['order_code'] ?? '')));
$orderId = (int) ($body['order_id'] ?? 0);
$nextStatus = strtolower(trim((string) ($body['status'] ?? '')));

$allowedStatuses = get_allowed_order_statuses();
if (!in_array($nextStatus, $allowedStatuses, true)) {
    send_json([
        'success' => false,
        'message' => 'Invalid status. Allowed: ' . implode(', ', $allowedStatuses),
    ], 400);
}

if ($orderCode === '' && $orderId <= 0) {
    send_json([
        'success' => false,
        'message' => 'Provide either order_code or order_id.',
    ], 400);
}

try {
    $pdo = get_pdo();

    if ($orderCode !== '') {
        $stmt = $pdo->prepare('UPDATE orders SET status = :status WHERE UPPER(order_code) = :order_code');
        $stmt->execute([
            ':status' => $nextStatus,
            ':order_code' => $orderCode,
        ]);

        $fetchStmt = $pdo->prepare('SELECT id, order_code, status FROM orders WHERE UPPER(order_code) = :order_code LIMIT 1');
        $fetchStmt->execute([':order_code' => $orderCode]);
    } else {
        $stmt = $pdo->prepare('UPDATE orders SET status = :status WHERE id = :id');
        $stmt->execute([
            ':status' => $nextStatus,
            ':id' => $orderId,
        ]);

        $fetchStmt = $pdo->prepare('SELECT id, order_code, status FROM orders WHERE id = :id LIMIT 1');
        $fetchStmt->execute([':id' => $orderId]);
    }

    $updatedOrder = $fetchStmt->fetch();
    if (!$updatedOrder) {
        send_json([
            'success' => false,
            'message' => 'Order not found.',
        ], 404);
    }

    send_json([
        'success' => true,
        'message' => sprintf('Order %s updated to %s.', $updatedOrder['order_code'], $updatedOrder['status']),
        'order' => [
            'id' => (int) $updatedOrder['id'],
            'order_code' => $updatedOrder['order_code'],
            'status' => $updatedOrder['status'],
        ],
    ], 200);
} catch (Throwable $e) {
    send_json([
        'success' => false,
        'message' => 'Failed to update order status.',
    ], 500);
}
