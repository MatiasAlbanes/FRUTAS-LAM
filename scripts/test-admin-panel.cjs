const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { readPrices } = require('../prices.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
    clear() { map.clear(); }
  };
}

const baseCatalogJson = fs.readFileSync('data/catalogo-base.json', 'utf8');
const baseCatalog = JSON.parse(baseCatalogJson);
assert.equal(baseCatalog.length, 44, 'catalogo-base.json debe contener los 44 productos');
const pricesConfigSrc = fs.readFileSync('prices-config.js', 'utf8');
assert.ok(!pricesConfigSrc.includes('docs.google.com/spreadsheets'), 'prices-config.js no debe tener Google Sheets vinculado');

// 1. Probar supabase-client.js en modo local + modo Supabase simulado
const storage = createMemoryStorage();
const storeWindow = {
  localStorage: storage,
  SUPABASE_CONFIG: { url: '', anonKey: '', bucket: 'productos', productsTable: 'products', settingsTable: 'store_settings' }
};
const storeCtx = vm.createContext({
  window: storeWindow,
  globalThis: storeWindow,
  localStorage: storage,
  console,
  URL,
  fetch: async (url) => {
    if (String(url).includes('catalogo-base.json')) {
      return { ok: true, json: async () => baseCatalog };
    }
    throw new Error('Unexpected fetch: ' + url);
  }
});
vm.runInContext(fs.readFileSync('supabase-client.js', 'utf8'), storeCtx);
const Store = storeWindow.FrutasLamStore;
assert.ok(Store, 'FrutasLamStore debe inicializarse');
assert.equal(Store.isSupabaseConfigured(), false);

// Cálculos de gramaje y unidades + mapeo de usuario simple
assert.equal(Store.computeWholesaleUnitPrice(13500, 10, 'kg'), 1350);
assert.equal(Store.computeRetailUnitPrice(3500, 250, 'g'), 14000);
assert.equal(Store.computeRetailUnitPrice(6000, 500, 'g'), 12000);
assert.equal(Store.slugify('Nuez Mariposa Ámbar-Light 250g'), 'nuez-mariposa-ambar-light-250g');
assert.equal(Store.resolveAuthEmail('Leandro'), 'leandro@frutaslam.app');
assert.equal(Store.formatDisplayUser('leandro@frutaslam.app'), 'leandro');

(async () => {
  // Modo local CRUD
  const initial = await Store.fetchProducts({ includeInactive: true });
  assert.equal(initial.products.length, 44);
  assert.equal(initial.source, 'local-base');

  const nuevo = await Store.saveProduct({
    name: 'Mix Energético Especial',
    category: 'Mixes',
    badge: 'Nuevo',
    description: 'Almendras, nueces y arándanos.',
    contains: 'Almendras, nueces, arándanos',
    image: 'assets/productos/mix-frutal.webp',
    active: true,
    inStock: true,
    unit: 'kg',
    packageKg: 5,
    packageUnit: 'Bolsón x 5 kg',
    packageTotalPrice: 46000,
    retailQuantity: 250,
    retailUnit: 'g',
    retailPresentation: 'Bolsa x 250 g',
    retailTotal: 3500
  });
  assert.equal(nuevo.id, 'mix-energetico-especial');
  assert.equal(nuevo.pricePerKg, 9200);
  assert.equal(nuevo.retailPrice, 14000);
  assert.equal(Store.hasLocalCatalogChanges(), true);

  // Ocultar un producto y marcar otro sin stock
  const paused = await Store.saveProduct({ ...baseCatalog[0], active: false });
  assert.equal(paused.active, false);
  const noStock = await Store.saveProduct({ ...baseCatalog[1], inStock: false });
  assert.equal(noStock.inStock, false);

  const visibleOnly = await Store.fetchProducts({ includeInactive: false });
  assert.equal(visibleOnly.products.length, 44); // 44 + 1 nuevo - 1 oculto
  assert.ok(!visibleOnly.products.some(p => p.id === baseCatalog[0].id), 'Producto oculto no debe aparecer en la tienda');

  // Guardar ajustes del negocio
  const savedSettings = await Store.saveSettings({
    whatsappWholesale: '5492634000001',
    whatsappRetail: '5492634000002',
    wholesalePickup: 'Junín Centro',
    retailPickup: 'Mendoza Centro'
  });
  assert.equal(savedSettings.whatsappWholesale, '5492634000001');

  // 2. Probar integración real con app.js (tienda leyendo catálogo del admin)
  const elements = new Map();
  for (const id of ['productsGrid', 'emptyState', 'catalogCategoryTitle', 'catalogResultCount', 'priceSyncStatus',
    'refreshPricesBtn', 'cartCount', 'cartItemsContainer', 'cartEmptyState', 'cartDrawerFooter',
    'cartTotalPrice', 'cartSummaryLabel', 'btnSendWhatsAppOrder', 'btnSendRetailWhatsAppOrder',
    'cartPickupNote', 'cartCustomerName', 'cartDeliverySelect', 'modeInfoText']) {
    elements.set(id, { innerHTML: '', textContent: '', style: {}, value: '', hidden: false, disabled: false, classList: { toggle() {} } });
  }
  const appWindow = {
    PRICES_CONFIG: {},
    FrutasLamStore: Store,
    addEventListener() {},
    open() {}
  };
  const appCtx = vm.createContext({
    console, AbortController, setTimeout, clearTimeout,
    document: {
      addEventListener() {},
      getElementById: id => elements.get(id) || null,
      querySelector: () => null,
      querySelectorAll: () => []
    },
    window: appWindow,
    PriceSheet: { readPrices }
  });
  vm.runInContext(fs.readFileSync('app.js', 'utf8'), appCtx);
  vm.runInContext('showToast = () => {}', appCtx);

  await vm.runInContext('refreshPrices()', appCtx);
  assert.equal(vm.runInContext('APP_CONFIG.whatsappNumber', appCtx), '5492634000001');

  // Verificar producto sin stock en la grilla y bloqueo de carrito
  const wholesaleHtml = elements.get('productsGrid').innerHTML;
  assert.match(wholesaleHtml, /Mix Energético Especial/);
  assert.match(wholesaleHtml, /Sin stock/);
  assert.match(wholesaleHtml, /Consultar reposición/);
  vm.runInContext(`addToCart(${JSON.stringify(baseCatalog[1].id)}, 1)`, appCtx);
  assert.equal(vm.runInContext('state.cart.length', appCtx), 0, 'No debe permitir agregar productos sin stock');

  // Verificar producto con gramaje minorista (250 g -> $3.500, Ref: $14.000 / kg)
  vm.runInContext("state.pricingMode = 'minorista'; renderProducts()", appCtx);
  const retailHtml = elements.get('productsGrid').innerHTML;
  assert.match(retailHtml, /Bolsa x 250 g/);
  assert.match(retailHtml, /3\.500/);
  assert.match(retailHtml, /14\.000/);
  vm.runInContext("addToCart('mix-energetico-especial', 2)", appCtx);
  assert.equal(vm.runInContext('state.cart[0].unitPrice', appCtx), 3500);
  assert.match(elements.get('cartTotalPrice').textContent, /7\.000/);

  // 3. Probar flujo de Auth + REST contra Supabase simulado
  const requests = [];
  storeCtx.fetch = async (url, init = {}) => {
    requests.push({ url: String(url), method: init.method || 'GET', headers: init.headers || {}, body: init.body });
    if (String(url).includes('/auth/v1/token')) {
      return {
        ok: true,
        json: async () => ({
          access_token: 'tok-test-123',
          refresh_token: 'ref-test-456',
          expires_in: 3600,
          user: { email: 'dueno@frutaslam.com' }
        })
      };
    }
    if (String(url).includes('/rest/v1/products')) {
      const body = init.body ? JSON.parse(init.body) : [];
      return { ok: true, json: async () => body };
    }
    return { ok: true, json: async () => [] };
  };

  Store.saveLocalOverride('https://demo.supabase.co', 'anon-key-demo');
  assert.equal(Store.isSupabaseConfigured(), true);
  const session = await Store.signIn('dueno@frutaslam.com', 'clave-segura');
  assert.equal(session.user.email, 'dueno@frutaslam.com');
  await Store.saveProduct(nuevo);
  const upsertReq = requests.find(r => r.url.includes('/rest/v1/products') && r.method === 'POST');
  assert.ok(upsertReq, 'Debe hacer POST upsert a Supabase');
  assert.equal(upsertReq.headers.Authorization, 'Bearer tok-test-123');
  const payload = JSON.parse(upsertReq.body)[0];
  assert.equal(payload.retail_unit, 'g');
  assert.equal(payload.retail_quantity, 250);
  assert.equal(payload.retail_total, 3500);
  assert.equal(payload.in_stock, true);

  console.log('OK: panel admin, gramajes minoristas/mayoristas, stock, ocultos, ajustes y flujo Supabase verificados.');
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
