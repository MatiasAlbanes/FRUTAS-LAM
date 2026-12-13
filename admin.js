/**
 * FRUTAS LAM · LÓGICA DEL PANEL DE ADMINISTRACIÓN
 * Gestión simple e intuitiva de precios, gramajes, fotos, stock y negocio.
 */
(function () {
  'use strict';

  const Store = window.FrutasLamStore;
  if (!Store) {
    console.error('Falta cargar supabase-client.js antes de admin.js');
    return;
  }

  const adminState = {
    view: 'products',
    products: [],
    settings: { ...Store.DEFAULT_SETTINGS },
    searchQuery: '',
    categoryFilter: 'all',
    statusFilter: 'all',
    inlineEdits: new Map(), // id -> { packageTotalPrice?, retailTotal? }
    editingProductId: null,
    pendingPhotoFile: null,
    pendingPhotoPreviewUrl: '',
    wholesaleLabelCustom: false,
    retailLabelCustom: false,
    previewMode: 'mayorista',
    session: null,
    drawerReturnFocus: null,
    confirmResolver: null
  };

  // ===================================================================
  // UTILIDADES DE FORMATO Y DOM
  // ===================================================================
  const $ = (id) => document.getElementById(id);

  function formatARS(amount) {
    if (amount === null || amount === undefined || !Number.isFinite(Number(amount))) return '—';
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(Number(amount));
  }

  function normalizeSearch(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function showToast(message, type = 'default') {
    const container = $('adminToastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast-item${type === 'error' ? ' is-error' : type === 'success' ? ' is-success' : ''}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-6px)';
      setTimeout(() => toast.remove(), 220);
    }, 3400);
  }

  function confirmAction({ title, message, okLabel = 'Confirmar', danger = false }) {
    const dialog = $('confirmDialog');
    const titleEl = $('confirmTitle');
    const msgEl = $('confirmMessage');
    const okBtn = $('confirmOkBtn');
    const cancelBtn = $('confirmCancelBtn');
    if (!dialog) return Promise.resolve(window.confirm(message));

    titleEl.textContent = title;
    msgEl.textContent = message;
    okBtn.textContent = okLabel;
    okBtn.className = danger ? 'btn btn-danger' : 'btn btn-primary';

    return new Promise((resolve) => {
      const cleanup = (result) => {
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        dialog.removeEventListener('cancel', onCancel);
        if (dialog.open) dialog.close();
        resolve(result);
      };
      const onOk = () => cleanup(true);
      const onCancel = () => cleanup(false);

      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
      dialog.addEventListener('cancel', onCancel);
      dialog.showModal();
    });
  }

  function getAllCategories() {
    const set = new Set(Store.DEFAULT_CATEGORIES);
    adminState.products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return [...set];
  }

  function parseNumericInput(raw) {
    if (raw === '' || raw === null || raw === undefined) return null;
    const cleaned = String(raw).trim().replace(',', '.');
    const num = Number(cleaned);
    if (!Number.isFinite(num) || num < 0) return null;
    return Store.round2(num);
  }

  function unitShortRef(unit) {
    if (unit === 'g') return 'kg';
    if (unit === 'ml') return 'litro';
    return unit || 'kg';
  }

  function detectContainerType(label) {
    const lower = normalizeSearch(label);
    if (lower.includes('bolson')) return 'bolson';
    if (lower.includes('balde')) return 'balde';
    if (lower.includes('frasco')) return 'frasco';
    if (lower.includes('botella')) return 'botella';
    if (lower.includes('bidon')) return 'bidon';
    if (lower.includes('paquete')) return 'paquete';
    if (lower.includes('bolsa')) return 'bolsa';
    if (lower.includes('caja')) return 'caja';
    return 'granel';
  }

  function containerToPackageLabel(containerType) {
    const map = {
      caja: 'caja',
      bolson: 'bolsón',
      bolsa: 'bolsa',
      balde: 'balde',
      frasco: 'frasco',
      botella: 'botella',
      bidon: 'bidón',
      paquete: 'paquete',
      granel: 'presentación'
    };
    return map[containerType] || '';
  }

  // ===================================================================
  // ARRANQUE Y AUTENTICACIÓN
  // ===================================================================
  async function boot() {
    bindGlobalEvents();
    const configured = Store.isSupabaseConfigured();
    const cfg = Store.getConfig();

    if (configured) {
      const session = await Store.getValidSession();
      if (!session) {
        showAuthScreen(cfg.usingOverride);
        return;
      }
      adminState.session = session;
    }

    await enterAdminApp();
  }

  function showAuthScreen(hasLocalOverride) {
    $('adminApp').hidden = true;
    $('authScreen').hidden = false;
    $('loginError').hidden = true;
    $('resetOverrideFromLoginBtn').hidden = !hasLocalOverride;
    if (window.innerWidth > 768) {
      $('loginEmail')?.focus();
    }
  }

  async function enterAdminApp() {
    $('authScreen').hidden = true;
    $('adminApp').hidden = false;
    updateConnectionUI();
    await loadAllData();
    switchView(adminState.view);
  }

  function updateConnectionUI() {
    const configured = Store.isSupabaseConfigured();
    const cfg = Store.getConfig();
    const dot = $('connectionDot');
    const title = $('connectionTitle');
    const subtitle = $('connectionSubtitle');
    const mobileLabel = $('mobileConnectionLabel');
    const logoutBtn = $('logoutBtn');
    const mobileLogoutBtn = $('mobileLogoutBtn');
    const localBanner = $('localModeBanner');
    const sbBadge = $('sbStatusBadge');
    const sbDesc = $('sbStatusDescription');
    const seedBtn = $('seedSupabaseBtn');
    const resetLocalBtn = $('resetLocalBtn');
    const clearOverrideBtn = $('clearSbOverrideBtn');

    if (configured) {
      dot.classList.add('is-online');
      title.textContent = 'Supabase en vivo';
      subtitle.textContent = adminState.session?.user?.email
        ? `Usuario: ${Store.formatDisplayUser(adminState.session.user.email)}`
        : 'Sesión activa';
      mobileLabel.textContent = 'Conectado en vivo';
      logoutBtn.hidden = false;
      mobileLogoutBtn.hidden = false;
      localBanner.hidden = true;
      sbBadge.textContent = 'Conectado';
      sbBadge.classList.add('is-online');
      sbDesc.textContent = 'Todos los cambios de precios, productos y fotos se publican en vivo en la tienda online.';
      seedBtn.hidden = false;
      resetLocalBtn.hidden = true;
      clearOverrideBtn.hidden = !cfg.usingOverride;
    } else {
      dot.classList.remove('is-online');
      title.textContent = 'Modo prueba local';
      subtitle.textContent = 'Solo en este navegador';
      mobileLabel.textContent = 'Modo prueba local';
      logoutBtn.hidden = true;
      mobileLogoutBtn.hidden = true;
      localBanner.hidden = false;
      sbBadge.textContent = 'Modo local';
      sbBadge.classList.remove('is-online');
      sbDesc.textContent = 'Conectá tu proyecto gratuito de Supabase para publicar en vivo desde cualquier celular o PC.';
      seedBtn.hidden = true;
      resetLocalBtn.hidden = false;
      clearOverrideBtn.hidden = true;
    }

    if ($('sbUrlInput')) $('sbUrlInput').value = cfg.url || '';
    if ($('sbKeyInput')) $('sbKeyInput').value = cfg.anonKey || '';
  }

  async function loadAllData() {
    try {
      const [{ products }, settings] = await Promise.all([
        Store.fetchProducts({ includeInactive: true }),
        Store.fetchSettings()
      ]);
      adminState.products = products;
      adminState.settings = settings;
      adminState.inlineEdits.clear();
      updateUnsavedBar();

      const emptyCloudBanner = $('emptyCloudBanner');
      if (emptyCloudBanner) {
        emptyCloudBanner.hidden = !(Store.isSupabaseConfigured() && products.length === 0);
      }

      renderStats();
      renderCategoryFilters();
      renderProductsList();
      populateBulkControls();
      renderBulkPreview();
      fillSettingsForm();
    } catch (error) {
      showToast(error.message || 'No pudimos cargar el catálogo.', 'error');
    }
  }

  // ===================================================================
  // NAVEGACIÓN ENTRE VISTAS
  // ===================================================================
  function switchView(viewName) {
    adminState.view = viewName;
    document.querySelectorAll('.admin-view').forEach((sec) => {
      sec.hidden = sec.id !== `view-${viewName}`;
    });
    document.querySelectorAll('[data-view]').forEach((btn) => {
      const active = btn.dataset.view === viewName;
      btn.classList.toggle('active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    if (viewName === 'bulk') {
      populateBulkControls();
      renderBulkPreview();
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  // ===================================================================
  // VISTA 1: CATÁLOGO Y EDICIÓN RÁPIDA DE PRECIOS
  // ===================================================================
  function renderStats() {
    const all = adminState.products;
    const outOfStock = all.filter((p) => !p.inStock).length;
    const hiddenCount = all.filter((p) => !p.active).length;
    const noRetail = all.filter((p) => p.retailConsult || p.retailTotal === null || p.retailTotal === 0).length;

    $('statTotal').textContent = String(all.length);
    $('statOutOfStock').textContent = String(outOfStock);
    $('statHidden').textContent = String(hiddenCount);
    $('statNoRetail').textContent = String(noRetail);

    document.querySelectorAll('[data-status-filter]').forEach((btn) => {
      const active = btn.dataset.statusFilter === adminState.statusFilter;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function renderCategoryFilters() {
    const bar = $('categoryFilterBar');
    if (!bar) return;
    const categories = getAllCategories();
    if (adminState.categoryFilter !== 'all' && !categories.includes(adminState.categoryFilter)) {
      adminState.categoryFilter = 'all';
    }
    const items = ['all', ...categories];
    bar.innerHTML = items.map((cat) => {
      const label = cat === 'all' ? 'Todas' : cat;
      const active = adminState.categoryFilter === cat;
      return `<button type="button" class="cat-chip${active ? ' active' : ''}" data-cat="${Store.escapeHtml(cat)}" aria-pressed="${active}">${Store.escapeHtml(label)}</button>`;
    }).join('');
  }

  function getFilteredProducts() {
    const q = normalizeSearch(adminState.searchQuery.trim());
    return adminState.products.filter((p) => {
      if (adminState.categoryFilter !== 'all' && p.category !== adminState.categoryFilter) {
        return false;
      }
      if (adminState.statusFilter === 'out_of_stock' && p.inStock) return false;
      if (adminState.statusFilter === 'hidden' && p.active) return false;
      if (adminState.statusFilter === 'no_retail' && !(p.retailConsult || p.retailTotal === null || p.retailTotal === 0)) {
        return false;
      }
      if (!q) return true;
      return (
        normalizeSearch(p.name).includes(q) ||
        normalizeSearch(p.category).includes(q) ||
        normalizeSearch(p.packageUnit).includes(q) ||
        normalizeSearch(p.retailPresentation).includes(q) ||
        normalizeSearch(p.badge).includes(q)
      );
    });
  }

  function buildWholesaleRefText(product, totalValue) {
    if (product.wholesaleConsult || totalValue === null) return 'Se consulta por WhatsApp';
    const perUnit = Store.computeWholesaleUnitPrice(totalValue, product.packageKg, product.unit);
    return `${formatARS(perUnit)} / ${unitShortRef(product.unit)}`;
  }

  function buildRetailRefText(product, totalValue) {
    if (product.retailConsult || totalValue === null) return 'Se consulta por WhatsApp';
    if (totalValue === 0) return 'Sin precio cargado ($0)';
    if (product.retailUnit === 'g' || product.retailUnit === 'ml') {
      const perBase = Store.computeRetailUnitPrice(totalValue, product.retailQuantity, product.retailUnit);
      return `Ref: ${formatARS(perBase)} / ${unitShortRef(product.retailUnit)}`;
    }
    if (product.retailQuantity !== 1) {
      const perUnit = Store.computeRetailUnitPrice(totalValue, product.retailQuantity, product.retailUnit);
      return `${formatARS(perUnit)} / ${product.retailUnit}`;
    }
    return `Por ${product.retailPresentation}`;
  }

  function renderProductsList() {
    const container = $('productsList');
    const emptyBox = $('adminEmptyState');
    if (!container) return;

    const list = getFilteredProducts();
    if (!list.length) {
      container.innerHTML = '';
      emptyBox.hidden = false;
      return;
    }

    emptyBox.hidden = true;
    container.innerHTML = list.map((p) => {
      const draft = adminState.inlineEdits.get(p.id) || {};
      const hasDraft = Boolean(adminState.inlineEdits.has(p.id));
      const wTotal = draft.packageTotalPrice !== undefined ? draft.packageTotalPrice : p.packageTotalPrice;
      const rTotal = draft.retailTotal !== undefined ? draft.retailTotal : p.retailTotal;
      const wChanged = draft.packageTotalPrice !== undefined;
      const rChanged = draft.retailTotal !== undefined;

      const thumbHtml = p.image
        ? `<img src="${Store.escapeHtml(p.image)}" alt="" loading="lazy" width="52" height="52">`
        : `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`;

      const statusTags = [
        `<span class="pill-tag pill-tag-muted">${Store.escapeHtml(p.category)}</span>`,
        p.badge ? `<span class="pill-tag pill-tag-olive">${Store.escapeHtml(p.badge)}</span>` : '',
        !p.active ? `<span class="pill-tag pill-tag-warn">Oculto</span>` : '',
        !p.inStock ? `<span class="pill-tag pill-tag-danger">Sin stock</span>` : ''
      ].filter(Boolean).join('');

      const wholesaleCell = p.wholesaleConsult
        ? `<span class="consult-chip-inline">Consultar precio</span>`
        : `<div class="inline-price-wrap">
             <span>$</span>
             <input type="number" step="0.01" min="0" inputmode="decimal"
               class="inline-price-input${wChanged ? ' is-changed' : ''}"
               data-inline-field="packageTotalPrice"
               data-id="${Store.escapeHtml(p.id)}"
               value="${wTotal ?? ''}"
               aria-label="Precio mayorista de ${Store.escapeHtml(p.name)} (${Store.escapeHtml(p.packageUnit)})">
           </div>`;

      const retailCell = p.retailConsult
        ? `<span class="consult-chip-inline">Consultar precio</span>`
        : `<div class="inline-price-wrap">
             <span>$</span>
             <input type="number" step="0.01" min="0" inputmode="decimal"
               class="inline-price-input${rChanged ? ' is-changed' : ''}"
               data-inline-field="retailTotal"
               data-id="${Store.escapeHtml(p.id)}"
               value="${rTotal ?? ''}"
               aria-label="Precio minorista de ${Store.escapeHtml(p.name)} (${Store.escapeHtml(p.retailPresentation)})">
           </div>`;

      return `
        <article class="product-row${hasDraft ? ' is-dirty' : ''}${!p.active ? ' is-hidden-product' : ''}" data-row-id="${Store.escapeHtml(p.id)}">
          <div class="row-identity">
            <button type="button" class="row-thumb-btn" data-action="edit" data-id="${Store.escapeHtml(p.id)}" aria-label="Editar foto y datos de ${Store.escapeHtml(p.name)}">
              ${thumbHtml}
            </button>
            <div class="row-meta">
              <button type="button" class="row-name" data-action="edit" data-id="${Store.escapeHtml(p.id)}">${Store.escapeHtml(p.name)}</button>
              <div class="row-tags">${statusTags}</div>
            </div>
          </div>

          <div class="row-price-cell">
            <span class="price-cell-mobile-label">Mayorista</span>
            <span class="price-pres-label">${Store.escapeHtml(p.packageUnit)}</span>
            ${wholesaleCell}
            <span class="price-unit-ref" data-ref-w="${Store.escapeHtml(p.id)}">${Store.escapeHtml(buildWholesaleRefText(p, wTotal))}</span>
          </div>

          <div class="row-price-cell">
            <span class="price-cell-mobile-label">Minorista</span>
            <span class="price-pres-label">${Store.escapeHtml(p.retailPresentation)}</span>
            ${retailCell}
            <span class="price-unit-ref" data-ref-r="${Store.escapeHtml(p.id)}">${Store.escapeHtml(buildRetailRefText(p, rTotal))}</span>
          </div>

          <div class="row-stock-cell">
            <label class="stock-toggle" title="Cambiar disponibilidad de stock">
              <input type="checkbox" data-action="toggle-stock" data-id="${Store.escapeHtml(p.id)}" ${p.inStock ? 'checked' : ''}>
              <span class="switch-track" aria-hidden="true"></span>
              <span>${p.inStock ? 'Sí' : 'No'}</span>
            </label>
          </div>

          <div class="row-actions">
            <button type="button" class="btn-row-icon" data-action="edit" data-id="${Store.escapeHtml(p.id)}" title="Editar ficha completa" aria-label="Editar ${Store.escapeHtml(p.name)}">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
              </svg>
            </button>
            <button type="button" class="btn-row-icon" data-action="duplicate" data-id="${Store.escapeHtml(p.id)}" title="Duplicar producto" aria-label="Duplicar ${Store.escapeHtml(p.name)}">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
              </svg>
            </button>
            <button type="button" class="btn-row-icon" data-action="toggle-active" data-id="${Store.escapeHtml(p.id)}" title="${p.active ? 'Ocultar de la tienda' : 'Mostrar en la tienda'}" aria-label="${p.active ? 'Ocultar' : 'Mostrar'} ${Store.escapeHtml(p.name)}">
              ${p.active
                ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>'
                : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'}
            </button>
            <button type="button" class="btn-row-icon danger" data-action="delete" data-id="${Store.escapeHtml(p.id)}" title="Eliminar producto" aria-label="Eliminar ${Store.escapeHtml(p.name)}">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>
              </svg>
            </button>
          </div>
        </article>
      `;
    }).join('');
  }

  function handleInlinePriceInput(input) {
    const id = input.dataset.id;
    const field = input.dataset.inlineField;
    const product = adminState.products.find((p) => p.id === id);
    if (!product) return;

    const newValue = parseNumericInput(input.value);
    const originalValue = product[field];
    const currentDraft = { ...(adminState.inlineEdits.get(id) || {}) };

    if (newValue === originalValue) {
      delete currentDraft[field];
    } else if (newValue !== null) {
      currentDraft[field] = newValue;
    }

    if (Object.keys(currentDraft).length > 0) {
      adminState.inlineEdits.set(id, currentDraft);
    } else {
      adminState.inlineEdits.delete(id);
    }

    const row = input.closest('.product-row');
    if (row) row.classList.toggle('is-dirty', adminState.inlineEdits.has(id));
    input.classList.toggle('is-changed', currentDraft[field] !== undefined);

    if (field === 'packageTotalPrice') {
      const refEl = document.querySelector(`[data-ref-w="${CSS.escape(id)}"]`);
      if (refEl) refEl.textContent = buildWholesaleRefText(product, newValue);
    } else {
      const refEl = document.querySelector(`[data-ref-r="${CSS.escape(id)}"]`);
      if (refEl) refEl.textContent = buildRetailRefText(product, newValue);
    }

    updateUnsavedBar();
  }

  function updateUnsavedBar() {
    const bar = $('unsavedBar');
    const countText = $('unsavedCountText');
    if (!bar) return;
    const count = adminState.inlineEdits.size;
    bar.hidden = count === 0;
    if (count > 0) {
      countText.textContent = count === 1 ? '1 producto con precio modificado' : `${count} productos con precios modificados`;
    }
  }

  async function saveInlineEdits() {
    if (!adminState.inlineEdits.size) return;
    const btn = $('saveInlineBtn');
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Guardando…';

    try {
      const toSave = [];
      adminState.inlineEdits.forEach((changes, id) => {
        const product = adminState.products.find((p) => p.id === id);
        if (!product) return;
        const updated = { ...product };
        if (changes.packageTotalPrice !== undefined) {
          updated.packageTotalPrice = changes.packageTotalPrice;
          updated.pricePerKg = Store.computeWholesaleUnitPrice(changes.packageTotalPrice, updated.packageKg, updated.unit);
        }
        if (changes.retailTotal !== undefined) {
          updated.retailTotal = changes.retailTotal;
          updated.retailPrice = Store.computeRetailUnitPrice(changes.retailTotal, updated.retailQuantity, updated.retailUnit);
        }
        toSave.push(Store.normalizeProduct(updated));
      });

      await Store.saveProductsBatch(toSave);
      const savedById = new Map(toSave.map((p) => [p.id, p]));
      adminState.products = adminState.products.map((p) => savedById.get(p.id) || p);
      adminState.inlineEdits.clear();
      updateUnsavedBar();
      renderStats();
      renderProductsList();
      showToast(`Listo: actualizamos ${toSave.length} ${toSave.length === 1 ? 'producto' : 'productos'}.`, 'success');
    } catch (error) {
      showToast(error.message || 'No pudimos guardar los precios.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  }

  async function quickToggleStock(id, checked) {
    const product = adminState.products.find((p) => p.id === id);
    if (!product) return;
    const prev = product.inStock;
    product.inStock = checked;
    renderStats();
    renderProductsList();
    try {
      await Store.saveProduct(product);
      showToast(checked ? `${product.name}: en stock.` : `${product.name}: marcado sin stock.`, 'success');
    } catch (error) {
      product.inStock = prev;
      renderStats();
      renderProductsList();
      showToast(error.message || 'No pudimos actualizar el stock.', 'error');
    }
  }

  async function quickToggleActive(id) {
    const product = adminState.products.find((p) => p.id === id);
    if (!product) return;
    const prev = product.active;
    product.active = !prev;
    renderStats();
    renderProductsList();
    try {
      await Store.saveProduct(product);
      showToast(product.active ? `${product.name} ahora es visible en la tienda.` : `${product.name} se ocultó de la tienda.`, 'success');
    } catch (error) {
      product.active = prev;
      renderStats();
      renderProductsList();
      showToast(error.message || 'No pudimos cambiar la visibilidad.', 'error');
    }
  }

  async function handleDeleteProduct(id) {
    const product = adminState.products.find((p) => p.id === id);
    if (!product) return;
    const confirmed = await confirmAction({
      title: '¿Eliminar este producto?',
      message: `Se va a borrar "${product.name}" del catálogo. Si solo te quedaste sin mercadería por unos días, te conviene marcarlo "Sin stock" u "Ocultarlo" en vez de eliminarlo.`,
      okLabel: 'Sí, eliminar',
      danger: true
    });
    if (!confirmed) return;

    try {
      await Store.deleteProduct(id);
      adminState.products = adminState.products.filter((p) => p.id !== id);
      adminState.inlineEdits.delete(id);
      updateUnsavedBar();
      renderStats();
      renderCategoryFilters();
      renderProductsList();
      closeProductDrawer();
      showToast(`"${product.name}" eliminado.`, 'success');
    } catch (error) {
      showToast(error.message || 'No pudimos eliminar el producto.', 'error');
    }
  }

  // ===================================================================
  // DRAWER: CREAR / EDITAR PRODUCTO
  // ===================================================================
  function populateCategorySelect(selectedCategory) {
    const select = $('prodCategory');
    const categories = getAllCategories();
    select.innerHTML = categories.map((c) =>
      `<option value="${Store.escapeHtml(c)}">${Store.escapeHtml(c)}</option>`
    ).join('') + `<option value="__new__">+ Crear nueva categoría…</option>`;

    if (selectedCategory && categories.includes(selectedCategory)) {
      select.value = selectedCategory;
      $('newCategoryWrap').hidden = true;
    } else if (selectedCategory) {
      select.value = '__new__';
      $('newCategoryWrap').hidden = false;
      $('prodNewCategory').value = selectedCategory;
    } else {
      select.value = categories[0] || 'Frutos secos varios';
      $('newCategoryWrap').hidden = true;
    }
  }

  function clearPendingPhoto() {
    if (adminState.pendingPhotoPreviewUrl && adminState.pendingPhotoPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(adminState.pendingPhotoPreviewUrl);
    }
    adminState.pendingPhotoFile = null;
    adminState.pendingPhotoPreviewUrl = '';
    $('prodPhotoInput').value = '';
  }

  function updatePhotoPreviewUI(src, statusHint) {
    const img = $('prodPhotoPreview');
    const placeholder = $('photoPlaceholder');
    const frame = $('photoPreviewFrame');
    const removeBtn = $('removePhotoBtn');
    const triggerLabel = $('photoTriggerLabel');

    if (src) {
      img.src = src;
      img.hidden = false;
      placeholder.hidden = true;
      frame.classList.add('has-photo');
      removeBtn.hidden = false;
      triggerLabel.textContent = 'Cambiar foto';
    } else {
      img.removeAttribute('src');
      img.hidden = true;
      placeholder.hidden = false;
      frame.classList.remove('has-photo');
      removeBtn.hidden = true;
      triggerLabel.textContent = 'Elegir foto desde galería o PC';
    }
    if (statusHint) {
      $('photoStatusText').textContent = statusHint;
    }
  }

  function openProductDrawer(product = null, { duplicate = false } = {}) {
    adminState.drawerReturnFocus = document.activeElement;
    clearPendingPhoto();

    const isEdit = Boolean(product && !duplicate);
    adminState.editingProductId = isEdit ? product.id : null;
    adminState.wholesaleLabelCustom = isEdit;
    adminState.retailLabelCustom = isEdit;
    adminState.previewMode = 'mayorista';

    $('productModalTitle').textContent = isEdit
      ? 'Editar producto'
      : duplicate
      ? 'Duplicar producto'
      : 'Agregar nuevo producto';
    $('productModalSubtitle').textContent = isEdit
      ? `Modificando "${product.name}"`
      : 'Cargá la foto, los gramajes y los precios mayorista y minorista.';
    $('deleteFromModalBtn').hidden = !isEdit;
    $('errProdName').hidden = true;
    $('prodName').classList.remove('is-invalid');
    $('photoUrlFieldWrap').hidden = true;

    const base = product
      ? Store.normalizeProduct(product)
      : Store.normalizeProduct({
          id: '',
          name: '',
          category: adminState.categoryFilter !== 'all' ? adminState.categoryFilter : 'Frutos secos varios',
          badge: '',
          description: '',
          image: '',
          active: true,
          inStock: true,
          sortOrder: adminState.products.length + 1,
          unit: 'kg',
          packageKg: 10,
          packageUnit: 'Caja x 10 kg',
          packageTotalPrice: null,
          pricePerKg: null,
          wholesaleConsult: false,
          retailQuantity: 250,
          retailUnit: 'g',
          retailPresentation: 'Bolsa x 250 g',
          retailTotal: null,
          retailPrice: null,
          retailConsult: false
        });

    $('prodId').value = isEdit ? base.id : '';
    $('prodSortOrder').value = String(isEdit ? base.sortOrder : adminState.products.length + 1);
    $('prodName').value = duplicate ? `${base.name} (copia)` : base.name;
    populateCategorySelect(base.category);
    $('prodBadge').value = base.badge || '';
    $('prodDescription').value = base.description || '';
    $('prodActive').checked = base.active !== false;
    $('prodInStock').checked = base.inStock !== false;
    $('prodImageUrl').value = base.image || '';

    updatePhotoPreviewUI(
      base.image || '',
      base.image
        ? 'Foto actual cargada. Podés subir una nueva para reemplazarla.'
        : 'Se optimiza automáticamente para cargar rápido en el celular (JPG, PNG o WebP).'
    );

    // Mayorista
    $('prodWholesaleConsult').checked = Boolean(base.wholesaleConsult);
    $('prodWholesaleContainer').value = detectContainerType(base.packageUnit);
    $('prodPackageKg').value = base.packageKg ?? 10;
    $('prodUnit').value = base.unit || 'kg';
    $('prodPackageUnit').value = base.packageUnit || 'Caja x 10 kg';
    $('prodPackageTotalPrice').value = base.packageTotalPrice ?? '';
    $('prodPricePerKg').value = base.pricePerKg ?? '';

    // Minorista
    $('prodRetailConsult').checked = Boolean(base.retailConsult);
    $('prodRetailContainer').value = detectContainerType(base.retailPresentation);
    $('prodRetailQuantity').value = base.retailQuantity ?? 1;
    $('prodRetailUnit').value = base.retailUnit || 'kg';
    $('prodRetailPresentation').value = base.retailPresentation || '1 kg';
    $('prodRetailTotal').value = base.retailTotal ?? '';

    syncDrawerCalculatedUI();

    $('productModalBackdrop').hidden = false;
    $('productModal').hidden = false;
    document.body.style.overflow = 'hidden';

    if (window.innerWidth > 768) {
      $('prodName').focus();
    }
  }

  function closeProductDrawer() {
    if ($('productModal').hidden) return;
    clearPendingPhoto();
    $('productModalBackdrop').hidden = true;
    $('productModal').hidden = true;
    document.body.style.overflow = '';
    adminState.drawerReturnFocus?.focus?.();
  }

  function readFormDraftProduct() {
    const name = $('prodName').value.trim();
    const selectedCat = $('prodCategory').value;
    const category = selectedCat === '__new__'
      ? ($('prodNewCategory').value.trim() || 'Frutos secos varios')
      : selectedCat;

    const unit = $('prodUnit').value || 'kg';
    const packageKg = Math.max(0.01, Number($('prodPackageKg').value) || 1);
    const wholesaleContainer = $('prodWholesaleContainer').value;
    const packageUnit = $('prodPackageUnit').value.trim() || Store.defaultPresentationLabel(wholesaleContainer, packageKg, unit);
    const wholesaleConsult = $('prodWholesaleConsult').checked;
    const packageTotalPrice = wholesaleConsult ? null : parseNumericInput($('prodPackageTotalPrice').value);
    const pricePerKg = wholesaleConsult
      ? null
      : (packageTotalPrice !== null ? Store.computeWholesaleUnitPrice(packageTotalPrice, packageKg, unit) : parseNumericInput($('prodPricePerKg').value));

    const retailUnit = $('prodRetailUnit').value || 'kg';
    const retailQuantity = Math.max(0.01, Number($('prodRetailQuantity').value) || 1);
    const retailContainer = $('prodRetailContainer').value;
    const retailPresentation = $('prodRetailPresentation').value.trim() || Store.defaultPresentationLabel(retailContainer, retailQuantity, retailUnit);
    const retailConsult = $('prodRetailConsult').checked;
    const retailTotal = retailConsult ? null : parseNumericInput($('prodRetailTotal').value);
    const retailPrice = retailConsult
      ? null
      : (retailTotal !== null ? Store.computeRetailUnitPrice(retailTotal, retailQuantity, retailUnit) : null);

    let id = $('prodId').value.trim();
    if (!id) {
      const baseSlug = Store.slugify(name);
      id = baseSlug;
      let suffix = 2;
      while (adminState.products.some((p) => p.id === id)) {
        id = `${baseSlug}-${suffix++}`;
      }
    }

    const existingProd = id ? adminState.products.find((p) => p.id === id) : null;

    return Store.normalizeProduct({
      id,
      name,
      category,
      badge: $('prodBadge').value.trim(),
      description: $('prodDescription').value.trim(),
      contains: existingProd?.contains || '',
      image: adminState.pendingPhotoPreviewUrl || $('prodImageUrl').value.trim(),
      active: $('prodActive').checked,
      inStock: $('prodInStock').checked,
      sortOrder: Number($('prodSortOrder').value) || (adminState.products.length + 1),
      unit,
      packageKg,
      packageUnit,
      wholesalePackageLabel: containerToPackageLabel(wholesaleContainer),
      pricePerKg,
      packageTotalPrice,
      wholesaleConsult,
      retailQuantity,
      retailUnit,
      retailPresentation,
      retailPrice,
      retailTotal,
      retailConsult
    });
  }

  function syncDrawerCalculatedUI() {
    const wConsult = $('prodWholesaleConsult').checked;
    const rConsult = $('prodRetailConsult').checked;
    $('wholesalePriceFields').hidden = wConsult;
    $('retailPriceFieldWrap').hidden = rConsult;

    const unit = $('prodUnit').value || 'kg';
    $('wholesaleUnitRef').textContent = unitShortRef(unit);

    const draft = readFormDraftProduct();

    // Resumen mayorista
    const wSummary = $('wholesaleCalcSummary');
    if (draft.wholesaleConsult) {
      wSummary.innerHTML = `En la tienda mayorista se verá: <strong>Consultar precio</strong> (${Store.escapeHtml(draft.packageUnit)}) con botón directo a WhatsApp.`;
    } else if (draft.packageTotalPrice !== null) {
      wSummary.innerHTML = `Así lo ve el cliente mayorista: <strong>${formatARS(draft.pricePerKg)} / ${Store.escapeHtml(unitShortRef(draft.unit))}</strong> · ${Store.escapeHtml(draft.packageUnit)} · Total: <strong>${formatARS(draft.packageTotalPrice)}</strong>.`;
    } else {
      wSummary.textContent = 'Ingresá el precio total de la presentación o el precio por unidad para ver el cálculo.';
    }

    // Resumen minorista
    const rSummary = $('retailCalcSummary');
    if (draft.retailConsult) {
      rSummary.innerHTML = `En la tienda minorista se verá: <strong>Consultar precio</strong> (${Store.escapeHtml(draft.retailPresentation)}) con botón directo a WhatsApp.`;
    } else if (draft.retailTotal !== null && draft.retailTotal > 0) {
      const refExtra = (draft.retailUnit === 'g' || draft.retailUnit === 'ml')
        ? ` Equivale a <strong>${formatARS(draft.retailPrice)} / ${Store.escapeHtml(unitShortRef(draft.retailUnit))}</strong>.`
        : '';
      rSummary.innerHTML = `Así lo ve el cliente minorista: <strong>${formatARS(draft.retailTotal)}</strong> por <strong>${Store.escapeHtml(draft.retailPresentation)}</strong>.${refExtra}`;
    } else {
      rSummary.textContent = 'Cargá cuánto cuesta esa presentación minorista (o marcá "Consultar precio" si todavía no la vendés en minorista).';
    }

    renderLiveCardPreview(draft);
  }

  function renderLiveCardPreview(draft) {
    const container = $('liveCardPreview');
    if (!container) return;

    document.querySelectorAll('[data-preview-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.previewMode === adminState.previewMode);
    });

    const isMay = adminState.previewMode === 'mayorista';
    const displayName = draft.name || 'Nombre del producto';
    const mediaHtml = draft.image
      ? `<img src="${Store.escapeHtml(draft.image)}" alt="">`
      : `<div style="height:100%;display:grid;place-items:center;color:#7c7066;font-size:.82rem;font-weight:600">Sin foto</div>`;

    const badgeHtml = !draft.inStock
      ? `<span class="store-card-sample-badge out">Sin stock</span>`
      : draft.badge
      ? `<span class="store-card-sample-badge">${Store.escapeHtml(draft.badge)}</span>`
      : '';

    let priceBlock = '';
    if (isMay) {
      if (draft.wholesaleConsult || draft.packageTotalPrice === null) {
        priceBlock = `<div class="store-card-sample-price">Consultar precio</div>
                      <div class="store-card-sample-sub">${Store.escapeHtml(draft.packageUnit)}</div>`;
      } else {
        priceBlock = `<div><span class="store-card-sample-price">${formatARS(draft.pricePerKg)}</span> <span class="store-card-sample-unit">/ ${Store.escapeHtml(unitShortRef(draft.unit))}</span></div>
                      <div class="store-card-sample-sub"><strong>${Store.escapeHtml(draft.packageUnit)}</strong> · Total: <strong>${formatARS(draft.packageTotalPrice)}</strong></div>`;
      }
    } else {
      if (draft.retailConsult || draft.retailTotal === null) {
        priceBlock = `<div class="store-card-sample-price">Consultar precio</div>
                      <div class="store-card-sample-sub">${Store.escapeHtml(draft.retailPresentation)}</div>`;
      } else {
        const unitLabel = (draft.retailUnit === 'g' || draft.retailUnit === 'ml')
          ? `${Store.formatQuantity(draft.retailQuantity)} ${draft.retailUnit}`
          : draft.retailUnit;
        const refLine = (draft.retailUnit === 'g' || draft.retailUnit === 'ml') && draft.retailTotal > 0
          ? ` · Ref: ${formatARS(draft.retailPrice)} / ${unitShortRef(draft.retailUnit)}`
          : '';
        priceBlock = `<div><span class="store-card-sample-price">${formatARS(draft.retailTotal)}</span> <span class="store-card-sample-unit">/ ${Store.escapeHtml(unitLabel)}</span></div>
                      <div class="store-card-sample-sub"><strong>${Store.escapeHtml(draft.retailPresentation)}</strong>${Store.escapeHtml(refLine)}</div>`;
      }
    }

    container.innerHTML = `
      <div class="store-card-sample">
        <div class="store-card-sample-media">
          ${mediaHtml}
          ${badgeHtml}
        </div>
        <div class="store-card-sample-body">
          <h4>${Store.escapeHtml(displayName)}</h4>
          ${priceBlock}
        </div>
      </div>
    `;
  }

  async function handlePhotoSelected(file) {
    if (!file) return;
    $('photoStatusText').textContent = 'Optimizando imagen…';
    try {
      const compressed = await Store.compressImage(file, 1000, 0.84);
      clearPendingPhoto();
      adminState.pendingPhotoFile = file;
      adminState.pendingPhotoPreviewUrl = URL.createObjectURL(compressed.blob);
      const sizeKB = Math.max(1, Math.round(compressed.blob.size / 1024));
      updatePhotoPreviewUI(
        adminState.pendingPhotoPreviewUrl,
        `Foto lista para subir (${sizeKB} KB · ${compressed.width}×${compressed.height} px).`
      );
      syncDrawerCalculatedUI();
    } catch (error) {
      $('photoStatusText').textContent = error.message || 'No pudimos leer esa imagen.';
      showToast(error.message || 'No pudimos leer esa imagen.', 'error');
    }
  }

  async function handleProductFormSubmit(event) {
    event.preventDefault();
    const nameInput = $('prodName');
    const errName = $('errProdName');
    const name = nameInput.value.trim();

    if (!name) {
      errName.textContent = 'Escribí el nombre del producto antes de guardar.';
      errName.hidden = false;
      nameInput.classList.add('is-invalid');
      nameInput.focus();
      return;
    }
    errName.hidden = true;
    nameInput.classList.remove('is-invalid');

    const saveBtn = $('saveProductBtn');
    const originalLabel = saveBtn.textContent;
    saveBtn.disabled = true;
    saveBtn.textContent = adminState.pendingPhotoFile ? 'Subiendo foto y guardando…' : 'Guardando…';

    try {
      const draft = readFormDraftProduct();

      if (adminState.pendingPhotoFile) {
        const uploaded = await Store.uploadProductImage(adminState.pendingPhotoFile, draft.id || draft.name);
        draft.image = uploaded.url;
      } else {
        draft.image = $('prodImageUrl').value.trim();
      }

      const saved = await Store.saveProduct(draft);
      const idx = adminState.products.findIndex((p) => p.id === saved.id);
      if (idx >= 0) {
        adminState.products[idx] = saved;
      } else {
        adminState.products.unshift(saved);
      }

      adminState.inlineEdits.delete(saved.id);
      updateUnsavedBar();
      renderStats();
      renderCategoryFilters();
      renderProductsList();
      closeProductDrawer();

      if ($('emptyCloudBanner')) $('emptyCloudBanner').hidden = true;
      showToast(`"${saved.name}" guardado correctamente.`, 'success');
    } catch (error) {
      showToast(error.message || 'No pudimos guardar el producto.', 'error');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = originalLabel;
    }
  }

  // ===================================================================
  // VISTA 2: AUMENTO MASIVO POR PORCENTAJE
  // ===================================================================
  function populateBulkControls() {
    const select = $('bulkCategory');
    if (!select) return;
    const prev = select.value || 'all';
    const categories = getAllCategories();
    select.innerHTML = `<option value="all">Toda la tienda (${adminState.products.length} productos)</option>` +
      categories.map((c) => {
        const count = adminState.products.filter((p) => p.category === c).length;
        return `<option value="${Store.escapeHtml(c)}">${Store.escapeHtml(c)} (${count})</option>`;
      }).join('');
    if ([...select.options].some((o) => o.value === prev)) select.value = prev;
  }

  function applyPercentAndRound(value, percent, rounding) {
    if (value === null || value === undefined || value <= 0) return value;
    const raw = value * (1 + percent / 100);
    if (raw <= 0) return 0;
    if (rounding > 0) {
      return Math.max(rounding, Math.round(raw / rounding) * rounding);
    }
    return Store.round2(raw);
  }

  function computeBulkPlan() {
    const category = $('bulkCategory').value || 'all';
    const target = $('bulkTarget').value || 'both';
    const percent = Number($('bulkPercent').value);
    const rounding = Number($('bulkRounding').value) || 0;

    if (!Number.isFinite(percent) || percent === 0) {
      return [];
    }

    const plan = [];
    adminState.products.forEach((p) => {
      if (category !== 'all' && p.category !== category) return;

      const updateW = (target === 'both' || target === 'wholesale') && !p.wholesaleConsult && p.packageTotalPrice > 0;
      const updateR = (target === 'both' || target === 'retail') && !p.retailConsult && p.retailTotal > 0;
      if (!updateW && !updateR) return;

      const nextW = updateW ? applyPercentAndRound(p.packageTotalPrice, percent, rounding) : p.packageTotalPrice;
      const nextR = updateR ? applyPercentAndRound(p.retailTotal, percent, rounding) : p.retailTotal;

      if (nextW === p.packageTotalPrice && nextR === p.retailTotal) return;

      plan.push({
        product: p,
        updateW,
        updateR,
        oldW: p.packageTotalPrice,
        newW: nextW,
        oldR: p.retailTotal,
        newR: nextR
      });
    });
    return plan;
  }

  function renderBulkPreview() {
    const tbody = $('bulkPreviewBody');
    const badge = $('bulkAffectedBadge');
    const applyBtn = $('applyBulkBtn');
    if (!tbody) return;

    const plan = computeBulkPlan();
    badge.textContent = `${plan.length} ${plan.length === 1 ? 'producto' : 'productos'}`;
    applyBtn.disabled = plan.length === 0;
    applyBtn.textContent = plan.length
      ? `Aplicar ajuste a ${plan.length} ${plan.length === 1 ? 'producto' : 'productos'}`
      : 'Sin cambios para aplicar';

    if (!plan.length) {
      tbody.innerHTML = `<tr><td colspan="3" style="text-align:center;padding:28px;color:#6f6359">Elegí un porcentaje distinto de 0 o una categoría con precios cargados.</td></tr>`;
      return;
    }

    tbody.innerHTML = plan.map((item) => {
      const wCell = item.updateW
        ? `<span class="price-diff"><span class="price-old">${formatARS(item.oldW)}</span><span class="price-new">${formatARS(item.newW)}</span></span>`
        : `<span style="color:#6f6359">${item.oldW > 0 ? formatARS(item.oldW) : 'Sin cambio'}</span>`;
      const rCell = item.updateR
        ? `<span class="price-diff"><span class="price-old">${formatARS(item.oldR)}</span><span class="price-new">${formatARS(item.newR)}</span></span>`
        : `<span style="color:#6f6359">${item.oldR > 0 ? formatARS(item.oldR) : 'Sin cambio'}</span>`;

      return `
        <tr>
          <td>
            <strong>${Store.escapeHtml(item.product.name)}</strong><br>
            <span style="font-size:.75rem;color:#6f6359">${Store.escapeHtml(item.product.category)}</span>
          </td>
          <td>${wCell}</td>
          <td>${rCell}</td>
        </tr>
      `;
    }).join('');
  }

  async function handleBulkSubmit(event) {
    event.preventDefault();
    const plan = computeBulkPlan();
    if (!plan.length) return;

    const percent = Number($('bulkPercent').value);
    const sign = percent > 0 ? '+' : '';
    const confirmed = await confirmAction({
      title: `¿Aplicar ${sign}${percent}% a ${plan.length} productos?`,
      message: 'Los nuevos precios se van a guardar y publicar inmediatamente en la tienda.',
      okLabel: 'Sí, aplicar ajuste'
    });
    if (!confirmed) return;

    const btn = $('applyBulkBtn');
    btn.disabled = true;
    btn.textContent = 'Actualizando precios…';

    try {
      const updatedProducts = plan.map((item) => {
        const next = { ...item.product };
        if (item.updateW) {
          next.packageTotalPrice = item.newW;
          next.pricePerKg = Store.computeWholesaleUnitPrice(item.newW, next.packageKg, next.unit);
        }
        if (item.updateR) {
          next.retailTotal = item.newR;
          next.retailPrice = Store.computeRetailUnitPrice(item.newR, next.retailQuantity, next.retailUnit);
        }
        return Store.normalizeProduct(next);
      });

      await Store.saveProductsBatch(updatedProducts);
      const map = new Map(updatedProducts.map((p) => [p.id, p]));
      adminState.products = adminState.products.map((p) => map.get(p.id) || p);
      renderStats();
      renderProductsList();
      renderBulkPreview();
      showToast(`Listo: aplicamos ${sign}${percent}% a ${updatedProducts.length} productos.`, 'success');
    } catch (error) {
      showToast(error.message || 'No pudimos aplicar el ajuste masivo.', 'error');
    } finally {
      btn.disabled = false;
      renderBulkPreview();
    }
  }

  // ===================================================================
  // VISTA 3: AJUSTES DEL NEGOCIO, LISTAS WHATSAPP Y SUPABASE
  // ===================================================================
  function fillSettingsForm() {
    const s = adminState.settings;
    $('setWhatsappWholesale').value = s.whatsappWholesale || '';
    $('setWhatsappRetail').value = s.whatsappRetail || '';
    $('setWholesalePickup').value = s.wholesalePickup || '';
    $('setRetailPickup').value = s.retailPickup || '';
    $('setWholesaleMaps').value = s.wholesaleMaps || '';
    $('setInstagramUser').value = s.instagramUser || '';
    $('setWholesaleBanner').value = s.wholesaleBanner || '';
    $('setRetailBanner').value = s.retailBanner || '';
  }

  async function handleSettingsSubmit(event) {
    event.preventDefault();
    const btn = $('saveSettingsBtn');
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Guardando…';

    try {
      const instagramUser = $('setInstagramUser').value.trim() || '@lamfruts';
      const cleanHandle = instagramUser.replace(/^@+/, '');
      const saved = await Store.saveSettings({
        businessName: adminState.settings.businessName || 'Frutas LAM',
        whatsappWholesale: $('setWhatsappWholesale').value.trim(),
        whatsappRetail: $('setWhatsappRetail').value.trim(),
        wholesalePickup: $('setWholesalePickup').value.trim(),
        retailPickup: $('setRetailPickup').value.trim(),
        wholesaleMaps: $('setWholesaleMaps').value.trim(),
        instagramUser: instagramUser.startsWith('@') ? instagramUser : `@${cleanHandle}`,
        instagramUrl: `https://www.instagram.com/${cleanHandle}/`,
        wholesaleBanner: $('setWholesaleBanner').value.trim(),
        retailBanner: $('setRetailBanner').value.trim()
      });
      adminState.settings = saved;
      fillSettingsForm();
      showToast('Datos del negocio guardados.', 'success');
    } catch (error) {
      showToast(error.message || 'No pudimos guardar los datos.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  }

  async function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }

  function buildWhatsAppPriceList(mode) {
    const isMay = mode === 'mayorista';
    const visible = adminState.products.filter((p) => p.active && p.inStock);
    const today = new Date().toLocaleDateString('es-AR');
    const lines = [
      `*FRUTAS LAM · LISTA ${isMay ? 'MAYORISTA' : 'MINORISTA'}* (${today})`,
      ''
    ];

    const categories = getAllCategories();
    let count = 0;

    categories.forEach((cat) => {
      const items = visible.filter((p) => p.category === cat).filter((p) => {
        if (isMay) return !p.wholesaleConsult && p.packageTotalPrice > 0;
        return !p.retailConsult && p.retailTotal > 0;
      });
      if (!items.length) return;

      lines.push(`*${cat.toUpperCase()}*`);
      items.forEach((p) => {
        count++;
        if (isMay) {
          lines.push(`• ${p.name} (${p.packageUnit}): ${formatARS(p.packageTotalPrice)} (${formatARS(p.pricePerKg)}/${unitShortRef(p.unit)})`);
        } else {
          lines.push(`• ${p.name} (${p.retailPresentation}): ${formatARS(p.retailTotal)}`);
        }
      });
      lines.push('');
    });

    if (count === 0) return null;

    const pickup = isMay ? adminState.settings.wholesalePickup : adminState.settings.retailPickup;
    lines.push(`Retiro: ${pickup}`);
    lines.push(`Envíos a todo el país · ${adminState.settings.instagramUser}`);
    return lines.join('\n');
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCatalogCSV() {
    const headers = [
      'id', 'producto', 'categoria', 'visible', 'en_stock',
      'unidad_mayorista', 'cantidad_mayorista', 'presentacion_mayorista', 'precio_mayorista_unit', 'total_mayorista',
      'cantidad_minorista', 'unidad_minorista', 'presentacion_minorista', 'precio_minorista_presentacion', 'foto'
    ];
    const escapeCell = (v) => {
      const s = String(v ?? '');
      return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = adminState.products.map((p) => [
      p.id, p.name, p.category, p.active ? 'SI' : 'NO', p.inStock ? 'SI' : 'NO',
      p.unit, p.packageKg, p.packageUnit, p.wholesaleConsult ? '' : (p.pricePerKg ?? ''), p.wholesaleConsult ? '' : (p.packageTotalPrice ?? ''),
      p.retailQuantity, p.retailUnit, p.retailPresentation, p.retailConsult ? '' : (p.retailTotal ?? ''), p.image
    ].map(escapeCell).join(';'));

    const csv = '\uFEFF' + [headers.join(';'), ...rows].join('\r\n');
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(`Frutas-LAM-Catalogo-${stamp}.csv`, csv, 'text/csv;charset=utf-8');
    showToast('Planilla CSV descargada.', 'success');
  }

  function exportCatalogJSON() {
    const stamp = new Date().toISOString().slice(0, 10);
    const payload = {
      exportedAt: new Date().toISOString(),
      settings: adminState.settings,
      products: adminState.products
    };
    downloadFile(`Frutas-LAM-Respaldo-${stamp}.json`, JSON.stringify(payload, null, 2), 'application/json');
    showToast('Copia de seguridad descargada.', 'success');
  }

  async function seedBaseCatalogToSupabase() {
    const base = await Store.loadBaseCatalog();
    if (!base.length) {
      showToast('No encontramos data/catalogo-base.json.', 'error');
      return;
    }

    const existingIds = new Set(adminState.products.map((p) => p.id));
    const missing = base.filter((p) => !existingIds.has(p.id));
    const batch = missing.length > 0 ? missing : base;
    const message = missing.length > 0
      ? `Se van a subir ${missing.length} productos del catálogo inicial que todavía no están en Supabase (sin pisar los que ya modificaste).`
      : `Todos los productos base ya existen en Supabase. ¿Querés sincronizar los ${base.length} productos iniciales de nuevo?`;

    const confirmed = await confirmAction({
      title: 'Subir catálogo a Supabase',
      message,
      okLabel: `Subir ${batch.length} productos`
    });
    if (!confirmed) return;

    try {
      await Store.saveProductsBatch(batch);
      await loadAllData();
      showToast(`Listo: ${batch.length} productos subidos a Supabase.`, 'success');
    } catch (error) {
      showToast(error.message || 'No pudimos subir el catálogo inicial.', 'error');
    }
  }

  // ===================================================================
  // EVENTOS GLOBALES
  // ===================================================================
  function bindGlobalEvents() {
    // Login
    $('togglePasswordBtn')?.addEventListener('click', () => {
      const input = $('loginPassword');
      const isPass = input.type === 'password';
      input.type = isPass ? 'text' : 'password';
      $('togglePasswordBtn').setAttribute('aria-label', isPass ? 'Ocultar contraseña' : 'Mostrar contraseña');
    });

    $('loginForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = $('loginEmail').value.trim();
      const password = $('loginPassword').value;
      const errBox = $('loginError');
      const btn = $('loginSubmitBtn');

      if (!email || !password) {
        errBox.textContent = 'Ingresá tu usuario y tu contraseña.';
        errBox.hidden = false;
        return;
      }

      errBox.hidden = true;
      btn.disabled = true;
      btn.textContent = 'Ingresando…';

      try {
        adminState.session = await Store.signIn(email, password);
        $('loginPassword').value = '';
        await enterAdminApp();
        showToast('Sesión iniciada.', 'success');
      } catch (error) {
        errBox.textContent = error.message || 'No pudimos iniciar sesión.';
        errBox.hidden = false;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Entrar al panel';
      }
    });

    $('resetOverrideFromLoginBtn')?.addEventListener('click', () => {
      Store.clearLocalOverride();
      window.location.reload();
    });

    const handleLogout = async () => {
      await Store.signOut();
      adminState.session = null;
      showAuthScreen(Store.getConfig().usingOverride);
      showToast('Cerraste sesión.');
    };
    $('logoutBtn')?.addEventListener('click', handleLogout);
    $('mobileLogoutBtn')?.addEventListener('click', handleLogout);

    // Navegación
    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    $('openSupabaseSetupBtn')?.addEventListener('click', () => {
      switchView('settings');
      $('supabasePanelBox')?.scrollIntoView({ behavior: 'smooth' });
    });

    $('quickSeedBtn')?.addEventListener('click', seedBaseCatalogToSupabase);
    $('seedSupabaseBtn')?.addEventListener('click', seedBaseCatalogToSupabase);

    // Filtros catálogo
    document.querySelectorAll('[data-status-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        adminState.statusFilter = btn.dataset.statusFilter;
        renderStats();
        renderProductsList();
      });
    });

    $('adminSearchInput')?.addEventListener('input', (e) => {
      adminState.searchQuery = e.target.value;
      renderProductsList();
    });

    $('categoryFilterBar')?.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-cat]');
      if (!chip) return;
      adminState.categoryFilter = chip.dataset.cat;
      renderCategoryFilters();
      renderProductsList();
    });

    $('clearAdminFiltersBtn')?.addEventListener('click', () => {
      adminState.searchQuery = '';
      adminState.categoryFilter = 'all';
      adminState.statusFilter = 'all';
      $('adminSearchInput').value = '';
      renderStats();
      renderCategoryFilters();
      renderProductsList();
    });

    $('refreshCatalogBtn')?.addEventListener('click', async () => {
      await loadAllData();
      showToast('Catálogo actualizado.');
    });

    $('addProductBtn')?.addEventListener('click', () => openProductDrawer(null));

    // Delegación en la lista de productos
    const productsList = $('productsList');
    productsList?.addEventListener('input', (e) => {
      const input = e.target.closest('[data-inline-field]');
      if (input) handleInlinePriceInput(input);
    });

    productsList?.addEventListener('change', (e) => {
      const toggle = e.target.closest('[data-action="toggle-stock"]');
      if (toggle) quickToggleStock(toggle.dataset.id, toggle.checked);
    });

    productsList?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn || btn.dataset.action === 'toggle-stock') return;
      const id = btn.dataset.id;
      const product = adminState.products.find((p) => p.id === id);
      if (!product) return;

      if (btn.dataset.action === 'edit') openProductDrawer(product);
      else if (btn.dataset.action === 'duplicate') openProductDrawer(product, { duplicate: true });
      else if (btn.dataset.action === 'toggle-active') quickToggleActive(id);
      else if (btn.dataset.action === 'delete') handleDeleteProduct(id);
    });

    // Barra flotante cambios sin guardar
    $('discardInlineBtn')?.addEventListener('click', () => {
      adminState.inlineEdits.clear();
      updateUnsavedBar();
      renderProductsList();
      showToast('Cambios descartados.');
    });
    $('saveInlineBtn')?.addEventListener('click', saveInlineEdits);

    // Drawer editor de producto
    $('closeProductModalBtn')?.addEventListener('click', closeProductDrawer);
    $('cancelProductModalBtn')?.addEventListener('click', closeProductDrawer);
    $('productModalBackdrop')?.addEventListener('click', closeProductDrawer);
    $('deleteFromModalBtn')?.addEventListener('click', () => {
      if (adminState.editingProductId) handleDeleteProduct(adminState.editingProductId);
    });
    $('productForm')?.addEventListener('submit', handleProductFormSubmit);

    // Foto drag & drop + input
    $('prodPhotoInput')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handlePhotoSelected(file);
    });

    const dropFrame = $('photoPreviewFrame');
    ['dragenter', 'dragover'].forEach((evt) => {
      dropFrame?.addEventListener(evt, (e) => {
        e.preventDefault();
        dropFrame.classList.add('is-dragover');
      });
    });
    ['dragleave', 'drop'].forEach((evt) => {
      dropFrame?.addEventListener(evt, (e) => {
        e.preventDefault();
        dropFrame.classList.remove('is-dragover');
      });
    });
    dropFrame?.addEventListener('drop', (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file) handlePhotoSelected(file);
    });

    $('removePhotoBtn')?.addEventListener('click', () => {
      clearPendingPhoto();
      $('prodImageUrl').value = '';
      updatePhotoPreviewUI('', 'Foto quitada. Podés elegir otra cuando quieras.');
      syncDrawerCalculatedUI();
    });

    $('togglePhotoUrlBtn')?.addEventListener('click', () => {
      $('photoUrlFieldWrap').hidden = !$('photoUrlFieldWrap').hidden;
    });

    $('prodImageUrl')?.addEventListener('input', (e) => {
      const val = e.target.value.trim();
      clearPendingPhoto();
      updatePhotoPreviewUI(val, val ? 'Usando la foto indicada por enlace.' : 'Sin foto.');
      syncDrawerCalculatedUI();
    });

    // Categoría nueva
    $('prodCategory')?.addEventListener('change', (e) => {
      const isNew = e.target.value === '__new__';
      $('newCategoryWrap').hidden = !isNew;
      if (isNew) $('prodNewCategory').focus();
    });

    // Chips de etiquetas
    document.querySelectorAll('[data-badge]').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('prodBadge').value = btn.dataset.badge;
        syncDrawerCalculatedUI();
      });
    });

    // Sincronización bidireccional mayorista
    const updateAutoWholesaleLabel = () => {
      if (adminState.wholesaleLabelCustom) return;
      const container = $('prodWholesaleContainer').value;
      const qty = Math.max(0.01, Number($('prodPackageKg').value) || 1);
      const unit = $('prodUnit').value || 'kg';
      $('prodPackageUnit').value = Store.defaultPresentationLabel(container, qty, unit);
    };

    const recalcWholesaleFromTotal = () => {
      const total = parseNumericInput($('prodPackageTotalPrice').value);
      const qty = Math.max(0.01, Number($('prodPackageKg').value) || 1);
      const unit = $('prodUnit').value || 'kg';
      $('prodPricePerKg').value = total !== null ? Store.computeWholesaleUnitPrice(total, qty, unit) : '';
      syncDrawerCalculatedUI();
    };

    const recalcWholesaleFromUnit = () => {
      const unitPrice = parseNumericInput($('prodPricePerKg').value);
      const qty = Math.max(0.01, Number($('prodPackageKg').value) || 1);
      const unit = $('prodUnit').value || 'kg';
      if (unitPrice === null) {
        $('prodPackageTotalPrice').value = '';
      } else {
        const total = (unit === 'g' || unit === 'ml')
          ? Store.round2(unitPrice * qty / 1000)
          : Store.round2(unitPrice * qty);
        $('prodPackageTotalPrice').value = total;
      }
      syncDrawerCalculatedUI();
    };

    $('prodWholesaleContainer')?.addEventListener('change', () => {
      adminState.wholesaleLabelCustom = false;
      updateAutoWholesaleLabel();
      syncDrawerCalculatedUI();
    });
    $('prodPackageKg')?.addEventListener('input', () => {
      updateAutoWholesaleLabel();
      recalcWholesaleFromTotal();
    });
    $('prodUnit')?.addEventListener('change', () => {
      updateAutoWholesaleLabel();
      recalcWholesaleFromTotal();
    });
    $('prodPackageUnit')?.addEventListener('input', () => {
      adminState.wholesaleLabelCustom = true;
      syncDrawerCalculatedUI();
    });
    $('prodPackageTotalPrice')?.addEventListener('input', recalcWholesaleFromTotal);
    $('prodPricePerKg')?.addEventListener('input', recalcWholesaleFromUnit);
    $('prodWholesaleConsult')?.addEventListener('change', syncDrawerCalculatedUI);

    // Sincronización minorista y atajos de gramaje
    const updateAutoRetailLabel = () => {
      if (adminState.retailLabelCustom) return;
      const container = $('prodRetailContainer').value;
      const qty = Math.max(0.01, Number($('prodRetailQuantity').value) || 1);
      const unit = $('prodRetailUnit').value || 'kg';
      $('prodRetailPresentation').value = Store.defaultPresentationLabel(container, qty, unit);
    };

    document.querySelectorAll('[data-retail-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.retailPreset;
        adminState.retailLabelCustom = false;
        if (preset === '100-g') {
          $('prodRetailContainer').value = 'bolsa';
          $('prodRetailQuantity').value = '100';
          $('prodRetailUnit').value = 'g';
          $('prodRetailPresentation').value = 'Bolsa x 100 g';
        } else if (preset === '250-g') {
          $('prodRetailContainer').value = 'bolsa';
          $('prodRetailQuantity').value = '250';
          $('prodRetailUnit').value = 'g';
          $('prodRetailPresentation').value = 'Bolsa x 250 g';
        } else if (preset === '500-g') {
          $('prodRetailContainer').value = 'bolsa';
          $('prodRetailQuantity').value = '500';
          $('prodRetailUnit').value = 'g';
          $('prodRetailPresentation').value = 'Bolsa x 500 g';
        } else if (preset === '1-kg') {
          $('prodRetailContainer').value = 'granel';
          $('prodRetailQuantity').value = '1';
          $('prodRetailUnit').value = 'kg';
          $('prodRetailPresentation').value = '1 kg';
        } else if (preset === '1-frasco') {
          $('prodRetailContainer').value = 'frasco';
          $('prodRetailQuantity').value = '1';
          $('prodRetailUnit').value = 'frasco';
          $('prodRetailPresentation').value = 'Frasco x 500 g';
        } else if (preset === '1-unidad') {
          $('prodRetailContainer').value = 'unidad';
          $('prodRetailQuantity').value = '1';
          $('prodRetailUnit').value = 'unidad';
          $('prodRetailPresentation').value = '1 unidad';
        }
        $('prodRetailConsult').checked = false;
        syncDrawerCalculatedUI();
        $('prodRetailTotal')?.focus();
      });
    });

    $('prodRetailContainer')?.addEventListener('change', () => {
      adminState.retailLabelCustom = false;
      updateAutoRetailLabel();
      syncDrawerCalculatedUI();
    });
    $('prodRetailQuantity')?.addEventListener('input', () => {
      updateAutoRetailLabel();
      syncDrawerCalculatedUI();
    });
    $('prodRetailUnit')?.addEventListener('change', () => {
      updateAutoRetailLabel();
      syncDrawerCalculatedUI();
    });
    $('prodRetailPresentation')?.addEventListener('input', () => {
      adminState.retailLabelCustom = true;
      syncDrawerCalculatedUI();
    });
    $('prodRetailTotal')?.addEventListener('input', syncDrawerCalculatedUI);
    $('prodRetailConsult')?.addEventListener('change', syncDrawerCalculatedUI);

    // Otros campos que refrescan la vista previa en vivo
    ['prodName', 'prodBadge', 'prodInStock', 'prodActive'].forEach((id) => {
      $(id)?.addEventListener('input', syncDrawerCalculatedUI);
      $(id)?.addEventListener('change', syncDrawerCalculatedUI);
    });

    document.querySelectorAll('[data-preview-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        adminState.previewMode = btn.dataset.previewMode;
        syncDrawerCalculatedUI();
      });
    });

    // Aumento masivo por porcentaje
    document.querySelectorAll('[data-percent]').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('bulkPercent').value = btn.dataset.percent;
        renderBulkPreview();
      });
    });
    ['bulkCategory', 'bulkTarget', 'bulkPercent', 'bulkRounding'].forEach((id) => {
      $(id)?.addEventListener('input', renderBulkPreview);
      $(id)?.addEventListener('change', renderBulkPreview);
    });
    $('bulkForm')?.addEventListener('submit', handleBulkSubmit);

    // Ajustes y exportación
    $('settingsForm')?.addEventListener('submit', handleSettingsSubmit);

    $('copyWaWholesaleBtn')?.addEventListener('click', async () => {
      const text = buildWhatsAppPriceList('mayorista');
      if (!text) return showToast('No hay productos mayoristas con precio para copiar.', 'error');
      await copyTextToClipboard(text);
      showToast('Lista mayorista copiada. ¡Ya podés pegarla en WhatsApp!', 'success');
    });

    $('copyWaRetailBtn')?.addEventListener('click', async () => {
      const text = buildWhatsAppPriceList('minorista');
      if (!text) return showToast('Todavía no tenés precios minoristas cargados.', 'error');
      await copyTextToClipboard(text);
      showToast('Lista minorista copiada. ¡Ya podés pegarla en WhatsApp!', 'success');
    });

    $('exportCsvBtn')?.addEventListener('click', exportCatalogCSV);
    $('exportJsonBtn')?.addEventListener('click', exportCatalogJSON);

    $('supabaseConnectForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        Store.saveLocalOverride($('sbUrlInput').value, $('sbKeyInput').value);
        showToast('Conexión guardada. Iniciá sesión con tu cuenta de Supabase.', 'success');
        setTimeout(() => window.location.reload(), 450);
      } catch (error) {
        showToast(error.message, 'error');
      }
    });

    $('clearSbOverrideBtn')?.addEventListener('click', () => {
      Store.clearLocalOverride();
      window.location.reload();
    });

    $('resetLocalBtn')?.addEventListener('click', async () => {
      const ok = await confirmAction({
        title: '¿Restaurar catálogo local de fábrica?',
        message: 'Se van a borrar las pruebas guardadas en este navegador y volverán los 45 productos originales.',
        okLabel: 'Sí, restaurar',
        danger: true
      });
      if (!ok) return;
      Store.resetLocalCatalog();
      await loadAllData();
      showToast('Catálogo local restaurado.', 'success');
    });

    // Escape cierra modal
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('confirmDialog')?.open && !$('productModal').hidden) {
        closeProductDrawer();
      }
    });

    // Aviso al salir con cambios sin guardar
    window.addEventListener('beforeunload', (e) => {
      if (adminState.inlineEdits.size > 0) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
