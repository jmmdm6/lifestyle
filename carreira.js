/*
  CARREIRA
  ---------
  Cada carreira é uma escada de cargos com salário. O jogador sobe pedindo promoção,
  melhorando o desempenho, trocando de empresa ou mudando de área.
  Estado: s.carreira = { id, nivel, desempenho (0 a 100), anos no cargo, desempregado }.
  Salários anuais aproximados, em reais.
*/

const CARREIRAS = {
  comercio: {
    nome: 'Comércio e vendas', icone: '🛒', requisito: () => true,
    niveis: [
      { nome: 'Atendente', salario: 20000 }, { nome: 'Vendedor', salario: 26000 }, { nome: 'Supervisor de loja', salario: 36000 },
      { nome: 'Gerente de loja', salario: 60000 }, { nome: 'Diretor comercial', salario: 140000 },
    ],
  },
  oficios: {
    nome: 'Ofícios e construção', icone: '🔧', requisito: () => true,
    niveis: [
      { nome: 'Ajudante', salario: 22000 }, { nome: 'Profissional qualificado', salario: 34000 }, { nome: 'Especialista', salario: 48000 },
      { nome: 'Encarregado de obras', salario: 66000 }, { nome: 'Dono de empresa de reformas', salario: 120000 },
    ],
  },
  ti: {
    nome: 'Tecnologia', icone: '💻', requisito: s => formado(s, 'Ciência da Computação') || !!s.bootcamp,
    niveis: [
      { nome: 'Desenvolvedor júnior', salario: 48000 }, { nome: 'Desenvolvedor pleno', salario: 84000 }, { nome: 'Desenvolvedor sênior', salario: 140000 },
      { nome: 'Tech lead', salario: 200000 }, { nome: 'Diretor de tecnologia', salario: 360000 },
    ],
  },
  saude: {
    nome: 'Saúde', icone: '🩺', requisito: s => formado(s, 'Medicina') && semAntecedentes(s),
    niveis: [
      { nome: 'Médico residente', salario: 70000 }, { nome: 'Médico clínico', salario: 110000 }, { nome: 'Médico especialista', salario: 220000 },
      { nome: 'Chefe de departamento', salario: 330000 }, { nome: 'Diretor de hospital', salario: 480000 },
    ],
  },
  direito: {
    nome: 'Direito', icone: '⚖️', requisito: s => formado(s, 'Direito') && semAntecedentes(s),
    niveis: [
      { nome: 'Advogado júnior', salario: 50000 }, { nome: 'Advogado pleno', salario: 90000 }, { nome: 'Advogado sênior', salario: 160000 },
      { nome: 'Sócio do escritório', salario: 300000 }, { nome: 'Sócio-fundador', salario: 500000 },
    ],
  },
  engenharia: {
    nome: 'Engenharia', icone: '🏗️', requisito: s => formado(s, 'Engenharia'),
    niveis: [
      { nome: 'Engenheiro júnior', salario: 62000 }, { nome: 'Engenheiro pleno', salario: 100000 }, { nome: 'Engenheiro sênior', salario: 150000 },
      { nome: 'Gerente de projetos', salario: 220000 }, { nome: 'Diretor de engenharia', salario: 350000 },
    ],
  },
  administracao: {
    nome: 'Administração e negócios', icone: '📊', requisito: s => formado(s),
    niveis: [
      { nome: 'Analista júnior', salario: 42000 }, { nome: 'Analista pleno', salario: 66000 }, { nome: 'Analista sênior', salario: 100000 },
      { nome: 'Gerente', salario: 170000 }, { nome: 'Diretor', salario: 300000 },
    ],
  },
  educacao: {
    nome: 'Educação', icone: '🍎', requisito: s => formado(s) && semAntecedentes(s),
    niveis: [
      { nome: 'Professor', salario: 48000 }, { nome: 'Coordenador pedagógico', salario: 72000 }, { nome: 'Diretor de escola', salario: 110000 },
      { nome: 'Secretário de educação', salario: 170000 }, { nome: 'Reitor', salario: 260000 },
    ],
  },
};

const CARREIRA_DO_CURSO = {
  'Medicina': 'saude', 'Direito': 'direito', 'Engenharia': 'engenharia', 'Ciência da Computação': 'ti', 'Administração': 'administracao',
};

const formado = (s, curso) => s.vistos.includes('marco-22-faculdade') && (!curso || s.curso === curso);
const semAntecedentes = s => !(s.antecedentes > 0);
const empregadoAtivo = s => !!s.carreira && !s.carreira.desempregado && s.salario > 0 && s.profissao !== 'Aposentado' && !(s.preso > 0);
const ajustarDesempenho = (c, delta) => ({ ...c, desempenho: Math.max(0, Math.min(100, c.desempenho + delta)) });

/* Devolve as mudanças no estado ao entrar numa carreira (serve para o menu e para os eventos) */
function entrarNaCarreira(s, id, nivel = 0) {
  const cargo = CARREIRAS[id].niveis[nivel];
  return { carreira: { id, nivel, desempenho: 60, anos: 0, desempregado: false }, profissao: cargo.nome, salario: cargo.salario, ...deixarCargo(s) };
}

function promover(s) {
  const c = s.carreira;
  const nivel = c.nivel + 1;
  const cargo = CARREIRAS[c.id].niveis[nivel];
  return { carreira: { ...c, nivel, desempenho: 45, anos: 0 }, profissao: cargo.nome, salario: Math.max(s.salario, cargo.salario) };
}

function reempregar(s) {
  const c = s.carreira;
  const cargo = CARREIRAS[c.id].niveis[c.nivel];
  return { profissao: cargo.nome, salario: Math.round(cargo.salario * 0.95), carreira: { ...c, desempregado: false, anos: 0, desempenho: 50 } };
}

function resumoCarreira(s) {
  const c = s.carreira;
  if (!c) return [['Carreira', s.salario > 0 ? 'Sem carreira definida' : 'Sem emprego'], ['Salário por ano', reais(s.salario)]];
  const def = CARREIRAS[c.id];
  const proximo = def.niveis[c.nivel + 1];
  return [
    ['Carreira', `${def.icone} ${def.nome}`],
    ['Cargo', c.desempregado ? 'Desempregado' : def.niveis[c.nivel].nome],
    ['Nível', `${c.nivel + 1} de ${def.niveis.length}`],
    ['Desempenho', `${Math.round(c.desempenho)} de 100`],
    ['Salário por ano', reais(s.salario)],
    ['Próximo cargo', proximo ? `${proximo.nome} (${reais(proximo.salario)} por ano)` : 'Topo da carreira'],
  ];
}

/* Passa um ano: o desempenho cai um pouco, e pode haver promoção automática ou demissão */
function passarAnoCarreira(s) {
  const eventos = [];
  const c = s.carreira;
  if (!c || c.desempregado || s.profissao === 'Aposentado' || s.preso > 0) return eventos;
  c.anos += 1;
  c.desempenho = Math.max(0, c.desempenho - 3 + entre(-2, 2));
  const ultimo = CARREIRAS[c.id].niveis.length - 1;
  if (c.desempenho >= 85 && c.nivel < ultimo && c.anos >= 3 && Math.random() < 0.35) {
    Object.assign(s, promover(s));
    eventos.push({ texto: `Seu bom desempenho chamou atenção e você foi promovido a ${s.profissao}!`, efeitos: { felicidade: 10 } });
  } else if (c.desempenho <= 20 && Math.random() < 0.3) {
    c.desempregado = true;
    s.salario = 0;
    s.profissao = 'Desempregado';
    eventos.push({ texto: 'A empresa cortou vagas e você foi demitido.', efeitos: { felicidade: -10 } });
  }
  return eventos;
}

const semSaldo = custo => s => (s.dinheiro < custo ? 'Saldo insuficiente' : null);

const ACOES_CARREIRA = [
  /* ---------- DESEMPENHO ---------- */
  {
    id: 'car-afinco', categoria: 'Desempenho', nome: 'Trabalhar com afinco', desc: 'Sobe o desempenho, cansa o corpo', min: 16, max: 70, condicao: empregadoAtivo,
    efeitos: { saude: -2, felicidade: -1 }, set: s => ({ carreira: ajustarDesempenho(s.carreira, 7) }),
    resultado: 'Você se dedicou ao máximo e o chefe percebeu.',
  },
  {
    id: 'car-hora-extra', categoria: 'Desempenho', nome: 'Fazer hora extra', desc: 'Renda extra de 8% do salário', min: 16, max: 70, condicao: empregadoAtivo,
    efeitos: { saude: -3, felicidade: -2 }, set: s => ({ dinheiro: s.dinheiro + Math.round(s.salario * 0.08), carreira: ajustarDesempenho(s.carreira, 3) }),
    resultado: 'As horas extras renderam um dinheiro a mais.',
  },
  {
    id: 'car-networking', categoria: 'Desempenho', nome: 'Fazer networking', desc: 'R$ 150', min: 16, max: 70, condicao: empregadoAtivo,
    efeitos: { felicidade: 2, dinheiro: -150 }, set: s => ({ carreira: ajustarDesempenho(s.carreira, 5) }),
    resultado: 'Você conheceu gente importante no meio.',
  },
  {
    id: 'car-especializacao', categoria: 'Desempenho', nome: 'Fazer um curso de especialização', desc: 'R$ 2.500', min: 18, max: 65, condicao: empregadoAtivo,
    indisponivel: semSaldo(2500), efeitos: { inteligencia: 3, dinheiro: -2500 }, set: s => ({ carreira: ajustarDesempenho(s.carreira, 8) }),
    resultado: 'Você se especializou e ganhou destaque na equipe.',
  },

  /* ---------- CRESCIMENTO ---------- */
  {
    id: 'car-promocao', categoria: 'Crescimento', nome: 'Pedir uma promoção', desc: 'Precisa de 3 anos no cargo e bom desempenho', min: 18, max: 64,
    condicao: s => empregadoAtivo(s) && s.carreira.nivel < CARREIRAS[s.carreira.id].niveis.length - 1 && s.carreira.anos >= 3,
    chance: s => Math.max(0.03, 0.02 + s.carreira.desempenho / 400 + s.inteligencia / 800 - s.carreira.nivel * 0.03 - (s.antecedentes || 0) * 0.05),
    efeitos: { felicidade: 10 }, set: s => promover(s), resultado: s => `Você foi promovido a ${s.profissao}!`,
    falha: {
      efeitos: { felicidade: -5 }, set: s => ({ carreira: ajustarDesempenho(s.carreira, -5) }),
      resultado: 'A promoção ficou com outra pessoa.',
    },
  },
  {
    id: 'car-trocar-empresa', categoria: 'Crescimento', nome: 'Mudar de empresa', desc: 'Pode render 15% a mais de salário', min: 18, max: 64, condicao: empregadoAtivo,
    chance: s => Math.min(0.9, 0.45 + s.carreira.desempenho / 300 - (s.antecedentes || 0) * 0.1),
    efeitos: { felicidade: 6 }, set: s => ({ salario: Math.round(s.salario * 1.15), carreira: { ...s.carreira, anos: 0 } }),
    resultado: 'Você trocou de empresa e ganhou um salário maior.',
    falha: { efeitos: { felicidade: -3 }, resultado: 'Fez várias entrevistas, mas nenhuma proposta veio.' },
  },

  /* ---------- FORMAÇÃO ---------- */
  {
    id: 'car-bootcamp', categoria: 'Formação', nome: 'Fazer um bootcamp de programação', desc: 'R$ 6.000, abre a carreira em Tecnologia', min: 16, max: 60,
    condicao: s => !s.bootcamp, indisponivel: semSaldo(6000),
    efeitos: { inteligencia: 4, dinheiro: -6000 }, set: { bootcamp: true }, resultado: 'Você terminou o bootcamp e já sabe construir aplicações.',
  },

  /* ---------- DESEMPREGO ---------- */
  {
    id: 'car-procurar', categoria: 'Desemprego', nome: 'Procurar emprego na sua área', desc: 'Antecedentes atrapalham', min: 18, max: 64,
    condicao: s => !!s.carreira && s.carreira.desempregado && !(s.preso > 0),
    chance: s => Math.max(0.15, 0.6 - (s.antecedentes || 0) * 0.15),
    efeitos: { felicidade: 6 }, set: s => reempregar(s), resultado: s => `Você voltou ao mercado como ${s.profissao}.`,
    falha: { efeitos: { felicidade: -5 }, resultado: 'Você mandou vários currículos e não teve retorno.' },
  },
];

/* ---------- MUDAR DE CARREIRA ---------- */
const ACOES_MUDANCA = Object.entries(CARREIRAS).map(([id, def]) => ({
  id: `carreira-${id}`, categoria: 'Mudar de carreira', nome: `${def.icone} ${def.nome}`,
  desc: `Começa como ${def.niveis[0].nome}, ${reais(def.niveis[0].salario)} por ano`,
  min: 18, max: 64,
  condicao: s => (!s.carreira || s.carreira.id !== id) && s.profissao !== 'Aposentado' && !(s.preso > 0) && def.requisito(s),
  chance: s => Math.max(0.2, 0.7 - (s.antecedentes || 0) * 0.1),
  efeitos: { felicidade: 4 }, set: s => entrarNaCarreira(s, id), resultado: s => `Você começou como ${s.profissao}.`,
  falha: { efeitos: { felicidade: -4 }, resultado: 'Você não passou no processo seletivo.' },
}));