'use strict';

// JODEN Coffee Shop — interaksi website menggunakan JavaScript murni.

const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
const navItems = document.querySelectorAll('.nav-link');
const menuCards = [...document.querySelectorAll('.menu-card')];
const filterButtons = document.querySelectorAll('.filter-button');
const menuCount = document.getElementById('menuCount');
const cartOpen = document.getElementById('cartOpen');
const cartClose = document.getElementById('cartClose');
const cartDrawer = document.getElementById('cartDrawer');
const cartOverlay = document.getElementById('cartOverlay');
const cartItemsElement = document.getElementById('cartItems');
const cartCountElement = document.getElementById('cartCount');
const cartTotalElement = document.getElementById('cartTotal');
const checkoutButton = document.getElementById('checkoutButton');
const toast = document.getElementById('toast');

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0
});

const cart = new Map();
let toastTimer;

// Membuka dan menutup navigasi pada layar kecil.
navToggle.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(isOpen));
  navToggle.setAttribute('aria-label', isOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi');
});

navItems.forEach((link) => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
  });
});

// Menandai menu navigasi sesuai bagian yang sedang terlihat.
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    navItems.forEach((link) => {
      const active = link.getAttribute('href') === `#${entry.target.id}`;
      link.classList.toggle('active', active);
    });
  });
}, { rootMargin: '-35% 0px -55% 0px' });

document.querySelectorAll('main section[id]').forEach((section) => sectionObserver.observe(section));

// Filter kategori menu.
filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const selectedFilter = button.dataset.filter;
    filterButtons.forEach((item) => item.classList.toggle('active', item === button));

    let visibleCount = 0;
    menuCards.forEach((card) => {
      const isVisible = selectedFilter === 'all' || card.dataset.category === selectedFilter;
      card.classList.toggle('is-hidden', !isVisible);
      if (isVisible) visibleCount += 1;
    });

    menuCount.textContent = `${String(visibleCount).padStart(2, '0')} ITEMS`;
  });
});

// Notifikasi kecil untuk aksi pengguna.
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2400);
}

// Data menu dibaca dari atribut setiap kartu agar mudah diperbarui di HTML.
function addToCart(card) {
  const { id, name, price } = card.dataset;
  const item = cart.get(id);

  if (item) {
    item.quantity += 1;
  } else {
    cart.set(id, { id, name, price: Number(price), quantity: 1 });
  }

  renderCart();
  showToast(`${name} ditambahkan ke pesanan.`);
}

document.querySelectorAll('.quick-add').forEach((button) => {
  button.addEventListener('click', () => addToCart(button.closest('.menu-card')));
});

function changeQuantity(id, amount) {
  const item = cart.get(id);
  if (!item) return;

  item.quantity += amount;
  if (item.quantity <= 0) cart.delete(id);
  renderCart();
}

function removeItem(id) {
  cart.delete(id);
  renderCart();
  showToast('Menu dihapus dari pesanan.');
}

function renderCart() {
  const items = [...cart.values()];
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  cartCountElement.textContent = String(totalQuantity);
  cartTotalElement.textContent = rupiah.format(totalPrice);
  checkoutButton.disabled = items.length === 0;

  if (items.length === 0) {
    cartItemsElement.innerHTML = `
      <div class="empty-cart">
        <span aria-hidden="true">☕</span>
        <h3>Your cup is empty.</h3>
        <p>Tambahkan menu favoritmu dan nikmati harimu.</p>
        <button class="button button-primary" id="browseMenu" type="button">Browse Menu</button>
      </div>`;

    document.getElementById('browseMenu').addEventListener('click', () => {
      closeCart();
      document.getElementById('menu').scrollIntoView({ behavior: 'smooth' });
    });
    return;
  }

  cartItemsElement.innerHTML = items.map((item) => `
    <article class="cart-row">
      <div>
        <h3>${escapeHTML(item.name)}</h3>
        <p>${rupiah.format(item.price)} / item</p>
        <div class="quantity-control" aria-label="Jumlah ${escapeHTML(item.name)}">
          <button type="button" data-action="decrease" data-id="${item.id}" aria-label="Kurangi ${escapeHTML(item.name)}">−</button>
          <span>${item.quantity}</span>
          <button type="button" data-action="increase" data-id="${item.id}" aria-label="Tambah ${escapeHTML(item.name)}">+</button>
        </div>
      </div>
      <div>
        <strong>${rupiah.format(item.price * item.quantity)}</strong>
        <button class="remove-item" type="button" data-action="remove" data-id="${item.id}" aria-label="Hapus ${escapeHTML(item.name)}">×</button>
      </div>
    </article>`).join('');
}

// Menghindari karakter khusus dari nama menu masuk sebagai HTML.
function escapeHTML(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  })[character]);
}

cartItemsElement.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const { action, id } = button.dataset;
  if (action === 'increase') changeQuantity(id, 1);
  if (action === 'decrease') changeQuantity(id, -1);
  if (action === 'remove') removeItem(id);
});

function openCart() {
  cartDrawer.classList.add('open');
  cartOverlay.classList.add('open');
  cartDrawer.setAttribute('aria-hidden', 'false');
  cartOverlay.setAttribute('aria-hidden', 'false');
  document.body.classList.add('no-scroll');
  cartClose.focus();
}

function closeCart() {
  cartDrawer.classList.remove('open');
  cartOverlay.classList.remove('open');
  cartDrawer.setAttribute('aria-hidden', 'true');
  cartOverlay.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('no-scroll');
}

cartOpen.addEventListener('click', openCart);
cartClose.addEventListener('click', closeCart);
cartOverlay.addEventListener('click', closeCart);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeCart();
});

// Tombol checkout hanya simulasi karena website tugas belum memakai sistem pembayaran.
checkoutButton.addEventListener('click', () => {
  if (cart.size === 0) return;
  const orderLines = [...cart.values()].map((item) => `${item.name} x${item.quantity}`).join(', ');
  showToast(`Pesanan demo: ${orderLines}`);
  cart.clear();
  renderCart();
  window.setTimeout(closeCart, 650);
});

// Form newsletter menampilkan konfirmasi demo dan tidak mengirim data ke server.
document.getElementById('newsletterForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const emailInput = document.getElementById('newsletterEmail');
  const message = document.getElementById('newsletterMessage');

  if (!emailInput.checkValidity()) {
    emailInput.reportValidity();
    return;
  }

  message.textContent = 'Thank you! You are on the JODEN list. ♡';
  emailInput.value = '';
});

// Tahun footer mengikuti tahun perangkat.
document.getElementById('currentYear').textContent = String(new Date().getFullYear());

// Animasi muncul ketika elemen masuk ke layar.
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal').forEach((element) => revealObserver.observe(element));
} else {
  document.querySelectorAll('.reveal').forEach((element) => element.classList.add('visible'));
}

renderCart();
