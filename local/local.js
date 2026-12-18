// Todo lo propio de este restaurante. Para otro local se copia esta carpeta y se cambia; el código no se toca.
import carta from './carta.js';
export default {
  id: 'dulce-y-salado',
  publicada: 'https://dylazsn-web.github.io/dulce-y-salado-demo/', // dirección que lleva la tarjeta QR
  sala: 'dys-7Kq2vX9mTfA4', // canal privado de la demo; cada local usa uno distinto
  nombre: 'Dulce & Salado',
  lema: 'Historia hecha sabor',
  desde: 2006,
  ciudad: 'Lota',
  direccion: 'Serrano 549, Lota',
  telefono: '(41) 287 5695',
  celular: '9 7656 8223',
  instagram: 'dulceysaladolota',
  sello: 'img/sello.png',
  tarjeta: { diseno: 'lota', foto: 'grande/guameco-recorte.webp', fondo: 'fondo-lota.webp' }, // tarjeta QR de las mesas
  carta,
  estaciones: [
    { id: 'plancha', nombre: 'Sándwiches y más' }, // como en el local: bebidas, pizzas, y sándwiches con todo lo demás. Cada una con su impresora
    { id: 'pizzas', nombre: 'Pizzas' },
    { id: 'cafeteria', nombre: 'Bebidas' }, // café, jugos, bebidas y helados (supuesto: falta confirmar dónde salen los helados)
  ],
  mesas: 23, // dato de la primera visita: «unas 23»
  garzones: ['Garzón 1', 'Garzón 2'], // ejemplo
  // De estas categorías se ofrecen, plato por plato, los ingredientes de la carta para quitarlos. La base (la carne) no se ofrece.
  quitaIngredientes: { de: ['sandwich', 'hamburguesas', 'lomitos', 'completos', 'pizzas'], base: ['carne', 'churrasco', 'hamburguesa', 'pulpa', 'vienesa'] },
  notasRapidas: {
    sandwich: ['Sin mayo', 'Sin tomate', 'Sin palta', 'Sin ají', 'Bien cocido', 'Para llevar'],
    hamburguesas: ['Sin mayo', 'Sin tomate', 'Sin cebolla', 'Sin queso', 'Para llevar'],
    lomitos: ['Sin mayo', 'Sin tomate', 'Sin palta', 'Sin chucrut', 'Para llevar'],
    completos: ['Sin mayo', 'Sin tomate', 'Sin palta', 'Sin chucrut', 'Para llevar'],
    pizzas: ['Sin aceitunas', 'Sin cebolla', 'Mitad y mitad', 'Para llevar'],
    cafeteria: ['Sin azúcar', 'Bien caliente', 'Con hielo', 'Para llevar'],
    helados: ['Sin crema', 'Sin salsa', 'Con dos cucharas'],
    reposteria: ['Con dos cucharas', 'Para llevar'],
  },
  pideCosas: ['Servilletas', 'Cubiertos', 'Salsas', 'Agua'],
  medios: [
    { id: 'efectivo', nombre: 'Efectivo' },
    { id: 'tarjeta', nombre: 'Tarjeta' },
    { id: 'transferencia', nombre: 'Transferencia' },
  ],
  propina: 10,
  qrDirecto: true, // el pedido del QR va directo a cocina; el dueño puede pedir que el garzón lo apruebe antes
  acompana: 'cafeteria', // lo que conviene ofrecer con cada pedido
  // El simulador 3D (simulador.html): qué mesas usa el guion y qué piden. Si falta, elige solo desde la carta.
  simulador: { anexo: { x2: 560, fondo: 150, mesas: 3 }, vivo: 20, mesas: [15, 7], promo: 'Promo del día: Pizza Napolitana familiar', qr: [['sandwich.el-guameco', '', 'Sin mayo'], ['pizzas.napolitana', 'Familiar', ''], ['cafeteria.jugos-naturales', '', '']], garzon: [['cafeteria.te', ''], ['cafeteria.te', ''], ['reposteria.kuchen-nuez', 'Trozo']] },
  fondoCaja: 50000, // ejemplo
  gastosRapidos: ['Pan', 'Verduras', 'Gas', 'Aseo', 'Transporte'],
  // Promo de EJEMPLO: la real la pone el dueño desde su pantalla.
  // Promo de la semana, también de EJEMPLO.
  promoSemana: { activa: true, pid: 'completos.completo', var: '', precio: 3500, titulo: 'Completo de la semana', texto: 'Vienesa ahumada, chucrut de la casa, tomate, palta y mayo casera.', ejemplo: true },
  promo: { activa: true, pid: 'pizzas.napolitana', var: 'Familiar', precio: 14000, titulo: 'Pizza Napolitana familiar', texto: 'Jamón, tomate, albahaca y queso mozzarella.', ejemplo: true },
  // Mesas con gente al empezar la demo. min = hace cuántos minutos; listo = ya entregado.
  inicio: [
    { mesa: 2, min: 34, listo: true, items: [['sandwich.el-minero', '', 2], ['cafeteria.jugos-naturales', '', 2]] },
    { mesa: 4, min: 9, items: [['pizzas.mexicana', 'Mediana', 1], ['cafeteria.bebidas-variedades-350-cc', '', 2, '', true]] },
    { mesa: 9, min: 18, listo: true, items: [['completos.italiano', '', 2], ['cafeteria.te', '', 2], ['reposteria.kuchen-nuez', 'Trozo', 1]] },
    { mesa: 11, min: 3, items: [['sandwich.subterra', '', 1, 'Sin ají'], ['hamburguesas.baldomero-lillo', '', 1], ['cafeteria.capuchino-grande', '', 1]] },
    { mesa: 13, min: 22, listo: true, items: [['lomitos.italiano', '', 2], ['cafeteria.bebidas-variedades-350-cc', '', 2]] },
    { mesa: 16, min: 6, items: [['completos.italiano', '', 3], ['cafeteria.jugos-naturales', '', 3]] },
    { mesa: 12, min: 14, items: [['pizzas.pollo-barbecue', 'Familiar', 1], ['cafeteria.bebidas-variedades-350-cc', '', 3]] },
    { mesa: 17, min: 27, listo: true, items: [['cafeteria.capuchino-chico', '', 2], ['reposteria.kuchen-frambuesa', 'Trozo', 2]] },
    { mesa: 22, min: 11, items: [['hamburguesas.dulce-y-salado', '', 2], ['cafeteria.batidos-de-frutas', '', 2]] },
  ],
  // Ventas INVENTADAS para que el reporte tenga forma. La pantalla lo dice.
  ejemplo: { cuentas: 58, semilla: 549, respuestas: [42, 65, 38, 51, 74, 47],
    cocina: { plancha: { n: 41, min: 11.4 }, pizzas: { n: 12, min: 17.2 }, cafeteria: { n: 33, min: 4.6 } }, // minutos
    quitados: [['cafeteria.te', '', 1, '13:20', 'Se pidió dos veces'], ['completos.italiano', '', 0, '18:05', 'El cliente cambió de opinión']],
    dias: [0.78, 0.97, 1.16, 1.24, 0.55, 0.74, 0.89, 0.83, 1.02, 1.21, 1.32, 0.6, 0.81] },
};
