-- =====================================================================
-- FRUTAS LAM · CONFIGURACIÓN INICIAL DE SUPABASE
-- =====================================================================
-- Cómo usar este archivo:
-- 1. Creá un proyecto gratuito en https://supabase.com
-- 2. Andá a "SQL Editor" → "New query"
-- 3. Pegá todo este archivo y hacé clic en "Run"
-- 4. Andá a "Authentication" → "Users" → "Add user" y creá el email
--    y contraseña con los que va a entrar tu cliente al panel admin.
-- 5. Copiá Project URL y anon public key en supabase-config.js
-- 6. Abrí admin.html, iniciá sesión y tocá "Subir catálogo actual".
-- =====================================================================

-- 1. Tabla de productos (catálogo mayorista y minorista)
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Frutos secos varios',
  badge TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  contains TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT true,
  in_stock BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 100,

  -- Presentación y precio mayorista
  unit TEXT NOT NULL DEFAULT 'kg',
  package_kg NUMERIC(12, 3) NOT NULL DEFAULT 10,
  package_unit TEXT NOT NULL DEFAULT 'Caja x 10 kg',
  wholesale_package_label TEXT NOT NULL DEFAULT '',
  price_per_kg NUMERIC(14, 2),
  package_total_price NUMERIC(14, 2),
  wholesale_consult BOOLEAN NOT NULL DEFAULT false,

  -- Presentación y precio minorista (admite gramos, kg, frascos, etc.)
  retail_quantity NUMERIC(12, 3) NOT NULL DEFAULT 1,
  retail_unit TEXT NOT NULL DEFAULT 'kg',
  retail_presentation TEXT NOT NULL DEFAULT '1 kg',
  retail_price NUMERIC(14, 2),
  retail_total NUMERIC(14, 2),
  retail_consult BOOLEAN NOT NULL DEFAULT false,

  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Índice para ordenar rápido en la tienda
CREATE INDEX IF NOT EXISTS idx_products_active_sort
  ON public.products (active, sort_order, name);

-- 2. Tabla de configuración general del negocio (1 sola fila id = 1)
CREATE TABLE IF NOT EXISTS public.store_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  business_name TEXT NOT NULL DEFAULT 'Frutas LAM',
  whatsapp_wholesale TEXT NOT NULL DEFAULT '5492634761151',
  whatsapp_retail TEXT NOT NULL DEFAULT '5492634339550',
  wholesale_pickup TEXT NOT NULL DEFAULT 'Ingeniero Giagnoni, Junín',
  wholesale_maps TEXT NOT NULL DEFAULT 'https://maps.app.goo.gl/3Xq155JCwf7fQ5Y49',
  retail_pickup TEXT NOT NULL DEFAULT '9 de Julio 1189, Mendoza Ciudad',
  instagram_user TEXT NOT NULL DEFAULT '@lamfruts',
  instagram_url TEXT NOT NULL DEFAULT 'https://www.instagram.com/lamfruts/',
  wholesale_banner TEXT NOT NULL DEFAULT 'Granel: caja de 10 kg. Mixes: bolsón de 5 kg. Cada ficha indica el precio por unidad y el total de la presentación.',
  retail_banner TEXT NOT NULL DEFAULT 'Precios minoristas por presentación o peso. Elegí el gramaje y armá tu pedido.',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.store_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- Trigger para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_store_settings_updated_at ON public.store_settings;
CREATE TRIGGER trg_store_settings_updated_at
  BEFORE UPDATE ON public.store_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Seguridad (Row Level Security):
--    - Cualquier visitante de la web puede LEER productos y datos del negocio.
--    - SOLO el administrador logueado puede CREAR, EDITAR o BORRAR.
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lectura publica de productos" ON public.products;
CREATE POLICY "Lectura publica de productos"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin gestiona productos" ON public.products;
CREATE POLICY "Admin gestiona productos"
  ON public.products
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Lectura publica de configuracion" ON public.store_settings;
CREATE POLICY "Lectura publica de configuracion"
  ON public.store_settings
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin gestiona configuracion" ON public.store_settings;
CREATE POLICY "Admin gestiona configuracion"
  ON public.store_settings
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 4. Bucket público de Storage para fotos de productos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'productos',
  'productos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO UPDATE
  SET public = true,
      file_size_limit = 5242880,
      allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

DROP POLICY IF EXISTS "Fotos de productos publicas" ON storage.objects;
CREATE POLICY "Fotos de productos publicas"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'productos');

DROP POLICY IF EXISTS "Admin sube fotos de productos" ON storage.objects;
CREATE POLICY "Admin sube fotos de productos"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'productos');

DROP POLICY IF EXISTS "Admin actualiza fotos de productos" ON storage.objects;
CREATE POLICY "Admin actualiza fotos de productos"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'productos')
  WITH CHECK (bucket_id = 'productos');

DROP POLICY IF EXISTS "Admin borra fotos de productos" ON storage.objects;
CREATE POLICY "Admin borra fotos de productos"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'productos');
