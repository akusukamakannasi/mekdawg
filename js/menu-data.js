/* ==========================================================================
   CRUNCHBITE — Structured Menu Catalog, Customizations & Promo Data
   ========================================================================== */

window.CRUNCHBITE_DATA = (() => {
  'use strict';

  const ROUTES = {
    home: {
      title: 'CRUNCHBITE — Smash Burgers & Loud Street Food',
      curtainLabel: 'HOME KITCHEN'
    },
    menu: {
      title: 'MENU — CRUNCHBITE Street Kitchen',
      curtainLabel: 'THE MENU'
    },
    deals: {
      title: 'DEALS & COMBOS — CRUNCHBITE Street Kitchen',
      curtainLabel: 'DEALS & COMBOS'
    },
    locations: {
      title: 'LOCATIONS & STORY — CRUNCHBITE Street Kitchen',
      curtainLabel: 'JOINTS & STORY'
    }
  };

  const CATEGORIES = [
    { id: 'all', label: 'All' },
    { id: 'burger', label: 'Burgers' },
    { id: 'chicken', label: 'Crispy Chicken' },
    { id: 'sides', label: 'Loaded Fries & Sides' },
    { id: 'drinks', label: 'Shakes & Drinks' },
    { id: 'combo', label: 'Mega Combos' }
  ];

  const PROMO_CODES = {
    CRUNCH15: { code: 'CRUNCH15', rate: 0.15, label: '15% OFF' },
    LAPAR10: { code: 'LAPAR10', rate: 0.10, label: '10% OFF' }
  };

  /* Tailored customization matrices by product category */
  const CUSTOMIZATION_BY_CATEGORY = {
    burger: {
      sizeTitle: '1. Choose Stack Size',
      spiceTitle: '2. Spice Level',
      toppingsTitle: '3. Extra Toppings & Cheese',
      sizes: [
        { id: 'single', label: 'Single Smash', addPrice: 0, meta: 'Standard patty' },
        { id: 'double', label: 'Double Stack', addPrice: 12000, meta: '+1 Beef/Fillet' },
        { id: 'triple', label: 'Triple Monster', addPrice: 22000, meta: 'Heavyweight' }
      ],
      spices: [
        { id: 'original', label: 'Original', heat: 0 },
        { id: 'spicy', label: 'Street Spicy', heat: 1 },
        { id: 'inferno', label: 'Inferno', heat: 2 }
      ],
      toppings: [
        { id: 'cheddar', label: 'Extra Aged Cheddar', addPrice: 5000 },
        { id: 'bacon', label: 'Smoked Beef Bacon', addPrice: 8000 },
        { id: 'jalapeno', label: 'Pickled Jalapenos', addPrice: 4000 },
        { id: 'truffle-dip', label: 'Truffle Cheese Sauce', addPrice: 6000 }
      ]
    },
    chicken: {
      sizeTitle: '1. Choose Pack Size',
      spiceTitle: '2. Crunch Heat Level',
      toppingsTitle: '3. Extra Dipping Sauces',
      sizes: [
        { id: 'regular', label: 'Standard Pack', addPrice: 0, meta: 'Solo serving' },
        { id: 'large', label: 'Jumbo Pack', addPrice: 14000, meta: '+50% Chicken' },
        { id: 'xl', label: 'Crew Bucket', addPrice: 28000, meta: 'Double up' }
      ],
      spices: [
        { id: 'original', label: 'Original Crunch', heat: 0 },
        { id: 'spicy', label: 'Nashville Hot', heat: 1 },
        { id: 'inferno', label: 'Scorched Chili', heat: 2 }
      ],
      toppings: [
        { id: 'honey-mustard', label: 'Honey Mustard Glaze', addPrice: 4000 },
        { id: 'cheese-dip', label: 'Molten Cheddar Dip', addPrice: 5000 },
        { id: 'garlic-aioli', label: 'Roasted Garlic Aioli', addPrice: 4000 },
        { id: 'ranch', label: 'Buttermilk Herb Ranch', addPrice: 4000 }
      ]
    },
    sides: {
      sizeTitle: '1. Choose Portion',
      spiceTitle: '2. Seasoning Shake',
      toppingsTitle: '3. Loaded Add-Ons',
      sizes: [
        { id: 'regular', label: 'Regular Box', addPrice: 0, meta: '1 Person' },
        { id: 'large', label: 'Loaded Large', addPrice: 8000, meta: '+40% Fries' },
        { id: 'tray', label: 'Share Tray', addPrice: 16000, meta: 'For 2–3' }
      ],
      spices: [
        { id: 'original', label: 'Sea Salt', heat: 0 },
        { id: 'spicy', label: 'Cajun Dust', heat: 1 },
        { id: 'inferno', label: 'Ghost Chili', heat: 2 }
      ],
      toppings: [
        { id: 'cheese-sauce', label: 'Warm Cheese Sauce', addPrice: 5000 },
        { id: 'beef-chili', label: 'Spicy Beef Chili', addPrice: 9000 },
        { id: 'bacon-bits', label: 'Crispy Beef Bits', addPrice: 7000 },
        { id: 'truffle-mayo', label: 'Black Truffle Mayo', addPrice: 5000 }
      ]
    },
    drinks: {
      sizeTitle: '1. Choose Cup Size',
      spiceTitle: '2. Ice & Fizz Style',
      toppingsTitle: '3. Shake & Float Extras',
      sizes: [
        { id: 'regular', label: 'Regular 16oz', addPrice: 0, meta: 'Classic' },
        { id: 'large', label: 'Large 22oz', addPrice: 6000, meta: 'Big Gulp' },
        { id: 'jug', label: 'Mega 32oz', addPrice: 12000, meta: 'Party Cup' }
      ],
      spices: [
        { id: 'original', label: 'Regular Ice', heat: 0 },
        { id: 'light-ice', label: 'Less Ice', heat: 0 },
        { id: 'extra-fizz', label: 'Extra Whip / Fizz', heat: 1 }
      ],
      toppings: [
        { id: 'ice-cream', label: 'Vanilla Bean Scoop', addPrice: 6000 },
        { id: 'oreo-dust', label: 'Double Oreo Crumble', addPrice: 5000 },
        { id: 'pretzel', label: 'Salted Pretzel Crunch', addPrice: 5000 },
        { id: 'caramel', label: 'Salted Caramel Swirl', addPrice: 4000 }
      ]
    },
    combo: {
      sizeTitle: '1. Choose Crate Upgrade',
      spiceTitle: '2. Main Spice Level',
      toppingsTitle: '3. Bundle Extras',
      sizes: [
        { id: 'regular', label: 'Standard Crate', addPrice: 0, meta: 'As listed' },
        { id: 'upsize', label: 'Upsize Fries & Drinks', addPrice: 12000, meta: 'Large sides' },
        { id: 'feast', label: 'Feast Upgrade', addPrice: 24000, meta: '+2 Crispy Pcs' }
      ],
      spices: [
        { id: 'original', label: 'Original', heat: 0 },
        { id: 'spicy', label: 'Street Spicy', heat: 1 },
        { id: 'inferno', label: 'Inferno', heat: 2 }
      ],
      toppings: [
        { id: 'cheddar', label: 'Extra Cheddar Slice', addPrice: 5000 },
        { id: 'truffle-dip', label: 'Truffle Cheese Dip', addPrice: 6000 },
        { id: 'bacon', label: 'Smoked Beef Bacon', addPrice: 8000 },
        { id: 'jalapeno', label: 'Pickled Jalapenos', addPrice: 4000 }
      ]
    }
  };

  /* 22 Distinct Crave-Worthy Junk Food Items */
  const MENU_ITEMS = [
    /* ---------- BURGERS (5) ---------- */
    {
      id: 1,
      name: 'Double Smash Cheese',
      category: 'burger',
      categoryLabel: 'Burgers',
      price: 48000,
      popularity: 99,
      badge: 'Bestseller',
      isSpicy: false,
      isBudget: false,
      description: 'Two lacy-edged Australian chuck patties smashed crisp, double aged cheddar, house pickles, and smoky mustard-chili glaze on buttered brioche.',
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 2,
      name: 'Crispy Nashville Chicken Burger',
      category: 'burger',
      categoryLabel: 'Burgers',
      price: 44000,
      popularity: 96,
      badge: 'Spicy',
      isSpicy: true,
      isBudget: false,
      description: 'Buttermilk-brined chicken thigh dipped in cayenne chili oil, topped with cool dill slaw, bread-and-butter pickles, and comeback sauce.',
      image: 'https://images.unsplash.com/photo-1582196016295-f8c8bd4b3a99?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 3,
      name: 'Truffle Mushroom Swiss',
      category: 'burger',
      categoryLabel: 'Burgers',
      price: 54000,
      popularity: 92,
      badge: 'New',
      isSpicy: false,
      isBudget: false,
      description: 'Seared smash patty buried under roasted cremini mushrooms, melted Swiss cheese, caramelized shallots, and black truffle aioli.',
      image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 4,
      name: 'BBQ Bacon Stack',
      category: 'burger',
      categoryLabel: 'Burgers',
      price: 56000,
      popularity: 98,
      badge: 'Loaded',
      isSpicy: false,
      isBudget: false,
      description: 'Twin smashed beef patties, smoky grilled beef bacon strips, crispy onion tanglers, sharp cheddar, and thick hickory BBQ glaze.',
      image: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 5,
      name: 'Jalapeno Pepper Jack',
      category: 'burger',
      categoryLabel: 'Burgers',
      price: 46000,
      popularity: 88,
      badge: 'Spicy',
      isSpicy: true,
      isBudget: false,
      description: 'Torched pepper jack cheese over smashed beef, blistered fresh jalapenos, crispy garlic chips, and chipotle mayo kick.',
      image: 'https://images.unsplash.com/photo-1719787770267-33186517a7e7?auto=format&fit=crop&w=800&q=80'
    },

    /* ---------- CRISPY CHICKEN (5) ---------- */
    {
      id: 6,
      name: 'Korean Garlic Glaze Wings (6 Pcs)',
      category: 'chicken',
      categoryLabel: 'Crispy Chicken',
      price: 42000,
      popularity: 95,
      badge: 'Bestseller',
      isSpicy: true,
      isBudget: false,
      description: 'Double-fried jumbo wings lacquered in sticky soy-gochujang garlic glaze and finished with toasted sesame seeds and scallions.',
      image: 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 7,
      name: 'Honey Butter Tenders (4 Pcs)',
      category: 'chicken',
      categoryLabel: 'Crispy Chicken',
      price: 39000,
      popularity: 90,
      badge: 'New',
      isSpicy: false,
      isBudget: false,
      description: 'Hand-breaded chicken tenderloins glazed with whipped salted honey butter, served with hot biscuit crunch and mustard dip.',
      image: 'https://images.unsplash.com/photo-1623653387945-2fd25214f8fc?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 8,
      name: 'Extra-Crispy Drumsticks (2 Pcs)',
      category: 'chicken',
      categoryLabel: 'Crispy Chicken',
      price: 35000,
      popularity: 93,
      badge: 'Bestseller',
      isSpicy: false,
      isBudget: true,
      description: '24-hour spiced buttermilk drumsticks double-dredged in seasoned crunch flour for shatteringly crisp skin and juicy meat.',
      image: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 9,
      name: 'Fiery Buffalo Popcorn Chicken',
      category: 'chicken',
      categoryLabel: 'Crispy Chicken',
      price: 34000,
      popularity: 89,
      badge: 'Spicy',
      isSpicy: true,
      isBudget: true,
      description: 'Bite-sized crispy thigh nuggets tossed in tangy cayenne buffalo butter and served with cool buttermilk herb ranch.',
      image: 'https://images.unsplash.com/photo-1619023459974-dd3a5ff6a81a?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 10,
      name: 'Garlic Parm Crunch Strips (5 Pcs)',
      category: 'chicken',
      categoryLabel: 'Crispy Chicken',
      price: 41000,
      popularity: 85,
      badge: 'Loaded',
      isSpicy: false,
      isBudget: false,
      description: 'Golden chicken strips brushed with roasted garlic butter, snowed in aged parmesan, and paired with creamy aioli.',
      image: 'https://images.unsplash.com/photo-1762631884776-e1a2e5cd6d8d?auto=format&fit=crop&w=800&q=80'
    },

    /* ---------- LOADED FRIES & SIDES (5) ---------- */
    {
      id: 11,
      name: 'Chili Cheese Fries',
      category: 'sides',
      categoryLabel: 'Loaded Fries & Sides',
      price: 32000,
      popularity: 94,
      badge: 'Loaded',
      isSpicy: true,
      isBudget: true,
      description: 'Crinkle-cut fries smothered in slow-simmered spicy beef chili, molten cheddar sauce, pickled jalapenos, and scallions.',
      image: 'https://images.unsplash.com/photo-1585109649139-366815a0d713?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 12,
      name: 'Truffle Parmesan Curly Fries',
      category: 'sides',
      categoryLabel: 'Loaded Fries & Sides',
      price: 30000,
      popularity: 93,
      badge: 'Bestseller',
      isSpicy: false,
      isBudget: true,
      description: 'Seasoned spiral curly fries tossed warm with black truffle oil, shaved grana parmesan, parsley, and warm cheese dip.',
      image: 'https://images.unsplash.com/photo-1615485290836-4ebcebf44aaf?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 13,
      name: 'Gooey Mozzarella Sticks (5 Pcs)',
      category: 'sides',
      categoryLabel: 'Loaded Fries & Sides',
      price: 29000,
      popularity: 91,
      badge: 'Loaded',
      isSpicy: false,
      isBudget: true,
      description: 'Thick-cut whole milk mozzarella batons in seasoned Italian panko crust, fried golden for maximum cheese pull with marinara.',
      image: 'https://images.unsplash.com/photo-1701484185547-a71576b65e1a?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 14,
      name: 'Crispy Golden Onion Rings',
      category: 'sides',
      categoryLabel: 'Loaded Fries & Sides',
      price: 24000,
      popularity: 83,
      badge: null,
      isSpicy: false,
      isBudget: true,
      description: 'Sweet jumbo white onion rings battered in spiced crunch panko, fried blisteringly crisp and paired with roasted garlic dip.',
      image: 'https://images.unsplash.com/photo-1630825533949-74f62f54553a?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 15,
      name: 'Mac & Cheese Crunch Bites',
      category: 'sides',
      categoryLabel: 'Loaded Fries & Sides',
      price: 28000,
      popularity: 87,
      badge: 'New',
      isSpicy: false,
      isBudget: true,
      description: 'Creamy three-cheese elbow macaroni rolled in crushed cornflakes and fried golden until molten inside and loud outside.',
      image: 'https://images.unsplash.com/photo-1680359808507-0dcbd41d4636?auto=format&fit=crop&w=800&q=80'
    },

    /* ---------- SHAKES & DRINKS (4) ---------- */
    {
      id: 16,
      name: 'Salted Caramel Pretzel Shake',
      category: 'drinks',
      categoryLabel: 'Shakes & Drinks',
      price: 29000,
      popularity: 90,
      badge: 'Loaded',
      isSpicy: false,
      isBudget: true,
      description: 'Thick hand-spun vanilla bean ice cream blended with burnt sea-salt caramel and topped with whipped cream and pretzel crunch.',
      image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 17,
      name: 'Double Oreo Crumble Shake',
      category: 'drinks',
      categoryLabel: 'Shakes & Drinks',
      price: 28000,
      popularity: 94,
      badge: 'Bestseller',
      isSpicy: false,
      isBudget: true,
      description: 'Rich sweet-cream soft serve loaded with crushed dark chocolate sandwich cookies, fudge swirl, and a whole Oreo crown.',
      image: 'https://images.unsplash.com/photo-1541658016709-82535e94bc69?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 18,
      name: 'Classic Cola Vanilla Float',
      category: 'drinks',
      categoryLabel: 'Shakes & Drinks',
      price: 21000,
      popularity: 82,
      badge: null,
      isSpicy: false,
      isBudget: true,
      description: 'Ice-cold craft cola poured over a frosty double scoop of Madagascar vanilla ice cream for classic diner fizz.',
      image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 19,
      name: 'Passionfruit Chili Fizz',
      category: 'drinks',
      categoryLabel: 'Shakes & Drinks',
      price: 22000,
      popularity: 86,
      badge: 'New',
      isSpicy: true,
      isBudget: true,
      description: 'Tart passionfruit puree, sparkling soda, crushed garden mint, and a crisp chili-lime salt rim built to cut through rich burgers.',
      image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80'
    },

    /* ---------- MEGA COMBOS (3) ---------- */
    {
      id: 20,
      name: 'Solo Feast Box',
      category: 'combo',
      categoryLabel: 'Mega Combos',
      price: 58000,
      originalPrice: 74000,
      savingsBadge: 'SAVE 22%',
      popularity: 94,
      badge: 'Bestseller',
      isSpicy: false,
      isBudget: false,
      description: '1 Double Smash Cheese + 1 Regular Truffle Curly Fries + 1 Classic Cola Float packed in a heat-locked street box.',
      image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80',
      perks: ['Built for one serious craving', 'Includes full burger & drink customization']
    },
    {
      id: 21,
      name: 'Duo Smash Bundle',
      category: 'combo',
      categoryLabel: 'Mega Combos',
      price: 94000,
      originalPrice: 122000,
      savingsBadge: 'MOST POPULAR',
      popularity: 97,
      badge: 'Loaded',
      isSpicy: false,
      isBudget: false,
      description: '1 BBQ Bacon Stack + 1 Crispy Nashville Chicken + 1 Chili Cheese Fries + 2 Cold Drinks for late-night sharing.',
      image: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=800&q=80',
      perks: ['Feeds two generously', 'Free truffle cheese dip included']
    },
    {
      id: 22,
      name: 'Midnight Party Bucket',
      category: 'combo',
      categoryLabel: 'Mega Combos',
      price: 155000,
      originalPrice: 210000,
      savingsBadge: 'SAVE 26%',
      popularity: 93,
      badge: 'New',
      isSpicy: true,
      isBudget: false,
      description: '2 Double Smash Cheese + 6 Pcs Korean Wings + 5 Pcs Mozzarella Sticks + 2 Large Fries + 4 Drinks in an insulated bucket.',
      image: 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=800&q=80',
      perks: ['Feeds 4–5 hungry legends', 'Qualifies for FREE delivery automatically']
    }
  ];

  return {
    ROUTES,
    CATEGORIES,
    PROMO_CODES,
    CUSTOMIZATION_BY_CATEGORY,
    MENU_ITEMS
  };
})();
