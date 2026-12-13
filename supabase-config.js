/**
 * CONFIGURACIÓN DE SUPABASE · FRUTAS LAM
 * -------------------------------------------------------------------
 * Proyecto conectado en vivo (región São Paulo · sa-east-1).
 * La clave pública (anonKey) es segura en el frontend: la escritura
 * está protegida por Supabase Auth + Row Level Security (RLS).
 */
window.SUPABASE_CONFIG = {
  url: "https://drccfvpyasbuhftgvsro.supabase.co",
  anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRyY2NmdnB5YXNidWhmdGd2c3JvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxOTA2MDEsImV4cCI6MjExMjc2NjYwMX0.ymKwRW1y_9e3zrnIYWs17y369lJ6xapZ8wrL15hXK3A",
  bucket: 'productos',
  productsTable: 'products',
  settingsTable: 'store_settings'
};
