/*
  FINANÇAS E SHOPPING
  --------------------
  Investimentos rendem (ou perdem) uma porcentagem aleatória por ano, dentro da faixa de cada tipo.
  A loja usa o mesmo formato das atividades: cada item vira uma ação com efeitos e custo.
*/

const INVESTIMENTOS = [
  { id: 'poupanca', icone: '🐷', nome: 'Poupança', risco: 'Sem risco', min: 2, max: 4 },
  { id: 'tesouro', icone: '🏛️', nome: 'Tesouro Direto', risco: 'Risco baixo', min: 5, max: 10 },
  { id: 'acoes', icone: '📊', nome: 'Ações', risco: 'Risco médio', min: -18, max: 28 },
  { id: 'cripto', icone: '🪙', nome: 'Criptomoedas', risco: 'Risco altíssimo', min: -55, max: 90 },
];

const totalInvestido = s => INVESTIMENTOS.reduce((t, i) => t + ((s.invest || {})[i.id] || 0), 0);

const valorDosBens = s => (s.bens || []).reduce((t, id) => {
  const item = LOJA.find(x => x.id === id);
  return t + (item && item.revenda ? item.revenda : 0);
}, 0);

const patrimonio = s => s.dinheiro + totalInvestido(s) + valorDosBens(s) + valorImoveis(s) - dividaImoveis(s) + valorAparelho(s, 'celular') + valorAparelho(s, 'computador') + valorVeiculos(s) - dividaVeiculos(s);

function investir(s, id, valor) {
  if (s.dinheiro < valor) return false;
  s.dinheiro -= valor;
  s.invest[id] = (s.invest[id] || 0) + valor;
  return true;
}

function resgatar(s, id) {
  const valor = s.invest[id] || 0;
  s.dinheiro += valor;
  s.invest[id] = 0;
  return valor;
}

/* Aplica o rendimento do ano e devolve o ganho (ou perda) total */
function rendimentoAnual(s) {
  let total = 0;
  INVESTIMENTOS.forEach(inv => {
    const saldo = s.invest[inv.id] || 0;
    if (saldo <= 0) return;
    const pct = entre(inv.min * 10, inv.max * 10) / 10;
    const novo = Math.round(saldo * (1 + pct / 100));
    s.invest[inv.id] = novo;
    total += novo - saldo;
  });
  return total;
}

/* Itens que podem ser comprados todo ano vêm primeiro, depois as compras únicas */
const LOJA = [
  { id: 'roupas', nome: 'Roupas da moda', preco: 800, min: 10, repetivel: true, efeitos: { aparencia: 4, felicidade: 3 }, resultado: 'Você renovou o guarda-roupa.' },
  { id: 'perfume', nome: 'Perfume e cuidados com a pele', preco: 300, min: 14, repetivel: true, efeitos: { aparencia: 2 }, resultado: 'Você ficou com a aparência mais cuidada.' },
  { id: 'viagem', nome: 'Pacote de viagem', preco: 4000, min: 16, repetivel: true, efeitos: { felicidade: 10, saude: 2 }, resultado: 'Uma viagem que você vai lembrar por muito tempo.' },
  { id: 'videogame', nome: 'Videogame', preco: 2500, min: 6, efeitos: { felicidade: 6 }, resultado: 'As noites de jogo com os amigos ficaram ainda melhores.' },
  { id: 'bicicleta', nome: 'Bicicleta', preco: 1200, min: 6, efeitos: { saude: 4, felicidade: 2 }, resultado: 'Agora você pedala pela orla.' },
];

const LOJA_ACOES = LOJA.map(item => ({
  id: `loja-${item.id}`,
  categoria: item.repetivel ? 'Para comprar todo ano' : 'Compras únicas',
  nome: item.nome,
  desc: `R$ ${item.preco.toLocaleString('pt-BR')}`,
  min: item.min,
  efeitos: { ...item.efeitos, dinheiro: -item.preco },
  set: item.repetivel ? undefined : s => ({ bens: [...(s.bens || []), item.id] }),
  indisponivel: s => {
    if (!item.repetivel && (s.bens || []).includes(item.id)) return 'Você já tem';
    return s.dinheiro < item.preco ? 'Saldo insuficiente' : null;
  },
  resultado: item.resultado,
}));