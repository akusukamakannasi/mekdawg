<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

require_method('GET');

try {
    $pdo = get_pdo();

    $catStmt = $pdo->query('SELECT id, slug, name FROM categories ORDER BY id ASC');
    $categories = $catStmt->fetchAll();

    $sql = '
        SELECT
            m.id,
            m.category_id,
            c.slug AS category_slug,
            c.name AS category_name,
            m.name,
            m.description,
            m.price,
            m.original_price,
            m.savings_badge,
            m.perks_json,
            m.popularity,
            m.badge,
            m.is_spicy,
            m.is_budget,
            m.image_url,
            m.is_available,
            m.created_at
        FROM menus m
        INNER JOIN categories c ON m.category_id = c.id
        WHERE m.is_available = 1
        ORDER BY m.popularity DESC, m.id ASC
    ';

    $stmt = $pdo->query($sql);
    $rows = $stmt->fetchAll();

    $items = array_map(static function (array $row): array {
        $perks = null;
        if (!empty($row['perks_json'])) {
            $decodedPerks = json_decode((string) $row['perks_json'], true);
            if (is_array($decodedPerks)) {
                $perks = $decodedPerks;
            }
        }

        $item = [
            'id' => (int) $row['id'],
            'name' => $row['name'],
            'category' => $row['category_slug'],
            'categoryLabel' => $row['category_name'],
            'price' => (int) $row['price'],
            'popularity' => (int) $row['popularity'],
            'badge' => $row['badge'] !== null && $row['badge'] !== '' ? $row['badge'] : null,
            'isSpicy' => (bool) ((int) $row['is_spicy']),
            'isBudget' => (bool) ((int) $row['is_budget']),
            'description' => $row['description'],
            'image' => $row['image_url'],
            'isAvailable' => (bool) ((int) $row['is_available']),
        ];

        if ($row['original_price'] !== null) {
            $item['originalPrice'] = (int) $row['original_price'];
        }
        if ($row['savings_badge'] !== null && $row['savings_badge'] !== '') {
            $item['savingsBadge'] = $row['savings_badge'];
        }
        if ($perks !== null) {
            $item['perks'] = $perks;
        }

        return $item;
    }, $rows);

    send_json([
        'success' => true,
        'categories' => $categories,
        'items' => $items,
    ], 200);
} catch (Throwable $e) {
    send_json([
        'success' => false,
        'message' => 'Failed to load menu catalog from database.',
    ], 500);
}
