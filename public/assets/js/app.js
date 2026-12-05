const PRODUCTS = [
  {
    id: 'bright-clear',
    name: 'Bright Clear™ Pack Eclat & Jeunesse',
    arName: 'مجموعة برايت كلير للتفتيح والنضارة',
    category: 'skincare',
    categoryLabel: 'Skin Care',
    price: 5900,
    badge: 'الأكثر مبيعاً',
    bestSeller: true,
    size: 'سيروم 30 مل + كريم 50 مل',
    image: 'assets/images/prod-bright-clear.jpg',
    description: 'ثنائي فاخر لتوحيد لون البشرة وتقليل التصبغات ومنحك إشراقة فورية ونضارة شبابية تدوم طوال اليوم.'
  },
  {
    id: 'c-glow-boost',
    name: 'C-Glow Boost™ Pack Vitamin C',
    arName: 'مجموعة فيتامين سي للإشراقة الفائقة',
    category: 'skincare',
    categoryLabel: 'Skin Care',
    price: 6000,
    badge: 'الأكثر مبيعاً',
    bestSeller: true,
    size: 'سيروم 30 مل + كريم ليلي 50 مل',
    image: 'assets/images/prod-cglow.jpg',
    description: 'تركيبة مركزة بفيتامين C النقي وحمض الهيالورونيك لتحفيز الكولاجين وحماية البشرة من الإجهاد والتعب.'
  },
  {
    id: 'collagen-complex',
    name: 'Ultimate Collagen Complex',
    arName: 'مركب الكولاجين المتكامل لشد البشرة',
    category: 'skincare',
    categoryLabel: 'Skin Care',
    price: 5900,
    badge: 'الأكثر مبيعاً',
    bestSeller: true,
    size: 'غسول 150 مل + سيروم 30 مل',
    image: 'assets/images/prod-collagen.jpg',
    description: 'روتين متكامل غني بالكولاجين البحري لترطيب عميق وملء الخطوط الدقيقة واستعادة مرونة البشرة.'
  },
  {
    id: 'ultimate-hair-care',
    name: 'Ultimate Hair Care',
    arName: 'مجموعة العناية الملكية للشعر',
    category: 'haircare',
    categoryLabel: 'العناية بالشعر',
    price: 5900,
    badge: 'الأكثر مبيعاً',
    bestSeller: true,
    size: 'شامبو + بلسم + سيروم',
    image: 'assets/images/prod-haircare.jpg',
    description: 'مجموعة ثلاثية خالية من السلفات تغذي الشعر من الجذور حتى الأطراف وتمنحه لمعاناً حريرياً وقوة مضاعفة.'
  },
  {
    id: 'sakura-glow-duo',
    name: 'Sakura Velvet Skin Duo',
    arName: 'كريم وسيروم زهر الكرز المرطب',
    category: 'skincare',
    categoryLabel: 'Skin Care',
    price: 4200,
    badge: 'جديد',
    bestSeller: false,
    size: 'كريم 50 مل + سيروم 30 مل',
    image: 'assets/images/cat-skincare.jpg',
    description: 'عناية يومية لطيفة بخلاصة زهر الكرز لتهدئة البشرة الحساسة وترطيبها بعمق دون ملمس دهني.'
  },
  {
    id: 'keratin-silk-set',
    name: 'Keratin & Silk Repair Duo',
    arName: 'ثنائي الكيراتين والحرير لإصلاح الشعر',
    category: 'haircare',
    categoryLabel: 'العناية بالشعر',
    price: 4800,
    badge: 'عرض خاص',
    bestSeller: false,
    size: 'شامبو 300 مل + بلسم 300 مل',
    image: 'assets/images/cat-haircare.jpg',
    description: 'يعيد بناء ألياف الشعر التالف ويحمي من الحرارة والتقصف بتركيبة غنية بالكيراتين الطبيعي.'
  },
  {
    id: 'golden-body-oil',
    name: 'Golden Botanical Body Oil',
    arName: 'زيت الجسم الذهبي باللوز والزيتون',
    category: 'bodyoils',
    categoryLabel: 'Body Oils',
    price: 3400,
    badge: 'طبيعي 100%',
    bestSeller: false,
    size: '100 مل',
    image: 'assets/images/cat-bodyoils.jpg',
    description: 'زيت عطري فاخر سريع الامتصاص يغذي البشرة ويمنحها نعومة مخملية ولمعاناً صحياً جذاباً.'
  },
  {
    id: 'rose-gold-makeup',
    name: 'Rose Gold Velvet Makeup Set',
    arName: 'طقم مكياج روز غولد المخملي',
    category: 'makeup',
    categoryLabel: 'مكياج',
    price: 6500,
    badge: 'إصدار محدود',
    bestSeller: false,
    size: '4 فرش + بودرة + روج مطفي',
    image: 'assets/images/cat-makeup.jpg',
    description: 'طقم متكامل لإطلالة ناعمة وثابتة طوال اليوم بلمسة روز غولد راقية تناسب كل المناسبات.'
  },
  {
    id: 'amber-royal-perfume',
    name: 'Rihana Amber Royal EDP',
    arName: 'عطر عنبر ريحانة الملكي',
    category: 'perfumes',
    categoryLabel: 'Perfumes',
    price: 7200,
    badge: 'ثبات عالي',
    bestSeller: false,
    size: '100 مل - Eau de Parfum',
    image: 'assets/images/cat-perfumes.jpg',
    description: 'توليفة شرقية ساحرة تجمع بين العنبر الدافئ والفانيليا وزهر الياسمين بثبات يدوم أكثر من 24 ساعة.'
  }
];

const WILAYAS = [
  { name: '01 - أدرار', fee: 800 },
  { name: '16 - الجزائر العاصمة', fee: 450 },
  { name: '31 - وهران', fee: 550 },
  { name: '25 - قسنطينة', fee: 550 },
  { name: '39 - الوادي', fee: 600 },
  { name: '19 - سطيف', fee: 550 },
  { name: '23 - عنابة', fee: 600 },
  { name: '09 - البليدة', fee: 500 },
  { name: '06 - بجاية', fee: 550 },
  { name: '13 - تلمسان', fee: 600 },
  { name: '30 - ورقلة', fee: 650 },
  { name: '05 - باتنة', fee: 600 },
  { name: '47 - غرداية', fee: 650 },
  { name: 'ولاية أخرى (توصيل وطني)', fee: 650 }
];

const state = {
  category: 'all',
  search: '',
  wishlistOnly: false,
  cart: [],
  wishlist: [],
  orders: []
};

// Safe storage helpers
function loadState() {
  try {
    const saved = localStorage.getItem('rihana_store_v1');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed.cart)) state.cart = parsed.cart;
      if (Array.isArray(parsed.wishlist)) state.wishlist = parsed.wishlist;
      if (Array.isArray(parsed.orders)) state.orders = parsed.orders;
    }
  } catch (e) {}
}

function saveState() {
  try {
    localStorage.setItem('rihana_store_v1', JSON.stringify({
      cart: state.cart,
      wishlist: state.wishlist,
      orders: state.orders
    }));
  } catch (e) {}
}

// Toast
let toastTimer;
function showToast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// Render Products
function renderProducts() {
  const grid = document.getElementById('productsGrid');
  if (!grid) return;

  const q = state.search.trim().toLowerCase();
  const filtered = PRODUCTS.filter((p) => {
    if (state.category !== 'all' && p.category !== state.category) return false;
    if (state.wishlistOnly && !state.wishlist.includes(p.id)) return false;
    if (q) {
      const hay = `${p.name} ${p.arName} ${p.categoryLabel} ${p.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <p style="font-weight:800;font-size:1.1rem;margin-bottom:8px;">لم يتم العثور على منتجات مطابقة</p>
        <p style="font-size:0.9rem;margin-bottom:14px;">جربي تغيير كلمة البحث أو عرض جميع الأقسام.</p>
        <button type="button" class="rose-pill-btn" style="padding:8px 20px;" onclick="resetFilters()">عرض كل المنتجات</button>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered.map((p) => {
    const isFav = state.wishlist.includes(p.id);
    return `
      <article class="product-card" data-id="${p.id}">
        <div>
          <div class="product-card-top">
            <span class="product-badge">${p.badge}</span>
            <button type="button" class="wishlist-btn ${isFav ? 'active' : ''}" aria-label="إضافة للمفضلة" onclick="toggleWishlist('${p.id}')">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
            </button>
          </div>
          <div class="product-img-box" onclick="openProductModal('${p.id}')">
            <img src="${p.image}" alt="${p.arName}" loading="lazy">
          </div>
          <div class="product-cat-tag">${p.categoryLabel}</div>
          <h3 class="product-title" onclick="openProductModal('${p.id}')">${p.name}</h3>
          <div style="font-size:0.8rem;color:#6c4654;margin-bottom:8px;">${p.arName}</div>
        </div>
        <div>
          <div class="product-price">${p.price.toLocaleString('fr-DZ')} دج</div>
          <button type="button" class="add-to-cart-btn" onclick="addToCart('${p.id}')">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
            </svg>
            <span>أضيفي إلى السلة</span>
          </button>
        </div>
      </article>
    `;
  }).join('');
}

function updateFilterUI() {
  document.querySelectorAll('[data-cat-btn]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.catBtn === state.category && !state.wishlistOnly);
  });
  document.querySelectorAll('.category-card').forEach((card) => {
    card.classList.toggle('active', card.dataset.category === state.category);
  });
  const favFilterBtn = document.getElementById('wishlistFilterBtn');
  if (favFilterBtn) favFilterBtn.classList.toggle('active', state.wishlistOnly);
}

function selectCategory(cat) {
  state.category = cat;
  state.wishlistOnly = false;
  updateFilterUI();
  renderProducts();
  const catalog = document.getElementById('catalog');
  if (catalog && cat !== 'all') {
    catalog.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function resetFilters() {
  state.category = 'all';
  state.search = '';
  state.wishlistOnly = false;
  const searchInput = document.getElementById('searchInput');
  if (searchInput) searchInput.value = '';
  updateFilterUI();
  renderProducts();
}

function toggleWishlistFilter() {
  state.wishlistOnly = !state.wishlistOnly;
  updateFilterUI();
  renderProducts();
}

function toggleWishlist(id) {
  const idx = state.wishlist.indexOf(id);
  if (idx >= 0) {
    state.wishlist.splice(idx, 1);
    showToast('تمت الإزالة من المفضلة');
  } else {
    state.wishlist.push(id);
    showToast('تمت الإضافة إلى المفضلة ♥');
  }
  saveState();
  renderProducts();
  updateBadges();
}

// Cart Functions
function addToCart(id, qty = 1) {
  const product = PRODUCTS.find((p) => p.id === id);
  if (!product) return;
  const existing = state.cart.find((item) => item.id === id);
  if (existing) {
    existing.qty += qty;
  } else {
    state.cart.push({ id, qty });
  }
  saveState();
  updateBadges();
  renderCart();
  showToast(`تمت إضافة "${product.arName}" إلى السلة`);
}

function updateCartQty(id, delta) {
  const item = state.cart.find((i) => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    state.cart = state.cart.filter((i) => i.id !== id);
  }
  saveState();
  updateBadges();
  renderCart();
}

function removeFromCart(id) {
  state.cart = state.cart.filter((i) => i.id !== id);
  saveState();
  updateBadges();
  renderCart();
}

function getCartSubtotal() {
  return state.cart.reduce((sum, item) => {
    const p = PRODUCTS.find((prod) => prod.id === item.id);
    return sum + (p ? p.price * item.qty : 0);
  }, 0);
}

function updateBadges() {
  const totalItems = state.cart.reduce((sum, i) => sum + i.qty, 0);
  const cartBadge = document.getElementById('cartBadge');
  if (cartBadge) cartBadge.textContent = totalItems;
  const favBadge = document.getElementById('favBadge');
  if (favBadge) favBadge.textContent = state.wishlist.length;
}

function renderCart() {
  const body = document.getElementById('cartBody');
  const subtotalEl = document.getElementById('cartSubtotal');
  const shippingEl = document.getElementById('cartShipping');
  const totalEl = document.getElementById('cartTotal');
  const checkoutBtn = document.getElementById('openCheckoutBtn');
  if (!body) return;

  if (state.cart.length === 0) {
    body.innerHTML = `
      <div style="text-align:center;padding:40px 16px;color:#6c4654;">
        <p style="font-weight:800;font-size:1.05rem;margin-bottom:6px;">سلة التسوق فارغة حالياً</p>
        <p style="font-size:0.86rem;">أضيفي منتجاتك المفضلة للاستفادة من خدمة الدفع عند الاستلام.</p>
      </div>
    `;
    if (subtotalEl) subtotalEl.textContent = '0 دج';
    if (shippingEl) shippingEl.textContent = '0 دج';
    if (totalEl) totalEl.textContent = '0 دج';
    if (checkoutBtn) checkoutBtn.disabled = true;
    return;
  }

  if (checkoutBtn) checkoutBtn.disabled = false;
  body.innerHTML = state.cart.map((item) => {
    const p = PRODUCTS.find((prod) => prod.id === item.id);
    if (!p) return '';
    return `
      <div class="cart-item">
        <img src="${p.image}" alt="${p.arName}">
        <div class="cart-item-info">
          <div class="cart-item-title">${p.name}</div>
          <div class="cart-item-price">${p.price.toLocaleString('fr-DZ')} دج</div>
          <div class="qty-controls">
            <button type="button" onclick="updateCartQty('${p.id}', -1)" aria-label="إنقاص">-</button>
            <span style="font-weight:700;font-size:0.88rem;">${item.qty}</span>
            <button type="button" onclick="updateCartQty('${p.id}', 1)" aria-label="زيادة">+</button>
          </div>
        </div>
        <button type="button" onclick="removeFromCart('${p.id}')" style="color:#a33;font-size:0.8rem;font-weight:700;" aria-label="حذف">حذف</button>
      </div>
    `;
  }).join('');

  const subtotal = getCartSubtotal();
  const shipping = subtotal >= 10000 ? 0 : 600;
  if (subtotalEl) subtotalEl.textContent = `${subtotal.toLocaleString('fr-DZ')} دج`;
  if (shippingEl) shippingEl.textContent = shipping === 0 ? 'مجاني' : `${shipping.toLocaleString('fr-DZ')} دج`;
  if (totalEl) totalEl.textContent = `${(subtotal + shipping).toLocaleString('fr-DZ')} دج`;
}

// Drawer & Modal Controls
function closeAllOverlays() {
  document.getElementById('backdrop')?.classList.remove('open');
  document.getElementById('cartDrawer')?.classList.remove('open');
  document.querySelectorAll('.modal').forEach((m) => m.classList.remove('open'));
}

function openCart() {
  closeAllOverlays();
  renderCart();
  document.getElementById('backdrop')?.classList.add('open');
  document.getElementById('cartDrawer')?.classList.add('open');
}

function openModal(title, htmlContent) {
  closeAllOverlays();
  const titleEl = document.getElementById('modalTitle');
  const bodyEl = document.getElementById('modalBody');
  if (titleEl) titleEl.textContent = title;
  if (bodyEl) bodyEl.innerHTML = htmlContent;
  document.getElementById('backdrop')?.classList.add('open');
  document.getElementById('appModal')?.classList.add('open');
}

function openProductModal(id) {
  const p = PRODUCTS.find((prod) => prod.id === id);
  if (!p) return;
  openModal(p.arName, `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:18px;align-items:center;">
      <img src="${p.image}" alt="${p.arName}" style="border-radius:16px;width:100%;aspect-ratio:1/1;object-fit:cover;">
      <div>
        <span class="product-badge">${p.badge}</span>
        <h4 style="font-size:1.15rem;font-weight:800;color:#2f101e;margin:8px 0 4px;">${p.name}</h4>
        <div style="font-size:0.86rem;color:#6c4654;margin-bottom:10px;">الحجم: ${p.size}</div>
        <p style="font-size:0.92rem;color:#3d1628;margin-bottom:14px;">${p.description}</p>
        <div style="font-size:1.35rem;font-weight:800;color:#2f101e;margin-bottom:14px;">${p.price.toLocaleString('fr-DZ')} دج</div>
        <button type="button" class="add-to-cart-btn" onclick="addToCart('${p.id}'); openCart();">
          <span>أضيفي إلى السلة واطلبي الآن</span>
        </button>
      </div>
    </div>
  `);
}

function openCheckoutModal() {
  if (state.cart.length === 0) {
    showToast('سلة التسوق فارغة، أضيفي منتجاً أولاً');
    return;
  }
  const wilayaOptions = WILAYAS.map((w, idx) => `<option value="${idx}">${w.name} (${w.fee} دج)</option>`).join('');
  const subtotal = getCartSubtotal();
  openModal('تأكيد الطلب - الدفع عند الاستلام', `
    <form id="checkoutForm" onsubmit="submitOrder(event)">
      <div class="form-group">
        <label for="custName">الاسم الكامل *</label>
        <input type="text" id="custName" required placeholder="مثال: سارة بن علي">
      </div>
      <div class="form-group">
        <label for="custPhone">رقم الهاتف *</label>
        <input type="tel" id="custPhone" required placeholder="05XX XX XX XX" pattern="[0-9+\s]{9,15}">
      </div>
      <div class="form-group">
        <label for="custWilaya">الولاية *</label>
        <select id="custWilaya" onchange="updateCheckoutTotal()">${wilayaOptions}</select>
      </div>
      <div class="form-group">
        <label for="custAddress">البلدية / العنوان بالتفصيل *</label>
        <input type="text" id="custAddress" required placeholder="الحي، الشارع أو نقطة الاستلام">
      </div>
      <div style="background:#f9eedf;padding:12px 14px;border-radius:12px;margin:14px 0;">
        <div class="summary-row"><span>المجموع الفرعي:</span><strong>${subtotal.toLocaleString('fr-DZ')} دج</strong></div>
        <div class="summary-row"><span>تكلفة التوصيل:</span><strong id="checkoutShipping">${subtotal >= 10000 ? 'مجاني' : WILAYAS[0].fee + ' دج'}</strong></div>
        <div class="summary-row summary-total"><span>الإجمالي عند الاستلام:</span><strong id="checkoutGrandTotal">${(subtotal + (subtotal >= 10000 ? 0 : WILAYAS[0].fee)).toLocaleString('fr-DZ')} دج</strong></div>
      </div>
      <button type="submit" class="rose-pill-btn" style="width:100%;padding:12px;font-size:1rem;">تأكيد الطلب الآن</button>
    </form>
  `);
}

function updateCheckoutTotal() {
  const sel = document.getElementById('custWilaya');
  if (!sel) return;
  const w = WILAYAS[Number(sel.value)] || WILAYAS[0];
  const subtotal = getCartSubtotal();
  const fee = subtotal >= 10000 ? 0 : w.fee;
  const shipEl = document.getElementById('checkoutShipping');
  const totEl = document.getElementById('checkoutGrandTotal');
  if (shipEl) shipEl.textContent = fee === 0 ? 'مجاني' : `${fee.toLocaleString('fr-DZ')} دج`;
  if (totEl) totEl.textContent = `${(subtotal + fee).toLocaleString('fr-DZ')} دج`;
}

function submitOrder(e) {
  e.preventDefault();
  const name = document.getElementById('custName').value.trim();
  const phone = document.getElementById('custPhone').value.trim();
  const wilayaIdx = Number(document.getElementById('custWilaya').value);
  const address = document.getElementById('custAddress').value.trim();
  const wilaya = WILAYAS[wilayaIdx] || WILAYAS[0];
  const subtotal = getCartSubtotal();
  const fee = subtotal >= 10000 ? 0 : wilaya.fee;
  const total = subtotal + fee;
  const orderId = 'RH-' + Math.floor(100000 + Math.random() * 900000);

  state.orders.unshift({
    id: orderId,
    name,
    phone,
    wilaya: wilaya.name,
    address,
    total,
    date: new Date().toLocaleDateString('ar-DZ'),
    itemsCount: state.cart.reduce((s, i) => s + i.qty, 0)
  });
  state.cart = [];
  saveState();
  updateBadges();
  renderCart();

  openModal('تم استلام طلبك بنجاح', `
    <div style="text-align:center;padding:10px 6px;">
      <div style="width:58px;height:58px;margin:0 auto 12px;border-radius:50%;background:#3d1628;color:#f4d3b8;display:flex;align-items:center;justify-content:center;font-size:1.6rem;">✓</div>
      <h4 style="font-size:1.25rem;font-weight:800;color:#2f101e;margin-bottom:6px;">شكراً لكِ، ${name}!</h4>
      <p style="font-size:0.94rem;color:#522037;margin-bottom:14px;">تم تسجيل طلبك رقم <strong>#${orderId}</strong> بنجاح. سيتصل بك فريقنا لتأكيد التوصيل إلى <strong>${wilaya.name}</strong>.</p>
      <div style="background:#f9eedf;padding:12px;border-radius:12px;margin-bottom:16px;font-weight:700;">
        المبلغ المطلوب عند الاستلام: ${total.toLocaleString('fr-DZ')} دج
      </div>
      <button type="button" class="rose-pill-btn" style="padding:10px 26px;" onclick="closeAllOverlays()">مواصلة التسوق</button>
    </div>
  `);
}

function openAccountModal() {
  const ordersHtml = state.orders.length === 0
    ? '<p style="color:#6c4654;font-size:0.9rem;">لا توجد طلبات مسجلة بعد.</p>'
    : state.orders.map((o) => `
      <div style="background:#fff;border:1px solid rgba(182,123,86,0.3);border-radius:12px;padding:10px 12px;margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;font-weight:800;font-size:0.9rem;">
          <span>طلب #${o.id}</span>
          <span>${o.total.toLocaleString('fr-DZ')} دج</span>
        </div>
        <div style="font-size:0.8rem;color:#6c4654;">${o.wilaya} • ${o.itemsCount} منتجات • ${o.date}</div>
      </div>
    `).join('');

  const favHtml = state.wishlist.length === 0
    ? '<p style="color:#6c4654;font-size:0.9rem;">قائمة المفضلة فارغة.</p>'
    : state.wishlist.map((id) => {
      const p = PRODUCTS.find((x) => x.id === id);
      if (!p) return '';
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid rgba(0,0,0,0.06);">
          <span style="font-weight:700;font-size:0.88rem;">${p.name}</span>
          <button type="button" class="rose-pill-btn" style="padding:4px 12px;font-size:0.78rem;" onclick="addToCart('${p.id}')">أضيفي للسلة</button>
        </div>
      `;
    }).join('');

  openModal('حسابي وطلباتي', `
    <h4 style="font-weight:800;color:#2f101e;margin-bottom:8px;">طلباتي السابقة</h4>
    <div style="margin-bottom:18px;">${ordersHtml}</div>
    <h4 style="font-weight:800;color:#2f101e;margin-bottom:8px;">المنتجات المفضلة (${state.wishlist.length})</h4>
    <div>${favHtml}</div>
  `);
}

function openInfoModal(type) {
  const contentMap = {
    about: {
      title: 'من نحن - ريحانة للصحة والجمال',
      body: `<p style="margin-bottom:10px;"><strong>Rihana Santé &amp; Beauté</strong> هو متجر جزائري متخصص في منتجات العناية بالبشرة والشعر والجسم، المكياج والعطور الفاخرة.</p>
             <p>نحرص على اختيار منتجات أصلية ومضمونة 100% بأسعار تنافسية مع خدمة توصيل سريعة إلى 58 ولاية وإمكانية الدفع عند الاستلام.</p>`
    },
    returns: {
      title: 'سياسة الاسترجاع والاستبدال',
      body: `<p style="margin-bottom:10px;">نضمن لكِ حق استبدال أو استرجاع أي منتج خلال <strong>7 أيام</strong> من تاريخ الاستلام في حال وجود أي خلل مصنعي أو عدم تطابق مع الطلب.</p>
             <p>يشترط أن يكون المنتج في عبوته الأصلية غير مفتوح، وسيتكفل فريق خدمة العملاء بترتيب عملية الاستبدال مجاناً.</p>`
    },
    terms: {
      title: 'شروط الاستخدام',
      body: `<p style="margin-bottom:10px;">جميع الأسعار المعروضة بالدينار الجزائري (دج) وتشمل الضمان على أصالة المنتجات.</p>
             <p>يتم تأكيد الطلبات عبر الهاتف قبل الشحن لضمان دقة العنوان وموعد التسليم. التوصيل مجاني للطلبات التي تتجاوز 10,000 دج.</p>`
    },
    cod: {
      title: 'خدمة الدفع عند الاستلام',
      body: `<p style="margin-bottom:10px;">تسوقي بكل أمان وراحة: لا حاجة لبطاقة بنكية! ادفعي نقداً لمندوب التوصيل عند استلام طلبيتك ومعاينتها.</p>
             <p>متوفر في جميع الولايات الـ 58 خلال 24 إلى 72 ساعة.</p>`
    }
  };
  const info = contentMap[type] || contentMap.about;
  openModal(info.title, `<div style="font-size:0.95rem;line-height:1.8;color:#3d1628;">${info.body}</div>`);
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  loadState();
  renderProducts();
  updateBadges();
  renderCart();

  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      renderProducts();
    });
  }

  const searchForm = document.getElementById('searchForm');
  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
    });
  }

  const newsletterForm = document.getElementById('newsletterForm');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('newsletterEmail')?.value.trim();
      if (email) {
        showToast('شكراً لاشتراكك! ستصلك أحدث العروض قريباً');
        newsletterForm.reset();
      }
    });
  }
});
