/*
  APARÊNCIA
  ----------
  Paletas, desenho do avatar (SVG) e seletores de visual.
  O avatar muda com a idade: criança fica menor, cabelo vira grisalho
  depois dos 60 e aparecem rugas depois dos 50.

  Campos do visual:
    genero, pele, olhos, cabelo (cor), estilo (comprimento), textura (liso, ondulado...),
    barba, sobrancelha (tipo), corSobrancelha (-1 = igual ao cabelo), boca, batom (-1 = sem batom)
*/

const APARENCIA = {
  generos: [{ id: 'masculino', n: 'Masculino' }, { id: 'feminino', n: 'Feminino' }],
  peles: ['#fbe0cf', '#f1c9a5', '#dba37c', '#b9805a', '#8d5a3b', '#5c3b28'],
  pelesNomes: ['Muito clara', 'Clara', 'Morena clara', 'Morena', 'Escura', 'Muito escura'],
  olhos: [
    { n: 'Castanhos', c: '#5b3a29' }, { n: 'Pretos', c: '#1d1d1d' }, { n: 'Verdes', c: '#4f8a4f' },
    { n: 'Azuis', c: '#3b82c4' }, { n: 'Mel', c: '#a9742f' }, { n: 'Cinza', c: '#8a99a6' },
    { n: 'Castanho claro', c: '#8a5a34' }, { n: 'Violeta', c: '#7b5cc4' },
  ],
  // novas cores entram no fim da lista para não mudar os índices de jogos já salvos
  cabelos: [
    { n: 'Preto', c: '#1c1410' }, { n: 'Castanho', c: '#4a2f1d' }, { n: 'Loiro', c: '#d4a94c' },
    { n: 'Ruivo', c: '#a8431f' }, { n: 'Grisalho', c: '#b8b8b8' }, { n: 'Azul', c: '#3b6fd8' },
    { n: 'Rosa', c: '#e56fa8' }, { n: 'Vermelho', c: '#d62828' },
  ],
  estilos: [
    { id: 'careca', n: 'Careca' }, { id: 'raspado', n: 'Raspado' }, { id: 'curto', n: 'Curto' },
    { id: 'medio', n: 'Médio' }, { id: 'longo', n: 'Longo' },
  ],
  texturas: [
    { id: 'liso', n: 'Liso' }, { id: 'ondulado', n: 'Ondulado' }, { id: 'cacheado', n: 'Cacheado' }, { id: 'crespo', n: 'Crespo' },
  ],
  barbas: [{ id: 'nenhuma', n: 'Sem barba' }, { id: 'curta', n: 'Barba curta' }, { id: 'cheia', n: 'Barba cheia' }],
  sobrancelhas: [
    { id: 'natural', n: 'Natural' }, { id: 'fina', n: 'Fina' }, { id: 'grossa', n: 'Grossa' },
    { id: 'arqueada', n: 'Arqueada' }, { id: 'risquinho', n: 'Com risquinho' }, { id: 'nenhuma', n: 'Sem sobrancelha' },
  ],
  bocas: [
    { id: 'sorriso', n: 'Sorriso' }, { id: 'neutra', n: 'Neutra' }, { id: 'cheia', n: 'Lábios cheios' }, { id: 'aberto', n: 'Sorriso aberto' },
  ],
  batons: [
    { n: 'Vermelho', c: '#c2183a' }, { n: 'Rosa', c: '#e0558c' }, { n: 'Nude', c: '#c98a7a' },
    { n: 'Vinho', c: '#7a1f3d' }, { n: 'Roxo', c: '#8a4bb0' },
  ],
};

const visualPadrao = () => ({
  genero: 'masculino', pele: 2, olhos: 0, cabelo: 1, estilo: 'curto', textura: 'liso', barba: 'nenhuma',
  sobrancelha: 'natural', corSobrancelha: -1, boca: 'sorriso', batom: -1,
});

/* Completa campos que faltam e converte estilos antigos (cacheado e crespo eram "estilos") */
function normalizarVisual(v = {}) {
  const base = { ...visualPadrao(), ...v };
  if (base.estilo === 'cacheado' || base.estilo === 'crespo') { base.textura = base.estilo; base.estilo = 'curto'; }
  if (!APARENCIA.estilos.some(e => e.id === base.estilo)) base.estilo = 'curto';
  if (!APARENCIA.texturas.some(t => t.id === base.textura)) base.textura = 'liso';
  return base;
}

/* Visual sorteado para pais, amigos, parceiros e filhos. "opcoes" fixa campos (por exemplo, a pele herdada). */
function visualAleatorio(genero, opcoes = {}) {
  const fem = genero === 'feminino';
  return normalizarVisual({
    genero,
    pele: entre(0, 5),
    olhos: entre(0, 5),
    cabelo: pick([0, 0, 1, 1, 1, 2, 3]),
    estilo: pick(fem ? ['curto', 'medio', 'longo', 'longo', 'medio'] : ['curto', 'curto', 'raspado', 'careca', 'medio']),
    textura: pick(['liso', 'liso', 'ondulado', 'cacheado', 'crespo']),
    barba: !fem && Math.random() < 0.3 ? pick(['curta', 'cheia']) : 'nenhuma',
    sobrancelha: pick(['natural', 'natural', 'fina', 'grossa', 'arqueada']),
    boca: pick(['sorriso', 'sorriso', 'neutra', 'cheia', 'aberto']),
    batom: fem && Math.random() < 0.4 ? entre(0, 4) : -1,
    ...opcoes,
  });
}

/* ---------- Partes do desenho ---------- */

const passos = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

// Liga os pontos de "ys" com curvas que alternam para os lados, formando ondas
const ondas = (x, ys, amp) => ys.slice(1).map((y, i) => ` Q${x + (i % 2 ? amp : -amp)} ${(ys[i] + y) / 2} ${x} ${y}`).join('');

function desenharCabelo(estilo, textura, cor) {
  if (estilo === 'careca') return { atras: '', frente: '' };
  if (estilo === 'raspado') {
    return { atras: '', frente: `<path d="M24 44 Q26 21 50 20 Q74 21 76 44 Q66 30 50 30 Q34 30 24 44 Z" fill="${cor}" opacity=".5"/>` };
  }
  const fundo = { curto: 0, medio: 76, longo: 96 }[estilo]; // até onde o cabelo desce atrás da cabeça
  const franjaLisa = `<path d="M23 47 Q21 16 50 15 Q79 16 77 47 Q71 31 50 31 Q29 31 23 47 Z" fill="${cor}"/>`;
  const franjaPequena = `<path d="M25 42 Q50 22 75 42 Q50 31 25 42 Z" fill="${cor}"/>`;

  if (textura === 'crespo') {
    const r = { curto: 31, medio: 36, longo: 41 }[estilo];
    return { atras: `<circle cx="50" cy="${r > 38 ? 42 : 38}" r="${r}" fill="${cor}"/>`, frente: franjaPequena };
  }
  if (textura === 'cacheado') {
    // cachos em volta da cabeça (contorno + miolo) e uma franja de cachinhos na testa
    const cachos = [];
    const anel = (cx, cy, raio, de, ate, passo, r) => {
      for (let a = de; a <= ate; a += passo) {
        const rad = (a * Math.PI) / 180;
        cachos.push([cx + raio * Math.cos(rad), cy + raio * Math.sin(rad), r]);
      }
    };
    anel(50, 42, 27, 170, 370, 14, 9);
    anel(50, 38, 17, 190, 350, 20, 10);
    if (fundo >= 76) for (let y = 52, i = 0; y <= fundo - 6; y += 9, i++) cachos.push([22 + (i % 2) * 3, y, 9], [78 - (i % 2) * 3, y, 9]);
    const testa = [];
    for (let x = 30; x <= 70; x += 8) testa.push([x, 30 + (((x - 50) / 20) ** 2) * 6, 6]);
    // um risquinho curvo em cada cacho dá a sensação de espiral
    const cacho = ([x, y, r]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/>`;
    const espiral = ([x, y, r]) => `<path d="M${(x - r * 0.45).toFixed(1)} ${(y + r * 0.1).toFixed(1)} Q${x.toFixed(1)} ${(y - r * 0.6).toFixed(1)} ${(x + r * 0.45).toFixed(1)} ${(y + r * 0.2).toFixed(1)}"/>`;
    const risco = 'fill="none" stroke="rgba(0,0,0,.28)" stroke-width="1.2" stroke-linecap="round"';
    return {
      atras: `<g fill="${cor}">${cachos.map(cacho).join('')}</g><g ${risco}>${cachos.map(espiral).join('')}</g>`,
      frente: `<path d="M24 42 Q22 11 50 11 Q78 11 76 42 Q50 27 24 42 Z" fill="${cor}"/><g fill="${cor}">${testa.map(cacho).join('')}</g><g ${risco}>${testa.map(espiral).join('')}</g>`,
    };
  }
  if (textura === 'ondulado') {
    const frente = `<path d="M23 47 Q21 16 50 15 Q79 16 77 47 Q73 36 66 40 Q58 28 50 36 Q42 28 34 40 Q27 36 23 47 Z" fill="${cor}"/>`;
    if (!fundo) return { atras: '', frente };
    const n = Math.round((fundo - 50) / 10);
    const d = `M21 50 Q18 16 50 15 Q82 16 79 50${ondas(79, passos(50, fundo, n), 4)} L21 ${fundo}${ondas(21, passos(fundo, 50, n), 4)} Z`;
    return { atras: `<path d="${d}" fill="${cor}"/>`, frente };
  }
  // liso
  if (!fundo) return { atras: '', frente: franjaLisa };
  const lado = fundo === 96 ? 82 : 80;
  const ponta = fundo === 96 ? 18 : 20;
  return { atras: `<path d="M21 50 Q18 16 50 15 Q82 16 79 50 L${lado} ${fundo} Q50 ${fundo + 8} ${ponta} ${fundo} Z" fill="${cor}"/>`, frente: franjaLisa };
}

function desenharSobrancelhas(tipo, cor, pele) {
  if (tipo === 'nenhuma') return '';
  const formas = {
    natural: ['M33 45 Q39 42 45 45 M55 45 Q61 42 67 45', 2],
    fina: ['M33 45 Q39 41 45 45 M55 45 Q61 41 67 45', 1.2],
    grossa: ['M33 45 Q39 42 45 44.5 M55 44.5 Q61 42 67 45', 3.6],
    arqueada: ['M33 46 Q38 40 45 45 M55 45 Q62 40 67 46', 1.8],
    risquinho: ['M33 45 Q39 42 45 45 M55 45 Q61 42 67 45', 2.2],
  };
  const [d, largura] = formas[tipo] || formas.natural;
  let s = `<path d="${d}" stroke="${cor}" fill="none" stroke-width="${largura}" stroke-linecap="round"/>`;
  // o "risquinho" é um corte fino na ponta de cada sobrancelha, na cor da pele
  if (tipo === 'risquinho') s += `<path d="M37.5 40.5 L35.5 46.5 M62.5 40.5 L64.5 46.5" stroke="${pele}" stroke-width="1.4" stroke-linecap="round"/>`;
  return s;
}

function desenharBoca(tipo, corLabio, preenchida) {
  const linha = d => `<path d="${d}" stroke="${corLabio}" fill="none" stroke-width="2.2" stroke-linecap="round"/>`;
  const cheia = d => `<path d="${d}" fill="${corLabio}" stroke="${corLabio}" stroke-width="1" stroke-linejoin="round"/>`;
  if (tipo === 'neutra') return preenchida ? cheia('M42 70.5 Q46 68 50 69.5 Q54 68 58 70.5 Q50 74 42 70.5 Z') : linha('M43 71 L57 71');
  if (tipo === 'cheia') return cheia('M40.5 70 Q45.5 66.5 50 68.5 Q54.5 66.5 59.5 70 Q50 80 40.5 70 Z') + '<path d="M41.5 70 Q50 72.5 58.5 70" stroke="rgba(0,0,0,.25)" fill="none" stroke-width="1"/>';
  if (tipo === 'aberto') {
    return '<path d="M40 68 Q50 80 60 68 Z" fill="#7a2a2a"/><path d="M42 68.2 Q50 73 58 68.2 Z" fill="#fff"/>'
      + `<path d="M40 68 Q50 80 60 68" stroke="${corLabio}" fill="none" stroke-width="2" stroke-linecap="round"/>`;
  }
  return preenchida ? cheia('M41 70 Q45.5 67.5 50 69 Q54.5 67.5 59 70 Q50 78 41 70 Z') : linha('M41 70 Q50 77 59 70');
}

/* ---------- Avatar ---------- */

/*
  O rosto muda com a fase da vida:
    bebê (0 a 2)        cabeça grande, olhos enormes, quase sem cabelo
    criança (3 a 12)    rosto redondo, olhos grandes, bochechas
    adolescente (13 a 19) feições de jovem, com algumas espinhas
    adulto (20 a 44)    o rosto "padrão"
    maduro (45 a 59)    primeiras linhas de expressão
    idoso (60 em diante) cabelo grisalho, rugas, olheiras, manchas e, depois dos 65, óculos
*/
function etapaDaVida(idade) {
  if (idade < 3) return 'bebe';
  if (idade < 13) return 'crianca';
  if (idade < 20) return 'adolescente';
  if (idade < 45) return 'adulto';
  if (idade < 60) return 'maduro';
  return 'idoso';
}

const ETAPAS = {
  bebe: { rx: 31, ry: 29, cy: 52, olhoY: 57, olhoRx: 6.6, olhoRy: 6.2, iris: 3.9, nariz: 0.7, boca: 0.7, bocaY: 72, orelha: 5.8, corpo: 'pequeno', escala: 0.8 },
  crianca: { rx: 29.5, ry: 29.5, cy: 51, olhoY: 54, olhoRx: 6.2, olhoRy: 5.4, iris: 3.4, nariz: 0.85, boca: 0.85, bocaY: 71, orelha: 5.4, corpo: 'pequeno', escala: 0.86 },
  adolescente: { rx: 27.5, ry: 30, cy: 50, olhoY: 52, olhoRx: 5.7, olhoRy: 4.4, iris: 3, nariz: 1, boca: 1, bocaY: 70, orelha: 5, corpo: 'medio', escala: 0.97 },
  adulto: { rx: 27, ry: 30, cy: 50, olhoY: 52, olhoRx: 5.5, olhoRy: 4, iris: 2.8, nariz: 1, boca: 1, bocaY: 70, orelha: 5, corpo: 'adulto', escala: 1 },
  maduro: { rx: 27, ry: 30, cy: 50, olhoY: 52, olhoRx: 5.5, olhoRy: 4, iris: 2.8, nariz: 1, boca: 1, bocaY: 70, orelha: 5, corpo: 'adulto', escala: 1 },
  idoso: { rx: 26.5, ry: 30.5, cy: 50.5, olhoY: 53, olhoRx: 5.2, olhoRy: 3.6, iris: 2.6, nariz: 1.05, boca: 0.95, bocaY: 71, orelha: 5.3, corpo: 'curvado', escala: 1 },
};

const CORPOS = {
  pequeno: 'M24 110 Q26 90 50 88 Q74 90 76 110 Z',
  medio: 'M14 110 Q16 86 50 84 Q84 86 86 110 Z',
  adulto: 'M10 110 Q12 84 50 82 Q88 84 90 110 Z',
  curvado: 'M12 110 Q14 88 50 85 Q86 88 88 110 Z',
};

const grupo = (transformacao, miolo) => (miolo ? `<g transform="${transformacao}">${miolo}</g>` : '');
const TRACO_RUGA = 'stroke="rgba(60,30,20,.28)" fill="none" stroke-linecap="round"';

function avatarSVG(visual, idade = 25) {
  const A = APARENCIA;
  const v = normalizarVisual(visual);
  const etapa = etapaDaVida(idade);
  const E = ETAPAS[etapa];
  const crianca = etapa === 'bebe' || etapa === 'crianca';
  const fem = v.genero === 'feminino';
  const pele = A.peles[v.pele] || A.peles[2];
  const olho = (A.olhos[v.olhos] || A.olhos[0]).c;
  const grisalho = idade >= 60;
  const cor = grisalho ? '#cfcfcf' : (A.cabelos[v.cabelo] || A.cabelos[1]).c;
  const corSobrancelha = v.corSobrancelha >= 0
    ? (A.cabelos[v.corSobrancelha] || A.cabelos[0]).c
    : (v.estilo === 'careca' && !grisalho ? '#3a2a20' : cor);
  const camisa = fem ? '#c0587f' : '#4f6fb5';
  const rx = E.rx - (fem && idade >= 13 ? 1.5 : 0);
  const ry = E.ry;
  const dy = E.olhoY - 52; // quanto os olhos descem em relação ao rosto adulto
  const y = E.olhoY;

  // cabelo: bebê tem só um tufo, e homens idosos perdem o cabelo do topo
  let { atras, frente } = desenharCabelo(v.estilo, v.textura, cor);
  if (etapa === 'bebe') {
    atras = '';
    frente = v.estilo === 'careca' ? '' : `<path d="M44 21 Q47 9 55 14 Q51 15 52 21 Q48 18 44 21 Z" fill="${cor}"/>`;
  } else if (idade >= 60 && !fem && ['curto', 'raspado', 'medio'].includes(v.estilo)) {
    atras = '';
    frente = `<path d="M23 52 Q20 38 27 31 Q31 40 30 52 Z" fill="${cor}"/><path d="M77 52 Q80 38 73 31 Q69 40 70 52 Z" fill="${cor}"/>`;
  }
  const cabelo = parte => grupo(`translate(50 50) scale(${rx / 27} ${ry / 30}) translate(-50 -50)`, parte);

  let barba = '';
  if (!fem && idade >= 16 && v.barba === 'curta') barba = `<path d="M26 58 Q28 82 50 82 Q72 82 74 58 Q66 72 50 72 Q34 72 26 58 Z" fill="${cor}" opacity=".85"/>`;
  if (!fem && idade >= 16 && v.barba === 'cheia') barba = `<path d="M25 56 Q24 92 50 92 Q76 92 75 56 Q68 74 50 74 Q32 74 25 56 Z" fill="${cor}" opacity=".9"/>`;

  const batom = idade >= 14 && v.batom >= 0 ? A.batons[v.batom] : null;
  const corLabio = batom ? batom.c : (fem ? '#c06a64' : '#a5493f');
  const boca = grupo(`translate(0 ${E.bocaY - 70}) translate(50 70) scale(${E.boca}) translate(-50 -70)`,
    desenharBoca(v.boca, corLabio, !!batom || (fem && idade >= 13 && v.boca !== 'sorriso' && v.boca !== 'neutra')));
  const nariz = grupo(`translate(0 ${dy}) translate(50 60) scale(${E.nariz}) translate(-50 -60)`,
    '<path d="M50 54 Q47 63 51 64" stroke="rgba(0,0,0,.18)" fill="none" stroke-width="1.6" stroke-linecap="round"/>');

  const brilho = crianca ? 1.5 : 1;
  const olhos = `<ellipse cx="39" cy="${y}" rx="${E.olhoRx}" ry="${E.olhoRy}" fill="#fff"/><ellipse cx="61" cy="${y}" rx="${E.olhoRx}" ry="${E.olhoRy}" fill="#fff"/>`
    + `<circle cx="39" cy="${y}" r="${E.iris}" fill="${olho}"/><circle cx="61" cy="${y}" r="${E.iris}" fill="${olho}"/>`
    + `<circle cx="39" cy="${y}" r="${(E.iris * 0.45).toFixed(2)}" fill="#111"/><circle cx="61" cy="${y}" r="${(E.iris * 0.45).toFixed(2)}" fill="#111"/>`
    + `<circle cx="40.2" cy="${y - 1.2}" r="${brilho}" fill="#fff"/><circle cx="62.2" cy="${y - 1.2}" r="${brilho}" fill="#fff"/>`;

  const sobrancelhas = grupo(`translate(0 ${dy})`, desenharSobrancelhas(v.sobrancelha, corSobrancelha, pele));

  // detalhes do rosto por fase da vida
  let detalhes = '';
  if (crianca) {
    detalhes += `<circle cx="32" cy="${62 + dy}" r="6" fill="#f08080" opacity=".24"/><circle cx="68" cy="${62 + dy}" r="6" fill="#f08080" opacity=".24"/>`;
  } else if (fem) {
    detalhes += `<circle cx="33" cy="62" r="4.5" fill="#f08080" opacity=".18"/><circle cx="67" cy="62" r="4.5" fill="#f08080" opacity=".18"/>`;
  }
  if (fem) {
    detalhes += grupo(`translate(0 ${dy})`, '<path d="M33.5 51 Q39 46.5 44.5 51 M55.5 51 Q61 46.5 66.5 51 M33.5 51 L31.5 49.5 M66.5 51 L68.5 49.5" stroke="#222" fill="none" stroke-width="1.3" stroke-linecap="round"/>');
  }
  if (etapa === 'adolescente') {
    detalhes += '<g fill="#cf5f5f" opacity=".55"><circle cx="33" cy="60" r="1.1"/><circle cx="36" cy="64" r="0.9"/><circle cx="66" cy="61" r="1.1"/><circle cx="63" cy="65" r="0.9"/><circle cx="50" cy="41" r="0.9"/></g>';
  }
  if (etapa === 'maduro') {
    detalhes += `<path d="M40 62 Q37.5 68 39.5 74 M60 62 Q62.5 68 60.5 74 M30 49 L26 47.5 M30 52 L25.5 52.5 M70 49 L74 47.5 M70 52 L74.5 52.5" ${TRACO_RUGA} stroke-width="1"/>`;
  }
  if (etapa === 'idoso') {
    detalhes += `<path d="M36 37 Q50 34 64 37 M37.5 41 Q50 38 62.5 41 M33 ${y + 6} Q39 ${y + 9} 45 ${y + 6} M55 ${y + 6} Q61 ${y + 9} 67 ${y + 6} M29 ${y - 3} L24.5 ${y - 5} M29 ${y} L24 ${y} M29 ${y + 3} L24.5 ${y + 5} M71 ${y - 3} L75.5 ${y - 5} M71 ${y} L76 ${y} M71 ${y + 3} L75.5 ${y + 5} M40 63 Q36.5 70 39.5 77 M60 63 Q63.5 70 60.5 77 M43 83 Q50 85 57 83" ${TRACO_RUGA} stroke-width="1.1"/>`;
    if (idade >= 72) detalhes += '<g fill="rgba(120,70,40,.3)"><circle cx="35" cy="45" r="1.3"/><circle cx="66" cy="58" r="1.1"/><circle cx="32" cy="66" r="1"/><circle cx="62" cy="40" r="1.2"/></g>';
  }
  const oculos = idade >= 65
    ? `<g stroke="#2f2f2f" stroke-width="1.5" fill="rgba(255,255,255,.2)"><circle cx="39" cy="${y}" r="8.6"/><circle cx="61" cy="${y}" r="8.6"/><path d="M47.6 ${y} Q50 ${y - 2} 52.4 ${y}" fill="none"/><path d="M30.4 ${y} L24.5 ${y - 2} M69.6 ${y} L75.5 ${y - 2}" fill="none"/></g>`
    : '';

  const pescoco = crianca ? `<rect x="43" y="72" width="14" height="18" rx="6" fill="${pele}"/>` : `<rect x="42" y="66" width="16" height="20" rx="6" fill="${pele}"/>`;

  return `<svg viewBox="0 0 100 110" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Seu personagem">`
    + `<g transform="translate(50 110) scale(${E.escala}) translate(-50 -110)">`
    + cabelo(atras)
    + `<path d="${CORPOS[E.corpo]}" fill="${camisa}"/>`
    + pescoco
    + `<circle cx="${50 - rx + 0.5}" cy="${y + 1}" r="${E.orelha}" fill="${pele}"/><circle cx="${50 + rx - 0.5}" cy="${y + 1}" r="${E.orelha}" fill="${pele}"/>`
    + `<ellipse cx="50" cy="${E.cy}" rx="${rx}" ry="${ry}" fill="${pele}"/>`
    + barba
    + boca
    + nariz
    + olhos
    + sobrancelhas
    + detalhes
    + oculos
    + cabelo(frente)
    + `</g></svg>`;
}

/* Monta os seletores de visual dentro de "alvo". "omitir" lista as chaves que não devem aparecer. */
function criarPickers(alvo, visual, aoMudar, omitir = []) {
  const A = APARENCIA;
  alvo.innerHTML = '';
  const cores = lista => lista.map((o, i) => ({ valor: i, nome: o.n, cor: o.c }));
  const textos = lista => lista.map(o => ({ valor: o.id, nome: o.n }));
  const grupos = [
    { chave: 'genero', titulo: 'Gênero', itens: textos(A.generos) },
    { chave: 'pele', titulo: 'Tom de pele', itens: A.peles.map((c, i) => ({ valor: i, nome: A.pelesNomes[i], cor: c })) },
    { chave: 'olhos', titulo: 'Cor dos olhos', itens: cores(A.olhos) },
    { chave: 'cabelo', titulo: 'Cor do cabelo', itens: cores(A.cabelos) },
    { chave: 'estilo', titulo: 'Comprimento do cabelo', itens: textos(A.estilos) },
    { chave: 'textura', titulo: 'Tipo de cabelo', itens: textos(A.texturas) },
    { chave: 'barba', titulo: 'Barba', itens: textos(A.barbas) },
    { chave: 'sobrancelha', titulo: 'Sobrancelha', itens: textos(A.sobrancelhas) },
    { chave: 'corSobrancelha', titulo: 'Cor da sobrancelha', itens: [{ valor: -1, nome: 'Igual ao cabelo' }, ...cores(A.cabelos)] },
    { chave: 'boca', titulo: 'Boca', itens: textos(A.bocas) },
    { chave: 'batom', titulo: 'Batom', itens: [{ valor: -1, nome: 'Sem batom' }, ...cores(A.batons)] },
  ].filter(g => !omitir.includes(g.chave) && !(g.chave === 'barba' && visual.genero === 'feminino'));

  grupos.forEach(g => {
    const campo = document.createElement('fieldset');
    campo.className = 'picker';
    const legenda = document.createElement('legend');
    legenda.textContent = g.titulo;
    campo.append(legenda);

    const caixa = document.createElement('div');
    caixa.className = 'amostras';

    const botoes = g.itens.map(item => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = item.cor ? 'amostra' : 'chip';
      if (item.cor) {
        b.style.background = item.cor;
        b.setAttribute('aria-label', item.nome);
        b.title = item.nome;
      } else {
        b.textContent = item.nome;
      }
      b.addEventListener('click', () => { visual[g.chave] = item.valor; marcar(); aoMudar(); });
      caixa.append(b);
      return { b, item };
    });

    const marcar = () => botoes.forEach(({ b, item }) => b.setAttribute('aria-pressed', String(visual[g.chave] === item.valor)));
    marcar();
    campo.append(caixa);
    alvo.append(campo);
  });
}
