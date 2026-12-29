/*
  CELULARES E COMPUTADORES
  -------------------------
  Catálogo do Shopping. Valores aproximados do mercado brasileiro em 2026
  (preços de lançamento e promoções), ajuste à vontade.

  Você tem no máximo um celular e um computador. Ao comprar outro, o aparelho antigo
  é entregue na troca. O valor do aparelho cai com o tempo (a partir de 60% do preço).

  Efeitos no jogo:
    celular     a câmera aumenta a chance de sucesso nas redes sociais
    computador  a potência melhora as notas na escola e na faculdade
  Depois de 5 anos o aparelho fica ultrapassado e rende metade.
*/

const CELULARES = [
  // iOS
  { id: 'iphone-16', nome: 'iPhone 16', marca: 'Apple', plataforma: 'iOS', categoria: 'iPhone (iOS)', preco: 3800, felicidade: 5, camera: 7, aparencia: 1 },
  { id: 'iphone-17', nome: 'iPhone 17', marca: 'Apple', plataforma: 'iOS', categoria: 'iPhone (iOS)', preco: 5600, felicidade: 6, camera: 8, aparencia: 1 },
  { id: 'iphone-air', nome: 'iPhone Air', marca: 'Apple', plataforma: 'iOS', categoria: 'iPhone (iOS)', preco: 6400, felicidade: 6, camera: 7, aparencia: 2 },
  { id: 'iphone-17-pro', nome: 'iPhone 17 Pro', marca: 'Apple', plataforma: 'iOS', categoria: 'iPhone (iOS)', preco: 8000, felicidade: 8, camera: 9, aparencia: 2 },
  { id: 'iphone-18-pro', nome: 'iPhone 18 Pro', marca: 'Apple', plataforma: 'iOS', categoria: 'iPhone (iOS)', preco: 11999, felicidade: 9, camera: 10, aparencia: 2 },
  { id: 'iphone-18-pro-max', nome: 'iPhone 18 Pro Max', marca: 'Apple', plataforma: 'iOS', categoria: 'iPhone (iOS)', preco: 12999, felicidade: 10, camera: 10, aparencia: 3 },
  // Android
  { id: 'moto-g', nome: 'Motorola Moto G', marca: 'Motorola', plataforma: 'Android', categoria: 'Android', preco: 1300, felicidade: 3, camera: 4, aparencia: 0 },
  { id: 'redmi-note-14', nome: 'Xiaomi Redmi Note 14', marca: 'Xiaomi', plataforma: 'Android', categoria: 'Android', preco: 1900, felicidade: 4, camera: 5, aparencia: 0 },
  { id: 'poco-x8-pro-max', nome: 'Xiaomi Poco X8 Pro Max', marca: 'Xiaomi', plataforma: 'Android', categoria: 'Android', preco: 3100, felicidade: 5, camera: 6, aparencia: 0 },
  { id: 'galaxy-a57', nome: 'Samsung Galaxy A57', marca: 'Samsung', plataforma: 'Android', categoria: 'Android', preco: 3400, felicidade: 5, camera: 6, aparencia: 0 },
  { id: 'moto-edge-70-pro', nome: 'Motorola Edge 70 Pro', marca: 'Motorola', plataforma: 'Android', categoria: 'Android', preco: 4000, felicidade: 6, camera: 7, aparencia: 1 },
  { id: 'galaxy-s26', nome: 'Samsung Galaxy S26', marca: 'Samsung', plataforma: 'Android', categoria: 'Android', preco: 7500, felicidade: 7, camera: 8, aparencia: 1 },
  { id: 'galaxy-s26-ultra', nome: 'Samsung Galaxy S26 Ultra', marca: 'Samsung', plataforma: 'Android', categoria: 'Android', preco: 11500, felicidade: 9, camera: 10, aparencia: 2 },
];

const COMPUTADORES = [
  // Notebooks
  { id: 'chromebook', nome: 'Chromebook', marca: 'Google', plataforma: 'Chrome OS', categoria: 'Notebooks', preco: 2200, potencia: 2 },
  { id: 'notebook-basico', nome: 'Notebook básico (Windows)', marca: 'Windows', plataforma: 'Windows', categoria: 'Notebooks', preco: 2800, potencia: 3 },
  { id: 'notebook-intermediario', nome: 'Notebook intermediário (Windows)', marca: 'Windows', plataforma: 'Windows', categoria: 'Notebooks', preco: 4500, potencia: 5 },
  { id: 'macbook-neo', nome: 'MacBook Neo', marca: 'Apple', plataforma: 'macOS', categoria: 'Notebooks', preco: 7300, potencia: 6 },
  { id: 'notebook-gamer', nome: 'Notebook gamer (Windows)', marca: 'Windows', plataforma: 'Windows', categoria: 'Notebooks', preco: 9000, potencia: 8, gamer: true },
  { id: 'macbook-air-m5', nome: 'MacBook Air M5', marca: 'Apple', plataforma: 'macOS', categoria: 'Notebooks', preco: 15000, potencia: 8 },
  { id: 'macbook-pro-m5', nome: 'MacBook Pro M5', marca: 'Apple', plataforma: 'macOS', categoria: 'Notebooks', preco: 20000, potencia: 10 },
  // PCs de mesa
  { id: 'pc-escritorio', nome: 'PC de escritório (Windows)', marca: 'Windows', plataforma: 'Windows', categoria: 'PCs de mesa', preco: 2500, potencia: 3 },
  { id: 'pc-gamer-intermediario', nome: 'PC gamer intermediário', marca: 'Windows', plataforma: 'Windows', categoria: 'PCs de mesa', preco: 6000, potencia: 7, gamer: true },
  { id: 'pc-gamer-topo', nome: 'PC gamer topo de linha', marca: 'Windows', plataforma: 'Windows', categoria: 'PCs de mesa', preco: 15000, potencia: 10, gamer: true },
];

const catalogoDe = tipo => (tipo === 'celular' ? CELULARES : COMPUTADORES);

/* Devolve o item do catálogo que o jogador tem, ou null */
function itemAparelho(s, tipo) {
  const posse = s[tipo];
  return posse ? catalogoDe(tipo).find(x => x.id === posse.id) || null : null;
}

const anosDeUso = (s, tipo) => (s[tipo] ? s.idade - s[tipo].ano : 0);

/* Quanto o aparelho vale hoje (troca e patrimônio): 60% do preço, caindo 12 pontos por ano, mínimo de 15% */
function valorAparelho(s, tipo) {
  const item = itemAparelho(s, tipo);
  if (!item) return 0;
  return Math.round(item.preco * Math.max(0.15, 0.6 - 0.12 * anosDeUso(s, tipo)));
}

const nomeAparelho = (s, tipo) => {
  const item = itemAparelho(s, tipo);
  return item ? item.nome : 'Nenhum';
};

// aparelho com mais de 5 anos rende metade
const fatorIdade = (s, tipo) => (anosDeUso(s, tipo) >= 5 ? 0.5 : 1);
const bonusCamera = s => { const i = itemAparelho(s, 'celular'); return i ? i.camera * fatorIdade(s, 'celular') : 0; };
const bonusComputador = s => { const i = itemAparelho(s, 'computador'); return i ? i.potencia * fatorIdade(s, 'computador') : 0; };

function acaoDeCompra(tipo, item) {
  const efeitos = tipo === 'celular'
    ? { felicidade: item.felicidade, aparencia: item.aparencia || 0 }
    : { inteligencia: Math.round(item.potencia / 2), notas: Math.round(item.potencia / 2), felicidade: item.gamer ? 6 : 2 };
  return {
    id: `aparelho-${item.id}`,
    categoria: item.categoria,
    nome: item.nome,
    desc: tipo === 'celular'
      ? `R$ ${item.preco.toLocaleString('pt-BR')}, câmera ${item.camera}/10`
      : `R$ ${item.preco.toLocaleString('pt-BR')}, potência ${item.potencia}/10`,
    min: tipo === 'celular' ? 10 : 12,
    efeitos: { ...efeitos, dinheiro: -item.preco },
    // o aparelho antigo vai na troca: o valor dele volta para o saldo
    set: s => ({ [tipo]: { id: item.id, ano: s.idade }, dinheiro: s.dinheiro + valorAparelho(s, tipo) }),
    indisponivel: s => {
      if (s[tipo] && s[tipo].id === item.id) return 'Você já tem este';
      return s.dinheiro < item.preco ? 'Saldo insuficiente' : null;
    },
    resultado: tipo === 'celular' ? `Você comprou o ${item.nome} e já foi testar a câmera.` : `Você comprou o ${item.nome}.`,
  };
}

const CELULARES_ACOES = CELULARES.map(i => acaoDeCompra('celular', i));
const COMPUTADORES_ACOES = COMPUTADORES.map(i => acaoDeCompra('computador', i));