<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

require_method('POST');

$body = read_json_body();
$menuId = (int) ($body['menu_id'] ?? 0);
$isAvailable = isset($body['is_available']) ? ((int) ((bool) $body['is_available'])) : null;

if ($menuId <= 0 || $isAvailable === null) {
    send_json([
        'success' => false,
        'message' => 'Provide valid menu_id and is_available.',
    ], 400);
}

try {
    $pdo = get_pdo();
    $stmt = $pdo->prepare('UPDATE menus SET is_available = :is_available WHERE id = :id');
    $stmt->execute([
        ':is_available' => $isAvailable,
        ':id' => $menuId,
    ]);

    $fetchStmt = $pdo->prepare('SELECT id, name, is_available FROM menus WHERE id = :id LIMIT 1');
    $fetchStmt->execute([':id' => $menuId]);
    $row = $fetchStmt->fetch();

    if (!$row) {
        send_json([
            'success' => false,
            'message' => 'Menu item not found.',
        ], 404);
    }

    send_json([
        'success' => true,
        'message' => sprintf('%s marked as %s.', $row['name'], ((int) $row['is_available'] === 1 ? 'Available' : 'Sold Out')),
        'menu' => [
            'id' => (int) $row['id'],
            'name' => $row['name'],
            'is_available' => (bool) ((int) $row['is_available']),
        ],
    ], 200);
} catch (Throwable $e) {
    send_json([
        'success' => false,
        'message' => 'Failed to update menu availability.',
    ], 500);
}
