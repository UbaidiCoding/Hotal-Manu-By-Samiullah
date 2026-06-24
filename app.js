// ═══════════════════════════════════════════
// CONSTANTS & STATE
// ═══════════════════════════════════════════
const GST_RATE = 0.13;
const SERVICE_COST = 50;
const WHATSAPP_NUMBER = '923123717068';

let menuData = [];
let currentCat = '';
let cart = {};

// ═══════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════
async function initApp() {
  try {
    const response = await fetch('menuData.json');
    if (!response.ok) throw new Error('Failed to load menu');
    menuData = await response.json();

    // Set first category as default
    const categories = [...new Set(menuData.map(item => item.category))];
    currentCat = categories[0];

    renderCategories();
    renderMenu();
  } catch (error) {
    console.error('App init error:', error);
    document.getElementById('menu').innerHTML = `
      <p style="grid-column:1/-1; text-align:center; color:#ff3b30; padding:40px; font-size:14px;">
        ⚠️ Menu load failed. Please run via a local server (e.g. <code>npx serve .</code>)
      </p>`;
  }
}

// ═══════════════════════════════════════════
// PRICE CALC
// ═══════════════════════════════════════════
function calculateSalePrice(price, discount) {
  if (!discount) return price;
  return Math.round(price - (price * discount / 100));
}

// ═══════════════════════════════════════════
// RENDER CATEGORIES
// ═══════════════════════════════════════════
function renderCategories() {
  const catDiv = document.getElementById('categories');
  catDiv.innerHTML = '';

  const uniqueCats = [...new Set(menuData.map(item => item.category))];

  uniqueCats.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'category-btn' + (cat === currentCat ? ' active' : '');
    btn.textContent = cat;
    btn.onclick = () => {
      document.getElementById('search').value = '';
      currentCat = cat;
      renderCategories();
      renderMenu();
    };
    catDiv.appendChild(btn);
  });
}

// ═══════════════════════════════════════════
// RENDER MENU
// ═══════════════════════════════════════════
function renderMenu() {
  const menuDiv = document.getElementById('menu');
  menuDiv.innerHTML = '';
  const search = document.getElementById('search').value.toLowerCase().trim();

  let items = menuData.filter(item => {
    if (search) {
      return item.name.toLowerCase().includes(search) ||
             item.desc.toLowerCase().includes(search) ||
             item.category.toLowerCase().includes(search);
    }
    return item.category === currentCat;
  });

  if (items.length === 0) {
    menuDiv.innerHTML = `
      <p style="grid-column:1/-1; text-align:center; color:#666; padding:60px; font-size:15px;">
        😕 Koi dish nahi mili — try another search!
      </p>`;
    return;
  }

  items.forEach(item => {
    const salePrice = calculateSalePrice(item.price, item.discount);
    const hasDiscount = item.discount > 0;
    const tagMap = { bestseller: 'tag-bestseller', popular: 'tag-popular', new: 'tag-new' };
    const tagLabel = { bestseller: '🔥 Bestseller', popular: '⭐ Popular', new: '✨ New' };
    const tagClass = item.tag && tagMap[item.tag] ? tagMap[item.tag] : '';
    const tagHTML = tagClass ? `<span class="tag-badge ${tagClass}">${tagLabel[item.tag]}</span>` : '';

    const div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = `
      <div class="item-img-wrap">
        <img
          src="${item.image}"
          alt="${item.name}"
          class="item-img"
          loading="lazy"
          onerror="this.src='https://placehold.co/400x170/1e1e1e/555555?text=${encodeURIComponent(item.name)}'"
        >
        <span class="offer-badge">${item.offer}</span>
        ${tagHTML}
      </div>
      <div class="item-details">
        <h3>${item.name}</h3>
        <p>${item.desc}</p>
        <div class="price-section">
          ${hasDiscount ? `<span class="original-price">Rs ${item.price}</span>` : ''}
          <span class="sale-price">Rs ${salePrice}</span>
        </div>
      </div>
      <button class="add-btn" onclick="addToCart('${item.id}', '${item.name.replace(/'/g, "\\'")}', ${salePrice})">
        ➕ Add to Order
      </button>
    `;
    menuDiv.appendChild(div);
  });
}

// ═══════════════════════════════════════════
// CART OPERATIONS
// ═══════════════════════════════════════════
function addToCart(id, name, price) {
  if (cart[id]) {
    cart[id].qty += 1;
  } else {
    cart[id] = { name, price, qty: 1 };
  }
  updateCartTotals();

  // Micro-feedback on the button
  const btns = document.querySelectorAll('.add-btn');
  btns.forEach(btn => {
    if (btn.onclick && btn.onclick.toString().includes(`'${id}'`)) {
      const orig = btn.textContent;
      btn.textContent = '✓ Added!';
      btn.style.background = '#4caf50';
      setTimeout(() => {
        btn.textContent = orig;
        btn.style.background = '';
      }, 800);
    }
  });
}

function changeQty(id, delta) {
  if (!cart[id]) return;
  cart[id].qty += delta;
  if (cart[id].qty <= 0) delete cart[id];
  updateCartTotals();
  renderCartModalItems();
}

function updateCartTotals() {
  let totalItems = 0;
  let subtotal = 0;

  Object.values(cart).forEach(item => {
    totalItems += item.qty;
    subtotal += item.price * item.qty;
  });

  const gst = Math.round(subtotal * GST_RATE);
  const netTotal = subtotal > 0 ? subtotal + gst + SERVICE_COST : 0;

  document.getElementById('sumSubtotal').textContent = `Rs ${subtotal}`;
  document.getElementById('sumGst').textContent = `Rs ${gst}`;
  document.getElementById('sumService').textContent = `Rs ${SERVICE_COST}`;
  document.getElementById('sumNetTotal').textContent = `Rs ${netTotal}`;

  const cartBar = document.getElementById('cartBar');
  if (totalItems > 0) {
    cartBar.style.display = 'flex';
    document.getElementById('cartCount').textContent = `${totalItems} Item${totalItems > 1 ? 's' : ''} Selected`;
    document.getElementById('cartTotalDisplay').textContent = `Rs ${netTotal}`;
  } else {
    cartBar.style.display = 'none';
    toggleModal(false);
  }
}

// ═══════════════════════════════════════════
// MODAL
// ═══════════════════════════════════════════
function toggleModal(show) {
  const modal = document.getElementById('cartModal');
  modal.style.display = show ? 'flex' : 'none';
  document.body.style.overflow = show ? 'hidden' : '';
  if (show) renderCartModalItems();
}

function renderCartModalItems() {
  const listDiv = document.getElementById('cartItemsList');
  listDiv.innerHTML = '';

  if (Object.keys(cart).length === 0) {
    listDiv.innerHTML = `<p style="text-align:center; color:#666; padding:24px; font-size:13px;">Cart is empty</p>`;
    return;
  }

  Object.entries(cart).forEach(([id, item]) => {
    const row = document.createElement('div');
    row.className = 'cart-item-row';
    row.innerHTML = `
      <div style="flex:1; min-width:0;">
        <h4 style="color:#f0f0f0; font-size:14px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${item.name}</h4>
        <p style="font-size:12px; color:#888; margin-top:2px;">Rs ${item.price} × ${item.qty} = <strong style="color:#f5a623;">Rs ${item.price * item.qty}</strong></p>
      </div>
      <div class="qty-controls">
        <button class="qty-btn" onclick="changeQty('${id}', -1)" aria-label="Decrease">−</button>
        <span style="font-weight:800; min-width:20px; text-align:center;">${item.qty}</span>
        <button class="qty-btn" onclick="changeQty('${id}', 1)" aria-label="Increase">+</button>
      </div>
    `;
    listDiv.appendChild(row);
  });
}

// Close modal on backdrop click
document.getElementById('cartModal').addEventListener('click', function(e) {
  if (e.target === this) toggleModal(false);
});

// ═══════════════════════════════════════════
// WHATSAPP INVOICE
// ═══════════════════════════════════════════
function sendWhatsAppInvoice() {
  const orderType = document.getElementById('orderType').value;
  const notes = document.getElementById('orderNotes').value.trim() || 'None';
  const now = new Date();
  const timeStr = now.toLocaleString('en-PK', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short', year: 'numeric' });

  let msg = `*🍛 UBAIDI POLAO RESTAURANT*\n`;
  msg += `_Sukkur | Smart POS Order_\n`;
  msg += `📅 ${timeStr}\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
  msg += `*📦 Order Type:* ${orderType}\n\n`;
  msg += `*🛒 ORDER ITEMS:*\n`;

  let subtotal = 0;
  Object.values(cart).forEach(item => {
    const rowTotal = item.price * item.qty;
    subtotal += rowTotal;
    msg += `▸ *${item.name}*\n`;
    msg += `  Rs ${item.price} × ${item.qty} = *Rs ${rowTotal}*\n`;
  });

  const gst = Math.round(subtotal * GST_RATE);
  const grandTotal = subtotal + gst + SERVICE_COST;

  msg += `\n━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  msg += `📝 *Notes:* ${notes}\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  msg += `Subtotal:        Rs ${subtotal}\n`;
  msg += `GST (13%):       Rs ${gst}\n`;
  msg += `Service:         Rs ${SERVICE_COST}\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  msg += `💰 *TOTAL: Rs ${grandTotal}*\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
  msg += `_Thank you for choosing Ubaidi Polao Restaurant! 🙏_\n`;
  msg += `_Powered by Ubaidi IT Community · devsamiubaidi.netlify.app_`;

  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank');
}

// ═══════════════════════════════════════════
// NAV: SCROLL EFFECT
// ═══════════════════════════════════════════
window.addEventListener('scroll', () => {
  const nav = document.getElementById('topnav');
  nav.classList.toggle('scrolled', window.scrollY > 60);
}, { passive: true });

// ═══════════════════════════════════════════
// MOBILE MENU
// ═══════════════════════════════════════════
document.getElementById('hamburger').addEventListener('click', () => {
  const menu = document.getElementById('mobileMenu');
  menu.classList.toggle('open');
});

function closeMobileMenu() {
  document.getElementById('mobileMenu').classList.remove('open');
}

// ═══════════════════════════════════════════
// GALLERY DRAG SCROLL
// ═══════════════════════════════════════════
const galleryScroll = document.querySelector('.gallery-scroll');
if (galleryScroll) {
  let isDown = false, startX, scrollLeft;

  galleryScroll.addEventListener('mousedown', e => {
    isDown = true;
    galleryScroll.style.cursor = 'grabbing';
    startX = e.pageX - galleryScroll.offsetLeft;
    scrollLeft = galleryScroll.scrollLeft;
  });

  galleryScroll.addEventListener('mouseleave', () => { isDown = false; galleryScroll.style.cursor = 'grab'; });
  galleryScroll.addEventListener('mouseup', () => { isDown = false; galleryScroll.style.cursor = 'grab'; });
  galleryScroll.addEventListener('mousemove', e => {
    if (!isDown) return;
    e.preventDefault();
    const x = e.pageX - galleryScroll.offsetLeft;
    galleryScroll.scrollLeft = scrollLeft - (x - startX) * 1.5;
  });
}

// ═══════════════════════════════════════════
// SEARCH
// ═══════════════════════════════════════════
document.getElementById('search').addEventListener('input', () => {
  const q = document.getElementById('search').value.trim();
  if (q) {
    // Show all categories active indicator is moot during search
    document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
  } else {
    renderCategories();
  }
  renderMenu();
});

// ═══════════════════════════════════════════
// BOOT
// ═══════════════════════════════════════════
initApp();
