let allProducts = [];
let search = '';
let showOnlyLowStock = false;
let isNightWhite = false;
let editingProduct = null;

const productList = document.getElementById('productList');
const searchInput = document.getElementById('searchInput');
const filterLowBtn = document.getElementById('filterLowBtn');
const toggleThemeBtn = document.getElementById('toggleThemeBtn');
const newProductBtn = document.getElementById('newProductBtn');

const modalOverlay = document.getElementById('modalOverlay');
const modalTitle = document.getElementById('modalTitle');
const cancelModalBtn = document.getElementById('cancelModalBtn');
const saveModalBtn = document.getElementById('saveModalBtn');

const nameInput = document.getElementById('nameInput');
const categoryInput = document.getElementById('categoryInput');
const shelfInput = document.getElementById('shelfInput');
const quantityInput = document.getElementById('quantityInput');
const minQuantityInput = document.getElementById('minQuantityInput');
const priceInput = document.getElementById('priceInput');

const statTotalItems = document.getElementById('statTotalItems');
const statLowStock = document.getElementById('statLowStock');
const statTotalValue = document.getElementById('statTotalValue');

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(Number(value || 0));
}

function clearForm() {
  nameInput.value = '';
  categoryInput.value = '';
  shelfInput.value = '';
  quantityInput.value = '0';
  minQuantityInput.value = '0';
  priceInput.value = '';
  editingProduct = null;
}

function openModal(product = null) {
  if (product) {
    editingProduct = product;
    modalTitle.textContent = 'Editar produto';
    nameInput.value = product.name ?? '';
    categoryInput.value = product.category ?? '';
    shelfInput.value = product.shelf ?? '';
    quantityInput.value = String(product.quantity ?? 0);
    minQuantityInput.value = String(product.minQuantity ?? 0);
    priceInput.value = String(product.price ?? 0);
  } else {
    modalTitle.textContent = 'Novo produto';
    clearForm();
  }

  modalOverlay.classList.remove('hidden');
}

function closeModal() {
  modalOverlay.classList.add('hidden');
  clearForm();
}

function getFilteredProducts() {
  const normalized = search.trim().toLowerCase();

  return allProducts.filter((product) => {
    const matchesSearch =
      !normalized ||
      product.name.toLowerCase().includes(normalized) ||
      (product.category || '').toLowerCase().includes(normalized) ||
      (product.shelf || '').toLowerCase().includes(normalized);

    const matchesStock = !showOnlyLowStock || product.quantity <= product.minQuantity;

    return matchesSearch && matchesStock;
  });
}

function render() {
  const filtered = getFilteredProducts();
  const lowStock = allProducts.filter((p) => p.quantity <= p.minQuantity).length;
  const totalItems = allProducts.reduce((sum, p) => sum + Number(p.quantity || 0), 0);
  const totalValue = allProducts.reduce((sum, p) => sum + Number(p.quantity || 0) * Number(p.price || 0), 0);

  statTotalItems.textContent = String(totalItems);
  statLowStock.textContent = String(lowStock);
  statTotalValue.textContent = formatCurrency(totalValue);

  filterLowBtn.textContent = showOnlyLowStock ? 'Mostrando estoque baixo' : 'Filtrar estoque baixo';
  toggleThemeBtn.textContent = isNightWhite ? '☀️' : '🌙';

  if (!filtered.length) {
    productList.innerHTML = '<div class="empty-state">Nenhum produto encontrado.</div>';
    return;
  }

  productList.innerHTML = filtered
    .map((product) => {
      const isLowStock = product.quantity <= product.minQuantity;

      return `
        <article class="product-card">
          <div class="product-top">
            <div>
              <h3 class="product-title">${product.name}</h3>
              <p class="product-subtitle">${product.category || 'Sem categoria'} • Prateleira ${product.shelf || '--'}</p>
            </div>
            <span class="badge ${isLowStock ? 'warning' : 'ok'}">${isLowStock ? 'Estoque baixo' : 'Em dia'}</span>
          </div>

          <div class="product-grid">
            <div class="info-box"><div class="info-label">Preço</div><div class="info-value">${formatCurrency(product.price)}</div></div>
            <div class="info-box"><div class="info-label">Em estoque</div><div class="info-value">${product.quantity}</div></div>
            <div class="info-box"><div class="info-label">Mínimo</div><div class="info-value">${product.minQuantity}</div></div>
          </div>

          <div class="row-actions">
            <button class="btn btn-secondary" data-action="dec" data-id="${product.id}">Saída -1</button>
            <button class="btn btn-primary" data-action="inc" data-id="${product.id}">Entrada +1</button>
            <button class="btn btn-secondary" data-action="edit" data-id="${product.id}">Editar</button>
            <button class="btn btn-danger" data-action="delete" data-id="${product.id}">Excluir</button>
          </div>
        </article>
      `;
    })
    .join('');
}

async function loadProducts() {
  allProducts = await window.inventoryApi.getProducts();
  render();
}

productList.addEventListener('click', async (event) => {
  const target = event.target;
  const action = target?.dataset?.action;
  const id = Number(target?.dataset?.id);

  if (!action || !id) {
    return;
  }

  if (action === 'inc') {
    await window.inventoryApi.adjustProductQuantity(id, 1);
    await loadProducts();
    return;
  }

  if (action === 'dec') {
    await window.inventoryApi.adjustProductQuantity(id, -1);
    await loadProducts();
    return;
  }

  if (action === 'edit') {
    const product = allProducts.find((item) => item.id === id);
    openModal(product);
    return;
  }

  if (action === 'delete') {
    const canDelete = window.confirm('Deseja excluir este produto?');
    if (canDelete) {
      await window.inventoryApi.deleteProduct(id);
      await loadProducts();
    }
  }
});

searchInput.addEventListener('input', (event) => {
  search = event.target.value || '';
  render();
});

filterLowBtn.addEventListener('click', () => {
  showOnlyLowStock = !showOnlyLowStock;
  render();
});

toggleThemeBtn.addEventListener('click', () => {
  isNightWhite = !isNightWhite;
  document.body.classList.toggle('theme-night-white', isNightWhite);
  document.body.classList.toggle('theme-dark', !isNightWhite);
  render();
});

newProductBtn.addEventListener('click', () => openModal());
cancelModalBtn.addEventListener('click', () => closeModal());

saveModalBtn.addEventListener('click', async () => {
  const name = nameInput.value.trim();
  if (!name) {
    window.alert('Informe o nome do produto.');
    return;
  }

  const payload = {
    id: editingProduct?.id ?? null,
    name,
    category: categoryInput.value.trim(),
    shelf: shelfInput.value.trim().toUpperCase(),
    quantity: Number(quantityInput.value || 0),
    minQuantity: Number(minQuantityInput.value || 0),
    price: Number(priceInput.value || 0)
  };

  if (Number.isNaN(payload.price)) {
    window.alert('Digite um preço válido.');
    return;
  }

  await window.inventoryApi.saveProduct(payload);
  closeModal();
  await loadProducts();
});

modalOverlay.addEventListener('click', (event) => {
  if (event.target === modalOverlay) {
    closeModal();
  }
});

loadProducts();
