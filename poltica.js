/*
  POLÍTICA
  ---------
  Tudo aqui é fictício e neutro: não existem partidos, políticos ou ideologias reais, e nenhum lado é favorecido.
  O personagem se filia, ganha popularidade, disputa eleições e cumpre mandatos de 4 anos.
  Salários e custos de campanha são aproximados e só servem para o jogo.
  Estado: s.politica = { cargo (índice do maior cargo já ocupado, -1 = nenhum), emExercicio, anos, popularidade, mandatos }.
*/

const CARGOS_POLITICOS = [
  { nome: 'Vereador', minIdade: 18, custo: 20000, salario: 120000 },
  { nome: 'Prefeito', minIdade: 21, custo: 150000, salario: 250000 },
  { nome: 'Deputado federal', minIdade: 21, custo: 500000, salario: 420000 },
  { nome: 'Senador', minIdade: 35, custo: 800000, salario: 420000 },
  { nome: 'Presidente', minIdade: 35, custo: 2000000, salario: 560000 },
];

const noCargo = s => !!s.politica && s.politica.emExercicio && !(s.preso > 0);
const emPolitica = s => !!s.politica && !(s.preso > 0);
/* Quem assume outra profissão, vira atleta ou é preso deixa o cargo */
const deixarCargo = s => (s.politica ? { politica: { ...s.politica, emExercicio: false } } : {});
const ajustarPopularidade = (s, delta) => ({ politica: { ...s.politica, popularidade: Math.max(0, Math.min(100, s.politica.popularidade + delta)) } });

function podeDisputar(s, i) {
  const p = s.politica;
  if (!p || s.preso > 0 || s.idade < CARGOS_POLITICOS[i].minIdade) return false;
  if (p.emExercicio) return p.anos >= 3 && (i === p.cargo || i === p.cargo + 1);
  return i <= p.cargo + 1;
}

function assumirCargo(s, i) {
  const cargo = CARGOS_POLITICOS[i];
  const p = s.politica;
  return {
    politica: { ...p, cargo: i, emExercicio: true, anos: 0, mandatos: p.mandatos + 1, popularidade: Math.min(100, p.popularidade + 10) },
    profissao: cargo.nome, salario: cargo.salario, carreira: null,
  };
}

const eleicao = (i, forte) => {
  const cargo = CARGOS_POLITICOS[i];
  const custo = forte ? cargo.custo * 3 : cargo.custo;
  return {
    id: `eleicao-${i}-${forte ? 'forte' : 'modesta'}`, categoria: 'Eleições',
    nome: `Disputar ${cargo.nome} (campanha ${forte ? 'forte' : 'modesta'})`,
    desc: `${reais(custo)}, a partir de ${cargo.minIdade} anos`,
    min: cargo.minIdade, max: 80,
    condicao: s => podeDisputar(s, i),
    indisponivel: s => (s.dinheiro < custo ? 'Saldo insuficiente' : null),
    chance: s => Math.max(0.04, Math.min(0.88, 0.06 + s.politica.popularidade / 250 + (forte ? 0.22 : 0) + (s.politica.emExercicio && i === s.politica.cargo ? 0.15 : 0) - i * 0.04)),
    efeitos: { felicidade: 12, fama: (i + 1) * 4, dinheiro: -custo },
    set: s => assumirCargo(s, i),
    resultado: s => `Você foi eleito ${cargo.nome}! O mandato dura 4 anos.`,
    falha: {
      efeitos: { felicidade: -8, dinheiro: -custo }, set: s => ajustarPopularidade(s, -10),
      resultado: 'Você perdeu a eleição, mas ganhou experiência e visibilidade.',
    },
  };
};

const ACOES_POLITICA = [
  /* ---------- COMEÇAR ---------- */
  {
    id: 'pol-filiar', categoria: 'Começar', nome: 'Filiar-se a um partido', desc: 'O primeiro passo na política', min: 18, max: 80,
    condicao: s => !s.politica && !(s.preso > 0), efeitos: { felicidade: 2 },
    set: { politica: { cargo: -1, emExercicio: false, anos: 0, popularidade: 10, mandatos: 0 } },
    resultado: 'Você se filiou a um partido e começou a participar das reuniões.',
  },

  /* ---------- POPULARIDADE ---------- */
  {
    id: 'pol-comunitario', categoria: 'Popularidade', nome: 'Fazer trabalho comunitário', desc: 'Ajuda e aproxima você das pessoas', min: 18, max: 80, condicao: emPolitica,
    efeitos: { felicidade: 2 }, set: s => ajustarPopularidade(s, 6), resultado: 'Você ajudou moradores do bairro e foi reconhecido nas ruas.',
  },
  {
    id: 'pol-discursos', categoria: 'Popularidade', nome: 'Dar entrevistas e discursos', desc: 'Ganha visibilidade', min: 18, max: 80, condicao: emPolitica,
    efeitos: { fama: 1 }, set: s => ajustarPopularidade(s, 5), resultado: 'Suas falas circularam bastante e mais gente passou a conhecer você.',
  },
  {
    id: 'pol-ruas', categoria: 'Popularidade', nome: 'Fazer campanha nas ruas', desc: 'R$ 2.000', min: 18, max: 80, condicao: emPolitica,
    indisponivel: s => (s.dinheiro < 2000 ? 'Saldo insuficiente' : null),
    efeitos: { dinheiro: -2000, saude: -1 }, set: s => ajustarPopularidade(s, 8), resultado: 'Você rodou a cidade e apertou muitas mãos.',
  },
  {
    id: 'pol-propaganda', categoria: 'Popularidade', nome: 'Investir em propaganda e redes', desc: 'R$ 10.000', min: 18, max: 80, condicao: emPolitica,
    indisponivel: s => (s.dinheiro < 10000 ? 'Saldo insuficiente' : null),
    efeitos: { dinheiro: -10000 }, set: s => ajustarPopularidade(s, 12), resultado: 'Sua propaganda alcançou muita gente.',
  },

  /* ---------- NO CARGO ---------- */
  {
    id: 'pol-projeto', categoria: 'No cargo', nome: 'Aprovar um projeto de lei', desc: 'Sobe a popularidade', min: 18, max: 80, condicao: noCargo,
    efeitos: { felicidade: 3 }, set: s => ajustarPopularidade(s, 6), resultado: 'O seu projeto foi aprovado e a população gostou.',
  },
  {
    id: 'pol-visitas', categoria: 'No cargo', nome: 'Visitar os eleitores', desc: 'Ouvir a população', min: 18, max: 80, condicao: noCargo,
    efeitos: { felicidade: 1 }, set: s => ajustarPopularidade(s, 4), resultado: 'Você ouviu a população e anotou as principais reivindicações.',
  },
  {
    id: 'pol-desvio', categoria: 'No cargo', nome: 'Desviar verba pública', desc: 'É crime: pode render muito, ou prisão', min: 18, max: 80, condicao: noCargo, chance: 0.6,
    efeitos: { felicidade: 2 },
    set: s => {
      const lucro = entre(30000, 150000) * (s.politica.cargo + 1);
      return { dinheiro: s.dinheiro + lucro, ultimoGanho: lucro, ...ajustarPopularidade(s, -5) };
    },
    resultado: s => `Ninguém percebeu, e você embolsou ${reais(s.ultimoGanho)}.`,
    falha: {
      efeitos: { felicidade: -10, fama: -15 },
      set: s => ({ ...punir(s, 3), politica: { ...s.politica, emExercicio: false, popularidade: 0 } }),
      resultado: s => `O esquema foi descoberto, você perdeu o cargo e pegou ${s.preso} ${s.preso === 1 ? 'ano' : 'anos'} de cadeia.`,
    },
  },
  {
    id: 'pol-renunciar', categoria: 'No cargo', nome: 'Renunciar ao cargo', desc: 'Você deixa o mandato', min: 18, max: 80, condicao: noCargo,
    efeitos: { felicidade: -2 },
    set: s => ({ politica: { ...s.politica, emExercicio: false }, salario: 0, profissao: `Ex-${CARGOS_POLITICOS[s.politica.cargo].nome}` }),
    resultado: 'Você renunciou ao cargo e saiu da vida pública, por enquanto.',
  },

  /* ---------- ELEIÇÕES ---------- */
  ...CARGOS_POLITICOS.flatMap((_, i) => [eleicao(i, false), eleicao(i, true)]),
];

/* Passa um ano: a popularidade cai um pouco e o mandato de 4 anos pode acabar */
function passarAnoPolitica(s) {
  const p = s.politica;
  if (!p) return [];
  const eventos = [];
  p.popularidade = Math.max(0, p.popularidade - 3);
  if (p.emExercicio && !(s.preso > 0)) {
    p.anos += 1;
    if (p.anos >= 4) {
      const nome = CARGOS_POLITICOS[p.cargo].nome;
      p.emExercicio = false;
      s.salario = 0;
      s.profissao = `Ex-${nome}`;
      eventos.push({ texto: `Seu mandato de ${nome} terminou.`, efeitos: { felicidade: -2 } });
    }
  }
  return eventos;
}