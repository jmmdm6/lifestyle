/*
  ATIVIDADES
  -----------
  Ações que o jogador escolhe no menu, no ano atual. Cada atividade usa o mesmo
  formato das escolhas de eventos: efeitos, set, resultado, chance e falha.
  Cada atividade só pode ser feita uma vez por ano.

  Campos extras:
    categoria      agrupa as atividades no menu (mantenha as do mesmo grupo juntas)
    nome / desc    texto do botão e uma linha de apoio
    min / max      faixa de idade
    condicao       (estado) => true/false
    indisponivel   (estado) => texto do motivo, ou null se pode usar
    resultado      texto ou (estado) => texto
*/

// Está na escola ou na faculdade
const estudando = s => s.idade >= 6 && (s.idade <= 17 || (s.trilha === 'faculdade' && s.idade <= 21));

// Emoji de cada grupo do menu (o texto do grupo vem do campo "categoria" de cada ação)
const ICONE_GRUPO = {
  'Corpo e esporte': '💪', 'Mente': '🧠', 'Estudos': '📚', 'Vida social': '🥳', 'Fama': '🌟',
  'Redes sociais': '📲', 'Conhecer pessoas': '🤝', 'iPhone (iOS)': '🍎', 'Android': '🤖',
  'Adotar um pet': '🐾', 'No Brasil': '🏖️', 'América Latina': '🌎', 'Europa': '🏰', 'América do Norte': '🗽', 'Ásia': '🏯', 'África e Oceania': '🌍', 'Prática': '🙏', 'Começar': '🚩', 'Popularidade': '📣', 'No cargo': '🏛️', 'Eleições': '🗳️', 'Desempenho': '📊', 'Crescimento': '🪜', 'Formação': '🎓', 'Desemprego': '🔍', 'Mudar de carreira': '🔄', 'Crimes': '🕵️', 'Na prisão': '⛓️', 'Notebooks': '💻', 'PCs de mesa': '🖥️', 'Para comprar todo ano': '🔁', 'Compras únicas': '🎁',
};

const ATIVIDADES = [
  /* ---------- CORPO E ESPORTE ---------- */
  {
    id: 'academia', categoria: 'Corpo e esporte', nome: 'Ir à academia', desc: 'R$ 600 por ano', min: 14, max: 80,
    efeitos: { saude: 5, aparencia: 4, dinheiro: -600 },
    set: s => ({ treinos: (s.treinos || 0) + 1 }),
    resultado: 'Você treinou firme e já percebe a diferença no espelho.',
  },
  {
    id: 'jogar-bola', categoria: 'Corpo e esporte', nome: 'Jogar bola com os amigos', desc: 'Pode virar carreira', min: 6, max: 60, chance: 0.9,
    efeitos: { saude: 3, felicidade: 5 },
    set: s => ({ bola: (s.bola || 0) + 1 }),
    resultado: 'Pelada no campinho: suor, risada e um golaço.',
    falha: {
      efeitos: { saude: -8, felicidade: 2 }, set: s => ({ bola: (s.bola || 0) + 1 }),
      resultado: 'Você torceu o tornozelo, mas ainda riu da jogada.',
    },
  },
  {
    id: 'artes-marciais', categoria: 'Corpo e esporte', nome: 'Treinar artes marciais', desc: 'R$ 800 por ano', min: 8, max: 70,
    efeitos: { saude: 4, aparencia: 2, felicidade: 3, dinheiro: -800 },
    set: s => ({ marciais: (s.marciais || 0) + 1 }),
    resultado: s => (s.marciais === 8 ? 'Você conquistou a faixa preta!' : 'Você aprendeu golpes novos e ganhou disciplina.'),
  },
  {
    id: 'caminhar', categoria: 'Corpo e esporte', nome: 'Caminhar', desc: 'De graça', min: 3, max: 95,
    efeitos: { saude: 3, felicidade: 2 }, resultado: 'Uma caminhada tranquila clareou a cabeça.',
  },
  {
    id: 'corrida', categoria: 'Corpo e esporte', nome: 'Correr na orla', desc: 'De graça', min: 10, max: 70,
    efeitos: { saude: 4, felicidade: 2 }, resultado: 'Você correu até o pôr do sol.',
  },
  {
    id: 'dieta', categoria: 'Corpo e esporte', nome: 'Cuidar da alimentação', desc: 'R$ 300 por ano', min: 16, max: 85,
    efeitos: { saude: 3, aparencia: 2, dinheiro: -300 }, resultado: 'Mais comida de verdade e menos besteira.',
  },

  /* ---------- MENTE ---------- */
  {
    id: 'ler-livro', categoria: 'Mente', nome: 'Ler um livro', desc: 'De graça', min: 7, max: 95,
    efeitos: { inteligencia: 3, felicidade: 1 }, resultado: 'Você se perdeu numa história boa.',
  },
  {
    id: 'meditar', categoria: 'Mente', nome: 'Meditar', desc: 'De graça', min: 10, max: 95,
    efeitos: { felicidade: 4, saude: 2 },
    set: s => ({ meditacoes: (s.meditacoes || 0) + 1 }),
    resultado: 'Você respirou fundo e encontrou um pouco de calma.',
  },
  {
    id: 'treinar-memoria', categoria: 'Mente', nome: 'Treinar a memória', desc: 'Jogos e exercícios mentais', min: 8, max: 95,
    efeitos: { inteligencia: 3 }, resultado: 'Você treinou a memória com jogos e exercícios.',
  },
  {
    id: 'teste-qi', categoria: 'Mente', nome: 'Fazer um teste de QI', desc: 'Veja como você se sai', min: 10, max: 90,
    efeitos: { inteligencia: 1 },
    resultado: s => `Você fez um teste de QI e o resultado foi ${Math.round(70 + s.inteligencia * 0.55 + Math.random() * 8)}.`,
  },

  /* ---------- ESTUDOS ---------- */
  {
    id: 'estudar', categoria: 'Estudos', nome: 'Estudar para as provas', desc: 'Sobem as notas', min: 6, max: 21, condicao: estudando,
    efeitos: { notas: 8, inteligencia: 2, felicidade: -2 }, resultado: 'Você abriu o caderno e deu o gás nos estudos.',
  },
  {
    id: 'matar-aula', categoria: 'Estudos', nome: 'Matar aula', desc: 'Arriscado', min: 10, max: 21, condicao: estudando, chance: 0.6,
    efeitos: { felicidade: 6, notas: -5 }, resultado: 'Ninguém percebeu e você aproveitou o dia.',
    falha: { efeitos: { felicidade: -6, notas: -8 }, resultado: 'Chamaram seus pais e você ficou de castigo.' },
  },
  {
    id: 'cursinho', categoria: 'Estudos', nome: 'Fazer cursinho pré-vestibular', desc: 'R$ 1.500 por ano', min: 16, max: 18,
    efeitos: { inteligencia: 6, notas: 4, dinheiro: -1500, felicidade: -2 }, resultado: 'Você revisou toda a matéria com calma.',
  },
  {
    id: 'estagio', categoria: 'Estudos', nome: 'Procurar estágio', desc: 'Só na faculdade', min: 19, max: 21,
    condicao: s => s.trilha === 'faculdade' && !s.salario, chance: 0.5,
    efeitos: { felicidade: 5 }, set: { profissao: 'Estagiário', salario: 12000 },
    resultado: 'Você foi chamado para um estágio na sua área.',
    falha: { efeitos: { felicidade: -3 }, resultado: 'Mandou currículo para dezenas de vagas e ninguém respondeu.' },
  },

  /* ---------- VIDA SOCIAL ---------- */
  {
    id: 'sair-amigos', categoria: 'Vida social', nome: 'Sair com os amigos', desc: 'R$ 150', min: 12, max: 80,
    efeitos: { felicidade: 5, dinheiro: -150 }, resultado: 'Noite de risada e conversa fiada.',
  },
  {
    id: 'voluntariado', categoria: 'Vida social', nome: 'Fazer trabalho voluntário', desc: 'De graça', min: 14, max: 85,
    efeitos: { felicidade: 4, inteligencia: 1 }, resultado: 'Ajudar os outros fez bem para você também.',
  },

  /* ---------- FAMA (aparece junto com as redes sociais) ---------- */
  {
    id: 'gravar-musica', categoria: 'Fama', nome: 'Gravar uma música', desc: 'R$ 1.000 de estúdio', min: 14, max: 60, chance: 0.25,
    efeitos: { fama: 10, felicidade: 8, dinheiro: -1000 }, resultado: 'A música tocou em playlists e rádios locais.',
    falha: { efeitos: { felicidade: -4, dinheiro: -1000 }, resultado: 'A música não chamou atenção.' },
  },
  {
    id: 'teste-novela', categoria: 'Fama', nome: 'Fazer teste para novela', desc: 'Difícil, mas rende fama', min: 16, max: 60,
    condicao: s => !s.famoso, chance: s => 0.08 + s.aparencia / 300 + s.fama / 300,
    efeitos: { fama: 15, felicidade: 10 }, set: s => ({ profissao: 'Ator', salario: 60000, famoso: true, carreira: null, ...deixarCargo(s) }),
    resultado: 'Você foi aprovado e começou a gravar uma novela.',
    falha: { efeitos: { felicidade: -4 }, resultado: 'Você não passou no teste, mas ganhou experiência.' },
  },
];

/* ---------- REDES SOCIAIS ---------- */
// Soma seguidores: base aleatória + bônus proporcional à fama
const seg = (base, porFama = 0) => s => ({ seguidores: (s.seguidores || 0) + Math.round(base * (0.5 + Math.random()) + s.fama * porFama) });

const REDES = [
  {
    id: 'postar-foto', categoria: 'Redes sociais', nome: 'Postar uma foto', desc: 'Pode viralizar', min: 10, max: 80, chance: s => 0.12 + bonusCamera(s) / 200,
    efeitos: { fama: 5, felicidade: 6 }, set: seg(3000, 60), resultado: 'A foto viralizou e o perfil encheu de gente nova!',
    falha: { efeitos: { felicidade: 2 }, set: seg(60, 5), resultado: 'A foto rendeu alguns likes.' },
  },
  {
    id: 'postar-video', categoria: 'Redes sociais', nome: 'Postar um vídeo', desc: 'Quanto mais fama, mais chance', min: 12, max: 70,
    chance: s => 0.3 + s.aparencia / 200 + s.fama / 200 + bonusCamera(s) / 100,
    efeitos: { fama: 6, felicidade: 4 }, set: seg(400, 40), resultado: 'O vídeo bombou e seus seguidores aumentaram.',
    falha: { efeitos: { fama: 1, felicidade: -3 }, set: seg(30, 3), resultado: 'Quase ninguém viu o vídeo.' },
  },
  {
    id: 'live', categoria: 'Redes sociais', nome: 'Fazer uma live', desc: 'Mais fama dá mais audiência', min: 14, max: 70,
    chance: s => 0.4 + s.fama / 150 + bonusCamera(s) / 200,
    efeitos: { fama: 4, felicidade: 3 }, set: seg(250, 30), resultado: 'A live teve boa audiência e muitos comentários.',
    falha: { efeitos: { felicidade: -2 }, resultado: 'A live ficou vazia, com meia dúzia de pessoas.' },
  },
  {
    id: 'publi', categoria: 'Redes sociais', nome: 'Fazer uma publi', desc: 'Precisa de 10 mil seguidores', min: 16, max: 70,
    condicao: s => (s.seguidores || 0) >= 10000,
    efeitos: { dinheiro: 3000, fama: 1 }, resultado: 'A marca pagou bem pela divulgação.',
  },
  {
    id: 'comprar-seguidores', categoria: 'Redes sociais', nome: 'Comprar seguidores', desc: 'R$ 500 e arriscado', min: 14, max: 70, chance: 0.3,
    efeitos: { dinheiro: -500 }, set: seg(2000), resultado: 'Os números subiram, mas ninguém interage.',
    falha: { efeitos: { dinheiro: -500, fama: -5, felicidade: -6 }, resultado: 'O perfil foi suspenso por comprar seguidores.' },
  },
  {
    id: 'rolar-feed', categoria: 'Redes sociais', nome: 'Passar o dia rolando o feed', desc: 'Prazer rápido, mas cobra o preço', min: 10, max: 90,
    efeitos: { felicidade: 2, saude: -1, inteligencia: -1 }, resultado: 'O tempo voou e você nem viu.',
  },
];