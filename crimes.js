/*
  CRIMES E PRISÃO
  ----------------
  Crimes rendem dinheiro rápido, mas quem é pego paga multa ou vai preso.
  Reincidentes (quem já tem antecedentes) e crimes graves vão direto para a cadeia.
  Os antecedentes reduzem as chances de sucesso e fecham carreiras como Saúde, Direito e Educação.
*/

/* Aplica a punição de um crime que deu errado. Devolve as mudanças no estado. */
function punir(s, gravidade) {
  const reincidente = (s.antecedentes || 0) >= 1;
  const mudancas = { antecedentes: (s.antecedentes || 0) + 1 };
  if (reincidente || gravidade >= 3) {
    mudancas.preso = entre(1, gravidade + 1);
    mudancas.salario = 0;
    mudancas.profissao = 'Preso';
    mudancas.jaFoiPreso = true;
    if (s.carreira) mudancas.carreira = { ...s.carreira, desempregado: true };
    if (s.politica) mudancas.politica = { ...s.politica, emExercicio: false, popularidade: 0 };
  } else {
    const multa = entre(500, 3000) * gravidade;
    mudancas.dinheiro = s.dinheiro - multa;
    mudancas.ultimaMulta = multa;
  }
  return mudancas;
}

const crime = (id, nome, desc, gravidade, base, ganho, condicao) => ({
  id: `crime-${id}`, categoria: 'Crimes', nome, desc, min: 14, max: 80,
  condicao: s => !(s.preso > 0) && (!condicao || condicao(s)),
  chance: s => Math.max(0.15, base - (s.antecedentes || 0) * 0.05),
  efeitos: { felicidade: 2 },
  set: s => { const lucro = entre(ganho[0], ganho[1]); return { dinheiro: s.dinheiro + lucro, ultimoGanho: lucro }; },
  resultado: s => `Deu certo e você levou ${reais(s.ultimoGanho)}.`,
  falha: {
    efeitos: { felicidade: -6 }, set: s => punir(s, gravidade),
    resultado: s => (s.preso > 0
      ? `Você foi preso e pegou ${s.preso} ${s.preso === 1 ? 'ano' : 'anos'} de cadeia.`
      : `Você foi pego e pagou ${reais(s.ultimaMulta)} de multa.`),
  },
});

const ACOES_CRIMES = [
  crime('furto', 'Furtar em uma loja', 'Pouco dinheiro e pouco risco', 1, 0.65, [200, 1200]),
  crime('pirataria', 'Vender produtos piratas', 'Dinheiro rápido, risco de multa', 1, 0.55, [1500, 6000]),
  crime('sonegacao', 'Sonegar impostos', 'Precisa ter renda', 2, 0.6, [5000, 25000], s => s.salario > 0),
  crime('fraude', 'Aplicar um golpe de investimento', 'Muito dinheiro e muito risco', 3, 0.4, [15000, 80000]),
];

const ACOES_PRISAO = [
  {
    id: 'prisao-estudar', categoria: 'Na prisão', nome: 'Estudar na prisão', desc: 'Leitura e cursos', min: 0, max: 120,
    efeitos: { inteligencia: 3, felicidade: 1 }, resultado: 'Você usou o tempo para estudar.',
  },
  {
    id: 'prisao-trabalhar', categoria: 'Na prisão', nome: 'Trabalhar na prisão', desc: 'Pode reduzir a pena', min: 0, max: 120, chance: 0.5,
    efeitos: { felicidade: 1 }, set: s => ({ preso: Math.max(0, s.preso - 1) }), resultado: 'O trabalho reduziu um ano da sua pena.',
    falha: { efeitos: { felicidade: -2 }, resultado: 'Não havia vaga de trabalho para você.' },
  },
  {
    id: 'prisao-comportamento', categoria: 'Na prisão', nome: 'Manter bom comportamento', desc: 'Ficar longe de confusão', min: 0, max: 120,
    efeitos: { felicidade: 2 }, resultado: 'Você se manteve longe de problemas.',
  },
];

function passarAnoPrisao(s) {
  if (!(s.preso > 0)) return [];
  s.preso -= 1;
  return [{ texto: 'Mais um ano atrás das grades.', efeitos: { saude: -3, felicidade: -6 } }];
}

/* Quando a pena acaba, o jogador sai da prisão sem emprego. Devolve true se acabou de ser solto. */
function verificarLiberdade(s) {
  if (s.profissao === 'Preso' && !(s.preso > 0)) {
    s.profissao = 'Desempregado';
    return true;
  }
  return false;
}