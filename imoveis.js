/*
  IMÓVEIS E MORADIA
  ------------------
  Cada imóvel é um objeto { id, tipo, nome, valor, saldo (dívida), parcela (por ano), anos, uso }.
  uso pode ser "moro", "alugado" ou "vazio". O financiamento é de 30 anos, com entrada de 20%.
*/

const TAXA_FINANCIAMENTO = 0.1;
const PRAZO_FINANCIAMENTO = 30;
const MAX_IMOVEIS = 5;

const CATALOGO_IMOVEIS = [
  { tipo: 'kitnet', nome: 'Kitnet', valor: 120000 },
  { tipo: 'apartamento', nome: 'Apartamento', valor: 280000 },
  { tipo: 'casa', nome: 'Casa', valor: 520000 },
  { tipo: 'praia', nome: 'Casa de praia', valor: 850000 },
  { tipo: 'cobertura', nome: 'Cobertura', valor: 1600000 },
];

const entradaImovel = item => Math.round(item.valor * 0.2);
const parcelaImovel = saldo => Math.round((saldo * TAXA_FINANCIAMENTO) / (1 - Math.pow(1 + TAXA_FINANCIAMENTO, -PRAZO_FINANCIAMENTO)));

const moroEmImovelProprio = s => (s.imoveis || []).some(i => i.uso === 'moro');
const valorImoveis = s => (s.imoveis || []).reduce((t, i) => t + i.valor, 0);
const dividaImoveis = s => (s.imoveis || []).reduce((t, i) => t + i.saldo, 0);
const rendaImoveis = s => Math.round((s.imoveis || []).filter(i => i.uso === 'alugado').reduce((t, i) => t + i.valor * 0.06, 0));

/* Custo de vida por ano: básico + moradia (aluguel ou condomínio e IPTU dos imóveis que não estão alugados) */
function gastoAnual(s) {
  if (s.idade < 18 || s.preso > 0) return 0;
  let gasto = 18000;
  if (!moroEmImovelProprio(s) && s.moradia !== 'familia') gasto += 12000; // aluguel
  gasto += (s.imoveis || []).filter(i => i.uso !== 'alugado').length * 3000;
  gasto += custoVeiculos(s);
  gasto += custoPets(s);
  return gasto;
}

/* Devolve as mudanças no estado ao comprar (serve para o menu e para os eventos) */
function comprarImovel(s, tipo, financiar) {
  const item = CATALOGO_IMOVEIS.find(x => x.tipo === tipo);
  const entrada = financiar ? entradaImovel(item) : item.valor;
  const saldo = financiar ? item.valor - entrada : 0;
  const imovel = {
    id: `i${Date.now().toString(36)}${entre(0, 9999)}`,
    tipo, nome: item.nome, valor: item.valor, saldo,
    parcela: saldo ? parcelaImovel(saldo) : 0,
    anos: saldo ? PRAZO_FINANCIAMENTO : 0,
    uso: moroEmImovelProprio(s) ? 'vazio' : 'moro',
  };
  return { imoveis: [...s.imoveis, imovel], dinheiro: s.dinheiro - entrada };
}

function morarEm(s, id) {
  s.imoveis = s.imoveis.map(i => (i.id === id ? { ...i, uso: 'moro' } : i.uso === 'moro' ? { ...i, uso: 'vazio' } : i));
}

function alugarImovel(s, id) {
  s.imoveis = s.imoveis.map(i => (i.id === id ? { ...i, uso: 'alugado' } : i));
}

/* Vende por 94% do valor (taxas e corretagem) e quita a dívida. Devolve o valor líquido. */
function venderImovel(s, id) {
  const imovel = s.imoveis.find(i => i.id === id);
  const liquido = Math.round(imovel.valor * 0.94) - imovel.saldo;
  s.dinheiro += liquido;
  s.imoveis = s.imoveis.filter(i => i.id !== id);
  return liquido;
}

/* Passa um ano: valorização, parcelas, quitação, saída da casa da família e retomada pelo banco */
function passarAnoImoveis(s) {
  const eventos = [];
  if (s.moradia === 'familia' && s.idade === 24) {
    eventos.push({ texto: 'Passou dos 24 anos morando com a família. Está na hora de pensar em ter o seu canto.' });
  }
  if (s.moradia === 'familia' && s.idade >= 30) {
    s.moradia = 'aluguel';
    eventos.push({ texto: 'Aos 30 anos, você saiu da casa da família e foi morar de aluguel.' });
  }

  s.imoveis.forEach(im => {
    im.valor = Math.round(im.valor * (1 + entre(-30, 80) / 1000)); // de -3% a +8% ao ano
    if (im.saldo > 0) {
      s.dinheiro -= im.parcela;
      im.saldo = Math.max(0, Math.round(im.saldo * (1 + TAXA_FINANCIAMENTO) - im.parcela));
      im.anos = Math.max(0, im.anos - 1);
      if (im.anos === 0 || im.saldo === 0) {
        im.saldo = 0; im.parcela = 0; im.anos = 0;
        s.quitou = true;
        eventos.push({ texto: `Você terminou de pagar o financiamento: ${im.nome} é todo seu!`, efeitos: { felicidade: 8 } });
      }
    }
  });

  // dívida demais: o banco retoma o imóvel financiado de maior dívida
  if (s.dinheiro < -50000) {
    const financiados = s.imoveis.filter(i => i.saldo > 0).sort((a, b) => b.saldo - a.saldo);
    if (financiados.length) {
      const im = financiados[0];
      s.imoveis = s.imoveis.filter(i => i.id !== im.id);
      s.dinheiro += Math.max(0, Math.round(im.valor * 0.8) - im.saldo);
      if (im.uso === 'moro') s.moradia = 'aluguel';
      eventos.push({ texto: `Você não conseguiu pagar as parcelas e o banco retomou ${im.nome}.`, efeitos: { felicidade: -15 } });
    }
  }
  return eventos;
}