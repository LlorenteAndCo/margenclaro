// Definiciones de las calculadoras. Para añadir una: copiar un bloque y ejecutar `node build.js`.
// Lo usan el navegador (para calcular) y build.js (para crear las páginas).
(function (root) {
  const dinero = n => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pct = n => n.toFixed(1) + '%';
  const arriba = n => Math.ceil(n - 1e-9);
  const num = (id, etiqueta, valor, unidad) => ({ id, etiqueta, valor, unidad: unidad || '$' });
  const aviso = (tono, texto) => ({ tono, texto });

  // Precio necesario para lograr un margen m (en %) sobre la venta
  const precioPara = (v, m) => {
    const libre = 1 - v.comision / 100 - m / 100;
    return libre > 0 ? (v.costo + v.envio + v.fija + v.publicidad) / libre : null;
  };

  // Partes de una venta, para la barra de reparto (vacía si hay pérdidas)
  const reparto = (total, producto, envio, comision, publicidad, ganancia) => total > 0 && ganancia >= 0
    ? [['Producto', producto], ['Envío', envio], ['Comisiones', comision], ['Publicidad', publicidad], ['Tu ganancia', ganancia]].map(([n, x]) => [n, x / total * 100]) : [];

  const costos = [
    num('costo', 'Lo que te cuesta el producto', 8),
    num('envio', 'Envío y empaque que pagas tú', 4),
    num('comision', 'Comisión de la tienda o pasarela', 8, '%'),
    num('fija', 'Cargo fijo por venta', 0.3)
  ];

  const lista = [
    {
      slug: 'margen', corto: 'Margen de ganancia',
      titulo: 'Calculadora de margen de ganancia para vendedores online',
      resumen: 'Cuánto te queda limpio de cada venta, después de producto, envío, comisiones y publicidad.',
      campos: [num('precio', 'Precio de venta', 29.9), ...costos, num('publicidad', 'Publicidad por cada venta', 6)],
      calcular(v) {
        const comision = v.precio * v.comision / 100 + v.fija;
        const ganancia = v.precio - v.costo - v.envio - comision - v.publicidad;
        const margen = v.precio > 0 ? ganancia / v.precio * 100 : 0;
        const meta = precioPara(v, 25);
        const sugerido = meta ? ' Para un margen del 25% tendrías que vender a ' + dinero(meta) + '.' : '';
        return {
          etiqueta: 'Ganancia por venta', valor: dinero(ganancia),
          reparto: reparto(v.precio, v.costo, v.envio, comision, v.publicidad, ganancia),
          lineas: [['Cobras', dinero(v.precio)], ['Producto', dinero(-v.costo)], ['Envío y empaque', dinero(-v.envio)],
            ['Comisiones', dinero(-comision)], ['Publicidad', dinero(-v.publicidad)], ['Margen neto', pct(margen)]],
          aviso: ganancia <= 0 ? aviso('mal', 'Con estos números pierdes dinero en cada venta.' + sugerido)
            : margen < 15 ? aviso('medio', 'Margen justo: una devolución se come varias ventas.' + sugerido)
            : margen < 30 ? aviso('bien', 'Margen sano. Vigila que la publicidad no suba.')
            : aviso('bien', 'Muy buen margen. Tienes espacio para invertir más en publicidad.')
        };
      },
      formula: 'Ganancia = precio − producto − envío − (precio × comisión %) − cargo fijo − publicidad. Margen = ganancia ÷ precio.',
      preguntas: [['¿Margen y recargo son lo mismo?', 'No. El margen se calcula sobre el precio de venta y el recargo sobre el costo. Comprar a $10 y vender a $20 es un recargo del 100% pero un margen del 50%.'],
        ['¿Qué comisión pongo?', 'La de tu plataforma y tu pasarela de pago sumadas. Cambian según país y plan, así que míralas en tu cuenta.']]
    },
    {
      slug: 'precio', corto: 'Precio de venta',
      titulo: 'Calculadora de precio de venta ideal',
      resumen: 'A qué precio vender para quedarte con el margen que quieres.',
      campos: [...costos, num('publicidad', 'Publicidad por cada venta', 6), num('margen', 'Margen que quieres ganar', 25, '%')],
      calcular(v) {
        const precio = precioPara(v, v.margen);
        if (precio === null) return { etiqueta: 'Precio de venta', valor: '—', lineas: [], aviso: aviso('mal', 'La comisión más el margen llegan al 100%. Baja el margen que pides.') };
        const comision = precio * v.comision / 100 + v.fija;
        const base = v.costo + v.envio;
        return {
          etiqueta: 'Vende a', valor: dinero(precio),
          reparto: reparto(precio, v.costo, v.envio, comision, v.publicidad, precio * v.margen / 100),
          lineas: [['Producto y envío', dinero(base)], ['Comisiones', dinero(comision)], ['Publicidad', dinero(v.publicidad)],
            ['Te queda', dinero(precio * v.margen / 100)]],
          aviso: base > 0 && precio / base > 3 ? aviso('medio', 'Es más de 3 veces tu costo con envío. Comprueba que el mercado lo pague antes de publicarlo.')
            : aviso('bien', 'Compara este precio con 3 competidores antes de publicarlo.')
        };
      },
      formula: 'Precio = (producto + envío + cargo fijo + publicidad) ÷ (1 − comisión % − margen %).',
      preguntas: [['¿Por qué no basta con sumar el margen al costo?', 'Porque las comisiones se cobran sobre el precio final: si sube el precio, sube la comisión.']]
    },
    {
      slug: 'roas', corto: 'ROAS de equilibrio',
      titulo: 'Calculadora de ROAS de equilibrio y costo máximo por venta',
      resumen: 'Cuánto puedes pagar de publicidad por venta sin perder dinero.',
      campos: [num('precio', 'Precio de venta', 29.9), ...costos],
      calcular(v) {
        const comision = v.precio * v.comision / 100 + v.fija;
        const libre = v.precio - v.costo - v.envio - comision;
        if (libre <= 0) return { etiqueta: 'ROAS de equilibrio', valor: '—', lineas: [['Queda antes de publicidad', dinero(libre)]], aviso: aviso('mal', 'Pierdes dinero antes de anunciar. Sube el precio o baja costos.') };
        const roas = v.precio / libre;
        return {
          etiqueta: 'ROAS de equilibrio', valor: roas.toFixed(2),
          lineas: [['Precio', dinero(v.precio)], ['Costos sin publicidad', dinero(v.precio - libre)], ['Máximo a pagar por venta', dinero(libre)]],
          aviso: roas > 3 ? aviso('medio', 'Necesitas vender más de $3 por cada $1 en anuncios. Es exigente para un producto nuevo.')
            : aviso('bien', 'Si tu plataforma de anuncios marca un ROAS mayor que ' + roas.toFixed(2) + ', estás ganando.')
        };
      },
      formula: 'Máximo por venta = precio − producto − envío − comisiones. ROAS de equilibrio = precio ÷ máximo por venta.',
      preguntas: [['¿Qué es el ROAS?', 'Ventas generadas divididas entre lo gastado en anuncios. Un ROAS de 2 significa $2 vendidos por cada $1 gastado.']]
    },
    {
      slug: 'equilibrio', corto: 'Punto de equilibrio',
      titulo: 'Calculadora de punto de equilibrio para tu tienda',
      resumen: 'Cuántas ventas al mes necesitas para cubrir tus gastos fijos.',
      campos: [num('fijos', 'Gastos fijos al mes (plan, apps, dominio…)', 90), num('precio', 'Precio de venta', 29.9), num('variable', 'Costo total de cada venta', 21)],
      calcular(v) {
        const deja = v.precio - v.variable;
        if (deja <= 0) return { etiqueta: 'Ventas necesarias', valor: '—', lineas: [['Deja cada venta', dinero(deja)]], aviso: aviso('mal', 'Cada venta pierde dinero: vender más no lo arregla.') };
        const ventas = arriba(v.fijos / deja);
        return {
          etiqueta: 'Ventas al mes', valor: String(ventas),
          lineas: [['Gastos fijos', dinero(v.fijos)], ['Deja cada venta', dinero(deja)], ['Ventas al día', (ventas / 30).toFixed(1)], ['Facturación mínima', dinero(ventas * v.precio)]],
          aviso: aviso(ventas > 300 ? 'medio' : 'bien', 'A partir de la venta ' + (ventas + 1) + ' cada venta te deja ' + dinero(deja) + ' de ganancia.')
        };
      },
      formula: 'Ventas = gastos fijos ÷ (precio − costo de cada venta), redondeado hacia arriba.',
      preguntas: [['¿Qué entra en los gastos fijos?', 'Lo que pagas vendas o no: plan de la tienda, aplicaciones, dominio, herramientas.']]
    },
    {
      slug: 'descuento', corto: 'Descuento rentable',
      titulo: 'Calculadora de descuento: cuánto más tienes que vender',
      resumen: 'Antes de poner una oferta, mira cuántas ventas extra necesitas para ganar lo mismo.',
      campos: [num('precio', 'Precio normal', 29.9), num('variable', 'Costo total de cada venta', 17), num('descuento', 'Descuento', 20, '%'), num('ventas', 'Ventas al mes ahora', 100, 'uds.')],
      calcular(v) {
        const antes = v.precio - v.variable;
        const nuevo = v.precio * (1 - v.descuento / 100);
        const despues = nuevo - v.variable;
        if (antes <= 0) return { etiqueta: 'Ventas necesarias', valor: '—', lineas: [], aviso: aviso('mal', 'Ya pierdes dinero sin descuento.') };
        if (despues <= 0) return { etiqueta: 'Ventas necesarias', valor: '—', lineas: [['Precio con descuento', dinero(nuevo)]], aviso: aviso('mal', 'Con ese descuento vendes por debajo del costo.') };
        const necesarias = arriba(v.ventas * antes / despues);
        const extra = v.ventas > 0 ? (necesarias / v.ventas - 1) * 100 : 0;
        return {
          etiqueta: 'Ventas necesarias al mes', valor: String(necesarias),
          lineas: [['Precio con descuento', dinero(nuevo)], ['Ganancia por venta antes', dinero(antes)], ['Ganancia por venta después', dinero(despues)], ['Ventas extra', pct(extra)]],
          aviso: extra > 60 ? aviso('mal', 'Necesitas muchas más ventas. Prueba un descuento menor o un regalo barato.')
            : extra > 25 ? aviso('medio', 'Solo compensa si la oferta dispara de verdad los pedidos.')
            : aviso('bien', 'Descuento asumible con estos números.')
        };
      },
      formula: 'Ventas necesarias = ventas actuales × ganancia anterior ÷ ganancia con descuento.',
      preguntas: [['¿Por qué un 20% de descuento pide tantas ventas extra?', 'Porque el descuento sale entero de tu ganancia, no de tus costos.']]
    }
  ];

  const falta = (etiqueta, texto) => ({ etiqueta, valor: '—', lineas: [], aviso: aviso('mal', texto) });
  const consejoMargen = (ganancia, total) => {
    const m = total > 0 ? ganancia / total * 100 : 0;
    return ganancia <= 0 ? aviso('mal', 'Con estos números pierdes dinero en cada venta. Sube el precio o baja costos.')
      : m < 15 ? aviso('medio', 'Te queda un ' + pct(m) + ' de margen. Es justo: revisa envío y precio.')
      : aviso('bien', 'Te queda un ' + pct(m) + ' de margen por venta.');
  };

  lista.push(
    {
      slug: 'paypal', corto: 'Comisión PayPal',
      titulo: 'Calculadora de comisión PayPal: cuánto recibes y cuánto cobrar',
      resumen: 'Mira cuánto te llega de un cobro y cuánto pedir para recibir el importe completo.',
      campos: [num('importe', 'Importe que cobras', 100), num('comision', 'Comisión de tu cuenta', 5.4, '%'), num('fija', 'Cargo fijo por cobro', 0.3)],
      calcular(v) {
        if (v.comision >= 100) return falta('Recibes', 'La comisión tiene que ser menor que 100%.');
        const cargo = v.importe * v.comision / 100 + v.fija;
        const cobrar = (v.importe + v.fija) / (1 - v.comision / 100);
        const recibes = v.importe - cargo;
        return { etiqueta: 'Recibes', valor: dinero(recibes),
          lineas: [['Cobras', dinero(v.importe)], ['Comisión total', dinero(-cargo)], ['Para recibir ' + dinero(v.importe) + ', cobra', dinero(cobrar)]],
          aviso: recibes <= 0 ? aviso('mal', 'El cargo se lleva todo el cobro.') : aviso('bien', 'La tarifa de ejemplo no es oficial: usa la que aparece en tu cuenta.') };
      },
      formula: 'Recibes = importe − (importe × comisión %) − cargo fijo. Para recibir un importe: (importe + cargo fijo) ÷ (1 − comisión %).',
      preguntas: [['¿Qué comisión cobra PayPal?', 'Cambia según país, moneda y tipo de cobro. Mírala en la página de tarifas de tu cuenta.'], ['¿Puedo trasladar la comisión al cliente?', 'Depende de las condiciones de la plataforma y de las leyes de tu país. Compruébalo antes.']]
    },
    {
      slug: 'mercado-libre', corto: 'Ganancia en Mercado Libre',
      titulo: 'Calculadora de ganancia para vender en Mercado Libre',
      resumen: 'Resta comisión, cargo fijo, envío y retenciones antes de publicar.',
      campos: [num('precio', 'Precio de publicación', 30), num('costo', 'Lo que te cuesta el producto', 10), num('comision', 'Comisión por venta', 15, '%'), num('fija', 'Cargo fijo por venta', 1), num('envio', 'Envío que pagas tú', 4), num('retencion', 'Impuestos retenidos', 0, '%')],
      calcular(v) {
        const cargos = v.precio * (v.comision + v.retencion) / 100 + v.fija;
        const ganancia = v.precio - v.costo - v.envio - cargos;
        return { etiqueta: 'Ganancia por venta', valor: dinero(ganancia),
          reparto: reparto(v.precio, v.costo, v.envio, cargos, 0, ganancia),
          lineas: [['Precio', dinero(v.precio)], ['Producto', dinero(-v.costo)], ['Envío', dinero(-v.envio)], ['Comisión y retenciones', dinero(-cargos)]],
          aviso: consejoMargen(ganancia, v.precio) };
      },
      formula: 'Ganancia = precio − producto − envío − precio × (comisión % + retención %) − cargo fijo.',
      preguntas: [['¿De dónde saco la comisión?', 'Del simulador de costos de tu cuenta de vendedor. Depende del país, la categoría y el tipo de publicación.'], ['¿Sirve para varias monedas?', 'Sí. Escribe todas las cifras en la misma moneda.']]
    },
    {
      slug: 'tiktok-shop', corto: 'Ganancia en TikTok Shop',
      titulo: 'Calculadora de ganancia para TikTok Shop con comisión de afiliado',
      resumen: 'Cuánto te queda cuando además de la plataforma le pagas a un creador.',
      campos: [num('precio', 'Precio de venta', 25), num('costo', 'Lo que te cuesta el producto', 7), num('envio', 'Envío que pagas tú', 3), num('comision', 'Comisión de la plataforma', 8, '%'), num('afiliado', 'Comisión del creador', 15, '%'), num('publicidad', 'Publicidad por venta', 2)],
      calcular(v) {
        const cargos = v.precio * (v.comision + v.afiliado) / 100;
        const ganancia = v.precio - v.costo - v.envio - cargos - v.publicidad;
        return { etiqueta: 'Ganancia por venta', valor: dinero(ganancia),
          reparto: reparto(v.precio, v.costo, v.envio, cargos, v.publicidad, ganancia),
          lineas: [['Precio', dinero(v.precio)], ['Producto', dinero(-v.costo)], ['Envío', dinero(-v.envio)], ['Plataforma y creador', dinero(-cargos)], ['Publicidad', dinero(-v.publicidad)]],
          aviso: consejoMargen(ganancia, v.precio) };
      },
      formula: 'Ganancia = precio − producto − envío − precio × (plataforma % + creador %) − publicidad.',
      preguntas: [['¿Las comisiones son las oficiales?', 'No. Son un ejemplo: escribe las de tu país y las que acuerdes con cada creador.']]
    },
    {
      slug: 'envio', corto: 'Peso volumétrico y envío',
      titulo: 'Calculadora de peso volumétrico y costo de envío',
      resumen: 'Las paqueterías cobran el mayor entre el peso real y el que ocupa la caja.',
      campos: [num('largo', 'Largo de la caja', 40, 'cm'), num('ancho', 'Ancho', 30, 'cm'), num('alto', 'Alto', 20, 'cm'), num('peso', 'Peso real', 2, 'kg'), num('divisor', 'Divisor de tu paquetería', 5000, '÷'), num('tarifa', 'Tarifa por kg', 3)],
      calcular(v) {
        if (!(v.divisor > 0)) return falta('Peso que te cobran', 'El divisor tiene que ser mayor que 0.');
        const volumetrico = v.largo * v.ancho * v.alto / v.divisor;
        const cobrado = Math.max(volumetrico, v.peso);
        return { etiqueta: 'Peso que te cobran', valor: cobrado.toFixed(2) + ' kg',
          lineas: [['Peso real', v.peso.toFixed(2) + ' kg'], ['Peso volumétrico', volumetrico.toFixed(2) + ' kg'], ['Costo estimado', dinero(cobrado * v.tarifa)]],
          aviso: volumetrico > v.peso ? aviso('medio', 'Pagas por el tamaño, no por el peso. Una caja más ajustada te ahorra dinero.') : aviso('bien', 'Te cobran el peso real: el tamaño de la caja está bien.') };
      },
      formula: 'Peso volumétrico = largo × ancho × alto ÷ divisor. Se cobra el mayor entre ese y el peso real.',
      preguntas: [['¿Qué divisor uso?', 'El que indique tu paquetería. 5000 es un valor habitual, pero no es igual en todas.'], ['¿Incluye recargos?', 'No. Seguro, zonas remotas y combustible van aparte.']]
    },
    {
      slug: 'iva', corto: 'IVA',
      titulo: 'Calculadora de IVA: sumar o quitar el impuesto',
      resumen: 'Añade el IVA a un precio o descubre cuánto lleva uno que ya lo incluye.',
      campos: [num('importe', 'Importe', 100), num('tasa', 'Tipo de IVA de tu país', 16, '%')],
      calcular(v) {
        const con = v.importe * (1 + v.tasa / 100);
        const base = v.importe / (1 + v.tasa / 100);
        return { etiqueta: 'Precio con IVA añadido', valor: dinero(con),
          lineas: [['IVA que se suma', dinero(con - v.importe)], ['Si el importe ya lo incluía, base', dinero(base)], ['Si ya lo incluía, IVA', dinero(v.importe - base)]],
          aviso: aviso('bien', 'El tipo cambia según país y producto. Confírmalo en la web oficial de impuestos.') };
      },
      formula: 'Con IVA = importe × (1 + tipo %). Para quitarlo: base = total ÷ (1 + tipo %).',
      preguntas: [['¿Por qué no basta con restar el porcentaje?', 'Porque el IVA se calculó sobre la base, no sobre el total. Al 16%, un total de 116 lleva 16 de IVA, no 18.56.']]
    }
  );

  root.CALCULADORAS = lista;
  if (typeof module !== 'undefined') module.exports = lista;
})(typeof window !== 'undefined' ? window : globalThis);
