/*
  ESCOLA E FACULDADE: MATÉRIAS, OLIMPÍADAS, INTERCÂMBIO E PÓS
  -------------------------------------------------------------
  Cada vida tem quatro matérias (0 a 100) além da nota geral:
    linguagens, exatas, ciencias, humanas
  Elas mudam o resultado do vestibular de cada curso e liberam eventos (olimpíada, feira de ciências...).
  Todo ano, enquanto estuda, cada matéria se aproxima da nota geral com um pouco de sorte.

  Este arquivo também acrescenta atividades (aula particular, monitoria, iniciação científica,
  intercâmbio, trancar o curso, pós-graduação) e eventos da vida escolar.
*/

const MATERIAS = {
  linguagens: { nome: 'Português e linguagens', icone: '📖' },
  exatas: { nome: 'Matemática e lógica', icone: '🧮' },
  ciencias: { nome: 'Ciências da natureza', icone: '🧪' },
  humanas: { nome: 'História e geografia', icone: '🌎' },
};

const limitarNota = v => Math.max(0, Math.min(100, Math.round(v)));

function sortearMaterias(inteligencia) {
  const m = {};
  Object.keys(MATERIAS).forEach(k => { m[k] = limitarNota(inteligencia + entre(-15, 15)); });
  return m;
}

// as matérias seguem a nota geral, com um pouco de sorte
function derivarMaterias(s) {
  const m = { ...(s.materias || sortearMaterias(s.inteligencia)) };
  Object.keys(MATERIAS).forEach(k => { m[k] = limitarNota(m[k] + (s.notas - m[k]) * 0.2 + entre(-3, 3)); });
  s.materias = m;
}

const mediaDasMaterias = (s, chaves) => {
  const lista = chaves && chaves.length ? chaves : Object.keys(MATERIAS);
  return lista.reduce((t, k) => t + (s.materias ? s.materias[k] : 50), 0) / lista.length;
};

// ajuste de -0,10 a +0,10 na chance do vestibular: quem vai bem nas matérias do curso passa mais fácil
const bonusMateria = (s, chaves) => (mediaDasMaterias(s, chaves) - 50) / 500 + (s.notas - 70) / 600;

const materiaFraca = s => Object.entries(s.materias).sort((a, b) => a[1] - b[1])[0][0];
const materiaForte = s => Object.entries(s.materias).sort((a, b) => b[1] - a[1])[0][0];
const naFaculdade = s => s.trilha === 'faculdade' && s.idade >= 18 && s.idade <= 21;
const reforco = (s, chave, valor) => ({ materias: { ...s.materias, [chave]: limitarNota(s.materias[chave] + valor) } });

Object.assign(ICONE_GRUPO, { 'Matérias': '🧠', 'Faculdade': '🎓', 'Cuidados': '🩺', 'Plano de saúde': '🏥' });

ATIVIDADES.push(
  /* ---------- MATÉRIAS ---------- */
  ...Object.entries(MATERIAS).map(([chave, m]) => ({
    id: `materia-${chave}`, categoria: 'Matérias', nome: `Reforçar ${m.nome.toLowerCase()}`, desc: s => `${m.icone} Hoje: ${s.materias[chave]} de 100`, min: 6, max: 21, condicao: estudando,
    efeitos: { notas: 3, inteligencia: 1, felicidade: -1 }, set: s => reforco(s, chave, 10),
    resultado: `Você passou o ano reforçando ${m.nome.toLowerCase()}.`,
  })),

  /* ---------- ESTUDOS ---------- */
  {
    id: 'aula-particular', categoria: 'Estudos', nome: 'Ter aulas particulares', desc: 'R$ 1.800 por ano, reforça a matéria mais fraca', min: 8, max: 21, condicao: estudando, indisponivel: semSaldo(1800),
    efeitos: { notas: 7, dinheiro: -1800 }, set: s => reforco(s, materiaFraca(s), 14), resultado: 'O professor particular achou o ponto em que você travava, e as notas subiram.',
  },
  {
    id: 'grupo-de-estudos', categoria: 'Estudos', nome: 'Montar um grupo de estudos', desc: 'De graça, estuda e faz amigos', min: 12, max: 21, condicao: estudando,
    efeitos: { notas: 4, felicidade: 3 }, resultado: 'Vocês se juntaram todo fim de semana e se ajudaram nas provas.',
  },

  /* ---------- FACULDADE E DEPOIS ---------- */
  {
    id: 'monitoria', categoria: 'Faculdade', nome: 'Ser monitor de uma matéria', desc: 'Ganha uma bolsa de R$ 3.000', min: 19, max: 21, condicao: naFaculdade,
    efeitos: { inteligencia: 3, notas: 3, dinheiro: 3000 }, resultado: 'Ensinar os colegas fez você aprender ainda mais.',
  },
  {
    id: 'iniciacao-cientifica', categoria: 'Faculdade', nome: 'Entrar numa iniciação científica', desc: 'Pede boas notas. Bolsa de R$ 4.800', min: 19, max: 21,
    condicao: s => naFaculdade(s) && !s.iniciacao, indisponivel: s => (s.notas < 70 ? 'Precisa de notas a partir de 70' : null),
    efeitos: { inteligencia: 6, dinheiro: 4800, felicidade: 2 }, set: s => ({ iniciacao: true, ...reforco(s, 'ciencias', 12) }),
    resultado: 'Você passou a pesquisar com um professor e ajudou a escrever um artigo.',
  },
  {
    id: 'intercambio-universitario', categoria: 'Faculdade', nome: 'Fazer um intercâmbio na faculdade', desc: 'R$ 20.000, um ano no exterior', min: 19, max: 20,
    condicao: s => naFaculdade(s) && !s.intercambioUniversitario, indisponivel: semSaldo(20000),
    efeitos: { inteligencia: 6, felicidade: 8, dinheiro: -20000 }, set: { intercambioUniversitario: true }, marca: 'ingles',
    resultado: 'Um ano fora mudou o seu jeito de ver o mundo, e o seu inglês ficou fluente.',
  },
  {
    id: 'trancar-curso', categoria: 'Faculdade', nome: 'Trancar o curso e ir trabalhar', desc: 'Interrompe a faculdade. Não tem volta nesta vida', min: 19, max: 21, condicao: naFaculdade,
    efeitos: { felicidade: -2 }, set: s => ({ trilha: 'trabalho', trancou: true, ...entrarNaCarreira(s, 'comercio') }),
    resultado: 'Você trancou a matrícula e foi atrás de um emprego. A vida seguiu por outro caminho.',
  },
  {
    id: 'pos-graduacao', categoria: 'Faculdade', nome: 'Fazer uma pós-graduação', desc: 'R$ 15.000, aumenta o salário', min: 23, max: 55,
    condicao: s => formado(s) && !s.posGraduacao && empregadoAtivo(s), indisponivel: semSaldo(15000),
    efeitos: { inteligencia: 5, dinheiro: -15000, felicidade: -2 }, set: s => ({ posGraduacao: true, salario: Math.round(s.salario * 1.12), carreira: ajustarDesempenho(s.carreira, 10) }),
    resultado: 'Você se especializou à noite, e a empresa reconheceu o esforço com um aumento.',
  },
  {
    id: 'curso-de-idiomas', categoria: 'Faculdade', nome: 'Fazer um curso de idiomas', desc: 'R$ 3.000, inglês fluente', min: 14, max: 60,
    condicao: s => !s.idioma, indisponivel: semSaldo(3000),
    efeitos: { inteligencia: 4, dinheiro: -3000 }, set: { idioma: true }, marca: 'ingles', resultado: 'Depois de um ano de aulas, você já entende filmes sem legenda.',
  },
);

/* ---------- Eventos da vida escolar ---------- */

EVENTOS.push(
  {
    id: 'feira-de-ciencias-escola', min: 9, max: 16, unico: true, condicao: s => estudando(s) && s.materias.ciencias >= 60,
    texto: 'Vai ter feira de ciências, e a sua professora acha que você tem um bom projeto.',
    escolhas: [
      {
        label: 'Apresentar um projeto ambicioso', chance: s => 0.3 + s.materias.ciencias / 200, efeitos: { inteligencia: 4, felicidade: 8, fama: 2 }, resultado: 'O seu projeto levou o primeiro lugar da feira.',
        falha: { efeitos: { felicidade: -3 }, resultado: 'O experimento não funcionou na hora da apresentação.' },
      },
      { label: 'Fazer algo simples e seguro', efeitos: { inteligencia: 2, felicidade: 3 }, resultado: 'Você apresentou sem sustos e recebeu elogios.' },
    ],
  },
  {
    id: 'olimpiada-de-matematica', min: 10, max: 17, unico: true, condicao: s => estudando(s) && s.materias.exatas >= 68,
    texto: 'A escola vai mandar alunos para uma olimpíada de matemática, e o seu nome apareceu na lista.',
    escolhas: [
      {
        label: 'Treinar e participar', chance: s => 0.25 + s.materias.exatas / 220, efeitos: { inteligencia: 6, felicidade: 8, fama: 3 }, set: { olimpiada: true },
        resultado: 'Você ganhou uma medalha na olimpíada! A escola inteira ficou sabendo.',
        falha: { efeitos: { inteligencia: 3, felicidade: 1 }, resultado: 'Não rendeu medalha, mas você aprendeu muita coisa com os treinos.' },
      },
      { label: 'Deixar a vaga para outro', efeitos: { felicidade: 1 }, resultado: 'Você preferiu aproveitar o tempo livre.' },
    ],
  },
  {
    id: 'concurso-de-redacao', min: 12, max: 17, unico: true, condicao: s => estudando(s) && s.materias.linguagens >= 68,
    texto: 'A prefeitura abriu um concurso de redação entre as escolas da cidade.',
    escolhas: [
      {
        label: 'Escrever com o coração', chance: s => 0.25 + s.materias.linguagens / 220, efeitos: { inteligencia: 3, felicidade: 8, fama: 2 }, set: { redacao: true },
        resultado: 'O seu texto ficou em primeiro lugar e foi lido em voz alta na cerimônia.',
        falha: { efeitos: { felicidade: -1, inteligencia: 1 }, resultado: 'Seu texto não foi premiado, mas você escreveu melhor do que nunca.' },
      },
      { label: 'Não participar', efeitos: {}, resultado: 'Você achou que não era a sua praia.' },
    ],
  },
  {
    id: 'professor-marcante', min: 8, max: 17, unico: true, condicao: estudando,
    texto: 'Um professor novo chegou à escola e transformou as aulas dele em algo que você esperava toda semana.',
    escolhas: [
      { label: 'Ficar depois da aula para conversar', efeitos: { inteligencia: 5, felicidade: 4 }, set: s => reforco(s, materiaForte(s), 8), resultado: 'Ele te emprestou livros e mudou como você enxerga a matéria.' },
      { label: 'Só assistir às aulas', efeitos: { inteligencia: 2, notas: 2 }, resultado: 'As aulas dele eram as melhores do dia.' },
    ],
  },
  {
    id: 'recuperacao-no-fim-do-ano', min: 8, max: 21, condicao: s => estudando(s) && s.notas < 50,
    texto: 'As notas ficaram baixas e a escola chamou você para as provas de recuperação.',
    escolhas: [
      { label: 'Estudar nas férias', efeitos: { notas: 12, felicidade: -4 }, resultado: 'Você abriu mão das férias, mas passou com folga.' },
      {
        label: 'Confiar na sorte', chance: 0.35, efeitos: { notas: 5, felicidade: 2 }, resultado: 'Por pouco, você passou.',
        falha: { efeitos: { notas: -4, felicidade: -8, inteligencia: -1 }, resultado: 'Você não passou e ficou com vergonha na frente dos colegas.' },
      },
    ],
  },
  {
    id: 'prova-surpresa', min: 8, max: 21, condicao: estudando,
    texto: 'A professora avisou: prova surpresa hoje, e você não estudou nada.',
    escolhas: [
      {
        label: 'Tentar colar do colega', chance: 0.4, efeitos: { notas: 3, felicidade: 2 }, resultado: 'Ninguém viu, e você escapou por pouco.',
        falha: { efeitos: { notas: -10, felicidade: -6 }, resultado: 'A professora pegou você, anulou a prova e chamou os seus pais.' },
      },
      { label: 'Fazer o que dá', efeitos: { notas: -2, inteligencia: 1 }, resultado: 'Você foi mal, mas respondeu com honestidade o que sabia.' },
    ],
  },
  {
    id: 'feira-de-profissoes', min: 15, max: 17, unico: true, condicao: estudando,
    texto: 'A escola organizou uma feira de profissões, com profissionais de várias áreas.',
    escolhas: [
      { label: 'Conversar com quem trabalha com tecnologia', efeitos: { inteligencia: 2 }, set: s => reforco(s, 'exatas', 8), resultado: 'Você saiu com a cabeça cheia de ideias e uma lista de coisas para aprender.' },
      { label: 'Conversar com quem trabalha com saúde', efeitos: { inteligencia: 2 }, set: s => reforco(s, 'ciencias', 8), resultado: 'Você ouviu histórias de plantão que te marcaram.' },
      { label: 'Conversar com quem trabalha com leis e política', efeitos: { inteligencia: 2 }, set: s => reforco(s, 'humanas', 8), resultado: 'Você descobriu que gosta de debate e argumentos.' },
    ],
  },
  {
    id: 'apelido-maldoso', min: 8, max: 16, unico: true, condicao: estudando,
    texto: 'Alguns colegas deram um apelido maldoso para você e não param de repetir na sala.',
    escolhas: [
      { label: 'Contar para os pais e a coordenação', efeitos: { felicidade: 3 }, resultado: 'A escola conversou com os alunos, e as coisas melhoraram.' },
      { label: 'Procurar os amigos de verdade', efeitos: { felicidade: 4 }, resultado: 'Estar com quem gosta de você fez toda a diferença.' },
      { label: 'Guardar para si', efeitos: { felicidade: -6 }, resultado: 'Você ficou calado, e o peso aumentou. Contar para alguém teria ajudado.' },
    ],
  },
  {
    id: 'carta-de-aceite', min: 19, max: 21, unico: true, condicao: s => naFaculdade(s) && s.notas >= 85,
    texto: 'Com as suas notas, um professor te convidou para apresentar um trabalho num congresso.',
    escolhas: [
      { label: 'Apresentar no congresso', efeitos: { inteligencia: 4, felicidade: 6, fama: 2, dinheiro: -800 }, resultado: 'Você apresentou para uma sala cheia e fez contatos importantes.' },
      { label: 'Recusar por medo', efeitos: { felicidade: -3 }, resultado: 'Você ficou com a sensação de ter perdido uma chance.' },
    ],
  },
);