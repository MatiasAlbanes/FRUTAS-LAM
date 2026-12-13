/**
 * FRUTAS LAM - FRUTOS SECOS (Mendoza)
 * LÓGICA INTERACTIVA DEL CATÁLOGO Y COTIZADOR WHATSAPP
 * Precios de lista: Mayoristas por kilo (llevando caja cerrada).
 * Ambas listas se actualizan desde la planilla publicada.
 */

// =====================================================================
// CONFIGURACIÓN PRINCIPAL
// =====================================================================
const APP_CONFIG = {
  whatsappNumber: '5492634761151', // Mayorista
  retailWhatsappNumber: '5492634339550',
  businessName: 'Frutas LAM',
  tagline: 'Calidad y sabor en cada bocado',
  pickupAddress: '9 de Julio 1189, Mendoza Ciudad',
  instagramUser: '@lamfruts',
  instagramUrl: 'https://www.instagram.com/lamfruts/',
  wholesalePickup: 'Ingeniero Giagnoni, Junín',
  wholesaleMaps: 'https://maps.app.goo.gl/3Xq155JCwf7fQ5Y49',
  retailPickup: '9 de Julio 1189, Mendoza Ciudad'
};

// =====================================================================
// CATÁLOGO ACTUAL: PRODUCTOS CON FOTO FINAL Y PRECIO CONFIRMADO
// pricePerKg es el precio por unidad; packageTotalPrice, el total de la presentación. Son valores de
// referencia: los importes que se muestran salen siempre de la planilla (o de data/precios.csv).
// =====================================================================
// Orden visual: color y variedad primero; productos de menor contraste al final.
const PRODUCTS_DATA = [
  {
    id: 'mix-tropical-premium',
    name: 'Mix Tropical Premium',
    category: 'Mixes',
    badge: '',
    description: 'Mix Tropical Premium.',
    contains: 'Nuez extra light, almendra, castaña cajú, chip banana, maní, pasas negras, pasas rubias, papaya en cubo, fruta glaseada',
    image: 'assets/productos/tropical-premium.webp',
    pricePerKg: 8200,
    unit: 'kg',
    packageKg: 5,
    packageUnit: 'Bolsón x 5 kg',
    packageTotalPrice: 41000
  },
  {
    id: 'papaya',
    name: 'Papaya Multicolor',
    category: 'Deshidratados',
    badge: '',
    description: 'Papaya Multicolor.',
    image: 'assets/productos/papaya-multicolor.webp',
    pricePerKg: 6800,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 68000
  },
  {
    id: 'mix-frutal',
    name: 'Mix Frutal',
    category: 'Mixes',
    badge: '',
    description: 'Mix Frutal.',
    contains: 'Nuez extra light, ananá, kiwi, cereza, fruta glaseada, pomelo en cubo, durazno medallón, papaya en cubo, chip banana, pasas rubias y negras',
    image: 'assets/productos/mix-frutal.webp',
    pricePerKg: 8900,
    unit: 'kg',
    packageKg: 5,
    packageUnit: 'Bolsón x 5 kg',
    packageTotalPrice: 44500
  },
  {
    // Mix Europeo: se ve como «Consultar precio» hasta que el cliente cargue su precio en la planilla
    // (EDITAR PRECIOS → DATOS WEB). Al cargarlo pasa a venderse como cualquier otro mix, sin tocar el código.
    id: 'mix-europeo',
    name: 'Mix Europeo',
    category: 'Mixes',
    description: 'Mix Europeo.',
    contains: 'Nuez extra light, almendra, castaña cajú, avellana, pasas rubias y negras',
    image: 'assets/productos/mix-europeo.webp',
    unit: 'kg',
    packageKg: 5,
    packageUnit: 'Bolsón x 5 kg',
    pricePerKg: null,
    packageTotalPrice: null,
    retailPrice: null,
    retailQuantity: 1,
    retailTotal: null,
    optionalPriceRow: true,
    consultationOnly: true
  },
  {
    id: 'pistacho-con-cascara',
    name: 'Pistacho c/c (con cáscara)',
    category: 'Frutos secos varios',
    badge: 'Favorito',
    description: 'Pistachos con cáscara.',
    image: 'assets/productos/pistacho-con-cascara.webp',
    pricePerKg: 26800,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 268000
  },
  {
    id: 'mix-tropical-sin-mani',
    name: 'Mix Tropical sin Maní',
    category: 'Mixes',
    badge: '',
    description: 'Mix Tropical sin Maní.',
    contains: 'Nuez extra light, almendra, castaña cajú, chip banana, papaya en cubo, pasas rubias y negras',
    image: 'assets/productos/tropical-sin-mani.webp',
    pricePerKg: 9700,
    unit: 'kg',
    packageKg: 5,
    packageUnit: 'Bolsón x 5 kg',
    packageTotalPrice: 48500
  },
  {
    id: 'mix-patagonia',
    name: 'Mix Patagonia',
    category: 'Mixes',
    badge: '',
    description: 'Mix Patagonia.',
    contains: 'Nuez extra light, almendra, castaña cajú, coco en escamas, maní, pasas negras, pasas rubias, cereza glaseada',
    image: 'assets/productos/mix-patagonia.webp',
    pricePerKg: 8700,
    unit: 'kg',
    packageKg: 5,
    packageUnit: 'Bolsón x 5 kg',
    packageTotalPrice: 43500
  },
  {
    id: 'mix-tropical-comun',
    name: 'Mix Tropical Común',
    category: 'Mixes',
    badge: '',
    description: 'Mix Tropical Común.',
    contains: 'Nuez extra light, almendra, chip banana, maní, pasas negras, papaya en cubo',
    image: 'assets/productos/tropical-comun.webp',
    pricePerKg: 6900,
    unit: 'kg',
    packageKg: 5,
    packageUnit: 'Bolsón x 5 kg',
    packageTotalPrice: 34500
  },
  {
    id: 'mix-clasico-sin-mani',
    name: 'Mix Clásico sin Maní',
    category: 'Mixes',
    badge: '',
    description: 'Mix Clásico sin Maní.',
    contains: 'Nuez extra light, almendra, castaña cajú, pasas rubias y negras',
    image: 'assets/productos/clasico-sin-mani.webp',
    pricePerKg: 9700,
    unit: 'kg',
    packageKg: 5,
    packageUnit: 'Bolsón x 5 kg',
    packageTotalPrice: 48500
  },
  {
    id: 'mix-clasico-con-mani',
    name: 'Mix Clásico con Maní',
    category: 'Mixes',
    badge: '',
    description: 'Mix Clásico con Maní.',
    contains: 'Nuez extra light, almendra, castaña cajú, chip banana, maní, pasas rubias y negras',
    image: 'assets/productos/clasico-con-mani.webp',
    pricePerKg: 8900,
    unit: 'kg',
    packageKg: 5,
    packageUnit: 'Bolsón x 5 kg',
    packageTotalPrice: 44500
  },
  {
    id: 'mix-tropical-mega-eco',
    name: 'Mix Tropical MegaECO',
    category: 'Mixes',
    badge: '',
    description: 'Mix Tropical MegaECO.',
    contains: 'Nuez ámbar, almendra, chip banana, maní, pasas negras, papaya en cubo',
    image: 'assets/productos/mix-mega-eco.webp',
    pricePerKg: 5400,
    unit: 'kg',
    packageKg: 5,
    packageUnit: 'Bolsón x 5 kg',
    packageTotalPrice: 27000
  },
  {
    id: 'mix-cervecero',
    name: 'Mix Cervecero',
    category: 'Mixes',
    badge: '',
    description: 'Mix Cervecero.',
    contains: 'Maíz frito, maní saborizado, semilla de zapallo, maní salado',
    image: 'assets/productos/mix-cervecero.webp',
    pricePerKg: 5560,
    unit: 'kg',
    packageKg: 5,
    packageUnit: 'Bolsón x 5 kg',
    packageTotalPrice: 27800
  },
  {
    id: 'medallon-durazno',
    name: 'Medallón de Durazno',
    category: 'Deshidratados',
    badge: 'Cuyo Especial',
    description: 'Medallones tiernos de durazno amarillo deshidratado, aroma frutal concentrado y textura suave.',
    image: 'assets/productos/medallon-de-durazno.webp',
    pricePerKg: 9400,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 94000
  },
  {
    id: 'banana-chips',
    name: 'Banana Chips Crocantes',
    category: 'Deshidratados',
    badge: 'Snack Saludable',
    description: 'Crocantes chips de banana deshidratada y dorada al punto justo, snack nutritivo de alta energía.',
    image: 'assets/productos/chips-banana.webp',
    pricePerKg: 10500,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 105000
  },
  {
    id: 'pelon-durazno',
    name: 'Pelón de Durazno',
    category: 'Deshidratados',
    badge: 'Típico Cuyano',
    description: 'Pelones artesanales desecados, tradicionales de la mesa mendocina para compotas y consumo natural.',
    image: 'assets/productos/durazno-pelon.webp',
    pricePerKg: 6200,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 62000
  },
  {
    id: 'pasa-rubia-grande',
    name: 'Pasa Rubia Grande',
    category: 'Deshidratados',
    badge: 'Gourmet',
    description: 'Pasa dorada sultanina de gran tamaño, dulzor delicado con sutil toque cítrico, limpia y sin semillas.',
    image: 'assets/productos/pasa-rubia-grande.webp',
    pricePerKg: 7500,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 75000
  },
  {
    id: 'granola-artesanal',
    name: 'Granola Artesanal',
    category: 'Frutos secos varios',
    badge: 'Con Miel y Frutos',
    description: 'Granola clásica sin coco.',
    image: 'assets/productos/granola-clasica.webp',
    pricePerKg: 4350,
    unit: 'kg',
    packageKg: 20,
    packageUnit: 'Bolsón x 20 kg',
    packageTotalPrice: 87000,
    wholesalePackageLabel: 'bolsón'
  },
  {
    id: 'castana-caju-vietnam',
    name: 'Castaña Cajú Vietnam',
    category: 'Frutos secos varios',
    badge: 'Importación',
    description: 'Castañas de cajú de Vietnam.',
    image: 'assets/productos/castana-de-caju-vietnam.webp',
    pricePerKg: 12200,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 122000
  },
  {
    id: 'nuez-mariposa-blanca',
    name: 'Nuez Mariposa Blanca (Partida a mano)',
    category: 'Nueces',
    badge: 'Selección Especial',
    description: 'Mitades mariposa blanca partidas a mano, calibre parejo y textura crocante de primera selección.',
    image: 'assets/productos/nuez-mariposa-blanca-partida-a-mano.webp',
    pricePerKg: 13150,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 131500
  },
  {
    id: 'almendra-guara-6',
    name: 'Almendra Guara N° 6',
    category: 'Almendras',
    badge: 'Premium',
    description: 'Almendra variedad Guara calibre N° 6.',
    image: 'assets/productos/almendra-guara-6.webp?v=original-centrada-20261106',
    pricePerKg: 22070,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 220700
  },
  {
    id: 'almendra-marinada-5-6',
    name: 'Almendra Marinada N° 5/6',
    category: 'Almendras',
    badge: 'Calibre Grande',
    description: 'Almendra marinada calibre N° 5/6.',
    image: 'assets/productos/almendra-marinada-6.webp?v=original-centrada-20261106',
    pricePerKg: 21100,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 211000
  },
  {
    id: 'almendra-guara-3-4',
    name: 'Almendra Guara N° 3/4',
    category: 'Almendras',
    badge: 'Alta Calidad',
    description: 'Almendra variedad Guara calibre N° 3/4.',
    image: 'assets/productos/almendra-guara-n3.webp?v=original-centrada-20261106',
    pricePerKg: 19100,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 191000
  },
  {
    id: 'almendra-marinada-3-4',
    name: 'Almendra Marinada N° 3/4',
    category: 'Almendras',
    badge: 'Gourmet',
    description: 'Almendra marinada calibre N° 3/4.',
    image: 'assets/productos/almendra-marinada-3.webp?v=original-centrada-20261106',
    pricePerKg: 19600,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 196000
  },
  {
    id: 'aceite-oliva-extra-virgen',
    name: 'Aceite Oliva Extra Virgen (1 Litro)',
    category: 'Aceite y aceitunas',
    badge: 'Primera Prensada',
    description: 'Aceite de oliva extra virgen de primera prensada en frío, baja acidez y frutado fresco mendocino.',
    image: 'assets/productos/aceite-de-oliva-1l.webp',
    pricePerKg: 12100,
    unit: 'litro',
    packageKg: 1,
    packageUnit: 'Botella x 1 litro',
    packageTotalPrice: 12100
  },
  {
    id: 'miel-pura-campo-medio-kg',
    name: 'Miel Pura de Campo x 1/2 kg',
    category: 'Frutos secos varios',
    badge: '100% Pura',
    description: 'Miel cruda de flores de campo sin pasteurizar ni agregados, textura untuosa y aroma dulce natural.',
    image: 'assets/productos/miel-pura-500gr.webp',
    pricePerKg: 4950,
    unit: 'frasco',
    packageKg: 1,
    packageUnit: 'Frasco x 1/2 kg',
    packageTotalPrice: 4950
  },
  {
    id: 'aceite-oliva-extra-virgen-5l',
    name: 'Aceite Oliva Extra Virgen (5 Litros)',
    category: 'Aceite y aceitunas',
    badge: '',
    description: 'Aceite Oliva Extra Virgen (5 Litros).',
    image: 'assets/productos/aceite-de-oliva-5l.webp',
    pricePerKg: 11400,
    unit: 'litro',
    packageKg: 5,
    packageUnit: 'Bidón x 5 litros',
    packageTotalPrice: 57000
  },
  {
    id: 'aceituna-descarozada-granel',
    name: 'Aceituna Verde Descarozada (Granel)',
    category: 'Aceite y aceitunas',
    badge: 'Sin Carozo',
    description: 'Aceitunas verdes descarozadas carnosas y suaves al granel, perfectas para pizzas, empanadas y picadas.',
    image: 'assets/productos/aceituna-descarozada-verde.webp',
    pricePerKg: 5900,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 59000
  },
  {
    id: 'tomate-deshidratado-1ra',
    name: 'Tomate Deshidratado 1ra',
    category: 'Deshidratados',
    badge: '1ra Calidad',
    description: 'Tomates mendocinos secados al sol de primera calidad, sabor intenso y color vivo para ensaladas y pastas.',
    image: 'assets/productos/tomate-deshidratado.webp',
    pricePerKg: 11200,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 112000
  },
  {
    id: 'datil-argelia-sin-carozo',
    name: 'Dátil Argelia sin Carozo',
    category: 'Deshidratados',
    badge: 'Deglet Nour',
    description: 'Dátiles importados de Argelia sin carozo, textura melosa con notas a miel y caramelo natural.',
    image: 'assets/productos/datiles-de-algeria.webp',
    pricePerKg: 12000,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 120000
  },
  {
    id: 'nuez-mariposa-light',
    name: 'Nuez Mariposa Light',
    category: 'Nueces',
    badge: '',
    description: 'Nuez Mariposa Light.',
    image: 'assets/productos/nuez-mariposa-light.webp',
    pricePerKg: 12200,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 122000
  },
  {
    id: 'nuez-mariposa-ambar-light',
    name: 'Nuez Mariposa Ámbar-Light',
    category: 'Nueces',
    badge: 'Excelente Precio',
    description: 'Nuez mariposa color ámbar claro, sabor intenso y gran valor nutricional a un precio muy conveniente.',
    image: 'assets/productos/nuez-mariposa-ambar-light.webp',
    pricePerKg: 9900,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 99000
  },
  {
    id: 'nuez-cuartos-blanca',
    name: 'Nuez Cuartos Blanca',
    category: 'Nueces',
    badge: 'Ideal Repostería',
    description: 'Cuartos de nuez blanca seleccionados, gran rendimiento para panificación, granola y consumo diario.',
    image: 'assets/productos/nuez-cuarto-extra-light.webp',
    pricePerKg: 12100,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 121000
  },
  {
    id: 'mani-sin-sal',
    name: 'Maní sin Sal (Tostado)',
    category: 'Frutos secos varios',
    badge: 'Económico',
    description: 'Maní cordobés tostado natural sin agregado de sal ni aceites, repelado y de calibre parejo.',
    image: 'assets/productos/mani-sin-sal.webp',
    pricePerKg: 3100,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 31000
  },
  {
    id: 'almendra-partida',
    name: 'Almendra Partida',
    category: 'Almendras',
    badge: 'Económica',
    description: 'Trozos de almendra natural, rinde al máximo en rellenos, galletitas, turrones y barras de cereal.',
    image: 'assets/productos/almendra-partida.webp?v=original-centrada-20261106',
    pricePerKg: 15350,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 153500
  },
  {
    id: 'pasa-jumbo',
    name: 'Pasa Jumbo de Uva',
    category: 'Deshidratados',
    badge: 'Extra Grande',
    description: 'Pasas de uva morocha de gran calibre jumbo seleccionadas, carnosas, suaves y sin semillas.',
    image: 'assets/productos/pasa-morocha-doble-jumbo.webp',
    pricePerKg: 4760,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 47600
  },
  {
    id: 'pasa-flame',
    name: 'Pasa Flame Mendocina',
    category: 'Deshidratados',
    badge: 'Más Vendida',
    description: 'Pasas de uva tinta Flame de fincas de Mendoza, textura tierna y dulzor equilibrado sin semillas.',
    image: 'assets/productos/pasa-flame.webp',
    pricePerKg: 3500,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 35000
  },
  {
    id: 'higo-negro',
    name: 'Higo Negro Seco',
    category: 'Deshidratados',
    badge: 'Tradicional',
    description: 'Higos negros secados al sol en tierras cuyanas, piel delgada y corazón dulce con miel natural.',
    image: 'assets/productos/higo.webp',
    pricePerKg: 8500,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 85000
  },
  {
    id: 'ciruela-sin-carozo',
    name: 'Ciruela s/c (sin carozo)',
    category: 'Deshidratados',
    badge: 'Mendoza',
    description: 'Ciruela D\'Agen mendocina tierna, carnosa y húmeda sin carozo. Fuente natural de fibra y antioxidantes.',
    image: 'assets/productos/ciruela-dagen-sin-carozo-grande.webp',
    pricePerKg: 6950,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 69500
  },
  {
    id: 'aceituna-griega-1kg',
    name: 'Aceituna Griega Negra (1 kg)',
    category: 'Aceite y aceitunas',
    badge: 'Elaboración Propia',
    description: 'Aceituna negra estilo griego curada en sal seca y aceite, arrugada y con profundo sabor tradicional.',
    image: 'assets/productos/aceituna-negra-griega.webp',
    pricePerKg: 9300,
    unit: 'kg',
    packageKg: 1,
    packageUnit: 'Presentación x 1 kg',
    packageTotalPrice: 9300
  },
  {
    id: 'aceituna-griega-medio-kg',
    name: 'Aceituna Griega (Frasco 1/2 kg)',
    category: 'Aceite y aceitunas',
    badge: 'Presentación Frasco',
    description: 'Frasco sellado de 500g con aceitunas estilo griego listas para el consumo en picadas y aperitivos.',
    image: 'assets/productos/aceituna-negra-griega.webp',
    pricePerKg: 6200,
    unit: 'frasco',
    packageKg: 1,
    packageUnit: 'Frasco x 1/2 kg',
    packageTotalPrice: 6200
  },
  {
    id: 'aceituna-griega-5kg',
    name: 'Aceituna Griega Negra (Balde 5 kg)',
    category: 'Aceite y aceitunas',
    badge: 'Balde Mayorista',
    description: 'Balde hermético de 5 kg con aceitunas griegas negras seleccionadas para fiambrerías y gastronomía.',
    image: 'assets/productos/aceituna-negra-griega.webp',
    pricePerKg: 41500,
    unit: 'balde',
    packageKg: 1,
    packageUnit: 'Balde cerrado x 5 kg',
    packageTotalPrice: 41500
  },
  {
    id: 'harina-de-almendra',
    name: 'Harina de Almendra',
    category: 'Almendras',
    badge: 'Con piel',
    description: 'Harina de almendra con piel, presentación de 10 kg.',
    image: 'assets/productos/harina-de-almendra-con-piel-70.webp?v=original-centrada-20261106',
    pricePerKg: 2700,
    unit: 'kg',
    packageKg: 10,
    packageUnit: 'Caja x 10 kg',
    packageTotalPrice: 27000
  }
];

// Visible para consultar, separado de los artículos cotizados hasta confirmar su precio.
const CONSULTATION_PRODUCTS = [{
  id: 'miel-churqui-1kg',
  name: 'Miel Churqui x 1 kg',
  category: 'Frutos secos varios',
  description: 'Miel de monte multifloral Churqui, frasco de 1 kg.',
  image: 'assets/productos/miel-churqui-1kg.webp',
  unit: 'frasco',
  packageKg: 1,
  packageUnit: 'Frasco x 1 kg',
  pricePerKg: null,
  packageTotalPrice: null,
  retailPrice: null,
  retailQuantity: 1,
  retailTotal: null,
  optionalPriceRow: true,
  consultationOnly: true
}, {
  id: 'fruta-escurrida',
  name: 'Fruta Escurrida',
  category: 'Deshidratados',
  description: 'Fruta escurrida, disponible por kilo.',
  image: 'assets/productos/fruta-escurrida.png',
  unit: 'kg',
  packageKg: 5,
  packageUnit: 'Caja x 5 kg',
  pricePerKg: 4450,
  packageTotalPrice: 22250,
  retailPrice: 4800,
  retailQuantity: 1,
  retailTotal: 4800,
  optionalPriceRow: true
}];

// Valores de referencia (planilla del 13/11/2026). La web no los muestra: espera a leer Google Sheets
// o, si no responde, data/precios.csv. Sin precio minorista = «Consultar precio» (nunca $0).
const INITIAL_RETAIL_PRICES = {
  'nuez-mariposa-blanca': 13600,
  'nuez-cuartos-blanca': 12500,
  'nuez-mariposa-ambar-light': 10500,
  'nuez-mariposa-light': 12700,
  'almendra-marinada-3-4': 20200,
  'almendra-marinada-5-6': 21600,
  'almendra-guara-3-4': 19600,
  'almendra-guara-6': 22600,
  'almendra-partida': 15550,
  'harina-de-almendra': 3300,
  'aceituna-griega-1kg': 9700,
  'aceituna-griega-medio-kg': 6500,
  'aceituna-griega-5kg': 41500,
  'aceituna-descarozada-granel': 6300,
  'aceite-oliva-extra-virgen': 12800,
  'aceite-oliva-extra-virgen-5l': 11400,
  'castana-caju-vietnam': 12800,
  'pistacho-con-cascara': 27500,
  'mani-sin-sal': 3400,
  'miel-pura-campo-medio-kg': 5150,
  'granola-artesanal': 4800,
  'ciruela-sin-carozo': 7200,
  'pasa-jumbo': 5200,
  'pasa-rubia-grande': 7900,
  'pasa-flame': 4100,
  'banana-chips': 10900,
  'higo-negro': 8500,
  'medallon-durazno': 9800,
  'pelon-durazno': 6500,
  'datil-argelia-sin-carozo': 12350,
  'tomate-deshidratado-1ra': 11600,
  'papaya': 7300,
  'mix-tropical-comun': 7500,
  'mix-tropical-premium': 8600,
  'mix-tropical-mega-eco': 5950,
  'mix-tropical-sin-mani': 10100,
  'mix-clasico-sin-mani': 10100,
  'mix-clasico-con-mani': 9300,
  'mix-patagonia': 9200,
  'mix-cervecero': 6000,
  'mix-frutal': 9300
};
PRODUCTS_DATA.forEach(product => Object.assign(product, {
  retailPrice: INITIAL_RETAIL_PRICES[product.id] ?? null, retailQuantity: 1,
  retailTotal: INITIAL_RETAIL_PRICES[product.id] ?? null
}));

// =====================================================================
// ESTADO DE LA APLICACIÓN
// =====================================================================
const state = {
  pricingMode: 'mayorista', // 'mayorista' (default) | 'minorista'
  activeCategory: 'all',
  searchQuery: '',
  cart: [] // { cartItemId, productId, name, mode, pricePerKg, unitPrice, packageDesc, qty, image, unit }
};

// =====================================================================
// RUTAS /mayorista Y /minorista (GitHub Pages: sin reescrituras del servidor)
// =====================================================================
// /mayorista/ y /minorista/ son páginas mínimas que redirigen a la página principal con
// ?modo=…; aquí se deja la URL limpia (sin barra final, para que las rutas relativas
// de imágenes, estilos y data/precios.csv sigan resolviéndose desde la raíz).
const PRICING_MODES = ['mayorista', 'minorista'];

function modeFromLocation(loc = window.location) {
  if (!loc) return null;
  const fromQuery = new URLSearchParams(loc.search || '').get('modo');
  if (PRICING_MODES.includes(fromQuery)) return fromQuery;
  const lastSegment = (loc.pathname || '').replace(/\/+$/, '').split('/').pop();
  return PRICING_MODES.includes(lastSegment) ? lastSegment : null;
}

function urlForMode(mode, loc = window.location) {
  // El nombre de la modalidad se resuelve contra la carpeta actual, sin barra final.
  const url = new URL(mode, loc.href);
  const params = new URLSearchParams(loc.search || '');
  params.delete('modo');
  url.search = params.toString();
  url.hash = loc.hash || '';
  return url.pathname + url.search + url.hash;
}

function syncUrlWithMode(mode, method) {
  const browserHistory = window.history;
  if (!window.location || !browserHistory?.pushState) return;
  const target = urlForMode(mode);
  if (target === window.location.pathname + window.location.search + window.location.hash) return;
  browserHistory[method === 'push' ? 'pushState' : 'replaceState']({ modo: mode }, '', target);
}

// Actualización atómica: una planilla inválida conserva los últimos precios válidos.
let pricesLoading = false;
let lastPriceSource = '';
let lastPriceSync = null;
// Hasta leer la planilla (o su respaldo) no se muestra ningún importe: los valores escritos en este
// archivo son solo de referencia y pueden estar desactualizados.
let pricesReady = false;
let liveCatalogProducts = null;
let liveSettings = null;

function getCatalogProducts() {
  return liveCatalogProducts || [...PRODUCTS_DATA, ...CONSULTATION_PRODUCTS];
}

function escapeStoreHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function applyLiveStoreSettings(settings) {
  if (!settings) return;
  liveSettings = settings;
  APP_CONFIG.whatsappNumber = settings.whatsappWholesale || APP_CONFIG.whatsappNumber;
  APP_CONFIG.retailWhatsappNumber = settings.whatsappRetail || APP_CONFIG.retailWhatsappNumber;
  APP_CONFIG.wholesalePickup = settings.wholesalePickup || APP_CONFIG.wholesalePickup;
  APP_CONFIG.wholesaleMaps = settings.wholesaleMaps || APP_CONFIG.wholesaleMaps;
  APP_CONFIG.retailPickup = settings.retailPickup || APP_CONFIG.retailPickup;
  APP_CONFIG.pickupAddress = settings.retailPickup || APP_CONFIG.pickupAddress;
  APP_CONFIG.instagramUser = settings.instagramUser || APP_CONFIG.instagramUser;
  APP_CONFIG.instagramUrl = settings.instagramUrl || APP_CONFIG.instagramUrl;
  const modeInfoText = document.getElementById('modeInfoText');
  if (modeInfoText) {
    modeInfoText.textContent = state.pricingMode === 'mayorista'
      ? (settings.wholesaleBanner || modeInfoText.textContent)
      : (settings.retailBanner || modeInfoText.textContent);
  }
  syncModeContact();
}

function syncDynamicCategoryTabs() {
  const bar = typeof document.querySelector === 'function' ? document.querySelector('.catalog-filter-bar') : null;
  if (!bar || typeof document.createElement !== 'function') return;
  const products = getCatalogProducts();
  const existing = new Set([...bar.querySelectorAll('.filter-tab')].map(btn => btn.dataset.filter));
  const extraCategories = [...new Set(products.map(p => p.category).filter(Boolean))]
    .filter(cat => !existing.has(cat));
  extraCategories.forEach(cat => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'filter-tab';
    btn.dataset.filter = cat;
    btn.setAttribute('aria-pressed', String(state.activeCategory === cat));
    btn.textContent = cat;
    btn.addEventListener('click', () => setCategory(cat));
    bar.appendChild(btn);
  });
}

function updatePriceSyncStatus(message, failed = false) {
  const status = document.getElementById('priceSyncStatus');
  if (status) {
    status.textContent = message;
    status.hidden = failed;
    status.classList.toggle('sync-error', failed);
  }
  const button = document.getElementById('refreshPricesBtn');
  if (button) {
    button.disabled = pricesLoading;
    button.textContent = pricesLoading ? 'Actualizando…' : 'Actualizar precios';
  }
}
async function refreshPrices() {
  if (pricesLoading) return;
  pricesLoading = true;
  updatePriceSyncStatus('Actualizando precios…');
  let syncError = false;
  let usedFallback = false;
  const config = window.PRICES_CONFIG || {};
  const store = window.FrutasLamStore;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs || 10000);
  try {
    // 1. Si Supabase está configurado o hay ediciones locales del panel admin, leer catálogo en vivo.
    if (store && (store.isSupabaseConfigured() || store.hasLocalCatalogChanges())) {
      const [{ products, source }, settings] = await Promise.all([
        store.fetchProducts({ includeInactive: false }),
        store.fetchSettings()
      ]);
      if (Array.isArray(products) && products.length > 0) {
        liveCatalogProducts = products;
        pricesReady = true;
        applyLiveStoreSettings(settings);
        syncDynamicCategoryTabs();
        state.cart.forEach(item => {
          const product = getCatalogProducts().find(p => p.id === item.productId);
          if (product) Object.assign(item, getProductPricing(product, item.mode));
        });
        renderProducts();
        updateCartUI();
        lastPriceSync = new Date();
        lastPriceSource = source;
        return;
      }
    }

    // 2. Respaldo / flujo clásico por planilla CSV (Google Sheets o data/precios.csv).
    const readSource = async (url, numberFormat) => {
      const response = await fetch(url, {
        cache: 'no-store', signal: controller.signal, credentials: 'omit'
      });
      if (!response.ok) throw new Error(`Error HTTP ${response.status}`);
      return PriceSheet.readPrices(await response.text(), [...PRODUCTS_DATA, ...CONSULTATION_PRODUCTS], { numberFormat });
    };
    let updates;
    let source = config.csvUrl ? 'online' : 'local';
    try {
      updates = await readSource(config.csvUrl || 'data/precios.csv', config.csvUrl ? config.numberFormat : undefined);
    } catch (error) {
      // La hoja anterior todavía puede tener productos retirados o no incluir las altas.
      // Usar la lista de lanzamiento solo antes de recibir una actualización válida.
      if (lastPriceSync || !config.csvUrl || !config.fallbackCsvUrl) throw error;
      clearTimeout(timer);
      const fallbackResponse = await fetch(config.fallbackCsvUrl, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(config.timeoutMs || 10000) });
      if (!fallbackResponse.ok) throw new Error(`Error HTTP ${fallbackResponse.status}`);
      updates = PriceSheet.readPrices(await fallbackResponse.text(), [...PRODUCTS_DATA, ...CONSULTATION_PRODUCTS]);
      source = 'local';
      usedFallback = true;
    }
    let changed = !pricesReady;
    pricesReady = true;
    updates.forEach(update => {
      const product = [...PRODUCTS_DATA, ...CONSULTATION_PRODUCTS].find(p => p.id === update.id);
      if (Object.keys(update).some(key => update[key] !== product[key])) changed = true;
      Object.assign(product, update);
    });
    if (changed) {
      state.cart.forEach(item => {
        const product = getCatalogProducts().find(p => p.id === item.productId);
        if (product) Object.assign(item, getProductPricing(product, item.mode));
      });
      renderProducts();
      updateCartUI();
      if (state.cart.length) {
        showToast('Actualizamos los precios de tu pedido con la lista vigente.');
      }
    }
    lastPriceSync = new Date();
    lastPriceSource = source;
  } catch (error) {
    syncError = true;
    console.warn('No se pudo actualizar la planilla; se conservan los precios vigentes.', error);
  } finally {
    clearTimeout(timer);
    pricesLoading = false;
    const time = lastPriceSync?.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
    const localMessage = `Lista de lanzamiento vigente · No se pudo sincronizar la planilla. Última lectura local: ${time}.`;
    updatePriceSyncStatus(lastPriceSource === 'local' && config.csvUrl && config.fallbackCsvUrl
      ? localMessage
      : syncError
      ? (time ? `No pudimos actualizar. Última lectura: ${time}.` : 'No pudimos actualizar. Reintentá en unos instantes.')
      : `Precios actualizados · ${time}`, syncError || usedFallback);
  }
}

// =====================================================================
// UTILIDADES
// =====================================================================
function normalizeSearch(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function getProductPricing(product, mode) {
  if (mode === 'mayorista') {
    const consult = Boolean(product.wholesaleConsult || (product.consultationOnly && product.packageTotalPrice == null));
    return {
      pricePerKg: consult ? null : product.pricePerKg,
      unitPrice: consult ? null : product.packageTotalPrice,
      packageDesc: product.packageUnit,
      unitLabel: (product.unit === 'g' ? 'kg' : product.unit === 'ml' ? 'litro' : (product.unit || 'kg'))
    };
  }
  const consult = Boolean(product.retailConsult || (product.consultationOnly && product.retailTotal == null));
  // Envase cerrado (bidón): se vende completo, así que el total es precio por unidad × contenido
  // del envase (5 litros × $/litro). El resto se vende por la cantidad minorista de la planilla
  // (1 kg, 1 frasco, 250 g…). El total se calcula aquí una sola vez; el carrito solo lo multiplica por la cantidad.
  const rUnit = product.retailUnit || product.unit || 'kg';
  const isSmallWeight = rUnit === 'g' || rUnit === 'ml';
  const soldWhole = !isSmallWeight && /^bid[oó]n/i.test(product.packageUnit || '');
  const hasExplicitPackQty = soldWhole && Number(product.retailQuantity) > 1;
  const amount = soldWhole ? (hasExplicitPackQty ? product.retailQuantity : product.packageKg) : (product.retailQuantity || 1);
  // Un minorista vacío o en cero no es un precio válido: no se cotiza ni se vende.
  const valid = !consult && product.retailTotal > 0 && (isSmallWeight || product.retailPrice > 0);
  const total = !valid
    ? null
    : (soldWhole && !hasExplicitPackQty)
      ? Math.round(product.retailPrice * amount * 100) / 100
      : product.retailTotal;
  const unitLabelPlural = amount !== 1 && ['litro', 'frasco', 'balde'].includes(rUnit) ? rUnit + 's' : rUnit;
  const packageDesc = (!soldWhole || hasExplicitPackQty) && product.retailPresentation
    ? product.retailPresentation
    : `${amount} ${unitLabelPlural}`;
  return {
    pricePerKg: !valid ? null : (isSmallWeight ? product.retailTotal : product.retailPrice),
    unitPrice: total,
    packageDesc,
    unitLabel: isSmallWeight ? `${amount} ${rUnit}` : rUnit
  };
}

function contactNumber(mode) {
  return mode === 'minorista' ? APP_CONFIG.retailWhatsappNumber : APP_CONFIG.whatsappNumber;
}

function pickupFor(mode) {
  return mode === 'minorista' ? APP_CONFIG.retailPickup : APP_CONFIG.wholesalePickup;
}

function syncModeContact() {
  const link = typeof document.querySelector === 'function' ? document.querySelector('.floating-whatsapp-btn') : null;
  if (link) {
    link.href = `https://wa.me/${contactNumber(state.pricingMode)}?text=${encodeURIComponent(`Hola Frutas LAM! Quisiera hacer una consulta ${state.pricingMode}.`)}`;
    link.setAttribute('aria-label', `WhatsApp ${state.pricingMode}`);
    const tooltip = link.querySelector('.floating-tooltip');
    if (tooltip) tooltip.textContent = `Contacto ${state.pricingMode}`;
  }
}

function formatARS(amount) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount);
}

function showToast(message) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span>✓</span><span>${escapeStoreHtml(message)}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 2600);
}

// =====================================================================
// RENDERIZADO DEL CATÁLOGO DE PRODUCTOS
// =====================================================================
// Fichas con el desplegable «Qué contiene» abierto: se conservan cuando la grilla se vuelve a dibujar.
const openContains = new Set();

function setCategory(category) {
  const products = getCatalogProducts();
  const valid = category === 'all' || products.some(product => product.category === category);
  state.activeCategory = valid ? category : 'all';
  document.querySelectorAll('.filter-tab, .category-card').forEach(button => {
    const active = (button.dataset.filter || button.dataset.category) === state.activeCategory;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  renderProducts();
}

function renderProducts() {
  const grid = document.getElementById('productsGrid');
  const emptyState = document.getElementById('emptyState');
  if (!grid) return;

  // Filtrado por visibilidad, categoría y búsqueda
  const filtered = getCatalogProducts().filter(product => {
    if (product.active === false) return false;
    const matchCategory = state.activeCategory === 'all' || product.category === state.activeCategory;
    const q = normalizeSearch(state.searchQuery.trim());
    const matchSearch = !q ||
      normalizeSearch(product.name).includes(q) ||
      normalizeSearch(product.category).includes(q) ||
      normalizeSearch(product.description || '').includes(q) ||
      normalizeSearch(product.contains || '').includes(q);

    return matchCategory && matchSearch;
  });

  const title = document.getElementById('catalogCategoryTitle');
  if (title) title.textContent = state.activeCategory === 'all' ? 'Catálogo' : state.activeCategory;
  const count = document.getElementById('catalogResultCount');
  if (count) count.textContent = `${filtered.length} ${filtered.length === 1 ? 'producto' : 'productos'}`;

  if (filtered.length === 0) {
    grid.innerHTML = '';
    if (emptyState) emptyState.style.display = 'block';
    return;
  }

  if (emptyState) emptyState.style.display = 'none';

  const isMayorista = state.pricingMode === 'mayorista';

  grid.innerHTML = filtered.map(product => {
    let mainPriceHtml = '';
    let subPriceInfo = '';
    let btnAddText = '';

    const safeId = escapeStoreHtml(product.id);
    const safeName = escapeStoreHtml(product.name);
    const safeImage = escapeStoreHtml(product.image || 'assets/logo-lam.png');
    const safePackageUnit = escapeStoreHtml(product.packageUnit || '');
    const outOfStock = product.inStock === false;

    const pricing = getProductPricing(product, state.pricingMode);
    const unitLabel = escapeStoreHtml(pricing.unitLabel || product.unit || 'kg');
    const isConsultProduct = (
      (isMayorista && (product.wholesaleConsult || (product.consultationOnly && product.packageTotalPrice == null))) ||
      (!isMayorista && (product.retailConsult || (product.consultationOnly && product.retailTotal == null)))
    );
    const consultationOnly = isConsultProduct && (!pricesReady || pricing.unitPrice == null);

    if (consultationOnly) {
      mainPriceHtml = '<span class="price-pending">Consultar precio</span>';
      subPriceInfo = `<div class="sub-pack-row">${escapeStoreHtml(isMayorista ? product.packageUnit : (pricing.packageDesc || product.packageUnit))}</div>`;
    } else if (!pricesReady) {
      mainPriceHtml = '<span class="price-pending">Cargando precios…</span>';
      subPriceInfo = `<div class="sub-pack-row">${isMayorista ? `<strong>${safePackageUnit}</strong>` : 'Precio minorista'}</div>`;
      btnAddText = 'Cargando';
    } else if (isMayorista) {
      // MODO MAYORISTA (Precios del folleto por kilo llevando caja)
      mainPriceHtml = `
        <span class="primary-price">${formatARS(product.pricePerKg)}</span>
        <span class="price-unit">/ ${unitLabel}</span>
      `;

      const wspRetailQuery = encodeURIComponent(`Hola Frutas LAM! Quisiera consultar el precio minorista para: ${product.name}`);
      const wspLink = `https://wa.me/${APP_CONFIG.retailWhatsappNumber}?text=${wspRetailQuery}`;

      if (product.packageKg > 1 || product.unit === 'g' || product.unit === 'ml') {
        const packWord = escapeStoreHtml(product.wholesalePackageLabel || (product.category === 'Mixes' ? 'bolsón' : product.unit === 'litro' ? 'bidón' : 'caja'));
        subPriceInfo = `
          <div class="sub-pack-row"><strong>${safePackageUnit}</strong></div>
          <div class="sub-total-box">Total ${packWord}: <strong>${formatARS(product.packageTotalPrice)}</strong></div>
          <div class="sub-minorista-hint"><a href="${wspLink}" target="_blank" rel="noopener noreferrer">Consultar minorista</a></div>
        `;
      } else {
        subPriceInfo = `
          <div class="sub-pack-row"><strong>${safePackageUnit}</strong></div>
          <div class="sub-total-box">Precio cerrado: <strong>${formatARS(product.packageTotalPrice)}</strong></div>
          <div class="sub-minorista-hint"><a href="${wspLink}" target="_blank" rel="noopener noreferrer">Consultar minorista</a></div>
        `;
      }
      btnAddText = 'Agregar';
    } else {
      const available = pricing.unitPrice !== null;
      const rUnit = product.retailUnit || product.unit || 'kg';
      const isSmallWeight = rUnit === 'g' || rUnit === 'ml';

      if (available && isSmallWeight) {
        const baseRefUnit = rUnit === 'g' ? 'kg' : 'litro';
        mainPriceHtml = `<span class="primary-price">${formatARS(product.retailTotal)}</span><span class="price-unit">/ ${unitLabel}</span>`;
        subPriceInfo = `<div class="sub-pack-row"><strong>${escapeStoreHtml(pricing.packageDesc)}</strong></div>`;
        if (product.retailPrice > 0) {
          subPriceInfo += `<div class="sub-total-box">Ref: <strong>${formatARS(product.retailPrice)} / ${baseRefUnit}</strong></div>`;
        }
      } else {
        mainPriceHtml = available
          ? `<span class="primary-price">${formatARS(product.retailPrice)}</span><span class="price-unit">/ ${unitLabel}</span>`
          : '<span class="price-pending">Consultar precio</span>';
        subPriceInfo = `<div class="sub-pack-row">Venta x <strong>${escapeStoreHtml(pricing.packageDesc)}</strong></div>`;
        if (available) subPriceInfo += `<div class="sub-total-box">Total: <strong>${formatARS(pricing.unitPrice)}</strong></div>`;
      }
      btnAddText = available ? 'Agregar' : 'Sin precio';
    }

    const actionHtml = outOfStock
      ? `<a class="btn-add-cart btn-out-of-stock" href="https://wa.me/${contactNumber(state.pricingMode)}?text=${encodeURIComponent(`Hola Frutas LAM! Quería consultar cuándo vuelve a ingresar stock de ${product.name}.`)}" target="_blank" rel="noopener noreferrer">Consultar reposición</a>`
      : consultationOnly
      ? `<a class="btn-add-cart" href="https://wa.me/${contactNumber(state.pricingMode)}?text=${encodeURIComponent(`Hola Frutas LAM! Quisiera consultar el precio de ${product.name}.`)}" target="_blank" rel="noopener noreferrer">Consultar por WhatsApp</a>`
      : `
            <div class="qty-control" aria-label="Cantidad">
              <button type="button" class="qty-btn btn-minus" data-id="${safeId}" aria-label="Restar 1">-</button>
              <input type="text" class="qty-input" id="qty-${safeId}" value="1" readonly aria-label="Cantidad para ${safeName}">
              <button type="button" class="qty-btn btn-plus" data-id="${safeId}" aria-label="Sumar 1">+</button>
            </div>

            <button type="button" class="btn-add-cart" data-id="${safeId}" ${!pricesReady || (!isMayorista && pricing.unitPrice === null) ? 'disabled' : ''} aria-label="${btnAddText} ${safeName}">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
              </svg>
              <span>${btnAddText}</span>
            </button>
      `;

    return `
      <article class="product-card${outOfStock ? ' is-out-of-stock' : ''}" data-product-id="${safeId}">
        <button type="button" class="product-img-box" data-zoom-id="${safeId}" aria-label="Ampliar foto de ${safeName}">
          <img src="${safeImage}" alt="${safeName}" loading="lazy" decoding="async" width="1254" height="1254">
          ${outOfStock ? '<span class="stock-status-pill">Sin stock</span>' : ''}
        </button>

        <div class="product-body">
          <h3 class="product-name">${safeName}</h3>

          <div class="product-pricing-box">
            <div class="primary-price-line">
              ${mainPriceHtml}
            </div>
            <div class="secondary-price-line">
              ${subPriceInfo}
            </div>
          </div>

          ${product.contains ? `
          <details class="product-contains" data-contains-id="${safeId}"${openContains.has(product.id) ? ' open' : ''}>
            <summary>Qué contiene</summary>
            <p>${escapeStoreHtml(product.contains)}</p>
          </details>` : ''}

          <div class="product-actions-row">
            ${actionHtml}
          </div>
        </div>
      </article>
    `;
  }).join('');
}

// =====================================================================
// GESTIÓN DEL CARRITO / COTIZADOR
// =====================================================================
function addToCart(productId, quantity) {
  const product = getCatalogProducts().find(p => p.id === productId);
  if (!product) return;
  if (product.inStock === false) {
    showToast('Este producto se encuentra temporalmente sin stock.');
    return;
  }

  quantity = Math.max(1, Math.min(999, Math.trunc(Number(quantity)) || 1));
  const mode = state.pricingMode; // 'mayorista' | 'minorista'
  if (!pricesReady) {
    showToast('Estamos cargando los precios vigentes. Probá de nuevo en un instante.');
    return;
  }
  const pricing = getProductPricing(product, mode);
  if (!(pricing.unitPrice > 0)) {
    showToast('Este producto todavía no tiene precio cargado para esta modalidad.');
    return;
  }

  const cartItemId = `${productId}-${mode}`;
  const existing = state.cart.find(item => item.cartItemId === cartItemId);

  if (existing) {
    existing.qty = Math.min(999, existing.qty + quantity);
  } else {
    state.cart.push({
      cartItemId,
      productId: product.id,
      name: product.name,
      mode,
      ...pricing,
      qty: quantity,
      image: product.image,
      unit: pricing.unitLabel || product.unit || 'kg'
    });
  }

  updateCartUI();
  showToast(`¡${product.name} agregado a tu pedido!`);
}

function updateCartItemQty(cartItemId, delta) {
  const item = state.cart.find(i => i.cartItemId === cartItemId);
  if (!item) return;

  item.qty = Math.min(999, item.qty + delta);
  if (item.qty <= 0) {
    state.cart = state.cart.filter(i => i.cartItemId !== cartItemId);
  }

  updateCartUI();
}

function removeCartItem(cartItemId) {
  state.cart = state.cart.filter(i => i.cartItemId !== cartItemId);
  updateCartUI();
}

function clearCart() {
  state.cart = [];
  updateCartUI();
  showToast('El pedido ha sido vaciado.');
}

function updateCartUI() {
  const badge = document.getElementById('cartCount');
  const itemsContainer = document.getElementById('cartItemsContainer');
  const emptyState = document.getElementById('cartEmptyState');
  const footer = document.getElementById('cartDrawerFooter');
  const totalPriceElem = document.getElementById('cartTotalPrice');
  const totalSummaryLabel = document.getElementById('cartSummaryLabel');

  const totalItemsCount = state.cart.reduce((acc, item) => acc + item.qty, 0);
  if (badge) badge.textContent = totalItemsCount;

  if (state.cart.length === 0) {
    if (itemsContainer) itemsContainer.innerHTML = '';
    if (emptyState) emptyState.style.display = 'block';
    if (footer) footer.style.display = 'none';
    return;
  }

  if (emptyState) emptyState.style.display = 'none';
  if (footer) footer.style.display = 'flex';

  const totalEstimated = state.cart.reduce((sum, item) => sum + (item.unitPrice ?? 0) * item.qty, 0);
  const pending = state.cart.some(item => item.unitPrice === null);
  const hasMayorista = state.cart.some(item => item.mode === 'mayorista');
  const hasMinorista = state.cart.some(item => item.mode === 'minorista');

  if (itemsContainer) itemsContainer.innerHTML = state.cart.map(item => {
    const missing = item.unitPrice === null;
    const subtotal = missing ? 'Precio pendiente' : formatARS(item.unitPrice * item.qty);
    const modeLabel = item.mode === 'mayorista' ? 'Mayorista' : 'Minorista';
    const unitInfo = missing ? 'Precio pendiente'
      : `${formatARS(item.pricePerKg)} / ${item.unit}`;
    return `
      <div class="cart-item-card">
        <img src="${item.image}" alt="${item.name}" class="cart-item-img">
        <div class="cart-item-details">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-pack">${item.packageDesc} · <span class="badge-mode-${item.mode === 'mayorista' ? 'may' : 'min'}">${modeLabel}</span></div>
          <div class="cart-item-price">${unitInfo}</div>
          <div class="cart-item-bottom">
            <div class="cart-qty-control">
              <button type="button" class="btn-cart-qty" onclick="updateCartItemQty('${item.cartItemId}', -1)" aria-label="Restar una presentación">-</button>
              <span class="cart-qty-value">${item.qty}</span>
              <button type="button" class="btn-cart-qty" onclick="updateCartItemQty('${item.cartItemId}', 1)" aria-label="Sumar una presentación">+</button>
            </div>
            <div class="cart-item-subtotal">Subtotal: <strong>${subtotal}</strong></div>
            <button type="button" class="btn-cart-remove" onclick="removeCartItem('${item.cartItemId}')" title="Quitar producto">✕</button>
          </div>
        </div>
      </div>`;
  }).join('');

  if (totalPriceElem) totalPriceElem.textContent = pending ? 'Hay productos sin precio' : formatARS(totalEstimated);
  if (totalSummaryLabel) totalSummaryLabel.textContent = 'Total estimado:';
  const retailButton = document.getElementById('btnSendRetailWhatsAppOrder');
  const configureButton = (button, mode, visible) => {
    if (!button) return;
    button.hidden = !visible;
    button.disabled = state.cart.some(item => item.mode === mode && item.unitPrice === null);
    button.textContent = `Enviar pedido ${mode}`;
  };
  configureButton(document.getElementById('btnSendWhatsAppOrder'), 'mayorista', hasMayorista);
  configureButton(retailButton, 'minorista', hasMinorista);
  const pickupOption = document.querySelector('#cartDeliverySelect option[value="retiro"]');
  if (pickupOption) pickupOption.textContent = hasMayorista && hasMinorista
    ? 'Retiro en el punto de cada modalidad'
    : `Retiro: ${pickupFor(hasMinorista ? 'minorista' : 'mayorista')}`;
  const pickupNote = document.getElementById('cartPickupNote');
  if (pickupNote) pickupNote.textContent = [
    hasMayorista ? `Mayorista: ${pickupFor('mayorista')}.` : '',
    hasMinorista ? `Minorista: ${pickupFor('minorista')}.` : ''
  ].filter(Boolean).join(' ');
}

// Cada modalidad se envía a su contacto, incluso si el carrito contiene ambas.
function sendOrderToWhatsApp(mode = state.pricingMode) {
  const items = state.cart.filter(item => item.mode === mode);
  if (!items.length) {
    showToast(`No hay productos ${mode === 'mayorista' ? 'mayoristas' : 'minoristas'} en tu pedido.`);
    return;
  }
  if (items.some(item => item.unitPrice === null)) {
    showToast('Hay productos sin precio. Actualizá tu pedido antes de enviarlo.');
    return;
  }
  const customerName = document.getElementById('cartCustomerName')?.value.trim() || 'Cliente Web';
  const delivery = document.getElementById('cartDeliverySelect')?.value || 'retiro';
  const pickup = pickupFor(mode);
  const deliveryText = delivery === 'retiro'
    ? `Retiro ${mode}: ${pickup}${mode === 'mayorista' ? '\n' + APP_CONFIG.wholesaleMaps : ''}`
    : delivery;
  const total = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const itemsText = items.map(item =>
    `• ${item.qty}x ${item.name} (${item.packageDesc} @ ${formatARS(item.pricePerKg)}/${item.unit}) → ${formatARS(item.unitPrice * item.qty)}`
  ).join('\n');
  const message = `Hola Frutas LAM! Quiero realizar un *PEDIDO ${mode.toUpperCase()}* desde la web:

*Nombre / Negocio:* ${customerName}
*Forma de entrega:* ${deliveryText}

${itemsText}

*TOTAL ESTIMADO:* ${formatARS(total)}

¿Tienen disponibilidad para coordinar la entrega?`;
  window.open(`https://wa.me/${contactNumber(mode)}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
}

// =====================================================================
// FORMULARIO DE CONTACTO RÁPIDO A WHATSAPP
// =====================================================================
function handleContactForm(e) {
  e.preventDefault();
  const name = document.getElementById('contactName')?.value.trim() || '';
  const city = document.getElementById('contactCity')?.value.trim() || '';
  const type = document.getElementById('contactType')?.value || '';
  const text = document.getElementById('contactMessage')?.value.trim() || '';

  const msg =
`👋 *HOLA FRUTAS LAM!*
Te contacto desde el sitio web con la siguiente consulta:

👤 *Nombre / Comercio:* ${name}
📍 *Ubicación:* ${city}
🎯 *Interés:* ${type}

💬 *Mensaje:*
${text}`;

  const waUrl = `https://wa.me/${contactNumber(type.toLowerCase().includes('minorista') ? 'minorista' : 'mayorista')}?text=${encodeURIComponent(msg)}`;
  window.open(waUrl, '_blank', 'noopener,noreferrer');
}

// =====================================================================
// MANEJO DEL DRAWER / MODAL DEL CARRITO
// =====================================================================
let cartReturnFocus = null;

function openCart() {
  const drawer = document.getElementById('cartDrawer');
  const backdrop = document.getElementById('cartBackdrop');
  if (drawer && backdrop) {
    cartReturnFocus = document.activeElement;
    drawer.inert = false;
    drawer.setAttribute('aria-hidden', 'false');
    drawer.classList.add('open');
    document.getElementById('closeCartBtn')?.focus();
    backdrop.style.display = 'block';
    document.body.style.overflow = 'hidden';
  }
}

function closeCart() {
  const drawer = document.getElementById('cartDrawer');
  const backdrop = document.getElementById('cartBackdrop');
  if (drawer && backdrop) {
    if (!drawer.classList.contains('open')) return;
    cartReturnFocus?.focus();
    drawer.inert = true;
    drawer.setAttribute('aria-hidden', 'true');
    drawer.classList.remove('open');
    backdrop.style.display = 'none';
    document.body.style.overflow = '';
  }
}

// =====================================================================
// INICIALIZACIÓN DE EVENTOS DEL DOM
// =====================================================================
document.addEventListener('DOMContentLoaded', () => {

  // La página principal (/) conserva su comportamiento: mayorista por defecto y URL intacta.
  const initialMode = modeFromLocation();
  if (initialMode) {
    state.pricingMode = initialMode;
    syncUrlWithMode(initialMode, 'replace'); // deja /mayorista o /minorista sin ?modo=
  }

  document.getElementById('refreshPricesBtn')?.addEventListener('click', refreshPrices);
  refreshPrices();
  setInterval(() => {
    if (!document.hidden) refreshPrices();
  }, Math.max(15000, window.PRICES_CONFIG?.refreshMs || 60000));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshPrices();
  });
  window.addEventListener?.('storage', (event) => {
    if (event.key && event.key.startsWith('frutas_lam_local_')) {
      refreshPrices();
    }
  });

  // 1. Render inicial (Default: Mayorista)
  renderProducts();
  updateCartUI();

  // 2. Switch de Modalidad de Precios (Mayorista vs Minorista)
  const btnMayorista = document.getElementById('btnModeMayorista');
  const btnMinorista = document.getElementById('btnModeMinorista');
  const modeBanner = document.getElementById('modeInfoBanner');
  const modeInfoText = document.getElementById('modeInfoText');

  function setPricingMode(mode, urlMethod) {
    const changed = state.pricingMode !== mode;
    state.pricingMode = mode;
    ['btnModeMayorista', 'cartTypeMayorista', 'btnModeMinorista', 'cartTypeMinorista'].forEach(id => {
      const button = document.getElementById(id);
      const active = id.endsWith(mode === 'mayorista' ? 'Mayorista' : 'Minorista');
      button?.classList.toggle('active', active);
      button?.setAttribute('aria-pressed', String(active));
    });
    if (mode === 'mayorista') {
      btnMayorista?.classList.add('active');
      btnMinorista?.classList.remove('active');
      modeBanner?.classList.add('wholesale-active');
      if (modeInfoText) {
        modeInfoText.textContent = liveSettings?.wholesaleBanner || 'Granel: caja de 10 kg. Mixes: bolsón de 5 kg. Cada ficha indica el precio por unidad y el total de la presentación.';
      }
    } else {
      btnMinorista?.classList.add('active');
      btnMayorista?.classList.remove('active');
      modeBanner?.classList.remove('wholesale-active');
      if (modeInfoText) {
        modeInfoText.textContent = liveSettings?.retailBanner || 'Precios minoristas por kg o unidad. Elegí la presentación y armá tu pedido.';
      }
    }
    renderProducts();
    syncModeContact();
    if (urlMethod && changed) syncUrlWithMode(mode, urlMethod);
  }

  btnMayorista?.addEventListener('click', () => setPricingMode('mayorista', 'push'));
  btnMinorista?.addEventListener('click', () => setPricingMode('minorista', 'push'));

  setPricingMode(state.pricingMode);

  // Atrás/Adelante del navegador: la modalidad sigue a la URL (el carrito no se toca).
  window.addEventListener?.('popstate', () => {
    const mode = modeFromLocation() || 'mayorista';
    if (mode !== state.pricingMode) setPricingMode(mode);
  });

  // Switch dentro del Carrito
  const cartTypeMay = document.getElementById('cartTypeMayorista');
  const cartTypeMin = document.getElementById('cartTypeMinorista');

  cartTypeMay?.addEventListener('click', () => {
    cartTypeMay.classList.add('active');
    cartTypeMin?.classList.remove('active');
    setPricingMode('mayorista', 'push');
  });

  cartTypeMin?.addEventListener('click', () => {
    cartTypeMin.classList.add('active');
    cartTypeMay?.classList.remove('active');
    setPricingMode('minorista', 'push');
  });

  // 3. Filtros por Categoría
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => setCategory(tab.dataset.filter));
  });
  document.querySelectorAll('.category-card').forEach(card => {
    card.addEventListener('click', () => {
      setCategory(card.dataset.category);
      document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
    });
  });
  setCategory(state.activeCategory);

  // 4. Buscador
  const searchInput = document.getElementById('productSearchInput');
  const clearBtn = document.getElementById('clearSearchBtn');

  searchInput?.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    if (clearBtn) clearBtn.style.display = state.searchQuery ? 'block' : 'none';
    renderProducts();
  });

  clearBtn?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    state.searchQuery = '';
    clearBtn.style.display = 'none';
    renderProducts();
  });

  document.getElementById('resetFiltersBtn')?.addEventListener('click', () => {
    state.searchQuery = '';
    state.activeCategory = 'all';
    if (searchInput) searchInput.value = '';
    if (clearBtn) clearBtn.style.display = 'none';
    setCategory('all');
  });

  const photoDialog = document.getElementById('productPhotoDialog');
  const enlargedPhoto = document.getElementById('productPhotoImage');
  let photoReturnFocus = null;
  let previousOverflow = '';
  document.getElementById('closeProductPhoto')?.addEventListener('click', () => photoDialog.close());
  photoDialog?.addEventListener('click', (event) => {
    if (event.target === photoDialog) photoDialog.close();
  });
  photoDialog?.addEventListener('close', () => {
    document.body.style.overflow = previousOverflow;
    photoReturnFocus?.focus();
    enlargedPhoto.removeAttribute('src');
  });

  // 5. Delegación de eventos para la grilla de productos (+ / - / Agregar)
  const productsGrid = document.getElementById('productsGrid');
  // «toggle» no burbujea: se escucha en captura para recordar qué fichas están abiertas.
  productsGrid?.addEventListener('toggle', (e) => {
    const id = e.target.dataset?.containsId;
    if (id) e.target.open ? openContains.add(id) : openContains.delete(id);
  }, true);
  productsGrid?.addEventListener('click', (e) => {
    const photoButton = e.target.closest('[data-zoom-id]');
    if (photoButton && photoDialog && !photoDialog.open) {
      const product = getCatalogProducts()
        .find(item => item.id === photoButton.dataset.zoomId);
      if (!product) return;
      enlargedPhoto.src = product.image;
      enlargedPhoto.alt = product.name;
      photoReturnFocus = photoButton;
      previousOverflow = document.body.style.overflow;
      photoDialog.showModal();
      document.body.style.overflow = 'hidden';
      return;
    }
    const btnPlus = e.target.closest('.btn-plus');
    const btnMinus = e.target.closest('.btn-minus');
    const btnAdd = e.target.closest('.btn-add-cart');

    if (btnPlus) {
      const id = btnPlus.dataset.id;
      const input = document.getElementById(`qty-${id}`);
      if (input) input.value = parseInt(input.value || 1, 10) + 1;
    }

    if (btnMinus) {
      const id = btnMinus.dataset.id;
      const input = document.getElementById(`qty-${id}`);
      if (input && parseInt(input.value, 10) > 1) {
        input.value = parseInt(input.value, 10) - 1;
      }
    }

    if (btnAdd) {
      const id = btnAdd.dataset.id;
      const input = document.getElementById(`qty-${id}`);
      const qty = parseInt(input?.value || 1, 10);
      addToCart(id, qty);
      if (input) input.value = 1; // Reset counter
    }
  });

  // 6. Apertura y cierre del carrito
  document.getElementById('openCartBtn')?.addEventListener('click', openCart);
  document.getElementById('closeCartBtn')?.addEventListener('click', closeCart);
  document.getElementById('cartBackdrop')?.addEventListener('click', closeCart);
  document.getElementById('btnClearCart')?.addEventListener('click', clearCart);
  document.getElementById('btnSendWhatsAppOrder')?.addEventListener('click', () => sendOrderToWhatsApp('mayorista'));
  document.getElementById('btnSendRetailWhatsAppOrder')?.addEventListener('click', () => sendOrderToWhatsApp('minorista'));

  // Cerrar con Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !photoDialog?.open) {
      closeCart();
      document.getElementById('mobileNavPanel')?.classList.remove('open');
      document.getElementById('mobileMenuBtn')?.setAttribute('aria-expanded', 'false');
    }
    const drawer = document.getElementById('cartDrawer');
    if (e.key === 'Tab' && drawer?.classList.contains('open')) {
      const controls = [...drawer.querySelectorAll('button, input, select, a[href], [tabindex="0"]')]
        .filter(el => !el.disabled && el.getClientRects().length);
      const first = controls[0], last = controls[controls.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    }
  });

  // 7. Formulario de Contacto
  document.getElementById('contactForm')?.addEventListener('submit', handleContactForm);

  // 8. Menú Mobile Toggle
  const mobileBtn = document.getElementById('mobileMenuBtn');
  const mobilePanel = document.getElementById('mobileNavPanel');
  mobileBtn?.addEventListener('click', () => {
    const isOpen = mobilePanel?.classList.toggle('open');
    mobileBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });

  // Cerrar menú mobile al hacer clic en un link
  document.querySelectorAll('.mobile-nav-link').forEach(link => {
    link.addEventListener('click', () => {
      mobilePanel?.classList.remove('open');
      mobileBtn?.setAttribute('aria-expanded', 'false');
    });
  });

});
