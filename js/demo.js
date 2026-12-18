import { L, T, esc, ico, arrancar, repintar, enlace, botonModo, sello, LISTAS } from './piezas.js';
import { sonar } from './base.js';
localStorage.setItem('demo:control', '1');
const SONIDOS = [['agregar', 'Agregar'], ['enviar', 'Enviar'], ['comanda', 'Llega a cocina'], ['listo', 'Plato listo'], ['llamado', 'Mesa llama'], ['pagado', 'Cuenta pagada']];
let preguntando = false, aviso = '';
const P = [['garzon', 'celular', 'Garzón', 'Mesas, pedidos y cuenta'], ['cocina', 'fuego', 'Cocina', 'Comandas por estación'], ['caja', 'caja', 'Caja', 'Mostrador, retiro y cobro'], ['dueno', 'grafico', 'Dueño', 'Ventas, precios y promo'], ['mesa', 'qr', 'Cliente', 'Carta de la mesa 6 por QR'], ['web', 'mundo', 'Web', 'Página y pedido para retirar']].filter(p => LISTAS.includes(p[0]));
const enlaceQR = enlace('garzon').replace('garzon.html', 'tarjeta.html');
function vista() {
  const c = T.conexion(), n = T.pantallas().filter(p => p !== 'demo').length;
  const est = c.internet ? `<p class="conexion" data-k="i" role="status">${ico('sinc', 'ico--s')}Sincronizado por internet</p>` : c.notebook ? `<p class="conexion" data-k="n" role="status">${ico('pantalla', 'ico--s')}Sincronizado por este notebook</p>` : `<p class="conexion es-local" data-k="l" role="status">${ico('pantalla', 'ico--s')}Solo en este equipo</p>`;
  return `<main class="centro" data-k="centro"><header class="centro__cab">${sello('sello')}<div class="centro__textos"><h1 class="centro__titulo">Centro de la demo</h1><p class="centro__sub">${esc(L.nombre)}, ${esc(L.ciudad)}. ${n ? `${n} ${n === 1 ? 'pantalla abierta' : 'pantallas abiertas'}.` : 'Ninguna otra pantalla abierta.'} Esto no lo ve el cliente.</p></div>${est}${botonModo()}</header>
  <nav class="centro__pantallas" aria-label="Pantallas">${P.map(([p, i, t, d]) => `<a class="centro__pantalla" href="${enlace(p)}"><span class="glifo-cuadro">${ico(i)}</span><b>${t}</b><small>${d}</small>${ico('chev-der', 'ico--s centro__chev')}</a>`).join('')}</nav>
  <section class="doble" aria-label="Vista doble"><figure class="doble__marco doble__marco--celular"><figcaption><span>Celular del garzón</span></figcaption><iframe src="${enlace('garzon')}" title="Garzón"></iframe></figure><figure class="doble__marco"><figcaption><span>Pantalla de la cocina</span><span>En vivo</span></figcaption><iframe src="${enlace('cocina')}" title="Cocina"></iframe></figure></section>
  <section class="centro__sonidos" aria-label="Escuchar los sonidos"><h2>Así suena</h2>${SONIDOS.map(([s, t]) => `<button class="btn btn--suave" type="button" data-a="oir" data-s="${s}">${ico('sonido', 'ico--s')}${t}</button>`).join('')}</section>
  <footer class="centro__pie"><p>${aviso || 'Reiniciar deja las mesas, la caja y los precios como al principio, en todas las pantallas conectadas.'}</p><a class="btn btn--suave" href="simulador.html">${ico('mesa')}Simulador del local</a><a class="btn btn--suave" href="${enlaceQR}">${ico('qr')}Tarjeta QR</a><button class="btn btn--peligro" type="button" data-a="preguntar">${ico('reiniciar')}Reiniciar demo</button></footer></main>
  <div class="velo ${preguntando ? 'es-abierta' : ''}" data-k="velo" data-a="cancelar"></div>${preguntando ? `<div class="dialogo" data-k="dlg" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t"><h2 id="dlg-t">¿Reiniciar la demo?</h2><p>Se borran los pedidos, los pagos y los cambios de precio de esta demo. No se puede deshacer.</p><div class="dialogo__pie"><button class="btn btn--suave" type="button" data-a="cancelar">Cancelar</button><button class="btn btn--peligro" type="button" data-a="reiniciar">Sí, reiniciar</button></div></div>` : ''}`;
}
document.body.className = 'esquema-demo';
arrancar('demo', { vista, hechos: {
  oir({ s }) { sonar[s](); },
  preguntar() { preguntando = true; repintar(); }, cancelar() { preguntando = false; repintar(); }, escapar() { preguntando = false; repintar(); },
  reiniciar() { preguntando = false; T.reiniciar(); aviso = 'Listo, quedó como nueva.'; repintar(); setTimeout(() => { aviso = ''; repintar(); }, 4000); },
} });
