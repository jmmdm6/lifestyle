/*
  SAÚDE DE VERDADE
  -----------------
  Plano de saúde, doenças que aparecem com a idade e o estilo de vida, check-ups e tratamento.

  Como funciona, em resumo:
    - Cada doença do catálogo pode surgir a cada ano. Algumas começam "ocultas": só aparecem
      num check-up ou quando os sintomas ficam fortes.
    - Quando uma doença é descoberta, um evento pergunta se você quer começar o tratamento.
    - Tratamento custa dinheiro por ano. O plano de saúde paga parte. Sem dinheiro (ou sem plano),
      o atendimento é pela rede pública (SUS): de graça, mas com fila e menos eficiente.
    - Sem tratamento, a saúde cai e as doenças graves podem levar à morte.

  Estado guardado em cada vida:
    plano        'nenhum' | 'basico' | 'completo'
    doencas      [{ id, desde, tratando, oculta }]
    pendentes    ids de doenças descobertas que esperam a decisão do jogador
    checkups     quantos check-ups já fez; checkupAno: ano da vida em que fez o último
    curasGraves  quantas doenças graves já venceu
*/

const PLANOS = {
  nenhum: { nome: 'Só a rede pública (SUS)', custo: 0, cobertura: 0, desc: 'Gratuito, com fila e menos recursos' },
  basico: { nome: 'Plano básico', custo: 4800, cobertura: 0.6, desc: 'R$ 4.800 por ano, cobre 60% do tratamento' },
  completo: { nome: 'Plano completo', custo: 14400, cobertura: 0.9, desc: 'R$ 14.400 por ano, cobre 90% e o check-up' },
};

/*
  tipo      'cronica' (controla, não cura) ou 'grave' (pode matar, algumas curam)
  base      chance por ano de surgir, antes dos ajustes
  fator     'saude' (cai com a saúde baixa) ou 'felicidade' (cai com a felicidade baixa)
  custo     custo anual do tratamento, antes do plano
  perda     [min, max] de saúde perdida por ano sem tratamento
  letal     chance anual de morrer sem tratamento (0 se não mata)
  cura      chance anual de curar com tratamento (0 se só controla)
*/
const DOENCAS = {
  asma: { nome: 'Asma', icone: '🫁', tipo: 'cronica', min: 3, base: 0.001, fator: 'saude', custo: 1500, perda: [0, 1], letal: 0, cura: 0.04, causa: 'complicações de asma' },
  ansiedade: { nome: 'Ansiedade crônica', icone: '🧠', tipo: 'cronica', min: 15, base: 0.0025, fator: 'felicidade', custo: 4800, perda: [0, 2], letal: 0, cura: 0.08, causa: 'complicações de saúde' },
  hipertensao: { nome: 'Pressão alta', icone: '🩸', tipo: 'cronica', min: 35, base: 0.003, fator: 'saude', custo: 1200, perda: [1, 2], letal: 0.008, cura: 0, causa: 'complicações da pressão alta' },
  diabetes: { nome: 'Diabetes', icone: '🍬', tipo: 'cronica', min: 30, base: 0.0015, fator: 'saude', custo: 3600, perda: [1, 2], letal: 0.012, cura: 0, causa: 'complicações do diabetes' },
  artrose: { nome: 'Artrose', icone: '🦴', tipo: 'cronica', min: 55, base: 0.006, fator: 'saude', custo: 3000, perda: [0, 1], letal: 0, cura: 0, causa: 'complicações de saúde' },
  cardiopatia: { nome: 'Problema no coração', icone: '🫀', tipo: 'grave', min: 45, base: 0.0012, fator: 'saude', custo: 18000, perda: [2, 5], letal: 0.06, cura: 0.05, causa: 'problemas no coração' },
  avc: { nome: 'AVC', icone: '🧩', tipo: 'grave', min: 55, base: 0.0015, fator: 'saude', custo: 15000, perda: [3, 6], letal: 0.10, cura: 0.10, causa: 'um AVC' },
  cancer: { nome: 'Câncer', icone: '🎗️', tipo: 'grave', min: 40, base: 0.0015, fator: 'saude', custo: 48000, perda: [3, 6], letal: 0.22, cura: 0.30, causa: 'câncer' },
};

const CHECKUP_PLANO_BASICO = 250;
const SEM_CHECKUP = -99;

const doencaDe = (s, id) => (s.doencas || []).find(d => d.id === id);
const doencasVisiveis = s => (s.doencas || []).filter(d => !d.oculta);

// parte do tratamento que o plano paga (menores de 18 usam o plano da família)
function coberturaDoPlano(s) {
  if (s.idade < 18) return PLANOS.basico.cobertura;
  if (s.plano && PLANOS[s.plano]) return PLANOS[s.plano].cobertura;
  return 0;
}

// como o tratamento funciona agora: quanto o jogador paga por ano e quão eficaz ele é
//   menor de idade: a família cuida de tudo; sem plano: rede pública (grátis, 60% de eficácia);
//   com plano: paga a parte que sobra e tem atendimento completo, ou cai na rede pública se faltar dinheiro
function atendimento(s, doenca) {
  if (s.idade < 18) return { custo: 0, eficacia: 1, publico: false };
  if (!s.plano || s.plano === 'nenhum') return { custo: 0, eficacia: 0.6, publico: true };
  const custo = Math.round(DOENCAS[doenca.id].custo * (1 - coberturaDoPlano(s)));
  return s.dinheiro >= custo ? { custo, eficacia: 1, publico: false } : { custo: 0, eficacia: 0.6, publico: true };
}

function riscoDaDoenca(s, id) {
  const d = DOENCAS[id];
  if (s.idade < d.min) return 0;
  const reserva = d.fator === 'felicidade' ? s.felicidade : s.saude;
  const piora = 1 + Math.max(0, 60 - reserva) / 50;
  const idade = d.tipo === 'cronica' && d.min >= 30 ? 1 + (s.idade - d.min) / 40 : d.tipo === 'grave' ? 1 + (s.idade - d.min) / 20 : 1;
  const exercicio = (s.treinos || 0) >= 5 ? 0.85 : 1; // quem se cuida adoece menos
  return d.base * piora * idade * exercicio * (s.prevenidoAno ? 0.8 : 1);
}

const ausentesDe = (s, lista) => lista.filter(id => !doencaDe(s, id));

function passarAnoSaude(s) {
  const eventos = [];
  s.doencas = s.doencas || [];
  s.pendentes = s.pendentes || [];

  // 1) o plano é pago todo ano; sem dinheiro, ele é cancelado
  if (s.idade >= 18 && s.plano && s.plano !== 'nenhum') {
    const custo = PLANOS[s.plano].custo;
    if (s.dinheiro >= custo) s.dinheiro -= custo;
    else {
      eventos.push({ texto: `Você não conseguiu pagar o ${PLANOS[s.plano].nome.toLowerCase()} e ele foi cancelado.`, efeitos: { felicidade: -3 } });
      s.plano = 'nenhum';
    }
  }

  // 2) as doenças que você já tem
  s.doencas.slice().forEach(d => {
    const def = DOENCAS[d.id];
    if (d.oculta) {
      // os sintomas ficam mais fortes e a doença acaba sendo descoberta
      if (Math.random() < (def.tipo === 'grave' ? 0.45 : 0.35)) {
        d.oculta = false;
        s.pendentes.push(d.id);
        s.agenda.push({ id: 'diagnostico-doenca', quando: s.idade });
        eventos.push({ texto: `Os sintomas ficaram fortes e os exames mostraram: ${def.icone} ${def.nome}.`, efeitos: { felicidade: -4 } });
      }
    }
    const perda = entre(def.perda[0], def.perda[1]);
    if (d.tratando && !d.oculta) {
      const { custo, eficacia } = atendimento(s, d);
      s.dinheiro -= custo;
      s.saude = Math.min(100, s.saude + (def.tipo === 'grave' ? 1 : 0));
      s.saude = Math.max(0, s.saude - Math.round(perda * 0.25 / eficacia));
      if (def.cura && Math.random() < def.cura * eficacia) {
        s.doencas = s.doencas.filter(x => x !== d);
        if (def.tipo === 'grave') s.curasGraves = (s.curasGraves || 0) + 1;
        eventos.push({ texto: `Depois de muito tratamento, você se curou: ${def.icone} ${def.nome}.`, efeitos: { felicidade: 10, saude: 4 } });
        return;
      }
      if (def.letal && Math.random() < def.letal * 0.25 / eficacia) eventos.push({ morte: def.causa, texto: '' });
    } else {
      s.saude = Math.max(0, s.saude - (d.oculta ? Math.round(perda / 2) : perda));
      if (def.letal && Math.random() < def.letal * (d.oculta ? 0.3 : 1)) eventos.push({ morte: def.causa, texto: '' });
      else if (def.tipo === 'cronica' && !d.oculta && Math.random() < 0.1) {
        s.saude = Math.max(0, s.saude - 8);
        eventos.push({ texto: `${def.icone} ${def.nome} piorou muito sem tratamento e você passou mal.`, efeitos: { felicidade: -4 } });
      }
    }
  });

  // 3) uma doença nova pode aparecer (no máximo uma por ano)
  const candidatas = ausentesDe(s, Object.keys(DOENCAS));
  for (const id of candidatas) {
    if (Math.random() >= riscoDaDoenca(s, id)) continue;
    const def = DOENCAS[id];
    const oculta = Math.random() < 0.6;
    s.doencas.push({ id, desde: s.idade, tratando: false, oculta });
    if (!oculta) {
      s.pendentes.push(id);
      s.agenda.push({ id: 'diagnostico-doenca', quando: s.idade });
      eventos.push({ texto: `Você recebeu um diagnóstico: ${def.icone} ${def.nome}.`, efeitos: { felicidade: -5 } });
    }
    break;
  }

  s.prevenidoAno = false;
  return eventos;
}

// causa da morte quando a saúde chega a zero: a pior doença que a pessoa tem
function causaDaMorte(s) {
  const ativa = (s.doencas || []).filter(d => DOENCAS[d.id].letal > 0).sort((a, b) => DOENCAS[b.id].letal - DOENCAS[a.id].letal)[0];
  return ativa ? DOENCAS[ativa.id].causa : 'complicações de saúde';
}

/* ---------- Ações do painel de saúde ---------- */

const mudarTratamento = (s, id, tratando) => ({ doencas: s.doencas.map(d => (d.id === id ? { ...d, tratando } : d)) });

const ACOES_SAUDE = [
  {
    id: 'saude-checkup', categoria: 'Cuidados', nome: 'Fazer um check-up completo', min: 10, max: 100,
    desc: s => (coberturaDoPlano(s) >= 0.9 || s.idade < 18 ? 'Grátis, com atendimento completo' : s.plano === 'basico' ? `R$ ${CHECKUP_PLANO_BASICO} pelo plano` : 'Grátis na rede pública, com fila'),
    indisponivel: s => (s.checkupAno === s.idade ? 'Já feito neste ano' : null),
    efeitos: { saude: 1 },
    set: s => {
      const gratis = coberturaDoPlano(s) >= 0.9 || s.idade < 18;
      const publico = !gratis && (!s.plano || s.plano === 'nenhum');
      const pagar = !gratis && !publico && s.dinheiro >= CHECKUP_PLANO_BASICO;
      const precisao = gratis || pagar ? 1 : 0.7; // na rede pública, a fila deixa passar algumas coisas
      const achadas = s.doencas.filter(d => d.oculta && Math.random() < precisao);
      const agenda = achadas.length ? [...s.agenda, ...achadas.map(() => ({ id: 'diagnostico-doenca', quando: s.idade }))] : s.agenda;
      return {
        dinheiro: pagar ? s.dinheiro - CHECKUP_PLANO_BASICO : s.dinheiro,
        checkups: (s.checkups || 0) + 1, checkupAno: s.idade, agenda,
        pendentes: [...s.pendentes, ...achadas.map(d => d.id)],
        doencas: s.doencas.map(d => (achadas.includes(d) ? { ...d, oculta: false } : d)),
        ultimoCheckup: achadas.length,
      };
    },
    resultado: s => (s.ultimoCheckup ? `Os exames encontraram ${s.ultimoCheckup === 1 ? 'um problema' : s.ultimoCheckup + ' problemas'} que ainda não davam sintomas. Descobrir cedo ajuda muito.` : 'Os exames estão em ordem, e o médico elogiou os seus hábitos.'),
  },
  {
    id: 'saude-prevencao', categoria: 'Cuidados', nome: 'Vacinas e prevenção', desc: 'De graça, diminui o risco de adoecer', min: 1, max: 100,
    efeitos: { saude: 2 }, set: { prevenidoAno: true }, resultado: 'Você pôs as vacinas em dia e cuidou do que dava para prevenir.',
  },
  {
    id: 'saude-terapia', categoria: 'Cuidados', nome: 'Fazer terapia', desc: 'R$ 2.400 por ano', min: 14, max: 100, indisponivel: semSaldo(2400),
    efeitos: { felicidade: 6, dinheiro: -2400 }, resultado: 'Conversar com um profissional ajudou a colocar a cabeça no lugar.',
  },
];

const ACOES_PLANO = Object.entries(PLANOS).map(([id, p]) => ({
  id: `plano-${id}`, categoria: 'Plano de saúde', nome: p.nome, desc: p.desc, min: 18, max: 110,
  indisponivel: s => (s.plano === id ? 'Plano atual' : id !== 'nenhum' && s.dinheiro < p.custo ? 'Saldo insuficiente' : null),
  efeitos: {}, set: { plano: id }, resultado: id === 'nenhum' ? 'Você passou a contar só com a rede pública.' : `Você contratou o ${p.nome.toLowerCase()}.`,
}));

/* ---------- Eventos: o diagnóstico e as doenças de curta duração ---------- */

const tratarAgudo = ({ custo, melhora, piora }) => [
  {
    label: 'Ir a um hospital com plano ou particular',
    set: s => {
      const pago = Math.round(custo * (1 - coberturaDoPlano(s)));
      return { dinheiro: s.dinheiro - Math.min(pago, Math.max(0, s.dinheiro)), ultimoCusto: pago };
    },
    efeitos: { saude: melhora },
    resultado: s => `Foi atendido rápido, fez o tratamento e se recuperou. Você pagou ${reais(s.ultimoCusto)}.`,
  },
  {
    label: 'Ir à rede pública (SUS)', chance: 0.7, efeitos: { saude: Math.round(melhora * 0.6), felicidade: -1 },
    resultado: 'Esperou algumas horas, mas foi bem atendido e se recuperou.',
    falha: { efeitos: { saude: -piora, felicidade: -3 }, resultado: 'A fila foi longa, a demora custou caro e a recuperação foi difícil.' },
  },
  {
    label: 'Ficar em casa e esperar passar', chance: 0.4, efeitos: { saude: 1 }, resultado: 'Por sorte, melhorou sozinho.',
    falha: { efeitos: { saude: -piora * 2, felicidade: -4 }, resultado: 'Piorou bastante, e você demorou a procurar ajuda.' },
  },
];

EVENTOS.push(
  {
    id: 'diagnostico-doenca', encadeado: true, condicao: s => (s.pendentes || []).some(id => !!doencaDe(s, id)),
    texto: s => {
      const d = DOENCAS[s.pendentes.find(id => doencaDe(s, id))];
      return `O médico confirmou o diagnóstico: ${d.icone} ${d.nome}. ${d.tipo === 'grave' ? 'É sério, e o tratamento deve começar logo.' : 'Dá para controlar com acompanhamento.'}`;
    },
    escolhas: [
      {
        label: 'Começar o tratamento agora', efeitos: { felicidade: -2 },
        set: s => { const id = s.pendentes.find(x => doencaDe(s, x)); return { ...mudarTratamento(s, id, true), pendentes: s.pendentes.filter(x => x !== id) }; },
        resultado: 'Você começou o tratamento. O custo por ano de cada doença aparece no menu Saúde.',
      },
      {
        label: 'Deixar para depois', efeitos: { felicidade: -4 },
        set: s => ({ pendentes: s.pendentes.filter(x => x !== s.pendentes.find(y => doencaDe(s, y))) }),
        resultado: 'Você decidiu adiar. Dá para começar o tratamento a qualquer momento pelo menu Saúde.',
      },
    ],
  },
  {
    id: 'dengue', min: 5, max: 90, texto: 'Você acordou com febre alta, dor atrás dos olhos e o corpo todo dolorido. Pode ser dengue.',
    escolhas: tratarAgudo({ custo: 1500, melhora: 4, piora: 10 }),
  },
  {
    id: 'apendicite', min: 8, max: 60, texto: 'Uma dor forte no lado direito da barriga não passa e você vomita.',
    escolhas: [
      {
        label: 'Ir ao pronto-socorro agora', set: s => ({ dinheiro: s.dinheiro - Math.round(12000 * (1 - coberturaDoPlano(s))) }), efeitos: { saude: -2, felicidade: -2 },
        resultado: 'Você passou por uma cirurgia, e correu tudo bem.',
      },
      {
        label: 'Esperar para ver se passa', chance: 0.35, efeitos: { saude: 0 }, resultado: 'Por sorte, a dor passou.',
        falha: { efeitos: { saude: -25, felicidade: -8 }, set: s => ({ dinheiro: s.dinheiro - Math.round(30000 * (1 - coberturaDoPlano(s))) }), resultado: 'O apêndice estourou e a cirurgia de emergência foi bem mais complicada.' },
      },
    ],
  },
  {
    id: 'fratura', min: 5, max: 80, texto: 'Você escorregou e ouviu um estalo: o braço quebrou.',
    escolhas: tratarAgudo({ custo: 2500, melhora: 2, piora: 8 }),
  },
  {
    id: 'virose-forte', min: 3, max: 90, texto: 'Uma virose forte te derrubou por vários dias.',
    escolhas: tratarAgudo({ custo: 400, melhora: 2, piora: 5 }),
  },
  {
    id: 'covid-longa', min: 15, max: 85, texto: 'Uma infecção respiratória te deixou de cama por semanas.',
    escolhas: tratarAgudo({ custo: 3000, melhora: 3, piora: 9 }),
  },
);