/*
  DINHEIRO MAIS REALISTA
  -----------------------
  Imposto de renda por faixas, juros de dívida, empréstimo, falência, previdência privada e aposentadoria.

  Estado guardado em cada vida:
    emprestimo         saldo devedor do empréstimo pessoal
    previdencia        saldo da previdência privada (rende todo ano, não entra na falência)
    nomeSujo           anos que faltam para o crédito voltar depois de uma falência
    faliu              quantas falências já teve
    anosContribuidos   anos trabalhando (conta para a aposentadoria)
    picoSalario        maior salário que já teve (a aposentadoria parte dele)
*/

// faixas do imposto de renda sobre a renda do ano: [teto da faixa, alíquota]
const FAIXAS_IR = [[40000, 0], [80000, 0.075], [150000, 0.15], [250000, 0.225], [Infinity, 0.275]];
const IMPOSTO_SOBRE_GANHOS = 0.15; // sobre o lucro dos investimentos
const JUROS_EMPRESTIMO = 0.36;     // ao ano
const JUROS_SALDO_NEGATIVO = 0.4;  // cheque especial e cartão no rotativo, ao ano
const PARCELA_DO_EMPRESTIMO = 0.35; // parte do saldo paga todo ano
const RENDIMENTO_PREVIDENCIA = [30, 90]; // de 3% a 9% ao ano (em décimos de ponto percentual)
const PENSAO_MINIMA = 18000;
const PENSAO_TETO = 96000;
const ANOS_NOME_SUJO = 8;

// imposto de renda do ano, em faixas: cada parte da renda paga a alíquota da sua faixa
function impostoDeRenda(s) {
  if (s.idade < 18) return 0;
  const renda = (s.salario || 0) + rendaImoveis(s);
  let imposto = 0;
  let anterior = 0;
  for (const [teto, aliquota] of FAIXAS_IR) {
    if (renda > anterior) imposto += (Math.min(renda, teto) - anterior) * aliquota;
    anterior = teto;
  }
  return Math.round(imposto);
}

// quanto dá para pedir de empréstimo no total: três vezes a renda anual (no mínimo R$ 20 mil)
const limiteDeCredito = s => Math.max(20000, Math.round(3 * (s.salario || 0)));

// aposentadoria: parte do maior salário, cresce com os anos de trabalho, com piso e teto; mais a renda da previdência privada
function pensao(s) {
  const pico = Math.max(s.picoSalario || 0, s.salario || 0);
  const taxa = Math.min(0.7, 0.3 + 0.01 * (s.anosContribuidos || 0));
  const base = Math.max(PENSAO_MINIMA, Math.min(PENSAO_TETO, Math.round(pico * taxa)));
  return base + Math.round((s.previdencia || 0) * 0.06);
}

// as mudanças no estado ao se aposentar
const aposentar = s => ({ profissao: 'Aposentado', salario: pensao(s), carreira: null });

function passarAnoDinheiro(s) {
  const eventos = [];
  if ((s.salario || 0) > 0 && s.profissao !== 'Aposentado' && s.idade >= 16) s.anosContribuidos = (s.anosContribuidos || 0) + 1;
  s.picoSalario = Math.max(s.picoSalario || 0, s.profissao === 'Aposentado' ? 0 : s.salario || 0);

  if (s.previdencia > 0) s.previdencia = Math.round(s.previdencia * (1 + entre(RENDIMENTO_PREVIDENCIA[0], RENDIMENTO_PREVIDENCIA[1]) / 1000));

  if (s.nomeSujo > 0) {
    s.nomeSujo -= 1;
    if (s.nomeSujo === 0) eventos.push({ texto: 'O seu nome saiu da lista de maus pagadores. O crédito voltou.', efeitos: { felicidade: 4 } });
  }

  if (s.emprestimo > 0) {
    s.emprestimo = Math.round(s.emprestimo * (1 + JUROS_EMPRESTIMO));
    const parcela = Math.min(s.emprestimo, Math.round(s.emprestimo * PARCELA_DO_EMPRESTIMO));
    s.dinheiro -= parcela;
    s.emprestimo -= parcela;
    if (s.emprestimo <= 0) {
      s.emprestimo = 0;
      eventos.push({ texto: 'Você terminou de pagar o empréstimo.', efeitos: { felicidade: 4 } });
    } else {
      eventos.push({ texto: `Você pagou ${reais(parcela)} do empréstimo. Ainda deve ${reais(s.emprestimo)}.`, efeitos: {} });
    }
  }

  if (s.dinheiro < 0) {
    const juros = Math.round(-s.dinheiro * JUROS_SALDO_NEGATIVO);
    s.dinheiro -= juros;
    eventos.push({ texto: `O cheque especial e o cartão cobraram ${reais(juros)} de juros por causa do saldo negativo.`, efeitos: { felicidade: -2 } });
  }

  // dívida grande demais para a renda: falência
  const divida = Math.max(0, -s.dinheiro) + (s.emprestimo || 0);
  const limite = Math.max(250000, 5 * Math.max(s.salario || 0, (s.picoSalario || 0) / 2));
  if (divida > limite && !(s.nomeSujo > 0)) { // quem acabou de falir não pode falir de novo enquanto está de nome sujo
    const perdidos = (s.imoveis || []).length + (s.veiculos || []).length;
    s.imoveis = [];
    s.veiculos = [];
    s.invest = { poupanca: 0, tesouro: 0, acoes: 0, cripto: 0 };
    s.dinheiro = 0;
    s.emprestimo = 0;
    if (s.moradia !== 'familia') s.moradia = 'aluguel';
    s.nomeSujo = ANOS_NOME_SUJO;
    s.faliu = (s.faliu || 0) + 1;
    eventos.push({
      texto: `As dívidas passaram de ${reais(divida)} e você entrou em falência.${perdidos ? ' Os bens foram vendidos para pagar os credores.' : ''} Você fica ${ANOS_NOME_SUJO} anos sem crédito, mas a previdência privada é protegida.`,
      efeitos: { felicidade: -18 },
    });
  }
  return eventos;
}

/* ---------- Ações do painel de finanças ---------- */

// cada ação: nome, desc, bloqueio(s) devolve o motivo de estar indisponível (ou null), aplicar(s) muda a vida e devolve o texto
const pegarEmprestimo = valor => ({
  nome: `Pegar ${reais(valor)} de empréstimo`,
  desc: `Juros de ${Math.round(JUROS_EMPRESTIMO * 100)}% ao ano; você paga ${Math.round(PARCELA_DO_EMPRESTIMO * 100)}% do saldo todo ano`,
  bloqueio: s => (s.nomeSujo > 0 ? `Nome sujo por mais ${s.nomeSujo} ano(s)`
    : (s.emprestimo || 0) + valor > limiteDeCredito(s) ? `Acima do seu limite de ${reais(limiteDeCredito(s))}` : null),
  aplicar: s => { s.dinheiro += valor; s.emprestimo = (s.emprestimo || 0) + valor; return { texto: `Você pegou ${reais(valor)} de empréstimo.`, efeitos: {} }; },
});

const ACOES_DINHEIRO = [
  pegarEmprestimo(20000),
  pegarEmprestimo(100000),
  {
    nome: 'Quitar o empréstimo',
    desc: s => `Dívida atual: ${reais(s.emprestimo || 0)}`,
    visivel: s => (s.emprestimo || 0) > 0,
    bloqueio: s => (s.dinheiro < s.emprestimo ? 'Saldo insuficiente' : null),
    aplicar: s => { const v = s.emprestimo; s.dinheiro -= v; s.emprestimo = 0; return { texto: `Você quitou o empréstimo (${reais(v)}) e se livrou dos juros.`, efeitos: { felicidade: 3 } }; },
  },
  {
    nome: 'Contribuir com a previdência privada',
    desc: s => `R$ 6.000 por ano, rende de 3% a 9%. Saldo: ${reais(s.previdencia || 0)}`,
    visivel: s => s.profissao !== 'Aposentado',
    bloqueio: s => (s.dinheiro < 6000 ? 'Saldo insuficiente' : null),
    aplicar: s => { s.dinheiro -= 6000; s.previdencia = (s.previdencia || 0) + 6000; return { texto: 'Você contribuiu com R$ 6.000 para a previdência privada.', efeitos: {} }; },
  },
];