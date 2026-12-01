<?php
declare(strict_types=1);

require_once __DIR__ . '/config/database.php';

function h(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
}

function format_rp(int $amount): string
{
    return 'Rp ' . number_format(max(0, $amount), 0, ',', '.');
}

$dbError = null;
$orders = [];
$orderItemsByOrderId = [];
$menus = [];
$stats = [
    'total_orders' => 0,
    'active_orders' => 0,
    'completed_orders' => 0,
    'revenue' => 0,
    'available_menus' => 0,
    'total_menus' => 0,
];

try {
    $pdo = get_pdo();

    // Fetch all orders newest first
    $orderStmt = $pdo->query('
        SELECT
            id, order_code, customer_name, notes, subtotal, discount_amount,
            tax_amount, delivery_fee, total_amount, promo_code, status, created_at
        FROM orders
        ORDER BY id DESC
        LIMIT 100
    ');
    $orders = $orderStmt->fetchAll();

    if (count($orders) > 0) {
        $orderIds = array_map(static fn (array $o): int => (int) $o['id'], $orders);
        $placeholders = implode(',', array_fill(0, count($orderIds), '?'));
        $itemsStmt = $pdo->prepare("
            SELECT
                order_id, item_name, size, spice_level, toppings_json,
                item_notes, unit_price, quantity, line_total
            FROM order_items
            WHERE order_id IN ($placeholders)
            ORDER BY id ASC
        ");
        $itemsStmt->execute($orderIds);
        foreach ($itemsStmt->fetchAll() as $row) {
            $oid = (int) $row['order_id'];
            if (!isset($orderItemsByOrderId[$oid])) {
                $orderItemsByOrderId[$oid] = [];
            }
            $orderItemsByOrderId[$oid][] = $row;
        }
    }

    foreach ($orders as $o) {
        $stats['total_orders']++;
        $stats['revenue'] += (int) $o['total_amount'];
        if ($o['status'] === 'completed') {
            $stats['completed_orders']++;
        } else {
            $stats['active_orders']++;
        }
    }

    // Fetch all menus with category names
    $menuStmt = $pdo->query('
        SELECT
            m.id, m.name, m.price, m.badge, m.is_available,
            c.name AS category_name, c.slug AS category_slug
        FROM menus m
        INNER JOIN categories c ON m.category_id = c.id
        ORDER BY c.id ASC, m.id ASC
    ');
    $menus = $menuStmt->fetchAll();

    foreach ($menus as $m) {
        $stats['total_menus']++;
        if ((int) $m['is_available'] === 1) {
            $stats['available_menus']++;
        }
    }
} catch (Throwable $e) {
    $dbError = 'Unable to connect to MySQL database "crunchbite_db". Make sure XAMPP MySQL is running and database.sql has been imported.';
}

$statusLabels = [
    'confirmed' => 'Confirmed',
    'preparing' => 'Preparing',
    'packing' => 'Packing',
    'completed' => 'Completed',
];
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>KITCHEN ADMIN — CRUNCHBITE</title>

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@600;700&family=Syne:wght@700;800&display=swap" rel="stylesheet" />

  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            cream: '#F8F5EE',
            'cream-deep': '#EDE7DA',
            ink: '#161616',
            chili: '#E03A24',
            'chili-dark': '#C02C18',
            mustard: '#F4B400',
            'mustard-dark': '#D69D00',
            mint: '#18864B',
          },
          fontFamily: {
            display: ['"Syne"', 'sans-serif'],
            heading: ['"Space Grotesk"', 'sans-serif'],
            sans: ['"Plus Jakarta Sans"', 'sans-serif'],
            mono: ['"JetBrains Mono"', 'monospace'],
          },
          boxShadow: {
            'hard-xs': '2px 2px 0px #161616',
            'hard-sm': '3px 3px 0px #161616',
            'hard': '4px 4px 0px #161616',
            'hard-lg': '6px 6px 0px #161616',
          }
        }
      }
    };
  </script>

  <link rel="stylesheet" href="css/styles.css" />
  <script src="https://unpkg.com/lucide@latest"></script>
</head>
<body class="font-sans antialiased min-h-screen flex flex-col">

  <!-- ==================== ADMIN HEADER ==================== -->
  <header class="site-navbar sticky top-0 z-40 bg-ink text-cream border-b-2 border-ink">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-16 sm:h-20 gap-3">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 bg-chili border-2 border-cream flex items-center justify-center text-cream shrink-0">
            <i data-lucide="chef-hat" class="w-5 h-5 stroke-[2.5]"></i>
          </div>
          <div class="leading-none">
            <span class="font-display text-lg sm:text-2xl font-extrabold uppercase block">
              Crunch<span class="text-mustard">Bite</span> Kitchen
            </span>
            <span class="font-mono text-[10px] font-bold uppercase tracking-widest text-cream/70">
              Live Order &amp; Stock Board
            </span>
          </div>
        </div>

        <div class="flex items-center gap-2.5">
          <button
            id="refreshBoardBtn"
            type="button"
            class="tactile-btn bg-mustard text-ink min-h-[44px] px-3.5 py-2 font-heading font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1.5"
          >
            <i data-lucide="refresh-cw" class="w-4 h-4"></i>
            <span class="hidden sm:inline">Refresh</span>
          </button>
          <a
            href="index.html"
            class="tactile-btn bg-white text-ink min-h-[44px] px-3.5 py-2 font-heading font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1.5"
          >
            <i data-lucide="store" class="w-4 h-4"></i>
            <span>Storefront</span>
          </a>
        </div>
      </div>
    </div>
  </header>

  <main class="flex-grow py-8 sm:py-10">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

      <?php if ($dbError !== null): ?>
        <div class="bg-chili text-cream border-2 border-ink shadow-hard p-5 flex items-start gap-3">
          <i data-lucide="alert-triangle" class="w-6 h-6 shrink-0 mt-0.5"></i>
          <div>
            <h2 class="font-heading text-base font-bold uppercase">Database Connection Error</h2>
            <p class="font-mono text-xs mt-1"><?= h($dbError) ?></p>
          </div>
        </div>
      <?php endif; ?>

      <!-- ==================== STATS STRIP ==================== -->
      <section class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white border-2 border-ink shadow-hard-sm p-4">
          <span class="font-mono text-[10px] font-bold uppercase text-ink/60 block">Active Queue</span>
          <span class="font-display text-3xl font-extrabold text-chili mt-1 block"><?= (int) $stats['active_orders'] ?></span>
        </div>
        <div class="bg-white border-2 border-ink shadow-hard-sm p-4">
          <span class="font-mono text-[10px] font-bold uppercase text-ink/60 block">Completed Orders</span>
          <span class="font-display text-3xl font-extrabold text-mint mt-1 block"><?= (int) $stats['completed_orders'] ?></span>
        </div>
        <div class="bg-white border-2 border-ink shadow-hard-sm p-4">
          <span class="font-mono text-[10px] font-bold uppercase text-ink/60 block">Total Revenue</span>
          <span class="font-mono text-xl sm:text-2xl font-bold text-ink mt-1.5 block"><?= h(format_rp((int) $stats['revenue'])) ?></span>
        </div>
        <div class="bg-mustard border-2 border-ink shadow-hard-sm p-4">
          <span class="font-mono text-[10px] font-bold uppercase text-ink/80 block">Menu In Stock</span>
          <span id="stockCounterText" class="font-display text-3xl font-extrabold text-ink mt-1 block">
            <?= (int) $stats['available_menus'] ?> / <?= (int) $stats['total_menus'] ?>
          </span>
        </div>
      </section>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

        <!-- ==================== LEFT: LIVE ORDERS QUEUE ==================== -->
        <section class="lg:col-span-7 space-y-4">
          <div class="flex items-center justify-between gap-3">
            <div>
              <span class="font-mono text-[11px] font-bold uppercase bg-chili text-cream border-2 border-ink px-2 py-0.5">Live Tickets</span>
              <h1 class="font-display text-2xl sm:text-3xl font-extrabold uppercase mt-2">Customer Orders</h1>
            </div>
            <span class="font-mono text-xs font-bold bg-white border-2 border-ink px-3 py-1.5 shadow-hard-xs">
              <?= (int) $stats['total_orders'] ?> Total
            </span>
          </div>

          <?php if (count($orders) === 0): ?>
            <div class="bg-white border-2 border-ink shadow-hard p-8 text-center">
              <div class="w-12 h-12 bg-mustard border-2 border-ink mx-auto flex items-center justify-center mb-3">
                <i data-lucide="receipt" class="w-6 h-6"></i>
              </div>
              <h2 class="font-heading text-lg font-bold uppercase">No Orders Yet</h2>
              <p class="text-xs text-ink/70 mt-1">Place an order from the CrunchBite storefront to see live kitchen tickets here.</p>
            </div>
          <?php else: ?>
            <div id="ordersQueueContainer" class="space-y-4">
              <?php foreach ($orders as $order): ?>
                <?php
                  $oid = (int) $order['id'];
                  $items = $orderItemsByOrderId[$oid] ?? [];
                  $status = (string) $order['status'];
                  $badgeStyle = match ($status) {
                      'confirmed' => 'bg-mustard text-ink',
                      'preparing' => 'bg-chili text-cream',
                      'packing' => 'bg-ink text-mustard',
                      'completed' => 'bg-mint text-cream',
                      default => 'bg-cream-deep text-ink',
                  };
                ?>
                <article class="bg-white border-2 border-ink shadow-hard p-4 sm:p-5 space-y-4" data-order-card="<?= h($order['order_code']) ?>">
                  <div class="flex flex-wrap items-start justify-between gap-3 pb-3 border-b-2 border-ink/15">
                    <div>
                      <div class="flex items-center gap-2">
                        <span class="font-mono text-sm font-bold text-chili"><?= h($order['order_code']) ?></span>
                        <span class="order-status-badge font-mono text-[10px] font-bold uppercase px-2 py-0.5 border border-ink <?= $badgeStyle ?>">
                          <?= h($statusLabels[$status] ?? $status) ?>
                        </span>
                      </div>
                      <p class="font-heading text-sm font-bold uppercase mt-1"><?= h($order['customer_name']) ?></p>
                      <p class="font-mono text-[10px] text-ink/60"><?= h($order['created_at']) ?></p>
                    </div>

                    <div class="text-right">
                      <span class="font-mono text-base font-bold text-ink block"><?= h(format_rp((int) $order['total_amount'])) ?></span>
                      <?php if (!empty($order['promo_code'])): ?>
                        <span class="font-mono text-[10px] font-bold text-mint uppercase">
                          Code: <?= h((string) $order['promo_code']) ?> (-<?= h(format_rp((int) $order['discount_amount'])) ?>)
                        </span>
                      <?php endif; ?>
                    </div>
                  </div>

                  <!-- Order Items -->
                  <div class="space-y-2 text-xs">
                    <?php foreach ($items as $it): ?>
                      <?php
                        $toppings = json_decode((string) $it['toppings_json'], true);
                        $toppingText = is_array($toppings) && count($toppings) > 0 ? implode(', ', $toppings) : 'No extras';
                      ?>
                      <div class="bg-cream border border-ink/25 p-2.5 flex items-start justify-between gap-2">
                        <div class="min-w-0">
                          <p class="font-heading font-bold uppercase">
                            <?= (int) $it['quantity'] ?>x <?= h($it['item_name']) ?>
                          </p>
                          <p class="font-mono text-[10px] text-ink/75">
                            <?= h($it['size']) ?> • <?= h($it['spice_level']) ?> • + <?= h($toppingText) ?>
                          </p>
                          <?php if (!empty($it['item_notes'])): ?>
                            <p class="font-mono text-[10px] text-chili mt-0.5">Note: "<?= h($it['item_notes']) ?>"</p>
                          <?php endif; ?>
                        </div>
                        <span class="font-mono font-bold shrink-0"><?= h(format_rp((int) $it['line_total'])) ?></span>
                      </div>
                    <?php endforeach; ?>
                  </div>

                  <!-- Status Controls -->
                  <div class="pt-3 border-t-2 border-ink/15 flex flex-wrap items-center justify-between gap-2">
                    <span class="font-mono text-[10px] font-bold uppercase text-ink/60">Set Kitchen Stage:</span>
                    <div class="flex flex-wrap items-center gap-1.5">
                      <?php foreach ($statusLabels as $sKey => $sLabel): ?>
                        <?php $isCurrent = $sKey === $status; ?>
                        <button
                          type="button"
                          data-action="set-order-status"
                          data-order-code="<?= h($order['order_code']) ?>"
                          data-status="<?= h($sKey) ?>"
                          class="tactile-btn min-h-[40px] px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase <?= $isCurrent ? 'bg-ink text-mustard' : 'bg-cream text-ink hover:bg-mustard' ?>"
                        >
                          <?= h($sLabel) ?>
                        </button>
                      <?php endforeach; ?>
                    </div>
                  </div>
                </article>
              <?php endforeach; ?>
            </div>
          <?php endif; ?>
        </section>

        <!-- ==================== RIGHT: MENU AVAILABILITY BOARD ==================== -->
        <section class="lg:col-span-5 space-y-4">
          <div>
            <span class="font-mono text-[11px] font-bold uppercase bg-mustard border-2 border-ink px-2 py-0.5">Menu Control</span>
            <h2 class="font-display text-2xl sm:text-3xl font-extrabold uppercase mt-2">Stock Availability</h2>
          </div>

          <div id="menuStockList" class="bg-white border-2 border-ink shadow-hard divide-y-2 divide-ink/15">
            <?php foreach ($menus as $menu): ?>
              <?php $available = (int) $menu['is_available'] === 1; ?>
              <div class="p-3.5 flex items-center justify-between gap-3" data-menu-row="<?= (int) $menu['id'] ?>">
                <div class="min-w-0">
                  <span class="font-mono text-[10px] font-bold uppercase text-chili block"><?= h($menu['category_name']) ?></span>
                  <p class="font-heading text-sm font-bold uppercase truncate"><?= h($menu['name']) ?></p>
                  <span class="font-mono text-xs font-bold text-ink/70"><?= h(format_rp((int) $menu['price'])) ?></span>
                </div>

                <button
                  type="button"
                  data-action="toggle-stock"
                  data-menu-id="<?= (int) $menu['id'] ?>"
                  data-available="<?= $available ? '1' : '0' ?>"
                  class="tactile-btn min-h-[44px] px-3.5 py-2 font-mono text-[11px] font-bold uppercase shrink-0 <?= $available ? 'bg-mint text-cream' : 'bg-chili text-cream' ?>"
                >
                  <?= $available ? 'Available' : 'Sold Out' ?>
                </button>
              </div>
            <?php endforeach; ?>
          </div>
        </section>

      </div>
    </div>
  </main>

  <!-- Toast -->
  <div
    id="adminToast"
    role="status"
    aria-live="polite"
    class="fixed bottom-5 right-5 z-50 bg-ink text-cream border-2 border-ink shadow-hard px-4 py-3 flex items-center gap-2.5 transform translate-y-24 opacity-0 pointer-events-none transition-all duration-200"
  >
    <span class="w-6 h-6 bg-mustard text-ink flex items-center justify-center shrink-0">
      <i data-lucide="check" class="w-4 h-4 stroke-[3]"></i>
    </span>
    <span id="adminToastMsg" class="font-heading text-xs font-bold uppercase"></span>
  </div>

  <script>
    (() => {
      'use strict';

      if (window.lucide) {
        window.lucide.createIcons();
      }

      const toast = document.getElementById('adminToast');
      const toastMsg = document.getElementById('adminToastMsg');
      let toastTimer = null;

      function showAdminToast(message) {
        toastMsg.textContent = message;
        toast.classList.remove('translate-y-24', 'opacity-0');
        toast.classList.add('translate-y-0', 'opacity-100');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
          toast.classList.remove('translate-y-0', 'opacity-100');
          toast.classList.add('translate-y-24', 'opacity-0');
        }, 2500);
      }

      document.getElementById('refreshBoardBtn')?.addEventListener('click', () => {
        window.location.reload();
      });

      const STATUS_LABELS = {
        confirmed: 'Confirmed',
        preparing: 'Preparing',
        packing: 'Packing',
        completed: 'Completed'
      };

      const STATUS_BADGE_CLASSES = {
        confirmed: 'bg-mustard text-ink',
        preparing: 'bg-chili text-cream',
        packing: 'bg-ink text-mustard',
        completed: 'bg-mint text-cream'
      };

      document.addEventListener('click', async (event) => {
        const statusBtn = event.target.closest('[data-action="set-order-status"]');
        if (statusBtn) {
          const orderCode = statusBtn.dataset.orderCode;
          const nextStatus = statusBtn.dataset.status;
          statusBtn.disabled = true;

          try {
            const res = await fetch('api/update_order_status.php', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ order_code: orderCode, status: nextStatus })
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
              throw new Error(data.message || 'Status update failed');
            }

            const card = statusBtn.closest('[data-order-card]');
            if (card) {
              const badge = card.querySelector('.order-status-badge');
              if (badge) {
                badge.textContent = STATUS_LABELS[nextStatus] || nextStatus;
                badge.className = `order-status-badge font-mono text-[10px] font-bold uppercase px-2 py-0.5 border border-ink ${STATUS_BADGE_CLASSES[nextStatus] || 'bg-cream-deep text-ink'}`;
              }
              card.querySelectorAll('[data-action="set-order-status"]').forEach((btn) => {
                const active = btn.dataset.status === nextStatus;
                btn.className = `tactile-btn min-h-[40px] px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase ${active ? 'bg-ink text-mustard' : 'bg-cream text-ink hover:bg-mustard'}`;
              });
            }
            showAdminToast(data.message || `Order ${orderCode} updated`);
          } catch (err) {
            showAdminToast(err.message || 'Error updating status');
          } finally {
            statusBtn.disabled = false;
          }
          return;
        }

        const stockBtn = event.target.closest('[data-action="toggle-stock"]');
        if (stockBtn) {
          const menuId = Number(stockBtn.dataset.menuId);
          const nextAvailable = stockBtn.dataset.available !== '1';
          stockBtn.disabled = true;

          try {
            const res = await fetch('api/toggle_menu_availability.php', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ menu_id: menuId, is_available: nextAvailable })
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
              throw new Error(data.message || 'Availability update failed');
            }

            stockBtn.dataset.available = nextAvailable ? '1' : '0';
            stockBtn.textContent = nextAvailable ? 'Available' : 'Sold Out';
            stockBtn.className = `tactile-btn min-h-[44px] px-3.5 py-2 font-mono text-[11px] font-bold uppercase shrink-0 ${nextAvailable ? 'bg-mint text-cream' : 'bg-chili text-cream'}`;

            // Recompute available count in header card
            const allButtons = document.querySelectorAll('[data-action="toggle-stock"]');
            const availableCount = [...allButtons].filter((b) => b.dataset.available === '1').length;
            const counterEl = document.getElementById('stockCounterText');
            if (counterEl) {
              counterEl.textContent = `${availableCount} / ${allButtons.length}`;
            }
            showAdminToast(data.message || 'Menu stock updated');
          } catch (err) {
            showAdminToast(err.message || 'Error updating stock');
          } finally {
            stockBtn.disabled = false;
          }
        }
      });
    })();
  </script>
</body>
</html>
