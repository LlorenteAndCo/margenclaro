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

  lista.push(
    {
      slug: 'precio-con-iva', corto: 'Precio de venta con IVA',
      titulo: 'Calculadora de precio de venta con IVA incluido',
      resumen: 'A qué precio publicar para pagar el IVA y quedarte con el margen que quieres.',
      campos: [...costos, num('publicidad', 'Publicidad por cada venta', 6), num('margen', 'Margen que quieres ganar', 25, '%'), num('iva', 'IVA de tu país', 16, '%')],
      calcular(v) {
        const libre = 1 - v.comision / 100 * (1 + v.iva / 100) - v.margen / 100;
        if (libre <= 0) return falta('Publica a', 'La comisión más el margen se comen todo el precio. Baja el margen que pides.');
        const base = (v.costo + v.envio + v.fija + v.publicidad) / libre;
        const total = base * (1 + v.iva / 100);
        const comision = total * v.comision / 100 + v.fija;
        return { etiqueta: 'Publica a (IVA incluido)', valor: dinero(total),
          lineas: [['Precio sin IVA', dinero(base)], ['IVA', dinero(total - base)], ['Comisiones', dinero(comision)], ['Te queda', dinero(base * v.margen / 100)]],
          aviso: aviso('bien', 'Supone costos sin IVA y margen sobre el precio sin IVA. Tu contador puede confirmar qué IVA puedes descontar.') };
      },
      formula: 'Precio sin IVA = (producto + envío + cargo fijo + publicidad) ÷ (1 − comisión % × (1 + IVA %) − margen %). Precio final = precio sin IVA × (1 + IVA %).',
      preguntas: [['¿La comisión se cobra sobre el precio con IVA?', 'Aquí se supone que sí, porque se calcula sobre lo que paga el cliente. Revísalo en las condiciones de tu plataforma.']]
    },
    {
      slug: 'shopify', corto: 'Ganancia en Shopify',
      titulo: 'Calculadora de ganancia y comisiones para Shopify',
      resumen: 'Cuánto te deja cada venta contando pasarela, plan mensual y publicidad.',
      campos: [num('precio', 'Precio de venta', 29.9), num('costo', 'Lo que te cuesta el producto', 8), num('envio', 'Envío que pagas tú', 4), num('comision', 'Comisión de la pasarela', 2.9, '%'), num('fija', 'Cargo fijo por venta', 0.3), num('extra', 'Comisión extra de Shopify (pasarela externa)', 0, '%'), num('plan', 'Plan y apps al mes', 39), num('ventas', 'Ventas al mes', 100, 'uds.'), num('publicidad', 'Publicidad por cada venta', 6)],
      calcular(v) {
        if (!(v.ventas > 0)) return falta('Ganancia por venta', 'Escribe cuántas ventas haces al mes.');
        const comision = v.precio * (v.comision + v.extra) / 100 + v.fija;
        const plan = v.plan / v.ventas;
        const ganancia = v.precio - v.costo - v.envio - comision - plan - v.publicidad;
        return { etiqueta: 'Ganancia por venta', valor: dinero(ganancia),
          reparto: reparto(v.precio, v.costo, v.envio, comision + plan, v.publicidad, ganancia),
          lineas: [['Precio', dinero(v.precio)], ['Producto y envío', dinero(-v.costo - v.envio)], ['Comisiones', dinero(-comision)], ['Plan y apps por venta', dinero(-plan)], ['Publicidad', dinero(-v.publicidad)], ['Al mes', dinero(ganancia * v.ventas)]],
          aviso: consejoMargen(ganancia, v.precio) };
      },
      formula: 'Ganancia = precio − producto − envío − precio × (pasarela % + extra %) − cargo fijo − (plan ÷ ventas) − publicidad.',
      preguntas: [['¿Qué comisiones pongo?', 'Las de tu plan y tu pasarela, que cambian según el país. Están en la configuración de pagos de tu tienda.']]
    },
    {
      slug: 'amazon-fba', corto: 'Ganancia en Amazon FBA',
      titulo: 'Calculadora de ganancia para Amazon FBA',
      resumen: 'Comisión por referencia, tarifa de logística y almacenamiento, restados de una vez.',
      campos: [num('precio', 'Precio de venta', 25), num('costo', 'Lo que te cuesta el producto', 6), num('envio', 'Envío a la bodega, por unidad', 1), num('comision', 'Comisión por referencia', 15, '%'), num('fba', 'Tarifa de logística por unidad', 4), num('almacen', 'Almacenamiento por unidad', 0.2), num('publicidad', 'Publicidad por venta', 3)],
      calcular(v) {
        const cargos = v.precio * v.comision / 100 + v.fba + v.almacen;
        const ganancia = v.precio - v.costo - v.envio - cargos - v.publicidad;
        const invertido = v.costo + v.envio;
        return { etiqueta: 'Ganancia por unidad', valor: dinero(ganancia),
          reparto: reparto(v.precio, v.costo, v.envio, cargos, v.publicidad, ganancia),
          lineas: [['Precio', dinero(v.precio)], ['Producto y envío a bodega', dinero(-invertido)], ['Cargos de Amazon', dinero(-cargos)], ['Publicidad', dinero(-v.publicidad)], ['Retorno sobre lo invertido', invertido > 0 ? pct(ganancia / invertido * 100) : '—']],
          aviso: consejoMargen(ganancia, v.precio) };
      },
      formula: 'Ganancia = precio − producto − envío a bodega − precio × comisión % − logística − almacenamiento − publicidad.',
      preguntas: [['¿Dónde veo las tarifas reales?', 'En la calculadora de ingresos de tu cuenta de vendedor. Cambian según país, categoría, tamaño y temporada.']]
    },
    {
      slug: 'mercado-pago', corto: 'Comisión Mercado Pago',
      titulo: 'Calculadora de comisiones de Mercado Pago: cuánto recibes',
      resumen: 'Cuánto llega a tu cuenta de un cobro y cuánto pedir para recibir el total.',
      campos: [num('importe', 'Importe que cobras', 100), num('comision', 'Comisión por cobro', 3.5, '%'), num('fija', 'Cargo fijo por cobro', 0), num('iva', 'IVA sobre la comisión', 16, '%')],
      calcular(v) {
        const tasa = v.comision / 100 * (1 + v.iva / 100);
        if (tasa >= 1) return falta('Recibes', 'La comisión con IVA tiene que ser menor que 100%.');
        const fija = v.fija * (1 + v.iva / 100);
        const cargo = v.importe * tasa + fija;
        const recibes = v.importe - cargo;
        return { etiqueta: 'Recibes', valor: dinero(recibes),
          lineas: [['Cobras', dinero(v.importe)], ['Comisión con IVA', dinero(-cargo)], ['Para recibir ' + dinero(v.importe) + ', cobra', dinero((v.importe + fija) / (1 - tasa))]],
          aviso: recibes <= 0 ? aviso('mal', 'El cargo se lleva todo el cobro.') : aviso('bien', 'La tarifa de ejemplo no es oficial: usa la que aparece en tu cuenta.') };
      },
      formula: 'Recibes = importe − (importe × comisión % + cargo fijo) × (1 + IVA %).',
      preguntas: [['¿Y los meses sin intereses?', 'Tienen un costo adicional. Súmalo a la comisión por cobro.'], ['¿La tarifa es la misma siempre?', 'No. Cambia según país, medio de pago y plazo para disponer del dinero.']]
    },
    {
      slug: 'dropshipping', corto: 'Rentabilidad dropshipping',
      titulo: 'Calculadora de rentabilidad para dropshipping',
      resumen: 'Comprueba si un producto aguanta la publicidad y las devoluciones antes de anunciarlo.',
      campos: [num('precio', 'Precio de venta', 35), num('costo', 'Precio del proveedor', 12), num('envio', 'Envío', 3), num('comision', 'Comisión de la pasarela', 5, '%'), num('fija', 'Cargo fijo por venta', 0.3), num('publicidad', 'Publicidad por cada venta', 12), num('devoluciones', 'Pedidos devueltos', 5, '%')],
      calcular(v) {
        if (v.devoluciones > 100) return falta('Ganancia media por pedido', 'Las devoluciones no pueden pasar del 100%.');
        const perdido = v.precio * v.devoluciones / 100;
        const comision = v.precio * v.comision / 100 + v.fija;
        const antes = v.precio - perdido - v.costo - v.envio - comision;
        const ganancia = antes - v.publicidad;
        return { etiqueta: 'Ganancia media por pedido', valor: dinero(ganancia),
          lineas: [['Precio', dinero(v.precio)], ['Devoluciones', dinero(-perdido)], ['Proveedor y envío', dinero(-v.costo - v.envio)], ['Comisiones', dinero(-comision)], ['Publicidad', dinero(-v.publicidad)], ['Máximo en publicidad por venta', dinero(Math.max(antes, 0))]],
          aviso: consejoMargen(ganancia, v.precio) };
      },
      formula: 'Ganancia = precio × (1 − devueltos %) − proveedor − envío − precio × comisión % − cargo fijo − publicidad.',
      preguntas: [['¿Cómo cuenta las devoluciones?', 'Supone que devuelves el precio y no recuperas ni el producto, ni el envío, ni la comisión.']]
    },
    {
      slug: 'comision-ventas', corto: 'Comisión por ventas',
      titulo: 'Calculadora de comisiones por ventas para vendedores',
      resumen: 'Cuánto cobra un vendedor con sueldo base, comisión y extra por pasar la meta.',
      campos: [num('ventas', 'Ventas del mes', 10000), num('comision', 'Comisión', 5, '%'), num('meta', 'Meta del mes', 8000), num('extra', 'Extra sobre lo que pase la meta', 3, '%'), num('base', 'Sueldo base', 400)],
      calcular(v) {
        const comision = v.ventas * v.comision / 100;
        const bono = Math.max(v.ventas - v.meta, 0) * v.extra / 100;
        return { etiqueta: 'Total a cobrar', valor: dinero(v.base + comision + bono),
          lineas: [['Sueldo base', dinero(v.base)], ['Comisión', dinero(comision)], ['Extra por pasar la meta', dinero(bono)]],
          aviso: v.ventas >= v.meta ? aviso('bien', 'Meta cumplida.') : aviso('medio', 'Faltan ' + dinero(v.meta - v.ventas) + ' para llegar a la meta.') };
      },
      formula: 'Total = sueldo base + ventas × comisión % + (ventas − meta, si es positivo) × extra %.',
      preguntas: [['¿Incluye impuestos o retenciones?', 'No. Es el importe antes de descuentos de ley.']]
    }
  );

  lista.push(
    {
      slug: 'etsy', corto: 'Ganancia en Etsy',
      titulo: 'Calculadora de ganancia y comisiones para Etsy',
      resumen: 'Cuánto te queda de una venta en Etsy, contando transacción, cobro y publicación.',
      campos: [num('precio', 'Precio del producto', 30), num('cobrado', 'Envío que le cobras al cliente', 4), num('costo', 'Lo que te cuesta hacerlo o comprarlo', 8), num('envio', 'Envío que pagas tú', 5), num('comision', 'Comisión por transacción', 6.5, '%'), num('pago', 'Comisión por el cobro', 3, '%'), num('fija', 'Cargo fijo por cobro', 0.25), num('publicacion', 'Tarifa de publicación', 0.2), num('publicidad', 'Publicidad por venta', 2)],
      calcular(v) {
        const total = v.precio + v.cobrado;
        const cargos = total * (v.comision + v.pago) / 100 + v.fija + v.publicacion;
        const ganancia = total - v.costo - v.envio - cargos - v.publicidad;
        return { etiqueta: 'Ganancia por venta', valor: dinero(ganancia),
          reparto: reparto(total, v.costo, v.envio, cargos, v.publicidad, ganancia),
          lineas: [['El cliente paga', dinero(total)], ['Producto', dinero(-v.costo)], ['Envío', dinero(-v.envio)], ['Comisiones de Etsy', dinero(-cargos)], ['Publicidad', dinero(-v.publicidad)]],
          aviso: consejoMargen(ganancia, total) };
      },
      formula: 'Ganancia = (precio + envío cobrado) × (1 − transacción % − cobro %) − cargo fijo − publicación − producto − envío − publicidad.',
      preguntas: [['¿Son las tarifas oficiales?', 'No. Son un ejemplo: cambian según el país. Mira las tuyas en tu cuenta de vendedor.'], ['¿Incluye impuestos o anuncios externos?', 'No los incluye aparte. Si los pagas, súmalos en publicidad por venta.']]
    },
    {
      slug: 'stripe', corto: 'Comisión Stripe',
      titulo: 'Calculadora de comisiones de Stripe: cuánto recibes',
      resumen: 'Cuánto te llega de un cobro y cuánto pedir para recibir el importe completo.',
      campos: [num('importe', 'Importe que cobras', 100), num('comision', 'Comisión por cobro', 2.9, '%'), num('fija', 'Cargo fijo por cobro', 0.3), num('extra', 'Recargo por tarjeta extranjera o cambio de moneda', 0, '%')],
      calcular(v) {
        const tasa = (v.comision + v.extra) / 100;
        if (tasa >= 1) return falta('Recibes', 'Las comisiones tienen que sumar menos de 100%.');
        const cargo = v.importe * tasa + v.fija;
        const recibes = v.importe - cargo;
        return { etiqueta: 'Recibes', valor: dinero(recibes),
          lineas: [['Cobras', dinero(v.importe)], ['Comisión total', dinero(-cargo)], ['Para recibir ' + dinero(v.importe) + ', cobra', dinero((v.importe + v.fija) / (1 - tasa))]],
          aviso: recibes <= 0 ? aviso('mal', 'El cargo se lleva todo el cobro.') : aviso('bien', 'La tarifa de ejemplo no es oficial: usa la que aparece en tu cuenta.') };
      },
      formula: 'Recibes = importe − importe × (comisión % + recargo %) − cargo fijo.',
      preguntas: [['¿Y los meses sin intereses?', 'Tienen un costo adicional. Súmalo en el recargo.'], ['¿Incluye impuestos sobre la comisión?', 'No. Si en tu país se cobran, súmalos al porcentaje.']]
    },
    {
      slug: 'importacion', corto: 'Costo de importación',
      titulo: 'Calculadora de costo de importación por unidad',
      resumen: 'Cuánto te cuesta cada producto ya puesto en tu país, con flete, arancel e impuesto.',
      campos: [num('costo', 'Precio de cada unidad', 5), num('unidades', 'Unidades que traes', 100, 'uds.'), num('flete', 'Flete de todo el pedido', 150), num('seguro', 'Seguro', 10), num('arancel', 'Arancel de tu producto', 10, '%'), num('iva', 'IVA de importación', 16, '%'), num('otros', 'Agente, aduana y otros gastos', 40)],
      calcular(v) {
        if (!(v.unidades > 0)) return falta('Costo por unidad', 'Escribe cuántas unidades traes.');
        const mercancia = v.costo * v.unidades;
        const base = mercancia + v.flete + v.seguro;
        const arancel = base * v.arancel / 100;
        const iva = (base + arancel) * v.iva / 100;
        const total = base + arancel + iva + v.otros;
        return { etiqueta: 'Costo por unidad puesta', valor: dinero(total / v.unidades),
          lineas: [['Mercancía', dinero(mercancia)], ['Flete y seguro', dinero(v.flete + v.seguro)], ['Arancel', dinero(arancel)], ['IVA de importación', dinero(iva)], ['Otros gastos', dinero(v.otros)], ['Total del pedido', dinero(total)]],
          aviso: aviso('medio', 'Es una estimación: cada país calcula el arancel y el IVA a su manera. Confírmalo con tu aduana o agente.') };
      },
      formula: 'Base = mercancía + flete + seguro. Total = base + arancel + IVA sobre (base + arancel) + otros gastos. Unidad = total ÷ unidades.',
      preguntas: [['¿Dónde miro el arancel?', 'Depende del código de tu producto y del país de origen. Lo publica la aduana de tu país.'], ['¿El IVA es un costo?', 'Si puedes descontarlo en tu declaración, pon 0 para ver tu costo sin él.']]
    },
    {
      slug: 'impresion-3d', corto: 'Precio de impresión 3D',
      titulo: 'Calculadora de costos y precio de impresión 3D',
      resumen: 'Material, luz, desgaste, tu trabajo y las piezas que fallan, en un solo precio.',
      campos: [num('gramos', 'Filamento que usa la pieza', 80, 'g'), num('kilo', 'Precio del kilo de filamento', 20), num('horas', 'Horas de impresión', 5, 'h'), num('vatios', 'Consumo de la impresora', 120, 'W'), num('kwh', 'Precio del kWh', 0.15), num('desgaste', 'Desgaste de la máquina por hora', 0.2), num('minutos', 'Tu trabajo en la pieza', 15, 'min'), num('hora', 'Lo que vale tu hora', 10), num('fallos', 'Impresiones que fallan', 5, '%'), num('margen', 'Margen que quieres ganar', 40, '%')],
      calcular(v) {
        if (v.fallos >= 100 || v.margen >= 100) return falta('Precio de venta', 'Los fallos y el margen tienen que ser menores que 100%.');
        const material = v.gramos / 1000 * v.kilo;
        const luz = v.vatios / 1000 * v.horas * v.kwh;
        const desgaste = v.horas * v.desgaste;
        const trabajo = v.minutos / 60 * v.hora;
        const costo = (material + luz + desgaste + trabajo) / (1 - v.fallos / 100);
        const precio = costo / (1 - v.margen / 100);
        return { etiqueta: 'Precio de venta', valor: dinero(precio),
          lineas: [['Material', dinero(material)], ['Luz', dinero(luz)], ['Desgaste', dinero(desgaste)], ['Tu trabajo', dinero(trabajo)], ['Costo con fallos', dinero(costo)], ['Ganancia', dinero(precio - costo)]],
          aviso: aviso('bien', 'No incluye comisiones de tienda ni envío. Súmalos si vendes por internet.') };
      },
      formula: 'Costo = (material + luz + desgaste + trabajo) ÷ (1 − fallos %). Precio = costo ÷ (1 − margen %).',
      preguntas: [['¿Cómo sé los gramos y las horas?', 'El programa que prepara la impresión los estima antes de imprimir.'], ['¿Qué pongo en desgaste?', 'Lo que te costó la impresora y sus repuestos, dividido entre las horas que esperas usarla.']]
    },
    {
      slug: 'hecho-a-mano', corto: 'Precio de productos hechos a mano',
      titulo: 'Calculadora de precio para productos hechos a mano',
      resumen: 'Para velas, joyería o costura: cobra materiales, tus horas, gastos y ganancia.',
      campos: [num('materiales', 'Materiales de cada pieza', 6), num('empaque', 'Empaque', 1), num('horas', 'Horas que te lleva', 2, 'h'), num('hora', 'Lo que vale tu hora', 8), num('fijos', 'Gastos fijos al mes', 60), num('piezas', 'Piezas que vendes al mes', 30, 'uds.'), num('comision', 'Comisión de la tienda o pasarela', 10, '%'), num('margen', 'Margen además de tu sueldo', 20, '%')],
      calcular(v) {
        if (!(v.piezas > 0)) return falta('Precio de venta', 'Escribe cuántas piezas vendes al mes.');
        const libre = 1 - v.comision / 100 - v.margen / 100;
        if (libre <= 0) return falta('Precio de venta', 'La comisión más el margen llegan al 100%. Baja el margen que pides.');
        const trabajo = v.horas * v.hora;
        const fijos = v.fijos / v.piezas;
        const costo = v.materiales + v.empaque + trabajo + fijos;
        const precio = costo / libre;
        return { etiqueta: 'Vende a', valor: dinero(precio),
          lineas: [['Materiales y empaque', dinero(v.materiales + v.empaque)], ['Tu trabajo', dinero(trabajo)], ['Gastos fijos por pieza', dinero(fijos)], ['Comisiones', dinero(precio * v.comision / 100)], ['Ganancia además de tu sueldo', dinero(precio * v.margen / 100)]],
          aviso: aviso('bien', 'Compara con piezas parecidas. Si no se paga, revisa tus horas antes de regalar tu trabajo.') };
      },
      formula: 'Precio = (materiales + empaque + horas × valor de tu hora + gastos fijos ÷ piezas) ÷ (1 − comisión % − margen %).',
      preguntas: [['¿Por qué cobrar mis horas y además un margen?', 'Las horas son tu sueldo. El margen sirve para que el negocio crezca y aguante imprevistos.']]
    },
    {
      slug: 'roas-acos', corto: 'ROAS y ACOS',
      titulo: 'Calculadora de ROAS y ACOS: convierte uno en otro',
      resumen: 'Escribe lo vendido y lo gastado en anuncios, y mira las dos medidas y si ganas.',
      campos: [num('ventas', 'Ventas que trajeron los anuncios', 500), num('gasto', 'Gasto en anuncios', 125), num('margen', 'Margen antes de publicidad', 35, '%')],
      calcular(v) {
        if (!(v.ventas > 0) || !(v.gasto > 0)) return falta('ROAS', 'Las ventas y el gasto tienen que ser mayores que 0.');
        const roas = v.ventas / v.gasto;
        const acos = v.gasto / v.ventas * 100;
        const ganancia = v.ventas * v.margen / 100 - v.gasto;
        return { etiqueta: 'ROAS', valor: roas.toFixed(2),
          lineas: [['ACOS', pct(acos)], ['ACOS máximo sin perder', pct(v.margen)], ['ROAS mínimo sin perder', v.margen > 0 ? (100 / v.margen).toFixed(2) : '—'], ['Queda tras los anuncios', dinero(ganancia)]],
          aviso: ganancia < 0 ? aviso('mal', 'Los anuncios cuestan más de lo que dejan esas ventas.') : aviso('bien', 'Los anuncios se pagan solos con este margen.') };
      },
      formula: 'ROAS = ventas ÷ gasto. ACOS = gasto ÷ ventas × 100. Uno es el inverso del otro.',
      preguntas: [['¿Qué es el ACOS?', 'El porcentaje de las ventas que se fue en anuncios. Un ACOS de 25% equivale a un ROAS de 4.']]
    }
  );

  lista.push(
    {
      slug: 'markup', corto: 'Markup y recargo',
      titulo: 'Calculadora de markup: precio de venta a partir del costo',
      resumen: 'Suma tu recargo al costo y mira el precio, la ganancia y el margen que de verdad te queda.',
      campos: [num('costo', 'Costo del producto (con envío y gastos)', 10), num('markup', 'Recargo (markup) que sumas', 60, '%')],
      calcular(v) {
        const precio = v.costo * (1 + v.markup / 100);
        const ganancia = precio - v.costo;
        const margen = precio > 0 ? ganancia / precio * 100 : 0;
        const paraTreinta = 30 / 70 * 100;
        return { etiqueta: 'Precio de venta', valor: dinero(precio),
          lineas: [['Costo', dinero(v.costo)], ['Ganancia por unidad', dinero(ganancia)], ['Margen sobre el precio', pct(margen)], ['Recargo para un margen del 30%', pct(paraTreinta)]],
          aviso: aviso('bien', 'Un recargo de ' + pct(v.markup) + ' da un margen de ' + pct(margen) + ': el margen es siempre menor, porque se calcula sobre el precio.') };
      },
      formula: 'Precio = costo × (1 + recargo %). Margen = (precio − costo) ÷ precio. Recargo para un margen m: m ÷ (1 − m).',
      preguntas: [['¿Markup y margen son lo mismo?', 'No. El markup se calcula sobre el costo y el margen sobre el precio de venta. Un recargo del 100% da un margen del 50%.'], ['¿Incluye comisiones?', 'No. Si tu plataforma cobra comisión, mejor usa la calculadora de precio de venta.']]
    },
    {
      slug: 'roi', corto: 'ROI de una inversión',
      titulo: 'Calculadora de ROI: cuánto ganas por lo que inviertes',
      resumen: 'Compara lo que pones con lo que recuperas, en porcentaje y por mes.',
      campos: [num('inversion', 'Lo que inviertes', 1000), num('recuperas', 'Lo que recuperas en total', 1500), num('meses', 'Meses que tarda', 3, 'meses')],
      calcular(v) {
        if (!(v.inversion > 0)) return falta('ROI', 'Escribe cuánto inviertes.');
        const ganancia = v.recuperas - v.inversion;
        const roi = ganancia / v.inversion * 100;
        return { etiqueta: 'ROI', valor: pct(roi),
          lineas: [['Ganancia', dinero(ganancia)], ['Por cada $1 vuelven', dinero(v.recuperas / v.inversion)], ['ROI por mes (simple)', v.meses > 0 ? pct(roi / v.meses) : '—']],
          aviso: ganancia < 0 ? aviso('mal', 'Recuperas menos de lo que pones: con estos números pierdes dinero.') : roi < 20 ? aviso('medio', 'Ganas poco para el tiempo y el riesgo. Compáralo con otras opciones.') : aviso('bien', 'Recuperas lo invertido y ganas ' + pct(roi) + ' extra.') };
      },
      formula: 'ROI = (lo que recuperas − lo que inviertes) ÷ lo que inviertes × 100. ROI por mes = ROI ÷ meses.',
      preguntas: [['¿Qué cuento como inversión?', 'Todo lo que pones: producto, anuncios, herramientas y tu dinero parado.'], ['¿ROI y ROAS son lo mismo?', 'No. El ROAS mide ventas entre anuncios; el ROI mide la ganancia entre todo lo invertido.']]
    },
    {
      slug: 'shein', corto: 'Ganancia vendiendo en Shein',
      titulo: 'Calculadora de ganancia para vendedores de Shein',
      resumen: 'Cuánto te queda por pedido restando producto, envío, comisión y devoluciones.',
      campos: [num('precio', 'Precio de venta', 20), num('costo', 'Lo que te cuesta el producto', 6), num('envio', 'Envío que pagas tú', 2), num('comision', 'Comisión de la plataforma', 15, '%'), num('devoluciones', 'Pedidos devueltos', 5, '%'), num('publicidad', 'Publicidad por venta', 1)],
      calcular(v) {
        if (v.devoluciones > 100) return falta('Ganancia por pedido', 'Las devoluciones no pueden pasar del 100%.');
        const perdido = v.precio * v.devoluciones / 100;
        const comision = v.precio * v.comision / 100;
        const ganancia = v.precio - perdido - v.costo - v.envio - comision - v.publicidad;
        return { etiqueta: 'Ganancia por pedido', valor: dinero(ganancia),
          reparto: reparto(v.precio, v.costo, v.envio, comision + perdido, v.publicidad, ganancia),
          lineas: [['Precio', dinero(v.precio)], ['Devoluciones', dinero(-perdido)], ['Producto y envío', dinero(-v.costo - v.envio)], ['Comisión', dinero(-comision)], ['Publicidad', dinero(-v.publicidad)]],
          aviso: consejoMargen(ganancia, v.precio) };
      },
      formula: 'Ganancia = precio × (1 − devueltos %) − producto − envío − precio × comisión % − publicidad.',
      preguntas: [['¿Las tarifas son las de Shein?', 'No. Son un ejemplo: escribe las que aparecen en tu cuenta de vendedor, que cambian según país y programa.'], ['¿Cómo cuenta las devoluciones?', 'Supone que devuelves el precio y no recuperas ni el producto ni el envío.']]
    },
    {
      slug: 'flete', corto: 'Costo de flete por unidad',
      titulo: 'Calculadora de flete: cuánto suma el transporte a cada unidad',
      resumen: 'Reparte flete, seguro y otros gastos entre las unidades y mira cuánto sube tu costo.',
      campos: [num('flete', 'Flete de todo el pedido', 400), num('unidades', 'Unidades que transportas', 200, 'uds.'), num('valor', 'Valor de la mercancía', 2000), num('seguro', 'Seguro', 1, '%'), num('otros', 'Carga, descarga y otros gastos', 40)],
      calcular(v) {
        if (!(v.unidades > 0)) return falta('Flete por unidad', 'Escribe cuántas unidades transportas.');
        const seguro = v.valor * v.seguro / 100;
        const total = v.flete + seguro + v.otros;
        const sube = v.valor > 0 ? total / v.valor * 100 : 0;
        return { etiqueta: 'Flete por unidad', valor: dinero(total / v.unidades),
          lineas: [['Flete', dinero(v.flete)], ['Seguro', dinero(seguro)], ['Otros gastos', dinero(v.otros)], ['Total del transporte', dinero(total)], ['Sube el costo de la mercancía', pct(sube)]],
          aviso: sube > 30 ? aviso('medio', 'El transporte pesa mucho sobre el valor. Prueba pedidos más grandes o un transporte más barato.') : aviso('bien', 'Suma este importe al costo de cada unidad antes de fijar tu precio.') };
      },
      formula: 'Total = flete + valor × seguro % + otros gastos. Por unidad = total ÷ unidades.',
      preguntas: [['¿Sirve para importar?', 'Para el transporte sí. Si además pagas aranceles e IVA de importación, usa la calculadora de costo de importación.']]
    },
    {
      slug: 'precio-por-hora', corto: 'Precio por hora (freelance)',
      titulo: 'Calculadora de precio por hora para freelancers y servicios',
      resumen: 'Cuánto cobrar por hora para ganar lo que quieres después de gastos, impuestos y horas sin cobrar.',
      campos: [num('ingreso', 'Lo que quieres ganar al mes, limpio', 1500), num('gastos', 'Gastos del negocio al mes', 200), num('impuestos', 'Impuestos sobre lo que facturas', 15, '%'), num('horas', 'Horas que trabajas a la semana', 40, 'h'), num('cobrables', 'Parte de esas horas que puedes cobrar', 60, '%'), num('libres', 'Semanas libres al año', 4, 'sem.')],
      calcular(v) {
        if (v.impuestos >= 100) return falta('Precio por hora', 'Los impuestos tienen que ser menores que 100%.');
        const semanas = 52 - v.libres;
        const horasMes = v.horas * semanas / 12 * v.cobrables / 100;
        if (!(horasMes > 0)) return falta('Precio por hora', 'Con esas horas no queda tiempo para cobrar.');
        const facturar = (v.ingreso + v.gastos) / (1 - v.impuestos / 100);
        return { etiqueta: 'Cobra por hora', valor: dinero(facturar / horasMes),
          lineas: [['Tienes que facturar al mes', dinero(facturar)], ['Horas cobrables al mes', horasMes.toFixed(1)], ['Un día de 8 horas', dinero(facturar / horasMes * 8)]],
          aviso: aviso('bien', 'Cuenta solo las horas que cobras: reuniones, propuestas y cobros también te quitan tiempo.') };
      },
      formula: 'Facturar = (ingreso + gastos) ÷ (1 − impuestos %). Horas cobrables = horas × (52 − semanas libres) ÷ 12 × % cobrable. Precio = facturar ÷ horas cobrables.',
      preguntas: [['¿Qué porcentaje de horas puedo cobrar?', 'Casi nunca todas. Entre 50% y 70% es habitual, porque el resto se va en buscar clientes y gestionar.'], ['¿Sirve para precio fijo por proyecto?', 'Sí: calcula las horas del proyecto y multiplícalas por este precio.']]
    },
    {
      slug: 'amazon-kdp', corto: 'Regalías en Amazon KDP',
      titulo: 'Calculadora de regalías para libros en Amazon KDP',
      resumen: 'Cuánto ganas por cada libro impreso después del costo de imprimirlo.',
      campos: [num('precio', 'Precio del libro', 9.99), num('paginas', 'Páginas', 200, 'págs.'), num('fijo', 'Costo fijo de impresión', 1), num('pagina', 'Costo de impresión por página', 0.012), num('regalia', 'Porcentaje de regalía', 60, '%'), num('ventas', 'Libros que vendes al mes', 50, 'uds.')],
      calcular(v) {
        const impresion = v.fijo + v.paginas * v.pagina;
        const ganancia = v.precio * v.regalia / 100 - impresion;
        const minimo = v.regalia > 0 ? impresion / (v.regalia / 100) : null;
        return { etiqueta: 'Ganas por libro', valor: dinero(ganancia),
          lineas: [['Regalía bruta', dinero(v.precio * v.regalia / 100)], ['Costo de imprimir', dinero(-impresion)], ['Precio mínimo para no perder', minimo === null ? '—' : dinero(minimo)], ['Al mes', dinero(ganancia * v.ventas)]],
          aviso: ganancia <= 0 ? aviso('mal', 'Con ese precio pierdes dinero en cada libro. Súbelo o reduce páginas.') : aviso('bien', 'Los costos de ejemplo no son oficiales: usa los de la calculadora de tu cuenta KDP.') };
      },
      formula: 'Ganancia = precio × regalía % − (costo fijo + páginas × costo por página).',
      preguntas: [['¿Dónde veo el costo real de imprimir?', 'En la calculadora de tu cuenta de KDP. Cambia según país, tipo de papel y color.'], ['¿Sirve para libros digitales?', 'No. El libro digital no tiene costo de impresión y las reglas de regalía son otras.']]
    }
  );

  root.CALCULADORAS = lista;
  if (typeof module !== 'undefined') module.exports = lista;
})(typeof window !== 'undefined' ? window : globalThis);
