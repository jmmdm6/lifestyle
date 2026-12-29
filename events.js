/*
  EVENTOS DO JOGO
  ----------------
  Cada evento é só um objeto de dados. Para criar um novo, copie um modelo abaixo.

  Campos:
    id          identificador único
    min / max   faixa de idade em que pode acontecer
    idadeExata  marco fixo: acontece exatamente nessa idade
    condicao    (estado) => true/false  — só acontece se retornar true
    unico       true = acontece no máximo uma vez por vida
    texto       string ou (estado) => string
    efeitos     (evento sem escolha) { saude, felicidade, inteligencia, aparencia, dinheiro, salario }
    escolhas    lista de opções: { label, efeitos, set, resultado, chance, falha }
                - chance: número (0 a 1) ou (estado) => número; se der azar, usa o bloco "falha"
                - set: objeto (ou função) que altera campos do estado (profissao, trilha...)
*/

/* Gera a opção de vestibular para um curso: base + inteligência/div = chance de passar */
const cursoEscolha = (curso, base, div, materias) => ({
  label: `Vestibular para ${curso}`,
  chance: s => base + s.inteligencia / div + bonusMateria(s, materias),
  efeitos: { felicidade: 8 },
  set: { trilha: 'faculdade', profissao: 'Estudante', curso },
  resultado: `Você passou em ${curso}! A faculdade começa este ano.`,
  falha: {
    efeitos: { felicidade: -6 },
    set: s => ({ trilha: 'trabalho', ...entrarNaCarreira(s, 'comercio') }),
    resultado: `Você não passou em ${curso}. Foi trabalhar como atendente enquanto decide o próximo passo.`,
  },
});

const EVENTOS = [
  /* ---------- MARCOS (idade fixa) ---------- */
  {
    id: 'primeiro-dia-escola', idadeExata: 6,
    texto: 'Primeiro dia de aula! Você chega à escola com a mochila nova nas costas.',
    escolhas: [
      { label: 'Fazer amizades', efeitos: { felicidade: 8 }, resultado: 'Você virou o melhor amigo da turma.' },
      { label: 'Prestar atenção na professora', efeitos: { inteligencia: 8 }, resultado: 'A professora elogiou você na reunião de pais.' },
    ],
  },
  {
    id: 'depois-do-ensino-medio', idadeExata: 18,
    texto: 'Você terminou o ensino médio. E agora, qual caminho seguir?',
    escolhas: [
      cursoEscolha('Medicina', 0.05, 220, ['ciencias', 'exatas']),
      cursoEscolha('Direito', 0.2, 200, ['humanas', 'linguagens']),
      cursoEscolha('Engenharia', 0.2, 200, ['exatas', 'ciencias']),
      cursoEscolha('Ciência da Computação', 0.25, 200, ['exatas', 'linguagens']),
      cursoEscolha('Administração', 0.5, 250, ['exatas', 'humanas']),
      {
        label: 'Procurar emprego', efeitos: { felicidade: 2 },
        set: s => ({ trilha: 'trabalho', ...entrarNaCarreira(s, 'comercio') }),
        resultado: 'Você conseguiu uma vaga de atendente.',
      },
      {
        label: 'Abrir um negócio', chance: 0.4, efeitos: { felicidade: 10, dinheiro: -5000 },
        set: { trilha: 'empreender', profissao: 'Dono de pequeno negócio', salario: 24000 },
        resultado: 'O negócio abriu e já tem os primeiros clientes.',
        falha: {
          efeitos: { felicidade: -8, dinheiro: -12000 },
          set: s => ({ trilha: 'trabalho', ...entrarNaCarreira(s, 'comercio') }),
          resultado: 'O negócio não deu certo. Você perdeu dinheiro e foi trabalhar como atendente.',
        },
      },
    ],
  },
  {
    id: 'marco-22-faculdade', idadeExata: 22, condicao: s => s.trilha === 'faculdade' && !s.carreiraBola && !s.famoso,
    texto: 'Formatura! Você tem o diploma na mão e duas propostas na mesa.',
    escolhas: [
      {
        label: 'Aceitar a vaga na empresa', efeitos: { felicidade: 8 },
        set: s => entrarNaCarreira(s, CARREIRA_DO_CURSO[s.curso] || 'administracao'), resultado: 'Você começou a carreira na sua área.',
      },
      {
        label: 'Fazer pós-graduação', efeitos: { inteligencia: 10, dinheiro: -10000 },
        set: s => entrarNaCarreira(s, 'educacao'), resultado: 'Você virou professor e pesquisador, com bolsa parcial.',
      },
    ],
  },
  {
    id: 'marco-22-trabalho', idadeExata: 22, condicao: s => s.trilha === 'trabalho' && !s.carreiraBola && !s.famoso,
    texto: 'Seu chefe quer promover você a supervisor.',
    escolhas: [
      { label: 'Aceitar', efeitos: { felicidade: 5, saude: -2 }, set: s => entrarNaCarreira(s, 'comercio', 2), resultado: 'Mais responsabilidade e um salário melhor.' },
      { label: 'Recusar', efeitos: { felicidade: 3 }, resultado: 'Você preferiu manter a rotina tranquila.' },
    ],
  },
  {
    id: 'marco-22-empreender', idadeExata: 22, condicao: s => s.trilha === 'empreender',
    texto: 'Seu negócio chegou a um ponto decisivo: crescer ou manter o ritmo?',
    escolhas: [
      {
        label: 'Investir tudo', chance: 0.5, efeitos: { salario: 30000, dinheiro: 20000, felicidade: 10 },
        resultado: 'O negócio decolou!',
        falha: { efeitos: { dinheiro: -20000, felicidade: -10 }, resultado: 'O investimento não deu retorno.' },
      },
      { label: 'Manter o ritmo', efeitos: { salario: 5000, felicidade: 2 }, resultado: 'Crescimento pequeno, mas seguro.' },
    ],
  },
  {
    id: 'aposentadoria', idadeExata: 65,
    texto: 'Chegou a hora de se aposentar.',
    escolhas: [
      { label: 'Aposentar de vez', efeitos: { felicidade: 8, saude: 3 }, set: s => ({ ...aposentar(s), politica: s.politica ? { ...s.politica, emExercicio: false } : null }), resultado: 'Agora são só pescaria e café da tarde.' },
      { label: 'Trabalhar mais um tempo', efeitos: { saude: -3, dinheiro: 15000 }, resultado: 'Você segue na ativa e reforça a poupança.' },
    ],
  },

  /* ---------- INFÂNCIA ---------- */
  {
    id: 'aniversario-criança', min: 3, max: 14,
    texto: 'Festa de aniversário com brigadeiro e pula-pula.',
    efeitos: { felicidade: 7 },
  },
  {
    id: 'bicicleta', min: 5, max: 12,
    texto: 'Seus amigos chamam você para descer a ladeira de bicicleta.',
    escolhas: [
      {
        label: 'Descer a ladeira', chance: 0.6, efeitos: { felicidade: 8 }, resultado: 'Foi emocionante e você chegou inteiro.',
        falha: { efeitos: { saude: -12 }, resultado: 'Você caiu e ralou o joelho inteiro.' },
      },
      { label: 'Ficar olhando', efeitos: { felicidade: -2 }, resultado: 'Você assistiu de longe.' },
    ],
  },
  {
    id: 'prova-matematica', min: 6, max: 17,
    texto: 'Tem prova de matemática amanhã.',
    escolhas: [
      { label: 'Estudar a noite toda', efeitos: { inteligencia: 7, felicidade: -3 }, resultado: 'Você foi bem na prova.' },
      {
        label: 'Colar do colega', chance: 0.5, efeitos: { felicidade: 3 }, resultado: 'Ninguém percebeu.',
        falha: { efeitos: { felicidade: -8, inteligencia: -2 }, resultado: 'A professora pegou você colando.' },
      },
    ],
  },
  {
    id: 'videogame', min: 7, max: 15,
    texto: 'Seus pais compraram um videogame.',
    escolhas: [
      { label: 'Jogar todo dia', efeitos: { felicidade: 8, inteligencia: -3, saude: -2 }, resultado: 'Você virou o campeão do bairro, mas as notas caíram.' },
      { label: 'Jogar só no fim de semana', efeitos: { felicidade: 4 }, resultado: 'Equilíbrio é tudo.' },
    ],
  },

  /* ---------- ADOLESCÊNCIA ---------- */
  {
    id: 'paquera', min: 13, max: 18,
    texto: 'Alguém da escola ficou olhando para você no intervalo.',
    escolhas: [
      {
        label: 'Puxar assunto', chance: s => 0.3 + s.aparencia / 150, efeitos: { felicidade: 10 }, resultado: 'A conversa rendeu e vocês trocaram contato.',
        falha: { efeitos: { felicidade: -6 }, resultado: 'Você ficou sem graça e a conversa morreu.' },
      },
      { label: 'Fingir que não viu', efeitos: { felicidade: -1 }, resultado: 'A chance passou.' },
    ],
  },
  {
    id: 'festa-madrugada', min: 15, max: 19,
    texto: 'Convite para uma festa que vai até de madrugada.',
    escolhas: [
      { label: 'Ir à festa', efeitos: { felicidade: 8, saude: -3, inteligencia: -1 }, resultado: 'Você voltou rouco, mas feliz.' },
      { label: 'Ficar estudando', efeitos: { inteligencia: 4 }, resultado: 'Você aproveitou a noite para estudar.' },
    ],
  },
  {
    id: 'bullying', min: 9, max: 16,
    texto: 'Um colega começou a zoar você na sala.',
    escolhas: [
      { label: 'Contar para a coordenação', efeitos: { felicidade: 2 }, resultado: 'Resolveram a situação.' },
      {
        label: 'Enfrentar o colega', chance: 0.5, efeitos: { felicidade: 6 }, resultado: 'Ele recuou e parou de mexer com você.',
        falha: { efeitos: { felicidade: -6, saude: -4 }, resultado: 'Virou briga e você saiu machucado.' },
      },
      { label: 'Ignorar', efeitos: { felicidade: -6 }, resultado: 'Dá para aguentar, mas não é fácil.' },
    ],
  },
  {
    id: 'banda', min: 12, max: 18,
    texto: 'Seu amigo quer montar uma banda na garagem.',
    escolhas: [
      { label: 'Entrar na banda', efeitos: { felicidade: 8, inteligencia: 2 }, resultado: 'O primeiro ensaio foi um barulho só, e foi ótimo.' },
      { label: 'Recusar', efeitos: {}, resultado: 'Você preferiu ficar de fora.' },
    ],
  },

  /* ---------- VIDA ADULTA ---------- */
  {
    id: 'transito-imigrantes', min: 18, max: 70,
    texto: 'Trânsito parado na Imigrantes e você está atrasado.',
    escolhas: [
      {
        label: 'Pegar o acostamento', chance: 0.5, efeitos: { felicidade: 3 }, resultado: 'Deu certo e você chegou a tempo.',
        falha: { efeitos: { dinheiro: -293, felicidade: -5 }, resultado: 'Você levou uma multa.' },
      },
      { label: 'Ouvir música e esperar', efeitos: { felicidade: 2 }, resultado: 'Chegou atrasado, mas calmo.' },
    ],
  },
  {
    id: 'golpe-whatsapp', min: 18, max: 85,
    texto: 'Mensagem no WhatsApp: "Oi, mudei de número. Faz um Pix pra mim?"',
    escolhas: [
      { label: 'Fazer o Pix', efeitos: { dinheiro: -800, felicidade: -10 }, resultado: 'Era golpe.' },
      { label: 'Ligar para confirmar', efeitos: { felicidade: 2 }, resultado: 'Era golpe, e você escapou.' },
    ],
  },
  {
    id: 'academia', min: 18, max: 60,
    texto: 'A academia do bairro está com matrícula em promoção.',
    escolhas: [
      { label: 'Matricular e ir sempre', efeitos: { saude: 8, aparencia: 5, dinheiro: -600 }, resultado: 'Você criou o hábito e sente a diferença.' },
      { label: 'Matricular e não ir', efeitos: { dinheiro: -600, felicidade: -2 }, resultado: 'Você pagou o ano todo sem pisar lá.' },
      { label: 'Deixar para segunda', efeitos: {}, resultado: 'Sempre vai ser segunda que vem.' },
    ],
  },
  {
    id: 'rifa', min: 18, max: 80,
    texto: 'Um vizinho está vendendo rifa de uma moto por R$ 20.',
    escolhas: [
      {
        label: 'Comprar um número', chance: 0.05, efeitos: { dinheiro: 15000, felicidade: 15 }, resultado: 'Você ganhou a moto e vendeu na hora!',
        falha: { efeitos: { dinheiro: -20 }, resultado: 'Não foi dessa vez.' },
      },
      { label: 'Recusar', efeitos: {}, resultado: 'Você guardou os R$ 20.' },
    ],
  },
  {
    id: 'curso-online', min: 18, max: 55,
    texto: 'Curso online de programação em promoção.',
    escolhas: [
      { label: 'Fazer o curso', efeitos: { inteligencia: 6, dinheiro: -200 }, resultado: 'Você aprendeu bastante e até montou um projeto.' },
      { label: 'Deixar para depois', efeitos: {}, resultado: 'A promoção acabou.' },
    ],
  },
  {
    id: 'viagem-nordeste', min: 20, max: 65,
    texto: 'Passagem em promoção para o Nordeste.',
    escolhas: [
      { label: 'Viajar', efeitos: { felicidade: 12, dinheiro: -3500, saude: 2 }, resultado: 'Dias de praia e açaí que você nunca vai esquecer.' },
      { label: 'Ficar em casa', efeitos: { felicidade: -2 }, resultado: 'Você economizou, mas ficou com vontade.' },
    ],
  },
  {
    id: 'cachorro-caramelo', min: 18, max: 70, condicao: s => (s.pets || []).length < 3,
    texto: 'Um cachorro caramelo apareceu na sua porta.',
    escolhas: [
      {
        label: 'Adotar', efeitos: { felicidade: 10, dinheiro: -300 }, set: s => novoPet(s, 'cachorro', { cor: 0 }),
        resultado: s => `${s.pets[s.pets.length - 1].nome} já se sente em casa.`,
      },
      { label: 'Levar para uma ONG', efeitos: { felicidade: 3 }, resultado: 'A ONG encontrou um lar para ele.' },
    ],
  },
  {
    id: 'pix-errado', min: 18, max: 75,
    texto: 'Caiu um Pix de R$ 500 na sua conta, e não era para você.',
    escolhas: [
      { label: 'Devolver', efeitos: { felicidade: 3 }, resultado: 'A pessoa agradeceu muito.' },
      { label: 'Ficar com o dinheiro', efeitos: { dinheiro: 500, felicidade: -4 }, resultado: 'A consciência pesou.' },
    ],
  },
  {
    id: 'pedir-aumento', min: 22, max: 60, condicao: s => s.salario > 0 && s.profissao !== 'Aposentado',
    texto: 'O chefe comentou que a empresa teve um bom ano.',
    escolhas: [
      {
        label: 'Pedir aumento', chance: 0.4, efeitos: { salario: 6000, felicidade: 8 }, resultado: 'Você ganhou o aumento!',
        falha: { efeitos: { felicidade: -6 }, resultado: 'O chefe disse que não é o momento.' },
      },
      { label: 'Continuar quieto', efeitos: {}, resultado: 'Nada mudou.' },
    ],
  },
  {
    id: 'pedido-casamento', min: 24, max: 45, unico: true, condicao: s => !s.casado,
    texto: 'Seu parceiro fez o pedido de casamento.',
    escolhas: [
      { label: 'Aceitar', efeitos: { felicidade: 12, dinheiro: -8000 }, set: s => casar(s), resultado: 'Festa linda, e a conta também.' },
      { label: 'Recusar', efeitos: { felicidade: -4 }, resultado: 'Vocês precisam conversar.' },
    ],
  },
  {
    id: 'filho', min: 26, max: 42, unico: true, condicao: s => s.casado,
    texto: 'Vocês descobriram que vão ter um filho!',
    escolhas: [
      {
        label: 'Comemorar', efeitos: { felicidade: 12, dinheiro: -5000, saude: -2 },
        set: s => novoFilho(s), resultado: 'A família vai crescer.',
      },
    ],
  },
  {
    id: 'gripe', min: 0, max: 80,
    texto: 'Você pegou uma gripe daquelas.',
    efeitos: { saude: -6 },
  },
    {
    id: 'churrasco', min: 12, max: 85,
    texto: 'Domingo de churrasco com a família. Todo mundo ficou até tarde.',
    efeitos: { felicidade: 6 },
  },
  {
    id: 'classico', min: 10, max: 85,
    texto: 'Seu time ganhou o clássico! Você comemorou até a rua ficar em silêncio.',
    efeitos: { felicidade: 7 },
  },

  /* ---------- SAÚDE E TERCEIRA IDADE ---------- */
  {
    id: 'dor-nas-costas', min: 30, max: 80,
    texto: 'Você acordou com dor nas costas.',
    escolhas: [
      { label: 'Ir ao médico', efeitos: { saude: 4, dinheiro: -250 }, resultado: 'Fisioterapia e alongamento resolveram.' },
      {
        label: 'Ignorar', chance: 0.5, efeitos: {}, resultado: 'A dor passou sozinha.',
        falha: { efeitos: { saude: -6 }, resultado: 'A dor piorou com o tempo.' },
      },
    ],
  },
  {
    id: 'check-up', min: 45, max: 85,
    texto: 'Chegou a época do exame de rotina.',
    escolhas: [
      { label: 'Fazer o check-up', efeitos: { saude: 5, dinheiro: -400 }, resultado: 'O médico ajustou alguns hábitos.' },
      { label: 'Pular este ano', efeitos: { saude: -2 }, resultado: 'Você deixou para o ano que vem.' },
    ],
  },
  {
    id: 'netos', min: 60, max: 90, condicao: s => (s.filhos || 0) > 0,
    texto: 'Seu neto pediu para você contar uma história.',
    efeitos: { felicidade: 8 },
  },
  {
    id: 'caminhada-orla', min: 55, max: 90,
    texto: 'Você começou a caminhar na orla toda manhã.',
    efeitos: { saude: 5, felicidade: 3 },
  },

  /* ============================================================
     PACOTE 2: MAIS EVENTOS
     ============================================================ */

  /* ---------- INFÂNCIA (mais) ---------- */
  {
    id: 'dente-de-leite', min: 5, max: 9,
    texto: 'Caiu o seu primeiro dente de leite. A fada do dente passou aqui de madrugada.',
    efeitos: { felicidade: 5 },
  },
  {
    id: 'festa-junina', min: 4, max: 16,
    texto: 'Festa junina da escola, com quadrilha, pé de moleque e quentão sem álcool.',
    escolhas: [
      { label: 'Dançar a quadrilha', efeitos: { felicidade: 7 }, resultado: 'Você errou o passo, mas ninguém ligou.' },
      { label: 'Ficar só nas comidas', efeitos: { felicidade: 4, saude: -2 }, resultado: 'Você comeu até passar mal.' },
    ],
  },
  {
    id: 'praia-domingo', min: 3, max: 80,
    condicao: s => ['Santos, SP', 'Rio de Janeiro, RJ', 'Recife, PE', 'Salvador, BA', 'Aracaju, SE'].includes(s.cidade),
    texto: 'Domingo de sol: a família decidiu passar o dia na praia.',
    efeitos: { felicidade: 6, saude: 2 },
  },
  {
    id: 'livro-das-ferias', min: 7, max: 13,
    texto: 'A professora passou um livro para ler nas férias.',
    escolhas: [
      { label: 'Ler com calma', efeitos: { inteligencia: 6 }, resultado: 'Você gostou tanto que pediu outro emprestado.' },
      {
        label: 'Deixar para o último dia', chance: 0.5, efeitos: { felicidade: 3 }, resultado: 'Você leu a sinopse e se saiu bem no trabalho.',
        falha: { efeitos: { inteligencia: -2, felicidade: -4 }, resultado: 'Você tirou nota baixa no trabalho.' },
      },
    ],
  },
  {
    id: 'vaso-quebrado', min: 5, max: 12,
    texto: 'Você quebrou o vaso da sala e sua mãe perguntou quem foi.',
    escolhas: [
      { label: 'Contar a verdade', efeitos: { felicidade: -2, inteligencia: 2 }, resultado: 'Levou bronca, mas ganhou a confiança dela.' },
      {
        label: 'Culpar o cachorro', chance: 0.5, efeitos: { felicidade: 2 }, resultado: 'Ela acreditou, e o cachorro ficou com a fama.',
        falha: { efeitos: { felicidade: -6 }, resultado: 'Ela descobriu e você ficou de castigo.' },
      },
    ],
  },

  /* ---------- ADOLESCÊNCIA (mais) ---------- */
  {
    id: 'primeiro-celular', min: 10, max: 15, unico: true,
    texto: 'Você ganhou o seu primeiro celular.',
    escolhas: [
      { label: 'Usar com moderação', efeitos: { felicidade: 4, inteligencia: 2 }, resultado: 'Você aprendeu a usar sem virar refém dele.' },
      { label: 'Passar o dia nas redes', efeitos: { felicidade: 5, inteligencia: -4, saude: -2 }, resultado: 'As horas voaram e o sono atrasou.' },
    ],
  },
  {
    id: 'enem', min: 17, max: 18, unico: true,
    texto: 'Chegou o ENEM, com dois dias de prova pela frente.',
    escolhas: [
      { label: 'Estudar o ano todo', efeitos: { inteligencia: 8, felicidade: -3 }, resultado: 'Foi cansativo, mas você chegou preparado.' },
      {
        label: 'Deixar para a última semana', chance: 0.4, efeitos: { inteligencia: 2 }, resultado: 'Deu certo por pouco.',
        falha: { efeitos: { felicidade: -6 }, resultado: 'O conteúdo não coube em uma semana.' },
      },
    ],
  },
  {
    id: 'bico-nas-ferias', min: 14, max: 17, unico: true,
    texto: 'Seu tio ofereceu um bico no comércio dele nas férias.',
    escolhas: [
      { label: 'Aceitar', efeitos: { dinheiro: 1200, felicidade: 2, saude: -1 }, resultado: 'Você juntou um dinheirinho e aprendeu a atender cliente.' },
      { label: 'Recusar', efeitos: { felicidade: 3 }, resultado: 'Você aproveitou as férias inteiras.' },
    ],
  },
  {
    id: 'espinha-na-vespera', min: 13, max: 17,
    texto: 'Apareceu uma espinha enorme na véspera de uma festa.',
    escolhas: [
      { label: 'Ir ao dermatologista', efeitos: { aparencia: 3, dinheiro: -150 }, resultado: 'O tratamento ajudou bastante.' },
      {
        label: 'Espremer', chance: 0.4, efeitos: { felicidade: 1 }, resultado: 'Por sorte, não deixou marca.',
        falha: { efeitos: { aparencia: -5, felicidade: -3 }, resultado: 'Ficou pior, e a marca demorou a sair.' },
      },
    ],
  },
  {
    id: 'intercambio', min: 16, max: 19, unico: true,
    texto: 'Surgiu a chance de fazer um intercâmbio de um ano.',
    escolhas: [
      { label: 'Ir', efeitos: { inteligencia: 8, felicidade: 8, dinheiro: -15000 }, resultado: 'Você voltou falando outra língua e com amigos pelo mundo.' },
      { label: 'Ficar', efeitos: { felicidade: -2 }, resultado: 'Você ficou com a dúvida de como teria sido.' },
    ],
  },

  /* ---------- DEPENDEM DA TRAJETÓRIA ---------- */
  {
    id: 'atletica', min: 18, max: 22, condicao: s => s.trilha === 'faculdade',
    texto: 'A atlética chamou a turma para um churrasco depois da prova.',
    escolhas: [
      { label: 'Ir ao churrasco', efeitos: { felicidade: 8, saude: -2 }, resultado: 'Você fez amizades que vão durar anos.' },
      { label: 'Ficar no trabalho em grupo', efeitos: { inteligencia: 5 }, resultado: 'O trabalho ficou ótimo.' },
    ],
  },
  {
    id: 'tcc', min: 20, max: 22, unico: true, condicao: s => s.trilha === 'faculdade',
    texto: 'Chegou a hora do trabalho de conclusão de curso.',
    escolhas: [
      { label: 'Começar cedo', efeitos: { inteligencia: 6, felicidade: -1 }, resultado: 'Você entregou com tranquilidade e com nota alta.' },
      {
        label: 'Deixar para a véspera', chance: 0.5, efeitos: { felicidade: 3 }, resultado: 'Noite sem dormir, mas passou.',
        falha: { efeitos: { inteligencia: -3, felicidade: -8 }, resultado: 'O trabalho ficou fraco e a banca percebeu.' },
      },
    ],
  },
  {
    id: 'cliente-dificil', min: 22, max: 60, condicao: s => s.salario > 0 && s.profissao !== 'Aposentado',
    texto: 'Um cliente reclamou de absolutamente tudo.',
    escolhas: [
      { label: 'Manter a calma', efeitos: { felicidade: 2, inteligencia: 1 }, resultado: 'Você resolveu o problema e ganhou um elogio.' },
      {
        label: 'Discutir com ele', chance: 0.3, efeitos: { felicidade: 5 }, resultado: 'Você tinha razão e ele pediu desculpas.',
        falha: { efeitos: { felicidade: -8 }, resultado: 'A discussão virou reclamação para o seu chefe.' },
      },
    ],
  },
  {
    id: 'contrato-grande', min: 23, max: 55, condicao: s => s.trilha === 'empreender',
    texto: 'Uma empresa grande quer fechar contrato com o seu negócio.',
    escolhas: [
      {
        label: 'Aceitar o contrato', chance: 0.6, efeitos: { salario: 8000, dinheiro: 5000, felicidade: 8 }, resultado: 'Você entregou no prazo e a empresa virou cliente fixa.',
        falha: { efeitos: { dinheiro: -8000, felicidade: -6 }, resultado: 'A entrega atrasou e você pagou multa.' },
      },
      { label: 'Recusar', efeitos: {}, resultado: 'Você preferiu não passar do seu limite.' },
    ],
  },

  /* ---------- VIDA ADULTA (mais) ---------- */
  {
    id: 'ferias-aprovadas', min: 20, max: 64, condicao: s => s.salario > 0 && s.profissao !== 'Aposentado',
    texto: 'Suas férias foram aprovadas.',
    escolhas: [
      { label: 'Viajar', efeitos: { felicidade: 10, dinheiro: -2500 }, resultado: 'Você voltou com o corpo descansado e a conta no vermelho.' },
      { label: 'Ficar em casa', efeitos: { felicidade: 4, saude: 3 }, resultado: 'Você dormiu bastante e colocou a série em dia.' },
    ],
  },
  {
    id: 'decimo-terceiro', min: 18, max: 64, condicao: s => s.salario > 0 && s.profissao !== 'Aposentado',
    texto: 'Chegou o décimo terceiro salário.',
    efeitos: { dinheiro: 3000, felicidade: 4 },
  },
  {
    id: 'plano-de-saude', min: 25, max: 60,
    texto: 'O seu plano de saúde anunciou um reajuste.',
    escolhas: [
      { label: 'Manter o plano', efeitos: { dinheiro: -3000, saude: 3 }, resultado: 'Você ficou com a tranquilidade de ter atendimento.' },
      { label: 'Cancelar e usar o SUS', efeitos: { saude: -3, felicidade: -1 }, resultado: 'Você economizou, mas as filas pesaram.' },
    ],
  },
  {
    id: 'exaustao', min: 25, max: 60, condicao: s => s.salario > 0 && s.profissao !== 'Aposentado',
    texto: 'Semanas de hora extra deixaram você exausto.',
    escolhas: [
      { label: 'Tirar uns dias de folga', efeitos: { saude: 6, felicidade: 4, dinheiro: -500 }, resultado: 'O descanso fez toda a diferença.' },
      {
        label: 'Seguir no ritmo', chance: 0.5, efeitos: { dinheiro: 1500, felicidade: -3 }, resultado: 'Pagou mais, mas você ficou cansado.',
        falha: { efeitos: { saude: -12, felicidade: -8 }, resultado: 'Seu corpo cobrou a conta.' },
      },
    ],
  },
  {
    id: 'carro-quebrou', min: 22, max: 55,
    texto: 'Seu carro quebrou no meio da estrada.',
    escolhas: [
      { label: 'Chamar o guincho', efeitos: { dinheiro: -400, felicidade: -2 }, resultado: 'Demorou, mas resolveu.' },
      {
        label: 'Tentar consertar sozinho', chance: 0.35, efeitos: { felicidade: 6 }, resultado: 'Funcionou, e você se sentiu um mecânico.',
        falha: { efeitos: { dinheiro: -1500, felicidade: -6 }, resultado: 'Você piorou o problema e o conserto saiu caro.' },
      },
    ],
  },
  {
    id: 'reajuste-aluguel', min: 20, max: 45, condicao: s => s.moradia === 'aluguel' && !moroEmImovelProprio(s),
    texto: 'O contrato de aluguel está vencendo e o proprietário quer reajustar o valor.',
    escolhas: [
      {
        label: 'Negociar', chance: 0.5, efeitos: { dinheiro: -500, felicidade: 2 }, resultado: 'Vocês chegaram a um meio-termo.',
        falha: { efeitos: { dinheiro: -2500, felicidade: -4 }, resultado: 'Ele não cedeu e você pagou o reajuste cheio.' },
      },
      { label: 'Mudar de casa', efeitos: { dinheiro: -1800, felicidade: -2, saude: -1 }, resultado: 'A mudança deu trabalho, mas o novo lugar é melhor.' },
    ],
  },
  {
    id: 'oferta-de-imovel', min: 25, max: 55, unico: true, condicao: s => s.imoveis.length === 0 && s.dinheiro >= 60000,
    texto: 'Um corretor ofereceu um apartamento com financiamento em 30 anos. A entrada é de R$ 56.000.',
    escolhas: [
      { label: 'Comprar o apartamento financiado', efeitos: { felicidade: 12 }, set: s => comprarImovel(s, 'apartamento', true), resultado: 'Você assinou o contrato e recebeu as chaves do seu primeiro imóvel.' },
      { label: 'Continuar como está', efeitos: { felicidade: -1 }, resultado: 'Você preferiu esperar uma oportunidade melhor.' },
    ],
  },
  {
    id: 'investimento-furado', min: 22, max: 65, condicao: s => s.dinheiro >= 10000,
    texto: 'Um conhecido falou de um investimento "que não tem como dar errado".',
    escolhas: [
      {
        label: 'Aplicar', chance: 0.45, efeitos: { dinheiro: 8000, felicidade: 5 }, resultado: 'Deu certo, e você ficou com sorte de principiante.',
        falha: { efeitos: { dinheiro: -8000, felicidade: -8 }, resultado: 'Era furada e o dinheiro sumiu.' },
      },
      { label: 'Aplicar no Tesouro Direto', efeitos: { dinheiro: 1500, inteligencia: 2 }, resultado: 'Rendimento pequeno, mas seguro.' },
    ],
  },
  {
    id: 'conversar-com-profissional', min: 22, max: 70,
    texto: 'Você anda estressado e um amigo recomendou conversar com um profissional.',
    escolhas: [
      { label: 'Marcar uma sessão', efeitos: { felicidade: 6, dinheiro: -600 }, resultado: 'Conversar ajudou a organizar a cabeça.' },
      { label: 'Deixar passar', efeitos: { felicidade: -3 }, resultado: 'O estresse continuou ali.' },
    ],
  },
  {
    id: 'reencontro-escola', min: 25, max: 70,
    texto: 'Reencontro com os amigos de escola num barzinho.',
    efeitos: { felicidade: 7, saude: -1 },
  },
  {
    id: 'corrida-de-rua', min: 20, max: 50,
    texto: 'Vai ter uma corrida de rua na orla e seus amigos se inscreveram.',
    escolhas: [
      {
        label: 'Treinar e correr', chance: 0.7, efeitos: { saude: 6, felicidade: 6, aparencia: 2 }, resultado: 'Você completou a prova e ganhou medalha.',
        falha: { efeitos: { saude: -6, felicidade: -3 }, resultado: 'Você se machucou no joelho durante o treino.' },
      },
      { label: 'Torcer da calçada', efeitos: { felicidade: 2 }, resultado: 'Você gritou o nome de todo mundo que passou.' },
    ],
  },
  {
    id: 'crise-no-casamento', min: 28, max: 60, condicao: s => s.casado,
    texto: 'O casamento está passando por uma fase difícil.',
    escolhas: [
      { label: 'Fazer terapia de casal', efeitos: { felicidade: 3, dinheiro: -1200 }, resultado: 'Vocês aprenderam a conversar melhor.' },
      { label: 'Se separar', efeitos: { felicidade: -8, dinheiro: -6000 }, set: s => ({ casado: false, pessoas: s.pessoas.filter(p => p.tipo !== 'conjuge') }), resultado: 'Foi doloroso, mas cada um seguiu o seu caminho.' },
    ],
  },
  {
    id: 'pais-precisando-de-ajuda', min: 40, max: 60,
    texto: 'Seus pais já estão mais velhos e precisam de mais atenção.',
    escolhas: [
      { label: 'Ajudar com tempo e dinheiro', efeitos: { felicidade: 3, dinheiro: -2500, saude: -1 }, resultado: 'Foi puxado, mas valeu cada visita.' },
      { label: 'Ajudar só por telefone', efeitos: { felicidade: -3 }, resultado: 'A culpa ficou batendo à porta.' },
    ],
  },
  {
    id: 'crise-dos-40', min: 40, max: 55, condicao: s => s.salario > 0,
    texto: 'Você completou 40 anos e ficou um bom tempo olhando no espelho.',
    escolhas: [
      {
        label: 'Mudar de carreira', chance: 0.5, efeitos: { felicidade: 8, salario: 3000 }, resultado: 'A mudança abriu portas que você nem imaginava.',
        falha: { efeitos: { felicidade: -6, dinheiro: -4000 }, resultado: 'A transição foi mais difícil do que parecia.' },
      },
      { label: 'Aceitar com bom humor', efeitos: { felicidade: 3 }, resultado: 'Você fez uma festa e riu das primeiras rugas.' },
    ],
  },

  /* ---------- TERCEIRA IDADE (mais) ---------- */
  {
    id: 'pressao-alta', min: 50, max: 85,
    texto: 'O médico avisou que a sua pressão está alta.',
    escolhas: [
      { label: 'Seguir o tratamento e reduzir o sal', efeitos: { saude: 6, dinheiro: -200 }, resultado: 'Os números melhoraram na consulta seguinte.' },
      { label: 'Ignorar o aviso', efeitos: { saude: -8 }, resultado: 'O problema só piorou.' },
    ],
  },
  {
    id: 'grupo-da-familia', min: 55, max: 90,
    texto: 'Você entrou no grupo da família e já mandou o "bom dia" com flor.',
    efeitos: { felicidade: 5 },
  },
  {
    id: 'pescaria-no-pier', min: 62, max: 90,
    texto: 'Uma tarde de pescaria no píer: nenhum peixe, mas ótima companhia.',
    efeitos: { felicidade: 6 },
  },
  {
    id: 'excursao-melhor-idade', min: 60, max: 85,
    texto: 'Chegou o convite para uma excursão da melhor idade.',
    escolhas: [
      { label: 'Ir', efeitos: { felicidade: 10, dinheiro: -1800, saude: 2 }, resultado: 'Você fez amigos e dançou até o fim da noite.' },
      { label: 'Recusar', efeitos: {}, resultado: 'Você preferiu ficar em casa.' },
    ],
  },
  {
    id: 'barras-de-apoio', min: 65, max: 90,
    texto: 'Sua família sugeriu instalar barras de apoio no banheiro.',
    escolhas: [
      { label: 'Instalar as barras', efeitos: { dinheiro: -800, saude: 3 }, resultado: 'Agora você toma banho com mais segurança.' },
      {
        label: 'Deixar como está', chance: 0.6, efeitos: {}, resultado: 'Nada aconteceu, desta vez.',
        falha: { efeitos: { saude: -14 }, resultado: 'Você escorregou e machucou o quadril.' },
      },
    ],
  },
    {
    id: 'testamento', min: 65, max: 90, unico: true,
    texto: 'Chegou a hora de organizar a herança.',
    escolhas: [
      { label: 'Fazer o testamento', efeitos: { felicidade: 4, dinheiro: -1500 }, resultado: 'Tudo ficou organizado e a família agradeceu.' },
      { label: 'Deixar para depois', efeitos: {}, resultado: 'Você empurrou o assunto mais um pouco.' },
    ],
  },
  {
    id: 'almoco-com-os-filhos', min: 60, max: 90, condicao: s => (s.filhos || 0) > 0,
    texto: 'Seu filho, já adulto, trouxe a família toda para o almoço de domingo.',
    efeitos: { felicidade: 8 },
  },

  /* ============================================================
     PACOTE 3: ESCOLA, FUTEBOL E FAMA
     ============================================================ */

  /* ---------- ESCOLA ---------- */
  {
    id: 'baile-de-formatura', idadeExata: 17,
    texto: 'Baile de formatura do ensino médio. Terno e vestido alugados, e muita gente chorando.',
    efeitos: { felicidade: 10, dinheiro: -1500 },
  },
  {
    id: 'gremio-estudantil', min: 13, max: 17, unico: true,
    texto: 'Vai ter eleição para o grêmio estudantil.',
    escolhas: [
      {
        label: 'Se candidatar', chance: 0.4, efeitos: { fama: 4, felicidade: 8, inteligencia: 2 }, resultado: 'Você foi eleito e organizou a festa da escola.',
        falha: { efeitos: { felicidade: -4 }, resultado: 'Você perdeu a eleição por poucos votos.' },
      },
      { label: 'Só votar', efeitos: {}, resultado: 'Você votou e voltou para a aula.' },
    ],
  },
  {
    id: 'feira-de-ciencias', min: 9, max: 17,
    texto: 'Chegou a feira de ciências da escola.',
    escolhas: [
      { label: 'Montar um projeto de verdade', efeitos: { inteligencia: 5, notas: 6 }, resultado: 'Seu projeto foi o mais elogiado da feira.' },
      {
        label: 'Copiar da internet', chance: 0.5, efeitos: { notas: 3 }, resultado: 'Ninguém percebeu.',
        falha: { efeitos: { notas: -8, felicidade: -6 }, resultado: 'O professor descobriu e anulou o trabalho.' },
      },
    ],
  },

  /* ---------- FUTEBOL ---------- */
  {
    id: 'peneira', min: 14, max: 19, unico: true, condicao: s => (s.bola || 0) >= 3,
    texto: 'Um olheiro viu você jogando e convidou para uma peneira em um clube.',
    escolhas: [
      {
        label: 'Fazer a peneira', chance: s => 0.2 + s.saude / 300 + Math.min(s.bola || 0, 10) / 40,
        efeitos: { fama: 12, felicidade: 10 },
        set: s => ({ profissao: 'Jogador de futebol', salario: 36000, carreiraBola: true, jogouProfissional: true, carreira: null, ...deixarCargo(s) }),
        resultado: 'Você passou na peneira e foi contratado pelo clube.',
        falha: { efeitos: { felicidade: -6 }, resultado: 'Você não passou, mas o treinador elogiou seu esforço.' },
      },
      { label: 'Deixar para lá', efeitos: {}, resultado: 'Você preferiu continuar jogando só por diversão.' },
    ],
  },
  {
    id: 'final-do-campeonato', min: 18, max: 36, condicao: s => s.carreiraBola,
    texto: 'Final do campeonato, e a decisão vai para os pênaltis. Você é o próximo a bater.',
    escolhas: [
      {
        label: 'Bater o pênalti', chance: 0.55, efeitos: { fama: 15, felicidade: 12, dinheiro: 4000 }, resultado: 'Gol! O estádio inteiro gritou seu nome.',
        falha: { efeitos: { fama: -5, felicidade: -10 }, resultado: 'A bola subiu muito e a torcida ficou em silêncio.' },
      },
      { label: 'Passar a vez', efeitos: { felicidade: -3 }, resultado: 'Outro jogador bateu, e você ficou com a dúvida.' },
    ],
  },
  {
    id: 'proposta-clube-grande', min: 20, max: 33, unico: true, condicao: s => s.carreiraBola,
    texto: 'Um clube grande fez uma proposta para você.',
    escolhas: [
      { label: 'Assinar o contrato', efeitos: { salario: 40000, fama: 12, felicidade: 10, dinheiro: 5000 }, resultado: 'Você se mudou de cidade e virou titular.' },
      { label: 'Ficar no clube atual', efeitos: { felicidade: 2 }, resultado: 'Você preferiu a estabilidade.' },
    ],
  },
  {
    id: 'lesao-no-joelho', min: 20, max: 36, unico: true, condicao: s => s.carreiraBola,
    texto: 'Você rompeu o ligamento do joelho em um treino.',
    escolhas: [
      { label: 'Fazer cirurgia e fisioterapia', efeitos: { saude: -4, dinheiro: -4000, felicidade: -4 }, resultado: 'A recuperação foi longa, mas você voltou aos gramados.' },
      {
        label: 'Voltar rápido', chance: 0.4, efeitos: { fama: 3 }, resultado: 'Você voltou antes do previsto e deu tudo certo.',
        falha: { efeitos: { saude: -15, fama: -5 }, resultado: 'A lesão piorou e você ficou meses parado.' },
      },
    ],
  },
  {
    id: 'pendurar-as-chuteiras', idadeExata: 36, condicao: s => s.carreiraBola,
    texto: 'Chegou a hora de pendurar as chuteiras. Qual será o próximo passo?',
    escolhas: [
      { label: 'Virar comentarista', efeitos: { fama: 3, felicidade: 4 }, set: { carreiraBola: false, profissao: 'Comentarista esportivo', salario: 40000 }, resultado: 'Você passou a comentar os jogos na televisão.' },
      { label: 'Abrir uma escolinha de futebol', efeitos: { felicidade: 6 }, set: { carreiraBola: false, profissao: 'Dono de escolinha de futebol', salario: 30000 }, resultado: 'Você formou a próxima geração de craques do bairro.' },
    ],
  },

  /* ---------- FAMA ---------- */
  {
    id: 'viralizou', min: 12, max: 50, condicao: s => s.fama >= 8 && s.fama < 70,
    texto: 'Um vídeo seu viralizou e o celular não para de apitar.',
    efeitos: { fama: 12, felicidade: 8, dinheiro: 2000 },
  },
  {
    id: 'patrocinio', min: 14, max: 60, condicao: s => s.fama >= 15,
    texto: 'Uma marca quer patrocinar você.',
    escolhas: [
      { label: 'Aceitar', efeitos: { dinheiro: 6000, fama: 3, felicidade: 4 }, resultado: 'Você ganhou um dinheiro extra e vários produtos.' },
      { label: 'Recusar', efeitos: { felicidade: 1 }, resultado: 'Você preferiu manter sua independência.' },
    ],
  },
  {
    id: 'polemica', min: 16, max: 60, condicao: s => s.fama >= 25,
    texto: 'Uma fala sua foi tirada de contexto e virou polêmica nas redes.',
    escolhas: [
      { label: 'Pedir desculpas publicamente', efeitos: { fama: -4, felicidade: -2 }, resultado: 'A maioria entendeu e a polêmica esfriou.' },
      {
        label: 'Ignorar a polêmica', chance: 0.5, efeitos: { fama: 3 }, resultado: 'O assunto morreu sozinho.',
        falha: { efeitos: { fama: -15, felicidade: -8 }, resultado: 'A polêmica cresceu e muita gente deixou de seguir você.' },
      },
    ],
  },
  {
    id: 'paparazzi', min: 18, max: 70, condicao: s => s.fama >= 40,
    texto: 'Fotógrafos seguiram você até o mercado.',
    escolhas: [
      { label: 'Posar para as fotos', efeitos: { fama: 5, felicidade: 2 }, resultado: 'As fotos saíram em vários sites.' },
      { label: 'Fugir', efeitos: { felicidade: -3 }, resultado: 'Você saiu correndo, e o vídeo da fuga também viralizou.' },
    ],
  },
  {
    id: 'convite-reality', min: 18, max: 50, unico: true, condicao: s => s.fama >= 30,
    texto: 'Você recebeu um convite para participar de um reality show.',
    escolhas: [
      {
        label: 'Participar', chance: 0.6, efeitos: { fama: 15, felicidade: 6, dinheiro: 10000 }, resultado: 'Você ficou até a final e saiu conhecido em todo o país.',
        falha: { efeitos: { fama: -6, felicidade: -8 }, resultado: 'Você foi eliminado logo na primeira semana.' },
      },
      { label: 'Recusar', efeitos: {}, resultado: 'Você preferiu não se expor tanto.' },
    ],
  },

  /* ---------- IMÓVEIS ---------- */
  {
    id: 'vazamento', min: 25, max: 85, condicao: s => s.imoveis.length > 0,
    texto: 'Apareceu um vazamento em um dos seus imóveis.',
    escolhas: [
      { label: 'Consertar logo', efeitos: { dinheiro: -2500 }, resultado: 'O encanador resolveu e o problema não voltou.' },
      {
        label: 'Adiar o conserto', chance: 0.5, efeitos: {}, resultado: 'O vazamento parou sozinho.',
        falha: { efeitos: { dinheiro: -9000, felicidade: -4 }, resultado: 'O vazamento piorou e o conserto saiu muito mais caro.' },
      },
    ],
  },
  {
    id: 'inquilino-atrasa', min: 25, max: 85, condicao: s => s.imoveis.some(i => i.uso === 'alugado'),
    texto: 'O seu inquilino atrasou o aluguel.',
    escolhas: [
      { label: 'Negociar um prazo', efeitos: { felicidade: -1 }, resultado: 'Ele pagou com juros uma semana depois.' },
      { label: 'Cobrar na Justiça', efeitos: { dinheiro: -1500, felicidade: -3 }, resultado: 'O processo foi demorado e o desgaste, grande.' },
    ],
  },
  {
    id: 'reforma-do-imovel', min: 28, max: 70, condicao: s => s.imoveis.some(i => i.uso === 'moro') && s.dinheiro >= 20000,
    texto: 'Você pensa em reformar o imóvel onde mora.',
    escolhas: [
      {
        label: 'Fazer a reforma (R$ 15.000)', efeitos: { dinheiro: -15000, felicidade: 8 },
        set: s => ({ imoveis: s.imoveis.map(i => (i.uso === 'moro' ? { ...i, valor: i.valor + 25000 } : i)) }),
        resultado: 'A casa ficou linda e valorizou.',
      },
      { label: 'Deixar como está', efeitos: {}, resultado: 'Você guardou o dinheiro.' },
    ],
  },

  /* ---------- CELULARES E COMPUTADORES ---------- */
  {
    id: 'tela-quebrada', min: 10, max: 80, condicao: s => !!s.celular,
    texto: 'O seu celular escorregou da mão e a tela quebrou.',
    escolhas: [
      { label: 'Consertar a tela', efeitos: { dinheiro: -600 }, resultado: 'A assistência trocou a tela no mesmo dia.' },
      { label: 'Seguir com a tela trincada', efeitos: { felicidade: -3, aparencia: -1 }, resultado: 'Você se acostumou, mas o vidro cortava o dedo de vez em quando.' },
    ],
  },
  {
    id: 'computador-travando', min: 12, max: 80, condicao: s => !!s.computador,
    texto: 'O seu computador começou a travar toda hora.',
    escolhas: [
      { label: 'Levar para a assistência', efeitos: { dinheiro: -400 }, resultado: 'O técnico limpou, trocou a pasta térmica e ele voltou novo.' },
      {
        label: 'Formatar sozinho', chance: 0.5, efeitos: { felicidade: 4 }, resultado: 'Deu certo, e você se sentiu um técnico.',
        falha: { efeitos: { dinheiro: -800, felicidade: -3 }, resultado: 'Você perdeu arquivos e acabou pagando a assistência mesmo assim.' },
      },
    ],
  },

  /* ---------- VEÍCULOS ---------- */
  {
    id: 'oferta-de-carro', min: 21, max: 45, unico: true, condicao: s => s.veiculos.length === 0 && s.dinheiro >= 20000,
    texto: 'Uma concessionária ofereceu um carro popular 0 km, com entrada de R$ 15.000 e financiamento em 5 anos.',
    escolhas: [
      { label: 'Financiar o carro', efeitos: { felicidade: 8 }, set: s => comprarVeiculo(s, 'carro-popular', true), resultado: 'Você saiu da concessionária dirigindo o seu primeiro carro.' },
      { label: 'Agora não', efeitos: {}, resultado: 'Você preferiu esperar.' },
    ],
  },
  {
    id: 'batida-leve', min: 18, max: 75, condicao: s => s.veiculos.length > 0,
    texto: 'Você se envolveu em uma batida leve no trânsito.',
    escolhas: [
      { label: 'Acionar o seguro', efeitos: { dinheiro: -2500, felicidade: -2 }, resultado: 'Você pagou a franquia e o conserto foi coberto.' },
      {
        label: 'Resolver no particular', chance: 0.5, efeitos: { dinheiro: -800 }, resultado: 'O outro motorista aceitou um acordo e ficou tudo bem.',
        falha: { efeitos: { dinheiro: -6000, felicidade: -4 }, resultado: 'O outro motorista pediu bem mais do que o combinado.' },
      },
    ],
  },

  /* ---------- PETS ---------- */
  {
    id: 'pet-doente', min: 10, max: 95, condicao: s => (s.pets || []).length > 0,
    texto: s => `${s.pets[0].nome} amanheceu quieto e sem vontade de comer.`,
    escolhas: [
      { label: 'Levar ao veterinário', efeitos: { dinheiro: -500 }, resultado: 'Era só uma virose, e ele se recuperou rápido.' },
      {
        label: 'Esperar passar', chance: 0.5, efeitos: {}, resultado: 'Ele melhorou sozinho depois de um dia.',
        falha: { efeitos: { dinheiro: -1500, felicidade: -4 }, resultado: 'Ele piorou e precisou de um tratamento mais caro.' },
      },
    ],
  },

  /* ---------- CARREIRA ---------- */
  {
    id: 'proposta-de-headhunter', min: 24, max: 58, condicao: s => empregadoAtivo(s),
    texto: 'Um headhunter ofereceu uma vaga em outra empresa, com salário maior.',
    escolhas: [
      {
        label: 'Aceitar a proposta', efeitos: { felicidade: 7 },
        set: s => ({ salario: Math.round(s.salario * 1.2), carreira: { ...s.carreira, anos: 0, desempenho: 55 } }),
        resultado: 'Você mudou de empresa com um aumento de 20%.',
      },
      { label: 'Recusar', efeitos: { felicidade: 1 }, resultado: 'Você preferiu ficar onde está.' },
    ],
  },

  /* ---------- FÉ E COMUNIDADE ---------- */
  {
    id: 'convite-da-comunidade', min: 16, max: 80, condicao: s => !s.religiao,
    texto: 'Um colega convidou você para um encontro da comunidade dele.',
    escolhas: [
      { label: 'Ir conhecer', efeitos: { felicidade: 3, inteligencia: 1 }, resultado: 'Você foi, conheceu gente nova e saiu com boas conversas.' },
      { label: 'Agradecer e recusar', efeitos: {}, resultado: 'Você agradeceu o convite com educação.' },
    ],
  },
  {
    id: 'momento-de-duvida', min: 18, max: 85, condicao: s => temCaminho(s),
    texto: 'Você passa por um período de dúvidas sobre as suas crenças e valores.',
    escolhas: [
      { label: 'Conversar com alguém de confiança', efeitos: { felicidade: 3 }, set: s => ajustarFe(s, 4), resultado: 'A conversa ajudou a organizar os pensamentos.' },
      { label: 'Estudar e refletir com calma', efeitos: { inteligencia: 3 }, resultado: 'Você saiu da fase mais seguro sobre o que pensa.' },
      { label: 'Deixar o tempo passar', efeitos: { felicidade: -2 }, resultado: 'As dúvidas ficaram por mais algum tempo.' },
    ],
  },
  {
    id: 'campanha-solidaria', min: 14, max: 90, condicao: s => temCaminho(s) && (s.fe || 0) >= 30,
    texto: 'A sua comunidade organizou uma campanha de doações.',
    escolhas: [
      { label: 'Participar', efeitos: { dinheiro: -200, felicidade: 5 }, set: s => ajustarFe(s, 4), resultado: 'Foram arrecadadas muitas doações, e você ajudou a entregar.' },
      { label: 'Só acompanhar', efeitos: {}, resultado: 'Você acompanhou de longe.' },
    ],
  },

  /* ---------- POLÍTICA ---------- */
  {
    id: 'convite-para-a-politica', min: 20, max: 55, unico: true, condicao: s => !s.politica && s.fama >= 15,
    texto: 'Moradores do bairro pedem que você se candidate a vereador.',
    escolhas: [
      {
        label: 'Aceitar o desafio', efeitos: { felicidade: 4 },
        set: { politica: { cargo: -1, emExercicio: false, anos: 0, popularidade: 25, mandatos: 0 } },
        resultado: 'Você se filiou a um partido com o apoio dos moradores.',
      },
      { label: 'Agradecer e recusar', efeitos: {}, resultado: 'Você preferiu seguir a vida longe da política.' },
    ],
  },
  {
    id: 'escandalo-no-gabinete', min: 21, max: 80, condicao: s => noCargo(s),
    texto: 'Uma reportagem acusa alguém do seu gabinete de irregularidades.',
    escolhas: [
      { label: 'Pedir investigação e afastar o envolvido', efeitos: { felicidade: -2 }, set: s => ajustarPopularidade(s, -2), resultado: 'A transparência acalmou a situação.' },
      {
        label: 'Negar tudo e atacar a imprensa', chance: 0.45, efeitos: { fama: 3 }, resultado: 'O assunto esfriou.',
        falha: { efeitos: { felicidade: -8, fama: -10 }, set: s => ajustarPopularidade(s, -20), resultado: 'O escândalo cresceu e a sua popularidade despencou.' },
      },
    ],
  },
];

const FRASES_ANO_TRANQUILO = [
  'Foi um ano tranquilo.',
  'Nada de especial aconteceu.',
  'O tempo passou sem grandes novidades.',
  'Um ano de rotina e café.',
];

const CAUSAS_JOVEM = ['um acidente de trânsito', 'complicações de uma infecção', 'um mal súbito'];
const CAUSAS_IDOSO = ['causas naturais, dormindo tranquilo', 'complicações cardíacas', 'insuficiência respiratória', 'idade avançada'];