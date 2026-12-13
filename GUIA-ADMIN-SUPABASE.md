# Guía rápida · Panel de Administración + Supabase (Frutas LAM)

El panel de administración vive en `admin.html` dentro del mismo sitio estático (funciona perfecto en **GitHub Pages** sin pagar servidor).

Mientras no conectes Supabase, el panel ya anda en **Modo prueba local** (guarda los cambios en tu navegador para que puedas probar todo y verlo en vivo en `index.html`).

---

## Cómo activar Supabase en 5 minutos (gratis y en vivo para todos)

### Paso 1 · Crear el proyecto gratuito en Supabase
1. Entrá a [supabase.com](https://supabase.com) e iniciá sesión (podés entrar con GitHub).
2. Tocá **New project**.
3. Elegí un nombre (ej. `frutas-lam`), una contraseña segura para la base de datos y región **South America (São Paulo)** para que cargue rapidísimo desde Argentina.
4. Esperá ~1 minuto a que termine de crearse.

### Paso 2 · Crear las tablas y el bucket de fotos
1. En el menú izquierdo de Supabase, entrá a **SQL Editor** → **New query**.
2. Abrí el archivo `supabase-setup.sql` de este proyecto, copiá todo su contenido y pegalo en el editor.
3. Hacé clic en **Run** (botón verde). Debe decir `Success. No rows returned`.

Esto deja listo:
- La tabla `products` (catálogo mayorista, minorista, gramajes, stock, visibilidad y fotos).
- La tabla `store_settings` (teléfonos de WhatsApp, retiros y avisos).
- El bucket público `productos` en **Storage** para subir fotos.
- Reglas de seguridad (**RLS**): cualquier visitante puede leer la tienda, pero **solo el usuario administrador logueado** puede editar precios, subir fotos o borrar productos.

### Paso 3 · Crear el usuario y contraseña de tu cliente
1. En el menú izquierdo de Supabase, andá a **Authentication** → **Users**.
2. Tocá **Add user** → **Create new user**.
3. Escribí el **Email** y la **Contraseña** que le vas a pasar a tu cliente para entrar al panel.
4. Dejá activada la casilla **Auto Confirm User** y tocá **Create user**.

### Paso 4 · Conectar la web con Supabase
1. En Supabase andá a **Project Settings** (ícono de engranaje abajo a la izquierda) → **API**.
2. Copiá dos datos:
   - **Project URL** (ej. `https://abcdefghijkl.supabase.co`)
   - **Project API keys → `anon` `public`** (la clave larga `eyJ...`; **nunca** uses `service_role`).
3. Abrí `supabase-config.js` en tu proyecto y pegalos ahí:
   ```js
   window.SUPABASE_CONFIG = {
     url: 'https://TU-PROYECTO.supabase.co',
     anonKey: 'TU-ANON-PUBLIC-KEY',
     bucket: 'productos',
     productsTable: 'products',
     settingsTable: 'store_settings'
   };
   ```
4. Subí los archivos actualizados a GitHub Pages (o regenerá el paquete con `python3 scripts/preparar-publicacion.py`).

### Paso 5 · Cargar los 45 productos actuales en 1 clic
1. Abrí `https://tu-pagina/admin.html`.
2. Iniciá sesión con el email y contraseña creados en el Paso 3.
3. Arriba te va a aparecer el aviso **"Tu base de datos en Supabase está vacía"** con el botón **"Subir los 45 productos actuales"**.
4. Tocá ese botón ¡y listo! Toda la tienda ya corre en vivo desde Supabase.

---

## Qué puede hacer tu cliente desde el panel (`admin.html`)

- **Cambiar precios al toque**: editar precios mayoristas y minoristas directo desde la lista y guardar todos juntos con un solo botón.
- **Agregar productos nuevos con foto**: sacar o elegir una foto desde el celular o la compu (se comprime automáticamente para que la web cargue rápido), elegir categoría (o crear una nueva), gramaje y precio mayorista y minorista, viendo en vivo cómo queda la ficha.
- **Controlar stock sin borrar productos**: un switch por producto para marcar **Sin stock** u **Ocultar** temporalmente un artículo fuera de temporada.
- **Aumentar por porcentaje (%)**: subir o bajar toda la tienda o una categoría (ej. `+10%` solo a Nueces) con redondeo prolijo a `$50` o `$100` y vista previa antes de aplicar.
- **Copiar lista para WhatsApp y exportar Excel (CSV)**: generar en 1 clic la lista actualizada lista para pegar en difusiones de WhatsApp.
- **Actualizar datos del negocio**: cambiar WhatsApp mayorista/minorista, direcciones de retiro y avisos sin tocar código.
