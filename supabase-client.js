/**
 * FRUTAS LAM · CLIENTE DE DATOS (SUPABASE + MODO LOCAL DE PRUEBA)
 * -------------------------------------------------------------------
 * Módulo Vanilla JS sin dependencias externas.
 * - Si supabase-config.js tiene url + anonKey, usa Supabase Auth,
 *   PostgREST y Storage en tiempo real.
 * - Si todavía no se configuró Supabase, funciona 100% en local
 *   (localStorage) sincronizando el panel con la tienda en este navegador.
 */
(function (root) {
  'use strict';

  const STORAGE_KEYS = {
    session: 'frutas_lam_sb_session_v1',
    override: 'frutas_lam_sb_override_v1',
    localProducts: 'frutas_lam_local_products_v1',
    localSettings: 'frutas_lam_local_settings_v1',
    localUpdatedAt: 'frutas_lam_local_updated_at_v1'
  };

  const DEFAULT_CATEGORIES = [
    'Nueces',
    'Almendras',
    'Aceite y aceitunas',
    'Frutos secos varios',
    'Deshidratados',
    'Mixes'
  ];

  const DEFAULT_SETTINGS = Object.freeze({
    businessName: 'Frutas LAM',
    whatsappWholesale: '5492634761151',
    whatsappRetail: '5492634339550',
    wholesalePickup: 'Ingeniero Giagnoni, Junín',
    wholesaleMaps: 'https://maps.app.goo.gl/3Xq155JCwf7fQ5Y49',
    retailPickup: '9 de Julio 1189, Mendoza Ciudad',
    instagramUser: '@lamfruts',
    instagramUrl: 'https://www.instagram.com/lamfruts/',
    wholesaleBanner: 'Granel: caja de 10 kg. Mixes: bolsón de 5 kg. Cada ficha indica el precio por unidad y el total de la presentación.',
    retailBanner: 'Precios minoristas por presentación o peso. Elegí el gramaje y armá tu pedido.'
  });

  function hasLocalStorage() {
    try {
      return typeof root.localStorage !== 'undefined' && root.localStorage !== null;
    } catch {
      return false;
    }
  }

  function readStorage(key) {
    if (!hasLocalStorage()) return null;
    try {
      const raw = root.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function writeStorage(key, value) {
    if (!hasLocalStorage()) return false;
    try {
      root.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      if (error && (error.name === 'QuotaExceededError' || error.code === 22)) {
        throw new Error('El navegador se quedó sin espacio local para guardar más fotos. Conectá Supabase o usá fotos más livianas.');
      }
      throw error;
    }
  }

  function removeStorage(key) {
    if (!hasLocalStorage()) return;
    try {
      root.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function round2(n) {
    return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  }

  function toNumberOrNull(value) {
    if (value === null || value === undefined || value === '') return null;
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? round2(n) : null;
  }

  function slugify(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || ('producto-' + Date.now());
  }

  function getConfig() {
    const fileCfg = (root.SUPABASE_CONFIG && typeof root.SUPABASE_CONFIG === 'object') ? root.SUPABASE_CONFIG : {};
    const override = readStorage(STORAGE_KEYS.override) || {};
    const url = String(override.url || fileCfg.url || '').trim().replace(/\/+$/, '');
    const anonKey = String(override.anonKey || fileCfg.anonKey || '').trim();
    return {
      url,
      anonKey,
      bucket: String(fileCfg.bucket || 'productos').trim(),
      productsTable: String(fileCfg.productsTable || 'products').trim(),
      settingsTable: String(fileCfg.settingsTable || 'store_settings').trim(),
      usingOverride: Boolean(override.url && override.anonKey && (!fileCfg.url || !fileCfg.anonKey))
    };
  }

  function isSupabaseConfigured() {
    const cfg = getConfig();
    return Boolean(cfg.url && cfg.anonKey && /^https?:\/\//i.test(cfg.url));
  }

  function saveLocalOverride(url, anonKey) {
    const cleanUrl = String(url || '').trim().replace(/\/+$/, '');
    const cleanKey = String(anonKey || '').trim();
    if (!cleanUrl || !cleanKey) {
      throw new Error('Completá la URL del proyecto y la clave pública (anon key).');
    }
    if (!/^https:\/\/[a-z0-9.-]+/i.test(cleanUrl)) {
      throw new Error('La URL de Supabase debe empezar con https:// (ej: https://tuproyecto.supabase.co).');
    }
    writeStorage(STORAGE_KEYS.override, { url: cleanUrl, anonKey: cleanKey });
    removeStorage(STORAGE_KEYS.session);
  }

  function clearLocalOverride() {
    removeStorage(STORAGE_KEYS.override);
    removeStorage(STORAGE_KEYS.session);
  }

  function computeWholesaleUnitPrice(totalPrice, qty, unit) {
    if (totalPrice === null || totalPrice === undefined) return null;
    const safeQty = Number(qty) > 0 ? Number(qty) : 1;
    if (unit === 'g' || unit === 'ml') {
      return round2(totalPrice * 1000 / safeQty);
    }
    return round2(totalPrice / safeQty);
  }

  function computeRetailUnitPrice(totalPrice, qty, unit) {
    if (totalPrice === null || totalPrice === undefined) return null;
    const safeQty = Number(qty) > 0 ? Number(qty) : 1;
    if (unit === 'g' || unit === 'ml') {
      return round2(totalPrice * 1000 / safeQty);
    }
    return round2(totalPrice / safeQty);
  }

  function formatQuantity(qty) {
    const num = Number(qty);
    if (!Number.isFinite(num)) return '1';
    if (Number.isInteger(num)) return String(num);
    return String(num).replace('.', ',');
  }

  function defaultPresentationLabel(containerType, qty, unit) {
    const q = formatQuantity(qty);
    const u = unit || 'kg';
    if (!containerType || containerType === 'granel') {
      return u === 'g' || u === 'kg' || u === 'litro' || u === 'ml'
        ? `Presentación x ${q} ${u}`
        : `${q} ${u}`;
    }
    if (containerType === 'unidad') {
      return `${q} ${u}`;
    }
    const labelMap = {
      caja: 'Caja',
      bolson: 'Bolsón',
      bolsa: 'Bolsa',
      paquete: 'Paquete',
      balde: 'Balde cerrado',
      frasco: 'Frasco',
      botella: 'Botella',
      bidon: 'Bidón'
    };
    const prefix = labelMap[containerType] || containerType;
    return `${prefix} x ${q} ${u}`;
  }

  function normalizeProduct(raw, index = 0) {
    const p = raw || {};
    const unit = String(p.unit || 'kg').trim() || 'kg';
    const packageKg = Number(p.packageKg ?? p.package_kg ?? 1) > 0 ? Number(p.packageKg ?? p.package_kg ?? 1) : 1;
    const wholesaleConsult = Boolean(p.wholesaleConsult ?? p.wholesale_consult ?? (p.consultationOnly && p.packageTotalPrice == null));

    const rawTotal = toNumberOrNull(p.packageTotalPrice ?? p.package_total_price);
    const rawUnitPrice = toNumberOrNull(p.pricePerKg ?? p.price_per_kg);
    let packageTotalPrice = wholesaleConsult ? null : rawTotal;
    let pricePerKg = wholesaleConsult ? null : rawUnitPrice;

    if (!wholesaleConsult) {
      if (packageTotalPrice === null && pricePerKg !== null) {
        packageTotalPrice = (unit === 'g' || unit === 'ml')
          ? round2(pricePerKg * packageKg / 1000)
          : round2(pricePerKg * packageKg);
      } else if (packageTotalPrice !== null && pricePerKg === null) {
        pricePerKg = computeWholesaleUnitPrice(packageTotalPrice, packageKg, unit);
      }
    }

    const retailUnit = String(p.retailUnit ?? p.retail_unit ?? unit).trim() || unit;
    const retailQuantity = Number(p.retailQuantity ?? p.retail_quantity ?? 1) > 0
      ? Number(p.retailQuantity ?? p.retail_quantity ?? 1)
      : 1;
    const retailConsult = Boolean(p.retailConsult ?? p.retail_consult ?? (p.consultationOnly && p.retailTotal == null && p.retail_total == null));

    const rawRetailTotal = toNumberOrNull(p.retailTotal ?? p.retail_total);
    const rawRetailPrice = toNumberOrNull(p.retailPrice ?? p.retail_price);
    let retailTotal = retailConsult ? null : rawRetailTotal;
    let retailPrice = retailConsult ? null : rawRetailPrice;

    if (!retailConsult) {
      if (retailTotal === null && retailPrice !== null) {
        retailTotal = (retailUnit === 'g' || retailUnit === 'ml')
          ? round2(retailPrice * retailQuantity / 1000)
          : round2(retailPrice * retailQuantity);
      } else if (retailTotal !== null && retailPrice === null) {
        retailPrice = computeRetailUnitPrice(retailTotal, retailQuantity, retailUnit);
      }
    }

    const packageUnit = String(p.packageUnit ?? p.package_unit ?? '').trim() ||
      defaultPresentationLabel(unit === 'frasco' ? 'frasco' : unit === 'balde' ? 'balde' : 'caja', packageKg, unit);

    const retailPresentation = String(p.retailPresentation ?? p.retail_presentation ?? '').trim() ||
      ((retailUnit === 'frasco' || retailUnit === 'balde') && retailQuantity === 1 && packageUnit
        ? packageUnit
        : `${formatQuantity(retailQuantity)} ${retailUnit}`);

    return {
      id: String(p.id || slugify(p.name)).trim(),
      name: String(p.name || '').trim(),
      category: String(p.category || 'Frutos secos varios').trim() || 'Frutos secos varios',
      badge: String(p.badge || '').trim(),
      description: String(p.description || '').trim(),
      contains: String(p.contains || '').trim(),
      image: String(p.image || '').trim(),
      active: p.active !== undefined ? Boolean(p.active) : true,
      inStock: (p.inStock ?? p.in_stock) !== undefined ? Boolean(p.inStock ?? p.in_stock) : true,
      sortOrder: Number.isFinite(Number(p.sortOrder ?? p.sort_order)) ? Number(p.sortOrder ?? p.sort_order) : (index + 1),
      unit,
      packageKg,
      packageUnit,
      wholesalePackageLabel: String(p.wholesalePackageLabel ?? p.wholesale_package_label ?? '').trim(),
      pricePerKg,
      packageTotalPrice,
      wholesaleConsult,
      retailQuantity,
      retailUnit,
      retailPresentation,
      retailPrice,
      retailTotal,
      retailConsult,
      consultationOnly: wholesaleConsult || retailConsult,
      optionalPriceRow: Boolean(p.optionalPriceRow || wholesaleConsult || retailConsult),
      updatedAt: p.updatedAt || p.updated_at || null
    };
  }

  function toDbRow(product) {
    const p = normalizeProduct(product);
    return {
      id: p.id,
      name: p.name,
      category: p.category,
      badge: p.badge,
      description: p.description,
      contains: p.contains,
      image: p.image,
      active: p.active,
      in_stock: p.inStock,
      sort_order: Math.trunc(p.sortOrder || 100),
      unit: p.unit,
      package_kg: p.packageKg,
      package_unit: p.packageUnit,
      wholesale_package_label: p.wholesalePackageLabel,
      price_per_kg: p.wholesaleConsult ? null : p.pricePerKg,
      package_total_price: p.wholesaleConsult ? null : p.packageTotalPrice,
      wholesale_consult: p.wholesaleConsult,
      retail_quantity: p.retailQuantity,
      retail_unit: p.retailUnit,
      retail_presentation: p.retailPresentation,
      retail_price: p.retailConsult ? null : p.retailPrice,
      retail_total: p.retailConsult ? null : p.retailTotal,
      retail_consult: p.retailConsult
    };
  }

  function normalizeSettings(raw) {
    const s = raw || {};
    return {
      businessName: String(s.businessName ?? s.business_name ?? DEFAULT_SETTINGS.businessName).trim() || DEFAULT_SETTINGS.businessName,
      whatsappWholesale: String(s.whatsappWholesale ?? s.whatsapp_wholesale ?? DEFAULT_SETTINGS.whatsappWholesale).replace(/[^\d]/g, '') || DEFAULT_SETTINGS.whatsappWholesale,
      whatsappRetail: String(s.whatsappRetail ?? s.whatsapp_retail ?? DEFAULT_SETTINGS.whatsappRetail).replace(/[^\d]/g, '') || DEFAULT_SETTINGS.whatsappRetail,
      wholesalePickup: String(s.wholesalePickup ?? s.wholesale_pickup ?? DEFAULT_SETTINGS.wholesalePickup).trim() || DEFAULT_SETTINGS.wholesalePickup,
      wholesaleMaps: String(s.wholesaleMaps ?? s.wholesale_maps ?? DEFAULT_SETTINGS.wholesaleMaps).trim() || DEFAULT_SETTINGS.wholesaleMaps,
      retailPickup: String(s.retailPickup ?? s.retail_pickup ?? DEFAULT_SETTINGS.retailPickup).trim() || DEFAULT_SETTINGS.retailPickup,
      instagramUser: String(s.instagramUser ?? s.instagram_user ?? DEFAULT_SETTINGS.instagramUser).trim() || DEFAULT_SETTINGS.instagramUser,
      instagramUrl: String(s.instagramUrl ?? s.instagram_url ?? DEFAULT_SETTINGS.instagramUrl).trim() || DEFAULT_SETTINGS.instagramUrl,
      wholesaleBanner: String(s.wholesaleBanner ?? s.wholesale_banner ?? DEFAULT_SETTINGS.wholesaleBanner).trim() || DEFAULT_SETTINGS.wholesaleBanner,
      retailBanner: String(s.retailBanner ?? s.retail_banner ?? DEFAULT_SETTINGS.retailBanner).trim() || DEFAULT_SETTINGS.retailBanner
    };
  }

  function toSettingsRow(settings) {
    const s = normalizeSettings(settings);
    return {
      id: 1,
      business_name: s.businessName,
      whatsapp_wholesale: s.whatsappWholesale,
      whatsapp_retail: s.whatsappRetail,
      wholesale_pickup: s.wholesalePickup,
      wholesale_maps: s.wholesaleMaps,
      retail_pickup: s.retailPickup,
      instagram_user: s.instagramUser,
      instagram_url: s.instagramUrl,
      wholesale_banner: s.wholesaleBanner,
      retail_banner: s.retailBanner
    };
  }

  // ===================================================================
  // SUPABASE AUTH (SIN DEPENDENCIAS EXTERNAS)
  // ===================================================================
  function getStoredSession() {
    return readStorage(STORAGE_KEYS.session);
  }

  function setStoredSession(session) {
    if (!session) {
      removeStorage(STORAGE_KEYS.session);
      return;
    }
    const expiresAt = session.expires_at
      ? Number(session.expires_at)
      : Math.floor(Date.now() / 1000) + Number(session.expires_in || 3600);
    writeStorage(STORAGE_KEYS.session, {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_at: expiresAt,
      user: session.user || null
    });
  }

  const USERNAME_DOMAIN = 'frutaslam.app';

  function resolveAuthEmail(identifier) {
    const raw = String(identifier || '').trim().toLowerCase();
    if (!raw) return '';
    if (raw.includes('@')) return raw;
    const cleanUser = raw.replace(/\s+/g, '');
    return `${cleanUser}@${USERNAME_DOMAIN}`;
  }

  function formatDisplayUser(email) {
    const raw = String(email || '').trim();
    const suffix = `@${USERNAME_DOMAIN}`;
    return raw.toLowerCase().endsWith(suffix) ? raw.slice(0, -suffix.length) : raw;
  }

  async function parseSupabaseError(response, fallbackMessage) {
    try {
      const data = await response.json();
      const raw = data.error_description || data.msg || data.message || data.error || '';
      if (/Invalid login credentials/i.test(raw)) return 'Usuario o contraseña incorrectos. Revisá los datos e intentá de nuevo.';
      if (/Email not confirmed/i.test(raw)) return 'La cuenta todavía no está confirmada en Supabase.';
      if (/row-level security/i.test(raw)) return 'Permiso denegado. Iniciá sesión de nuevo o verificá haber ejecutado supabase-setup.sql.';
      if (/relation .* does not exist/i.test(raw)) return 'Falta crear las tablas en Supabase. Ejecutá el archivo supabase-setup.sql en el SQL Editor.';
      return raw || fallbackMessage;
    } catch {
      return `${fallbackMessage} (HTTP ${response.status})`;
    }
  }

  async function signIn(identifier, password) {
    const cfg = getConfig();
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase todavía no está configurado.');
    }
    const response = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        apikey: cfg.anonKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: resolveAuthEmail(identifier),
        password: String(password || '')
      })
    });
    if (!response.ok) {
      throw new Error(await parseSupabaseError(response, 'No pudimos iniciar sesión.'));
    }
    const data = await response.json();
    setStoredSession(data);
    return getStoredSession();
  }

  async function refreshSession(session) {
    const cfg = getConfig();
    if (!session || !session.refresh_token) return null;
    const response = await fetch(`${cfg.url}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: {
        apikey: cfg.anonKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ refresh_token: session.refresh_token })
    });
    if (!response.ok) {
      setStoredSession(null);
      return null;
    }
    const data = await response.json();
    setStoredSession(data);
    return getStoredSession();
  }

  async function getValidSession() {
    if (!isSupabaseConfigured()) return null;
    const session = getStoredSession();
    if (!session || !session.access_token) return null;
    const now = Math.floor(Date.now() / 1000);
    if (session.expires_at && session.expires_at - now < 90) {
      return refreshSession(session);
    }
    return session;
  }

  async function signOut() {
    const cfg = getConfig();
    const session = getStoredSession();
    setStoredSession(null);
    if (isSupabaseConfigured() && session?.access_token) {
      try {
        await fetch(`${cfg.url}/auth/v1/logout`, {
          method: 'POST',
          headers: {
            apikey: cfg.anonKey,
            Authorization: `Bearer ${session.access_token}`
          }
        });
      } catch {
        // ignore logout network errors
      }
    }
  }

  async function sbFetch(path, options = {}, requireAuth = false) {
    const cfg = getConfig();
    const headers = {
      apikey: cfg.anonKey,
      ...(options.headers || {})
    };
    if (requireAuth) {
      const session = await getValidSession();
      if (!session?.access_token) {
        throw new Error('Tu sesión venció. Volvé a iniciar sesión para guardar cambios.');
      }
      headers.Authorization = `Bearer ${session.access_token}`;
    } else if (!headers.Authorization) {
      headers.Authorization = `Bearer ${cfg.anonKey}`;
    }
    const response = await fetch(`${cfg.url}${path}`, {
      ...options,
      headers
    });
    if (!response.ok) {
      throw new Error(await parseSupabaseError(response, 'Error al comunicarse con Supabase'));
    }
    return response;
  }

  // ===================================================================
  // CATÁLOGO BASE Y MODO LOCAL
  // ===================================================================
  let baseCatalogCache = null;

  async function loadBaseCatalog() {
    if (baseCatalogCache) return baseCatalogCache.map((p, i) => normalizeProduct(p, i));
    try {
      const response = await fetch('data/catalogo-base.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      if (Array.isArray(data)) {
        baseCatalogCache = data;
        return data.map((p, i) => normalizeProduct(p, i));
      }
    } catch {
      // Fallback silencioso
    }
    return [];
  }

  function hasLocalCatalogChanges() {
    return readStorage(STORAGE_KEYS.localProducts) !== null;
  }

  async function getLocalProducts() {
    const saved = readStorage(STORAGE_KEYS.localProducts);
    if (Array.isArray(saved)) {
      return saved.map((p, i) => normalizeProduct(p, i));
    }
    return loadBaseCatalog();
  }

  function setLocalProducts(products) {
    const normalized = products.map((p, i) => normalizeProduct(p, i));
    writeStorage(STORAGE_KEYS.localProducts, normalized);
    writeStorage(STORAGE_KEYS.localUpdatedAt, new Date().toISOString());
    return normalized;
  }

  function resetLocalCatalog() {
    removeStorage(STORAGE_KEYS.localProducts);
    removeStorage(STORAGE_KEYS.localSettings);
    removeStorage(STORAGE_KEYS.localUpdatedAt);
  }

  // ===================================================================
  // API UNIFICADA DE PRODUCTOS Y AJUSTES
  // ===================================================================
  async function fetchProducts(options = {}) {
    const includeInactive = Boolean(options.includeInactive);
    if (isSupabaseConfigured()) {
      const cfg = getConfig();
      const filter = includeInactive ? '' : '&active=eq.true';
      const response = await sbFetch(
        `/rest/v1/${encodeURIComponent(cfg.productsTable)}?select=*${filter}&order=sort_order.asc,name.asc`,
        { method: 'GET', cache: 'no-store' },
        false
      );
      const rows = await response.json();
      return {
        source: 'supabase',
        products: Array.isArray(rows) ? rows.map((r, i) => normalizeProduct(r, i)) : []
      };
    }

    const list = await getLocalProducts();
    return {
      source: hasLocalCatalogChanges() ? 'local-edited' : 'local-base',
      products: includeInactive ? list : list.filter(p => p.active !== false)
    };
  }

  async function saveProduct(product) {
    const normalized = normalizeProduct(product);
    if (isSupabaseConfigured()) {
      const cfg = getConfig();
      const response = await sbFetch(
        `/rest/v1/${encodeURIComponent(cfg.productsTable)}?on_conflict=id`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Prefer: 'return=representation,resolution=merge-duplicates'
          },
          body: JSON.stringify([toDbRow(normalized)])
        },
        true
      );
      const rows = await response.json();
      return normalizeProduct(rows[0] || normalized);
    }

    const list = await getLocalProducts();
    const index = list.findIndex(item => item.id === normalized.id);
    if (index >= 0) {
      list[index] = { ...normalized, updatedAt: new Date().toISOString() };
    } else {
      list.unshift({ ...normalized, updatedAt: new Date().toISOString() });
    }
    setLocalProducts(list);
    return normalized;
  }

  async function saveProductsBatch(products) {
    const normalized = products.map((p, i) => normalizeProduct(p, i));
    if (!normalized.length) return [];

    if (isSupabaseConfigured()) {
      const cfg = getConfig();
      const response = await sbFetch(
        `/rest/v1/${encodeURIComponent(cfg.productsTable)}?on_conflict=id`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Prefer: 'return=representation,resolution=merge-duplicates'
          },
          body: JSON.stringify(normalized.map(toDbRow))
        },
        true
      );
      const rows = await response.json();
      return Array.isArray(rows) ? rows.map((r, i) => normalizeProduct(r, i)) : normalized;
    }

    const list = await getLocalProducts();
    const byId = new Map(list.map(item => [item.id, item]));
    const now = new Date().toISOString();
    normalized.forEach(item => {
      byId.set(item.id, { ...item, updatedAt: now });
    });
    const merged = [...byId.values()].sort((a, b) => (a.sortOrder - b.sortOrder) || a.name.localeCompare(b.name, 'es'));
    setLocalProducts(merged);
    return normalized;
  }

  async function deleteProduct(id) {
    if (isSupabaseConfigured()) {
      const cfg = getConfig();
      await sbFetch(
        `/rest/v1/${encodeURIComponent(cfg.productsTable)}?id=eq.${encodeURIComponent(id)}`,
        { method: 'DELETE' },
        true
      );
      return true;
    }

    const list = await getLocalProducts();
    const filtered = list.filter(item => item.id !== id);
    setLocalProducts(filtered);
    return true;
  }

  async function fetchSettings() {
    if (isSupabaseConfigured()) {
      try {
        const cfg = getConfig();
        const response = await sbFetch(
          `/rest/v1/${encodeURIComponent(cfg.settingsTable)}?id=eq.1&select=*`,
          { method: 'GET', cache: 'no-store' },
          false
        );
        const rows = await response.json();
        if (Array.isArray(rows) && rows[0]) {
          return normalizeSettings(rows[0]);
        }
      } catch {
        // Fallback a valores por defecto si todavía no existe la tabla
      }
      return normalizeSettings(DEFAULT_SETTINGS);
    }

    const saved = readStorage(STORAGE_KEYS.localSettings);
    return normalizeSettings(saved || DEFAULT_SETTINGS);
  }

  async function saveSettings(settings) {
    const normalized = normalizeSettings(settings);
    if (isSupabaseConfigured()) {
      const cfg = getConfig();
      const response = await sbFetch(
        `/rest/v1/${encodeURIComponent(cfg.settingsTable)}?on_conflict=id`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Prefer: 'return=representation,resolution=merge-duplicates'
          },
          body: JSON.stringify([toSettingsRow(normalized)])
        },
        true
      );
      const rows = await response.json();
      return normalizeSettings(rows[0] || normalized);
    }

    writeStorage(STORAGE_KEYS.localSettings, normalized);
    writeStorage(STORAGE_KEYS.localUpdatedAt, new Date().toISOString());
    return normalized;
  }

  // ===================================================================
  // COMPRESIÓN Y SUBIDA DE IMÁGENES
  // ===================================================================
  function compressImage(file, maxDimension = 1000, quality = 0.84) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//i.test(file.type)) {
        reject(new Error('Elegí un archivo de imagen válido (JPG, PNG o WebP).'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('No pudimos leer la foto seleccionada.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('La imagen parece estar dañada o en un formato no compatible.'));
        img.onload = () => {
          let width = img.naturalWidth || img.width;
          let height = img.naturalHeight || img.height;
          if (width > maxDimension || height > maxDimension) {
            const ratio = Math.min(maxDimension / width, maxDimension / height);
            width = Math.max(1, Math.round(width * ratio));
            height = Math.max(1, Math.round(height * ratio));
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          const tryEncode = (mimeType, ext) => new Promise(res => {
            canvas.toBlob(blob => {
              if (blob && blob.type === mimeType) {
                res({ blob, mimeType, ext, width, height });
              } else {
                res(null);
              }
            }, mimeType, quality);
          });

          tryEncode('image/webp', 'webp').then(result => {
            if (result) return result;
            return tryEncode('image/jpeg', 'jpg');
          }).then(result => {
            if (!result) {
              reject(new Error('No pudimos optimizar la foto en este navegador.'));
              return;
            }
            resolve(result);
          });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('No pudimos procesar la foto.'));
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  }

  async function uploadProductImage(file, productHint = 'producto') {
    const maxDim = isSupabaseConfigured() ? 1000 : 720;
    const quality = isSupabaseConfigured() ? 0.84 : 0.78;
    const encoded = await compressImage(file, maxDim, quality);
    const sizeKB = Math.max(1, Math.round(encoded.blob.size / 1024));

    if (isSupabaseConfigured()) {
      const cfg = getConfig();
      const safeName = slugify(productHint);
      const filePath = `${safeName}-${Date.now()}.${encoded.ext}`;
      await sbFetch(
        `/storage/v1/object/${encodeURIComponent(cfg.bucket)}/${filePath}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': encoded.mimeType,
            'x-upsert': 'true'
          },
          body: encoded.blob
        },
        true
      );
      return {
        url: `${cfg.url}/storage/v1/object/public/${encodeURIComponent(cfg.bucket)}/${filePath}`,
        sizeKB,
        width: encoded.width,
        height: encoded.height,
        storage: 'supabase'
      };
    }

    const dataUrl = await blobToDataUrl(encoded.blob);
    return {
      url: dataUrl,
      sizeKB,
      width: encoded.width,
      height: encoded.height,
      storage: 'local'
    };
  }

  root.FrutasLamStore = {
    STORAGE_KEYS,
    DEFAULT_CATEGORIES,
    DEFAULT_SETTINGS,
    escapeHtml,
    slugify,
    round2,
    formatQuantity,
    defaultPresentationLabel,
    computeWholesaleUnitPrice,
    computeRetailUnitPrice,
    normalizeProduct,
    normalizeSettings,
    getConfig,
    isSupabaseConfigured,
    saveLocalOverride,
    clearLocalOverride,
    signIn,
    signOut,
    getValidSession,
    resolveAuthEmail,
    formatDisplayUser,
    loadBaseCatalog,
    hasLocalCatalogChanges,
    resetLocalCatalog,
    fetchProducts,
    saveProduct,
    saveProductsBatch,
    deleteProduct,
    fetchSettings,
    saveSettings,
    compressImage,
    uploadProductImage
  };
})(typeof window !== 'undefined' ? window : globalThis);
