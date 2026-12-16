// Lo propio de este local para la web (portada, escena del mesón, historia, textos).
// Para otro restaurante se cambia este archivo. Si falta una sección (paradas, historia, retiro…), la web la omite.
// Nada inventado: los hechos de «historia» llevan su fuente y no dicen por qué el local eligió cada nombre.
const MEMORIA = { nombre: 'Memoria Chilena', url: 'https://www.memoriachilena.gob.cl/602/w3-article-3313.html' };
const MONUMENTOS = { nombre: 'Consejo de Monumentos Nacionales', url: 'https://www.monumentos.gob.cl/sites/default/files/2024-12/ficha_-_mina_chiflon_del_diablo.pdf' };

export default {
  portada: {
    titulo: 'Historia hecha sabor.',
    texto: 'En Lota desde 2006: sándwiches, pizzas a la piedra y repostería artesanal.',
    pista: 'Baje y vea cómo se arma',
  },

  // La escena: un plato fijo sobre el mesón y, al bajar, la comida cambia.
  // largo = cuántas pantallas de desplazamiento dura la parada. ancho = tamaño de la foto frente al ancho base.
  // base = cuánto se hunde la foto bajo el centro del plato (fracción de su alto). x = corrimiento lateral (fracción de su ancho).
  // alza = sube plato y comida juntos (fracción del ancho base), para platos que se ven desde arriba.
  // plato = forma del plato en esa parada: w (ancho frente al ancho base), h (alto frente a su ancho), y (corrimiento vertical).
  paradas: [
    {
      pid: 'sandwich.el-guameco', eco: 'Guameco', largo: 2.4, ancho: 1, base: 0.085,
      plato: { w: 1.34, h: 0.4, y: -0.02 },
      // El sándwich armado: las capas se funden con esta foto al final. Las medidas de las capas están en píxeles de esta foto.
      armado: { img: 'grande/guameco-recorte.webp', w: 892, h: 732 },
      // De arriba hacia abajo. x, y = dónde queda cada capa cuando el sándwich está armado. nombre = cómo se nombra al caer.
      capas: [
        { img: 'capas/1-pan-arriba.webp', w: 868, h: 310, x: -14, y: 0 },
        { img: 'capas/2-choclo.webp', w: 876, h: 212, x: -6, y: 158, nombre: 'Choclo y mayo casera' },
        { img: 'capas/3-lechuga.webp', w: 928, h: 194, x: 2, y: 246, nombre: 'Lechuga' },
        { img: 'capas/4-palta.webp', w: 884, h: 270, x: -4, y: 262, nombre: 'Palta' },
        { img: 'capas/5-tomate.webp', w: 932, h: 198, x: 0, y: 392, nombre: 'Tomate' },
        { img: 'capas/6-carne.webp', w: 888, h: 344, x: 0, y: 366, nombre: 'Carne' },
        { img: 'capas/7-pan-abajo.webp', w: 876, h: 336, x: 2, y: 396 },
      ],
    },
    {
      pid: 'completos.italiano', eco: 'Italiano', largo: 1, ancho: 1.02, base: 0.36, giro: -9,
      img: 'grande/completo-recorte.webp', w: 868, h: 458,
      plato: { w: 1.3, h: 0.44, y: -0.03 },
    },
    {
      pid: 'pizzas.de-la-casa', eco: 'De la Casa', largo: 1.15, ancho: 0.9, base: 0.5, alza: 0.3, giro: -24, sombra: false,
      img: 'grande/delacasa-recorte.webp', w: 836, h: 722,
      plato: { w: 1.08, h: 0.86, x: -0.01, y: -0.03 },
      // El trozo que se levanta.
      corte: {
        abierta: 'grande/delacasa-abierta.webp', trozo: 'grande/delacasa-trozo.webp', // misma pizza sin un trozo, y ese trozo en el aire
        cuna: '50.5% 49%,74% 89%,66% 97%,51% 100%,36% 97%,28% 89%', // dónde está el trozo en la pizza entera
        tw: 0.525, th: 852 / 908, tx: 0.52, ty: 0.976, // ancho del trozo, proporción, y dónde apoya su borde
      },
    },
    {
      // La foto trae su propio plato: el del mesón toma su forma y queda debajo.
      pid: 'reposteria.pie-de-limon', eco: 'Pie de Limón', largo: 1, ancho: 0.96, base: 0.5, alza: 0.2, entra: 'funde', sombra: false,
      img: 'grande/reposteria-recorte.webp', w: 912, h: 660,
      plato: { w: 0.9, h: 0.7, y: 0 },
    },
    {
      pid: 'helados.copa-maria-jose', eco: 'María José', largo: 1, ancho: 1, base: 0.125, x: 0.055, entra: 'funde', sombra: false,
      img: 'grande/helado-recorte.webp', w: 840, h: 926,
      plato: { w: 0.72, h: 0.36, y: 0 },
    },
  ],

  // Solo hechos con fuente, cruzados con platos de la carta.
  historia: {
    titulo: 'Nombres con historia',
    fondo: 'fondo-lota.webp',
    texto: 'Cuatro nombres de la carta que también son parte de la historia de Lota.',
    hechos: [
      { pid: 'hamburguesas.baldomero-lillo', ano: '1867', texto: 'Nace en Lota el escritor Baldomero Lillo.', fuentes: [MEMORIA] },
      { pid: 'sandwich.subterra', ano: '1904', texto: 'Se publica «Sub terra», los cuentos de Lillo sobre los mineros del carbón.', fuentes: [MEMORIA] },
      { pid: 'hamburguesas.juan-farina', ano: '1904', texto: 'Es uno de los cuentos de «Sub terra».', fuentes: [MEMORIA] },
      { pid: 'sandwich.chiflon-del-diablo', ano: '2009', texto: 'La mina Chiflón del Diablo, en Lota, es declarada Monumento Histórico. También da título a un cuento de «Sub terra».', fuentes: [MEMORIA, MONUMENTOS] },
    ],
  },

  carta: { titulo: 'La carta' },

  retiro: {
    titulo: 'Pida aquí y retire en el local.',
    texto: 'Arme su pedido, deje su nombre y elija la hora. Se retira en Serrano 549 y se paga ahí mismo.',
    // Minutos que se ofrecen después de «lo antes posible». El horario del local no está confirmado: falta preguntarlo.
    minutos: [20, 40, 60],
  },

  donde: { titulo: 'Dónde estamos' },

  avisos: {
    demo: 'Esta es una demostración: el pedido no llega al local.',
    fotos: 'Las fotos son referenciales.',
  },
};
