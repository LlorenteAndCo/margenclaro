// Conecta cada formulario de la página con su calculadora
document.querySelectorAll('[data-calc]').forEach(caja => {
  const calc = window.CALCULADORAS.find(c => c.slug === caja.dataset.calc);
  const form = caja.querySelector('form');
  const el = s => caja.querySelector(s);
  const pintar = () => {
    const v = {};
    let mal = false;
    calc.campos.forEach(c => {
      const n = Number(form.elements[c.id].value);
      if (form.elements[c.id].value === '' || !(n >= 0)) mal = true;
      v[c.id] = n;
    });
    const r = mal ? { etiqueta: 'Resultado', valor: '—', lineas: [], aviso: { tono: 'medio', texto: 'Completa todas las casillas con números de 0 en adelante.' } } : calc.calcular(v);
    el('.r-etiqueta').textContent = r.etiqueta;
    el('.r-valor').textContent = r.valor;
    el('.r-lineas').replaceChildren(...r.lineas.map(([a, b]) => {
      const li = document.createElement('li');
      const s = document.createElement('span');
      const t = document.createElement('b');
      s.textContent = a; t.textContent = b;
      li.append(s, t);
      return li;
    }));
    const partes = r.reparto || [];
    el('.r-reparto').hidden = !partes.length;
    el('.r-barra').replaceChildren(...partes.map(([, p], i) => {
      const s = document.createElement('i');
      s.style.width = p + '%';
      s.className = 'c' + i;
      return s;
    }));
    el('.r-leyenda').replaceChildren(...partes.map(([n, p], i) => [n, p, i]).filter(x => x[1] > 0).map(([n, p, i]) => {
      const li = document.createElement('li');
      const c = document.createElement('i');
      c.className = 'c' + i;
      li.append(c, n + ' ' + Math.round(p) + '%');
      return li;
    }));
    const av = el('.r-aviso');
    av.textContent = r.aviso.texto;
    av.dataset.tono = r.aviso.tono;
  };
  form.addEventListener('input', pintar);
  form.addEventListener('submit', e => e.preventDefault());
  pintar();
});

// Buscador de la portada: muestra las calculadoras que contienen todas las palabras, sin importar tildes
document.querySelectorAll('.buscador').forEach(caja => {
  const campo = caja.querySelector('input');
  const resultados = caja.querySelector('ul');
  const nada = caja.querySelector('p');
  const limpiar = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const todas = [...resultados.children];
  const filtrar = () => {
    const palabras = limpiar(campo.value).split(/\s+/).filter(Boolean);
    let hay = 0;
    todas.forEach(li => {
      const texto = limpiar(li.dataset.texto);
      li.hidden = !palabras.every(p => texto.includes(p));
      if (!li.hidden) hay++;
    });
    // Primero las que tienen las palabras en su nombre
    const enNombre = li => palabras.every(p => limpiar(li.textContent).includes(p));
    resultados.append(...[...todas].sort((a, b) => enNombre(b) - enNombre(a)));
    resultados.hidden = !palabras.length || !hay;
    nada.hidden = !palabras.length || hay > 0;
  };
  campo.addEventListener('input', filtrar);
  campo.addEventListener('keydown', e => {
    const primero = resultados.querySelector('li:not([hidden]) a');
    if (e.key === 'Enter' && !resultados.hidden && primero) primero.click();
  });
});
