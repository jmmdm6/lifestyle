/*
  EVENTOS EXTRAS: CADEIAS E MAIS SITUAÇÕES
  ------------------------------------------
  Aqui ficam eventos que dependem uns dos outros. Uma escolha pode:
    marca: 'nome'                       guardar a decisão (consulte com temMarca(s, 'nome'))
    agenda: { id: 'outro-evento', em: [min, max] }   marcar uma consequência para daqui a min a max anos
  O evento agendado leva "encadeado: true", para não aparecer sozinho no sorteio.
  O primeiro evento da cadeia leva "peso: 4", para aparecer mais no sorteio (o padrão é 1).
  Se as condições do evento agendado não valerem mais (alguém morreu, mudou de emprego...),
  ele espera até 3 anos e depois some.
*/

const temMarca = (s, nome) => (s.marcas || []).includes(nome);
const amigosDe = s => s.pessoas.filter(p => p.tipo === 'amigo');
const pessoaDoTipo = (s, tipo) => s.pessoas.find(p => p.tipo === tipo);
const ajustarPais = (s, delta) => s.pessoas.map(p => (['mae', 'pai'].includes(p.tipo) ? { ...p, relacao: Math.max(0, Math.min(100, p.relacao + delta)) } : p));
const novoIdImovel = () => `i${Date.now().toString(36)}${entre(0, 9999)}`;

EVENTOS.push(
  /* ===== CADEIA: O EMPRÉSTIMO ===== */
  {
    id: 'amigo-pede-emprestimo', peso: 4, min: 22, max: 60, unico: true, condicao: s => amigosDe(s).length > 0 && s.dinheiro >= 6000,
    texto: s => `${amigosDe(s)[0].nome} pediu R$ 5.000 emprestados e jurou que devolve logo.`,
    escolhas: [
      {
        label: 'Emprestar o dinheiro', efeitos: { dinheiro: -5000, felicidade: 2 }, marca: 'emprestou',
        set: s => ({ emprestouPara: amigosDe(s)[0].id }), agenda: { id: 'amigo-devolve', em: [2, 3] },
        resultado: 'Você fez a transferência e ele agradeceu muito.',
      },
      {
        label: 'Dizer que não dá', efeitos: { felicidade: -2 }, set: s => ({ pessoas: mudarRel(s, amigosDe(s)[0].id, -15) }),
        resultado: 'Ele disse que entendia, mas a conversa esfriou.',
      },
    ],
  },
  {
    id: 'amigo-devolve', encadeado: true, condicao: s => temMarca(s, 'emprestou'),
    texto: s => `${(s.pessoas.find(p => p.id === s.emprestouPara) || { nome: 'O seu amigo' }).nome} apareceu para falar do dinheiro que pegou emprestado.`,
    escolhas: [
      {
        label: 'Ouvir o que ele tem a dizer', chance: 0.6, efeitos: { dinheiro: 5000, felicidade: 5 },
        set: s => ({ pessoas: mudarRel(s, s.emprestouPara, 15) }),
        resultado: 'Ele devolveu tudo, com um agradecimento sincero e um almoço por conta dele.',
        falha: {
          efeitos: { felicidade: -6 }, set: s => ({ pessoas: s.pessoas.filter(p => p.id !== s.emprestouPara) }),
          resultado: 'Ele deu uma desculpa atrás da outra e depois parou de atender. A amizade acabou.',
        },
      },
    ],
  },

  /* ===== CADEIA: O PROJETO ARRISCADO ===== */
  {
    id: 'projeto-arriscado', peso: 4, min: 24, max: 58, unico: true, condicao: s => empregadoAtivo(s) && s.carreira.desempenho >= 40,
    texto: 'O seu chefe quer que você lidere um projeto importante, mas arriscado.',
    escolhas: [
      {
        label: 'Aceitar o projeto', efeitos: { felicidade: -2, saude: -2 }, agenda: { id: 'projeto-resultado', em: [1, 2] },
        resultado: 'Você topou, e a pressão começou no mesmo dia.',
      },
      {
        label: 'Recusar, é arriscado demais', efeitos: { felicidade: 1 }, set: s => ({ carreira: ajustarDesempenho(s.carreira, -5) }),
        resultado: 'Você preferiu não se arriscar, e o chefe anotou isso.',
      },
    ],
  },
  {
    id: 'projeto-resultado', encadeado: true, condicao: s => empregadoAtivo(s),
    texto: 'O projeto que você liderou chegou ao fim. Hora de saber como foi.',
    escolhas: [
      {
        label: 'Apresentar os resultados', chance: s => 0.35 + s.carreira.desempenho / 200, efeitos: { felicidade: 10, fama: 2 },
        set: s => ({ salario: Math.round(s.salario * 1.1), carreira: ajustarDesempenho(s.carreira, 15) }),
        resultado: 'Deu certo! A diretoria elogiou o trabalho e você ganhou um aumento.',
        falha: {
          efeitos: { felicidade: -8 }, set: s => ({ carreira: ajustarDesempenho(s.carreira, -15) }),
          resultado: 'O projeto não entregou o que prometia, e você assumiu a responsabilidade.',
        },
      },
    ],
  },

  /* ===== CADEIA: A CASA ANTIGA ===== */
  {
    id: 'casa-antiga-a-venda', peso: 4, min: 28, max: 60, unico: true, condicao: s => s.dinheiro >= 130000 && s.imoveis.length < 5,
    texto: 'Uma casa antiga, precisando de reforma, está à venda por R$ 120.000, bem abaixo do que vale na região.',
    escolhas: [
      {
        label: 'Comprar a casa', efeitos: { dinheiro: -120000, felicidade: 4 },
        set: s => ({ imoveis: [...s.imoveis, { id: novoIdImovel(), tipo: 'casa', nome: 'Casa antiga', valor: 150000, saldo: 0, parcela: 0, anos: 0, uso: moroEmImovelProprio(s) ? 'vazio' : 'moro' }] }),
        agenda: { id: 'casa-antiga-reforma', em: [1, 2] }, resultado: 'Você comprou a casa. Dá para ver o tanto de trabalho que ela pede.',
      },
      { label: 'Deixar passar', efeitos: {}, resultado: 'Você preferiu não se meter em obra.' },
    ],
  },
  {
    id: 'casa-antiga-reforma', encadeado: true, condicao: s => s.imoveis.some(i => i.nome === 'Casa antiga'),
    texto: 'A casa antiga precisa de uma reforma séria: telhado, fiação e encanamento.',
    escolhas: [
      {
        label: 'Reformar tudo (R$ 40.000)', se: s => s.dinheiro >= 40000, efeitos: { dinheiro: -40000, felicidade: 6 },
        set: s => ({ imoveis: s.imoveis.map(i => (i.nome === 'Casa antiga' ? { ...i, nome: 'Casa reformada', valor: i.valor + 110000 } : i)) }),
        resultado: 'A reforma ficou linda e a casa valorizou muito.',
      },
      {
        label: 'Vender como está', efeitos: { felicidade: 2 },
        set: s => ({ imoveis: s.imoveis.filter(i => i.nome !== 'Casa antiga'), dinheiro: s.dinheiro + 150000 }),
        resultado: 'Você vendeu com lucro, sem encarar a obra.',
      },
      {
        label: 'Deixar do jeito que está', efeitos: { felicidade: -3 },
        set: s => ({ imoveis: s.imoveis.map(i => (i.nome === 'Casa antiga' ? { ...i, valor: Math.max(60000, i.valor - 20000) } : i)) }),
        resultado: 'Sem cuidado, a casa foi se estragando e perdendo valor.',
      },
    ],
  },

  /* ===== CADEIA: AS CARTAS ANTIGAS ===== */
  {
    id: 'cartas-antigas', peso: 4, min: 25, max: 60, unico: true, condicao: s => !!(pessoaDoTipo(s, 'mae') || pessoaDoTipo(s, 'pai')),
    texto: 'Arrumando uma gaveta velha, você achou cartas que revelam um segredo antigo da sua família.',
    escolhas: [
      { label: 'Conversar com os seus pais', efeitos: { felicidade: -2 }, agenda: { id: 'cartas-conversa', em: [0, 1] }, resultado: 'Você chamou seus pais para uma conversa séria.' },
      { label: 'Guardar para si', efeitos: { felicidade: -3 }, marca: 'guardou-segredo', agenda: { id: 'cartas-peso', em: [3, 5] }, resultado: 'Você guardou as cartas de volta, mas não esqueceu delas.' },
    ],
  },
  {
    id: 'cartas-conversa', encadeado: true, condicao: s => !!(pessoaDoTipo(s, 'mae') || pessoaDoTipo(s, 'pai')),
    texto: 'Os seus pais decidiram contar a história toda, depois de tantos anos.',
    escolhas: [
      { label: 'Ouvir com calma', efeitos: { felicidade: 4 }, set: s => ({ pessoas: ajustarPais(s, 15) }), resultado: 'Foi difícil de ouvir, mas a conversa aproximou vocês.' },
      { label: 'Sair irritado', efeitos: { felicidade: -4 }, set: s => ({ pessoas: ajustarPais(s, -12) }), resultado: 'Você saiu batendo a porta, e levou um tempo para vocês se falarem de novo.' },
    ],
  },
  {
    id: 'cartas-peso', encadeado: true, condicao: s => temMarca(s, 'guardou-segredo'),
    texto: 'O segredo das cartas ainda pesa. Você sente que chegou a hora de decidir o que fazer com ele.',
    escolhas: [
      { label: 'Contar para a família', efeitos: { felicidade: 2 }, set: s => ({ pessoas: ajustarPais(s, 6) }), resultado: 'Falar em voz alta tirou um peso do peito, e todos acabaram se entendendo.' },
      { label: 'Continuar guardando', efeitos: { felicidade: -2 }, resultado: 'Você seguiu em silêncio, e o assunto ficou preso na garganta.' },
    ],
  },

  /* ===== CADEIA: O ANTIGO AMOR ===== */
  {
    id: 'antigo-amor-solteiro', peso: 4, min: 28, max: 55, unico: true, condicao: s => !s.casado && !s.pessoas.some(p => p.tipo === 'namorado' || p.tipo === 'conjuge'),
    texto: 'Um antigo amor da juventude te chamou nas redes sociais.',
    escolhas: [
      {
        label: 'Marcar um café', chance: 0.5, efeitos: { felicidade: 8 },
        set: s => ({ pessoas: [...s.pessoas, criarPessoa('namorado', s, { relacao: entre(60, 85) })] }),
        resultado: s => `Vocês conversaram por horas e voltaram a se ver. Agora você namora ${s.pessoas[s.pessoas.length - 1].nome}.`,
        falha: { efeitos: { felicidade: -4 }, resultado: 'O encontro foi estranho, e ficou só nisso.' },
      },
      { label: 'Deixar no vácuo', efeitos: {}, resultado: 'Você deixou a mensagem sem resposta.' },
    ],
  },
  {
    id: 'antigo-amor-casado', peso: 4, min: 28, max: 55, unico: true, condicao: s => s.casado,
    texto: 'Um antigo amor da juventude reapareceu e mandou mensagem.',
    escolhas: [
      { label: 'Responder e matar a saudade', efeitos: { felicidade: 3 }, marca: 'flerte', agenda: { id: 'flerte-descoberto', em: [1, 2] }, resultado: 'A conversa foi boa demais, e continuou nos dias seguintes.' },
      { label: 'Ignorar a mensagem', efeitos: { felicidade: 1 }, resultado: 'Você apagou a mensagem e seguiu a vida.' },
    ],
  },
  {
    id: 'flerte-descoberto', encadeado: true, condicao: s => s.casado && temMarca(s, 'flerte'),
    texto: 'O seu cônjuge viu as mensagens antigas no seu celular.',
    escolhas: [
      {
        label: 'Ser sincero e pedir desculpas', chance: 0.6, efeitos: { felicidade: -2 },
        set: s => ({ pessoas: s.pessoas.map(p => (p.tipo === 'conjuge' ? { ...p, relacao: Math.max(0, p.relacao - 10) } : p)) }),
        resultado: 'Foi uma conversa dura, mas vocês decidiram seguir juntos.',
        falha: {
          efeitos: { felicidade: -10, dinheiro: -6000 }, set: s => ({ casado: false, pessoas: s.pessoas.filter(p => p.tipo !== 'conjuge') }),
          resultado: 'A confiança acabou e o casamento terminou.',
        },
      },
    ],
  },

  /* ===== CADEIA: O BOLÃO ===== */
  {
    id: 'bolao-do-trabalho', peso: 4, min: 20, max: 65, unico: true, condicao: s => empregadoAtivo(s),
    texto: 'Os seus colegas organizaram um bolão da loteria. A cota custa R$ 50.',
    escolhas: [
      { label: 'Entrar no bolão', efeitos: { dinheiro: -50 }, marca: 'entrou-bolao', agenda: { id: 'bolao-resultado', em: [1, 1] }, resultado: 'Você pagou a cota e ficou torcendo.' },
      { label: 'Ficar de fora', efeitos: {}, marca: 'fora-do-bolao', agenda: { id: 'bolao-sem-voce', em: [1, 1] }, resultado: 'Você achou que era jogar dinheiro fora.' },
    ],
  },
  {
    id: 'bolao-resultado', encadeado: true, condicao: s => temMarca(s, 'entrou-bolao'),
    texto: 'Saiu o resultado do bolão em que você entrou.',
    escolhas: [
      {
        label: 'Conferir os números', chance: 0.04, efeitos: { dinheiro: 60000, felicidade: 15 }, resultado: 'O bolão ganhou! A sua parte foi de R$ 60.000.',
        falha: { efeitos: { felicidade: -1 }, resultado: 'Os números não saíram, como quase sempre.' },
      },
    ],
  },
  {
    id: 'bolao-sem-voce', encadeado: true, condicao: s => temMarca(s, 'fora-do-bolao'),
    texto: 'Saiu o resultado do bolão dos seus colegas, aquele em que você não entrou.',
    escolhas: [
      {
        label: 'Perguntar como foi', chance: 0.03, efeitos: { felicidade: -12 }, resultado: 'O bolão ganhou, e você ficou de fora. Seus colegas estão pedindo demissão.',
        falha: { efeitos: { felicidade: 1 }, resultado: 'Ninguém ganhou nada, e você respirou aliviado.' },
      },
    ],
  },

  /* ===== CADEIA: O INGLÊS ===== */
  {
    id: 'curso-de-ingles', peso: 4, min: 18, max: 45, unico: true, condicao: s => s.dinheiro >= 3000,
    texto: 'Um curso de inglês intensivo está com matrícula aberta, por R$ 3.000.',
    escolhas: [
      { label: 'Fazer o curso', efeitos: { dinheiro: -3000, inteligencia: 4 }, marca: 'ingles', agenda: { id: 'proposta-exterior', em: [2, 4] }, resultado: 'Foram meses puxados, mas você terminou o curso falando bem.' },
      { label: 'Deixar para depois', efeitos: {}, resultado: 'Você achou que não era o momento.' },
    ],
  },
  {
    id: 'proposta-exterior', encadeado: true, condicao: s => temMarca(s, 'ingles') && empregadoAtivo(s),
    texto: 'Uma empresa estrangeira viu o seu perfil e propôs uma vaga com um salário bem maior.',
    escolhas: [
      {
        label: 'Aceitar a proposta', efeitos: { felicidade: 6, inteligencia: 2 },
        set: s => ({ salario: Math.round(s.salario * 1.4), carreira: { ...s.carreira, anos: 0, desempenho: 55 } }),
        resultado: 'Você aceitou. O trabalho é remoto e o salário subiu bastante.',
      },
      { label: 'Ficar onde está', efeitos: { felicidade: -1 }, resultado: 'Você ficou com a dúvida de como teria sido.' },
    ],
  },

  /* ===== CADEIA: A DOR PERSISTENTE ===== */
  {
    id: 'dor-persistente', peso: 4, min: 38, max: 75, unico: true,
    texto: 'Uma dor que vai e volta no peito faz você pensar em procurar um médico.',
    escolhas: [
      { label: 'Fazer os exames agora (R$ 1.200)', se: s => s.dinheiro >= 1200, efeitos: { dinheiro: -1200, saude: 3 }, resultado: 'Os exames mostraram um problema leve, que se resolve com remédio e hábitos novos.' },
      { label: 'Deixar para depois', efeitos: {}, marca: 'ignorou-dor', agenda: { id: 'dor-piorou', em: [1, 3] }, resultado: 'Você achou que passava sozinho.' },
    ],
  },
  {
    id: 'dor-piorou', encadeado: true, condicao: s => temMarca(s, 'ignorou-dor'),
    texto: 'A dor voltou bem mais forte, e você acabou no pronto-socorro.',
    escolhas: [
      { label: 'Seguir o tratamento', efeitos: { saude: -10, dinheiro: -12000, felicidade: -5 }, resultado: 'Você ficou internado alguns dias. Agora está sob controle, mas o susto foi grande.' },
    ],
  },

  /* ===== CADEIA: O PET QUE FUGIU ===== */
  {
    id: 'pet-fugiu', peso: 4, min: 12, max: 90, unico: true, condicao: s => (s.pets || []).length > 0,
    texto: s => `${s.pets[0].nome} saiu correndo pelo portão e sumiu.`,
    escolhas: [
      {
        label: 'Procurar pelas ruas e colar cartazes (R$ 200)', efeitos: { dinheiro: -200 }, marca: 'procurou-pet',
        set: s => ({ petFugiu: s.pets[0].id }), agenda: { id: 'pet-resultado', em: [0, 0] }, resultado: 'Você rodou o bairro inteiro e deixou cartazes em todo canto.',
      },
      {
        label: 'Esperar que ele volte sozinho', efeitos: { felicidade: -3 },
        set: s => ({ petFugiu: s.pets[0].id }), agenda: { id: 'pet-resultado', em: [0, 0] }, resultado: 'Você deixou o portão aberto e ficou na janela.',
      },
    ],
  },
  
  {
    id: 'pet-resultado', encadeado: true, condicao: s => !!s.petFugiu && s.pets.some(p => p.id === s.petFugiu),
    texto: 'Chegou uma notícia sobre o seu pet que tinha sumido.',
    escolhas: [
      {
        label: 'Ver o que aconteceu', chance: s => (temMarca(s, 'procurou-pet') ? 0.8 : 0.4), efeitos: { felicidade: 10 },
        set: s => ({ petFugiu: null, pets: mudarRelPet(s, s.petFugiu, 10) }),
        resultado: 'Alguém encontrou ele a poucas quadras de casa. A volta foi só alegria.',
        falha: {
          efeitos: { felicidade: -10 }, set: s => ({ petFugiu: null, pets: s.pets.filter(p => p.id !== s.petFugiu) }),
          resultado: 'Ele nunca mais apareceu. Você ficou um bom tempo com a coleira na mão.',
        },
      },
    ],
  },

  /* ===== CADEIA: O VIZINHO BARULHENTO ===== */
  {
    id: 'vizinho-barulhento', peso: 4, min: 22, max: 70, unico: true,
    texto: 'O vizinho do andar de cima faz festa toda sexta-feira, e você não consegue dormir.',
    escolhas: [
      {
        label: 'Conversar com ele numa boa', chance: 0.6, efeitos: { felicidade: 3 }, resultado: 'Ele pediu desculpas e passou a baixar o som.',
        falha: { efeitos: { felicidade: -2 }, resultado: 'Ele ouviu, mas continuou do mesmo jeito.' },
      },
      { label: 'Chamar o síndico', efeitos: { felicidade: -1 }, marca: 'reclamou-vizinho', agenda: { id: 'vizinho-clima', em: [1, 2] }, resultado: 'O síndico mandou um aviso, e a festa parou por um tempo.' },
      { label: 'Aguentar quieto', efeitos: { saude: -2, felicidade: -3 }, resultado: 'Você tapou o ouvido com travesseiro e foi levando.' },
    ],
  },
  {
    id: 'vizinho-clima', encadeado: true, condicao: s => temMarca(s, 'reclamou-vizinho'),
    texto: 'O vizinho descobriu que foi você quem chamou o síndico, e agora te cumprimenta de cara fechada.',
    escolhas: [
      {
        label: 'Tentar fazer as pazes', chance: 0.5, efeitos: { felicidade: 4 }, resultado: 'Vocês conversaram, riram da situação e até tomaram um café.',
        falha: { efeitos: { felicidade: -3 }, resultado: 'Ele nem respondeu, e o clima ficou pesado.' },
      },
      { label: 'Fingir que nada aconteceu', efeitos: { felicidade: -1 }, resultado: 'Vocês seguiram se evitando no elevador.' },
    ],
  },

  /* ===== CADEIA: A HERANÇA DO TIO ===== */
  {
    id: 'heranca-do-tio', peso: 4, min: 30, max: 65, unico: true, condicao: s => s.imoveis.length < 5,
    texto: 'Um tio distante que você quase não conheceu faleceu e deixou para você uma casa velha, com dívidas de IPTU.',
    escolhas: [
      {
        label: 'Aceitar a herança', efeitos: { felicidade: 2 },
        set: s => ({ imoveis: [...s.imoveis, { id: novoIdImovel(), tipo: 'casa', nome: 'Casa do tio', valor: 90000, saldo: 30000, parcela: 4000, anos: 8, uso: 'vazio' }] }),
        agenda: { id: 'casa-do-tio-proposta', em: [1, 2] }, resultado: 'Você ficou com a casa e com as dívidas, que passou a pagar em parcelas.',
      },
      { label: 'Renunciar à herança', efeitos: {}, resultado: 'Você preferiu não ficar com as dívidas.' },
    ],
  },
  {
    id: 'casa-do-tio-proposta', encadeado: true, condicao: s => s.imoveis.some(i => i.nome === 'Casa do tio'),
    texto: 'Um vizinho da casa do seu tio quer comprar o terreno.',
    escolhas: [
      {
        label: 'Vender para ele', efeitos: { felicidade: 3 },
        set: s => {
          const casa = s.imoveis.find(i => i.nome === 'Casa do tio');
          return { imoveis: s.imoveis.filter(i => i.nome !== 'Casa do tio'), dinheiro: s.dinheiro + Math.round(casa.valor * 0.94) - casa.saldo };
        },
        resultado: 'Você vendeu, quitou a dívida e ainda sobrou um dinheiro.',
      },
      { label: 'Manter a casa', efeitos: {}, resultado: 'Você preferiu ficar com a casa da família.' },
    ],
  },

  /* ===== CADEIA: A SOCIEDADE ===== */
  {
    id: 'sociedade-com-amigo', peso: 4, min: 24, max: 55, unico: true, condicao: s => amigosDe(s).length > 0 && s.dinheiro >= 30000,
    texto: s => `${amigosDe(s)[0].nome} quer abrir uma lanchonete e te convidou para ser sócio, com R$ 30.000.`,
    escolhas: [
      {
        label: 'Entrar na sociedade', efeitos: { dinheiro: -30000, felicidade: 3 }, marca: 'socio',
        set: s => ({ sociedadeCom: amigosDe(s)[0].id }), agenda: { id: 'sociedade-resultado', em: [2, 3] }, resultado: 'Vocês fecharam o contrato e começaram a obra do ponto.',
      },
      { label: 'Recusar', efeitos: { felicidade: -1 }, resultado: 'Você preferiu não misturar amizade com dinheiro.' },
    ],
  },
  {
    id: 'sociedade-resultado', encadeado: true, condicao: s => temMarca(s, 'socio'),
    texto: 'Chegou a hora do balanço da lanchonete que você abriu com o seu amigo.',
    escolhas: [
      {
        label: 'Ver os números', chance: 0.5, efeitos: { dinheiro: 90000, felicidade: 8 }, resultado: 'A lanchonete deu certo, e vocês dividiram um bom lucro.',
        falha: {
          efeitos: { felicidade: -8, saude: -2 }, set: s => ({ pessoas: s.pessoas.filter(p => p.id !== s.sociedadeCom) }),
          resultado: 'A lanchonete fechou no vermelho, e a sociedade azedou a amizade.',
        },
      },
    ],
  },

  /* ===== EVENTOS SOLTOS: INFÂNCIA ===== */
  {
    id: 'primeira-bicicleta', min: 6, max: 9, unico: true,
    texto: 'Você ganhou uma bicicleta e quer aprender a andar sem as rodinhas ainda hoje.',
    escolhas: [
      { label: 'Tentar sozinho', chance: 0.6, efeitos: { felicidade: 8 }, resultado: 'Foi um tombo atrás do outro, até que você pegou o jeito.', falha: { efeitos: { saude: -5, felicidade: 1 }, resultado: 'Você ralou o joelho inteiro, mas continuou tentando.' } },
      { label: 'Esperar o seu pai ou a sua mãe ajudar', efeitos: { felicidade: 4 }, set: s => ({ pessoas: ajustarPais(s, 5) }), resultado: 'Foi uma tarde linda, com alguém segurando o banco atrás de você.' },
    ],
  },
  {
    id: 'colega-novo-na-turma', min: 5, max: 10, condicao: s => amigosDe(s).length < 6,
    texto: 'Um colega novo chegou à turma e está sozinho no recreio.',
    escolhas: [
      {
        label: 'Chamar para brincar', efeitos: { felicidade: 5 }, set: s => ({ pessoas: [...s.pessoas, criarPessoa('amigo', s, { relacao: entre(50, 70) })] }),
        resultado: s => `Vocês brincaram de pega-pega, e ${s.pessoas[s.pessoas.length - 1].nome} virou seu amigo.`,
      },
      { label: 'Ficar na sua', efeitos: { felicidade: -1 }, resultado: 'Você ficou com o seu grupo, e o colega seguiu sozinho.' },
    ],
  },
  { id: 'ferias-na-casa-dos-avos', min: 4, max: 12, texto: 'Você passou as férias na casa dos seus avós, no interior.', efeitos: { felicidade: 8, saude: 2 } },
  { id: 'ralou-brincando', min: 4, max: 11, texto: 'Você caiu da escada do parquinho e ralou os dois cotovelos.', efeitos: { saude: -4, felicidade: -1 } },

  /* ===== EVENTOS SOLTOS: JUVENTUDE ===== */
  {
    id: 'habilitacao', min: 18, max: 22, unico: true,
    texto: 'Chegou a hora de tirar a carteira de motorista, que custa R$ 3.000.',
    escolhas: [
      { label: 'Tirar agora', se: s => s.dinheiro >= 3000, efeitos: { dinheiro: -3000, felicidade: 6 }, marca: 'habilitado', resultado: 'Você passou na prova de rua de primeira.' },
      { label: 'Deixar para depois', efeitos: {}, resultado: 'Você preferiu esperar uma época mais folgada.' },
    ],
  },
  {
    id: 'trote', min: 18, max: 19, unico: true, condicao: s => s.trilha === 'faculdade',
    texto: 'Os veteranos organizaram o trote dos calouros.',
    escolhas: [
      { label: 'Participar', efeitos: { felicidade: 5, saude: -1 }, resultado: 'Você voltou sujo de tinta, mas com a turma toda como amiga.' },
      { label: 'Ficar de fora', efeitos: { felicidade: -1 }, resultado: 'Você preferiu não participar e ficou um pouco isolado no começo.' },
    ],
  },
  {
    id: 'estagio-dos-sonhos', min: 19, max: 22, unico: true, condicao: s => s.trilha === 'faculdade' && !s.salario,
    texto: 'Uma empresa que você admira abriu vaga de estágio na sua área.',
    escolhas: [
      {
        label: 'Se candidatar', chance: s => 0.25 + s.inteligencia / 200, efeitos: { felicidade: 8 }, set: { profissao: 'Estagiário', salario: 14000 },
        resultado: 'Você passou nas entrevistas e foi contratado como estagiário.', falha: { efeitos: { felicidade: -3 }, resultado: 'Você foi até a última fase, mas escolheram outra pessoa.' },
      },
      { label: 'Não se candidatar', efeitos: {}, resultado: 'Você achou que ainda não estava pronto.' },
    ],
  },

  /* ===== EVENTOS SOLTOS: VIDA ADULTA ===== */
  {
    id: 'padrinho-de-casamento', min: 24, max: 50,
    texto: 'Um amigo seu te chamou para ser padrinho do casamento dele.',
    escolhas: [
      { label: 'Aceitar com orgulho', efeitos: { dinheiro: -1500, felicidade: 6 }, resultado: 'Entre terno, presente e festa, saiu caro, mas foi emocionante.' },
      { label: 'Recusar com educação', efeitos: { felicidade: -2 }, resultado: 'Ele disse que entendia, mas você percebeu a decepção.' },
    ],
  },
  {
    id: 'proposta-de-outra-cidade', min: 24, max: 50, unico: true, condicao: s => empregadoAtivo(s),
    texto: 'A sua empresa ofereceu uma vaga melhor, mas em outra cidade.',
    escolhas: [
      {
        label: 'Aceitar e se mudar', efeitos: { felicidade: -2 },
        set: s => ({ salario: Math.round(s.salario * 1.15), cidade: pick(['Santos, SP', 'São Paulo, SP', 'Rio de Janeiro, RJ', 'Belo Horizonte, MG', 'Porto Alegre, RS', 'Recife, PE', 'Salvador, BA', 'Manaus, AM', 'Aracaju, SE'].filter(c => c !== s.cidade)) }),
        resultado: s => `Você se mudou para ${s.cidade} e começou de novo, com um salário maior.`,
      },
      { label: 'Ficar onde está', efeitos: { felicidade: 2 }, resultado: 'Você preferiu ficar perto de quem você gosta.' },
    ],
  },
  {
    id: 'dor-de-dente', min: 20, max: 70,
    texto: 'Uma dor de dente apareceu na pior hora possível.',
    escolhas: [
      { label: 'Ir ao dentista', efeitos: { dinheiro: -600, saude: 1 }, resultado: 'Era uma cárie funda, e o dentista resolveu na hora.' },
      { label: 'Segurar com analgésico', chance: 0.4, efeitos: {}, resultado: 'A dor passou sozinha, sorte sua.', falha: { efeitos: { saude: -4, dinheiro: -1800 }, resultado: 'A infecção piorou e o tratamento ficou bem mais caro.' } },
    ],
  },
  { id: 'festa-surpresa', min: 20, max: 70, texto: 'Os seus amigos organizaram uma festa surpresa de aniversário para você.', efeitos: { felicidade: 8 } },
  {
    id: 'oficina', min: 18, max: 75, condicao: s => (s.veiculos || []).length > 0,
    texto: 'O seu veículo começou a fazer um barulho estranho e foi parar na oficina.',
    efeitos: { dinheiro: -1800, felicidade: -2 },
  },
  {
    id: 'imposto-de-renda', min: 22, max: 75, condicao: s => s.salario > 0,
    texto: 'Chegou o prazo de entregar o imposto de renda.',
    escolhas: [
      { label: 'Fazer com calma e conferir tudo', efeitos: { dinheiro: -200 }, resultado: 'Você pagou um contador e entregou tudo certinho.' },
      { label: 'Deixar para o último dia', chance: 0.5, efeitos: {}, resultado: 'Deu tempo, e você entregou na última hora.', falha: { efeitos: { dinheiro: -3000, felicidade: -3 }, resultado: 'Um erro de digitação te mandou para a malha fina, e a multa veio.' } },
    ],
  },
  {
    id: 'cinema-com-filho', min: 28, max: 60, condicao: s => s.pessoas.some(p => p.tipo === 'filho' && p.idade >= 5 && p.idade <= 16),
    texto: 'O seu filho te chamou para ir ao cinema, só vocês dois.',
    escolhas: [
      {
        label: 'Ir com ele', efeitos: { dinheiro: -150, felicidade: 6 },
        set: s => ({ pessoas: s.pessoas.map(p => (p.tipo === 'filho' ? { ...p, relacao: Math.min(100, p.relacao + 8) } : p)) }), resultado: 'Vocês riram durante o filme e comeram pipoca demais.',
      },
      { label: 'Deixar para outro dia', efeitos: { felicidade: -2 }, resultado: 'Você estava cansado e prometeu que ia compensar.' },
    ],
  },
  { id: 'reencontro-de-turma', min: 30, max: 65, texto: 'A turma da sua formatura marcou um reencontro depois de muitos anos.', efeitos: { felicidade: 5 } },
  {
    id: 'doacao-de-sangue', min: 18, max: 60,
    texto: 'Teve uma campanha de doação de sangue no seu bairro.',
    escolhas: [
      { label: 'Doar sangue', efeitos: { felicidade: 3, saude: 1 }, resultado: 'Você saiu de lá se sentindo bem e com um lanchinho de brinde.' },
      { label: 'Deixar para a próxima', efeitos: {}, resultado: 'Você prometeu a si mesmo que ia na próxima.' },
    ],
  },
  {
    id: 'gatinho-na-chuva', min: 16, max: 80, condicao: s => (s.pets || []).length < 3,
    texto: 'Um gatinho encharcado miou na sua janela, no meio de uma tempestade.',
    escolhas: [
      { label: 'Acolher o gatinho', efeitos: { felicidade: 8, dinheiro: -250 }, set: s => novoPet(s, 'gato', { idade: 0 }), resultado: s => `Você secou o gatinho com uma toalha e deu a ele o nome de ${s.pets[s.pets.length - 1].nome}.` },
      { label: 'Levar para a vizinha que cuida de bichos', efeitos: { felicidade: 2 }, resultado: 'A vizinha cuidou dele, e você ficou com a consciência tranquila.' },
    ],
  },
  {
    id: 'show-do-artista', min: 18, max: 55,
    texto: 'O show do seu artista favorito vai passar pela cidade, com ingresso a R$ 600.',
    escolhas: [
      { label: 'Comprar o ingresso', se: s => s.dinheiro >= 600, efeitos: { dinheiro: -600, felicidade: 10 }, resultado: 'Você cantou todas as músicas e saiu rouco, mas feliz.' },
      { label: 'Ver pelas redes sociais', efeitos: { felicidade: -1 }, resultado: 'Você assistiu aos vídeos dos outros, com um pouco de inveja.' },
    ],
  },
  { id: 'maratona-de-series', min: 18, max: 70, texto: 'Você passou o fim de semana inteiro maratonando uma série.', efeitos: { felicidade: 3, saude: -1 } },
  {
    id: 'curso-de-culinaria', min: 20, max: 65, unico: true, condicao: s => s.dinheiro >= 400,
    texto: 'Você se inscreveu num curso de culinária que começa no sábado.',
    efeitos: { dinheiro: -400, felicidade: 4, saude: 1 },
  },
  {
    id: 'aniversario-de-casamento', min: 25, max: 80, condicao: s => s.casado,
    texto: 'Chegou o aniversário de casamento de vocês.',
    escolhas: [
      {
        label: 'Preparar um jantar especial', efeitos: { dinheiro: -400, felicidade: 6 },
        set: s => ({ pessoas: s.pessoas.map(p => (p.tipo === 'conjuge' ? { ...p, relacao: Math.min(100, p.relacao + 10) } : p)) }), resultado: 'Vocês jantaram à luz de velas e lembraram dos primeiros anos.',
      },
      {
        label: 'Deixar passar em branco', efeitos: { felicidade: -3 },
        set: s => ({ pessoas: s.pessoas.map(p => (p.tipo === 'conjuge' ? { ...p, relacao: Math.max(0, p.relacao - 8) } : p)) }), resultado: 'Você esqueceu a data, e a mágoa ficou no ar.',
      },
    ],
  },

  /* ===== EVENTOS SOLTOS: TERCEIRA IDADE ===== */
  { id: 'domino-na-praca', min: 60, max: 92, texto: 'Os amigos da praça te chamaram para uma roda de dominó.', efeitos: { felicidade: 5 } },
  { id: 'receita-da-familia', min: 60, max: 92, condicao: s => s.pessoas.some(p => p.tipo === 'filho') && (s.filhos || 0) > 0, texto: 'Os seus netos pediram para você ensinar uma receita da família.', efeitos: { felicidade: 7 } },
  {
    id: 'celular-novo-da-familia', min: 62, max: 92,
    texto: 'A sua família te deu um celular novo e tentou ensinar a usar.',
    escolhas: [
      { label: 'Aprender, mesmo devagar', efeitos: { inteligencia: 2, felicidade: 3 }, resultado: 'Em poucas semanas você já mandava áudio no grupo da família.' },
      { label: 'Preferir o telefone antigo', efeitos: { felicidade: -1 }, resultado: 'O celular novo ficou guardado na gaveta.' },
    ],
  },
  { id: 'baile-da-melhor-idade', min: 60, max: 88, texto: 'Teve baile da melhor idade no clube, e você foi dançar.', efeitos: { felicidade: 8, saude: 1 } },
  { id: 'fotos-antigas', min: 65, max: 95, texto: 'Você encontrou fotos antigas, de quando era jovem, e passou a tarde lembrando.', efeitos: { felicidade: 5 } },
  { id: 'jardim', min: 55, max: 95, texto: 'Você passou a cuidar de um jardim e já tem flores em todo o quintal.', efeitos: { saude: 2, felicidade: 3 } },
);