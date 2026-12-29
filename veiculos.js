/*
  VEÍCULOS
  ---------
  Carros e motos, à vista ou financiados (entrada de 20%, 5 anos, juros de 24% ao ano).
  Cada veículo é um objeto { id, tipo, nome, valor, saldo (dívida), parcela (por ano), anos }.
  Valores aproximados do mercado brasileiro. Você pode ter até 2 veículos.
*/

const TAXA_VEICULO = 0.24;
const PRAZO_VEICULO = 5;
const MAX_VEICULOS = 2;

const CATALOGO_VEICULOS = [
  { id: 'moto-popular', tipo: 'moto', nome: 'Moto popular 150cc', valor: 16000, felicidade: 5, aparencia: 0 },
  { id: 'scooter', tipo: 'moto', nome: 'Scooter 160cc', valor: 20000, felicidade: 6, aparencia: 1 },
  { id: 'moto-esportiva', tipo: 'moto', nome: 'Moto esportiva 300cc', valor: 32000, felicidade: 8, aparencia: 2 },
  { id: 'carro-usado', tipo: 'carro', nome: 'Carro usado (5 anos)', valor: 38000, felicidade: 6, aparencia: 0 },
  { id: 'carro-popular', tipo: 'carro', nome: 'Carro popular 0 km', valor: 75000, felicidade: 8, aparencia: 1 },
  { id: 'suv-compacto', tipo: 'carro', nome: 'SUV compacto', valor: 130000, felicidade: 9, aparencia: 2 },
  { id: 'sedan', tipo: 'carro', nome: 'Sedã médio', valor: 140000, felicidade: 9, aparencia: 2 },
  { id: 'picape', tipo: 'carro', nome: 'Picape', valor: 280000, felicidade: 10, aparencia: 3 },
  { id: 'esportivo', tipo: 'carro', nome: 'Carro esportivo', valor: 600000, felicidade: 12, aparencia: 4 },
];

const entradaVeiculo = item => Math.round(item.valor * 0.2);
const parcelaVeiculo = saldo => Math.round((saldo * TAXA_VEICULO) / (1 - Math.pow(1 + TAXA_VEICULO, -PRAZO_VEICULO)));

const valorVeiculos = s => (s.veiculos || []).reduce((t, v) => t + v.valor, 0);
const dividaVeiculos = s => (s.veiculos || []).reduce((t, v) => t + v.saldo, 0);

/* IPVA, seguro e manutenção (6% do valor) mais combustível, por ano */
const custoVeiculos = s => (s.veiculos || []).reduce((t, v) => t + Math.round(v.valor * 0.06) + (v.tipo === 'moto' ? 2500 : 5000), 0);

/* Devolve as mudanças no estado ao comprar (serve para o menu e para os eventos) */
function comprarVeiculo(s, id, financiar) {
  const item = CATALOGO_VEICULOS.find(x => x.id === id);
  const entrada = financiar ? entradaVeiculo(item) : item.valor;
  const saldo = financiar ? item.valor - entrada : 0;
  const veiculo = {
    id: `v${Date.now().toString(36)}${entre(0, 9999)}`,
    tipo: item.tipo, nome: item.nome, valor: item.valor, saldo,
    parcela: saldo ? parcelaVeiculo(saldo) : 0,
    anos: saldo ? PRAZO_VEICULO : 0,
  };
  return { veiculos: [...s.veiculos, veiculo], dinheiro: s.dinheiro - entrada };
}

/* Vende por 95% do valor e quita a dívida. Devolve o valor líquido (pode ser negativo se a dívida for maior). */
function venderVeiculo(s, id) {
  const veiculo = s.veiculos.find(v => v.id === id);
  const liquido = Math.round(veiculo.valor * 0.95) - veiculo.saldo;
  s.dinheiro += liquido;
  s.veiculos = s.veiculos.filter(v => v.id !== id);
  return liquido;
}

/* Passa um ano: desvalorização, parcelas, quitação e retomada pelo banco */
function passarAnoVeiculos(s) {
  const eventos = [];
  s.veiculos.forEach(v => {
    v.valor = Math.round(v.valor * (1 - entre(8, 16) / 100)); // perde de 8% a 16% do valor por ano
    if (v.saldo > 0) {
      s.dinheiro -= v.parcela;
      v.saldo = Math.max(0, Math.round(v.saldo * (1 + TAXA_VEICULO) - v.parcela));
      v.anos = Math.max(0, v.anos - 1);
      if (v.anos === 0 || v.saldo === 0) {
        v.saldo = 0; v.parcela = 0; v.anos = 0;
        s.quitouVeiculo = true;
        eventos.push({ texto: `Você terminou de pagar o financiamento: ${v.nome} é todo seu!`, efeitos: { felicidade: 6 } });
      }
    }
  });

  // dívida demais: o banco apreende o veículo financiado de maior dívida
  if (s.dinheiro < -50000) {
    const financiados = s.veiculos.filter(v => v.saldo > 0).sort((a, b) => b.saldo - a.saldo);
    if (financiados.length) {
      const v = financiados[0];
      s.veiculos = s.veiculos.filter(x => x.id !== v.id);
      s.dinheiro += Math.max(0, Math.round(v.valor * 0.7) - v.saldo);
      eventos.push({ texto: `Você atrasou as parcelas e o banco apreendeu ${v.nome}.`, efeitos: { felicidade: -12 } });
    }
  }
  return eventos;
}