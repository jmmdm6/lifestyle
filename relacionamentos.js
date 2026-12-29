/*
  RELACIONAMENTOS
  ----------------
  Cada pessoa é um objeto { id, tipo, genero, nome, idade, relacao (0 a 100) }.
  As ações com pessoas usam o mesmo formato das atividades (efeitos, set, resultado).
*/

const ROTULO_PESSOA = { mae: 'Mãe', pai: 'Pai', irmao: 'Irmão(ã)', amigo: 'Amigo(a)', namorado: 'Namorado(a)', conjuge: 'Cônjuge', filho: 'Filho(a)' };
const POSSESSIVO_PESSOA = { mae: 'Sua mãe', pai: 'Seu pai' };

function sobrenomeDe(s) {
  const partes = s.nome.trim().split(/\s+/);
  return partes.length > 1 ? partes[partes.length - 1] : pick(NOMES.sobrenomes);
}

/* Pais e filhos puxam o tom de pele, o cabelo e os olhos do personagem; os outros são sorteados */
function visualDaPessoa(tipo, genero, s) {
  const eu = s.visual || visualPadrao();
  const naturais = [0, 1, 2, 3];
  const limitar = n => Math.max(0, Math.min(5, n));
  if (tipo === 'mae' || tipo === 'pai' || tipo === 'filho') {
    return visualAleatorio(genero, {
      pele: limitar(eu.pele + entre(-1, 1)),
      cabelo: eu.cabelo <= 3 && Math.random() < 0.6 ? eu.cabelo : pick(naturais),
      olhos: eu.olhos <= 5 && Math.random() < 0.5 ? eu.olhos : entre(0, 5),
    });
  }
  return visualAleatorio(genero);
}

function criarPessoa(tipo, s, extra = {}) {
  const genero = tipo === 'mae' ? 'feminino' : tipo === 'pai' ? 'masculino' : pick(['masculino', 'feminino']);
  const familia = ['mae', 'pai', 'filho'].includes(tipo);
  const sobrenome = familia ? sobrenomeDe(s) : pick(NOMES.sobrenomes);
  const idade = {
    mae: s.idade + entre(22, 32), pai: s.idade + entre(24, 36),
    amigo: Math.max(5, s.idade + entre(-2, 2)), namorado: Math.max(16, s.idade + entre(-3, 3)),
    conjuge: Math.max(18, s.idade + entre(-3, 3)), filho: 0,
  }[tipo];
  let nome = `${pick(NOMES[genero])} ${sobrenome}`;
  for (let i = 0; i < 6 && nome === s.nome; i++) nome = `${pick(NOMES[genero])} ${sobrenome}`; // evita nome igual ao do personagem
  return {
    id: `p${Date.now().toString(36)}${entre(0, 99999)}`,
    tipo, genero, nome, idade, relacao: entre(40, 80),
    visual: visualDaPessoa(tipo, genero, s), ...extra,
  };
}

const pessoasIniciais = s => [criarPessoa('mae', s, { relacao: entre(70, 95) }), criarPessoa('pai', s, { relacao: entre(55, 90) })];

const mudarRel = (s, id, delta) => s.pessoas.map(p => (p.id === id ? { ...p, relacao: Math.max(0, Math.min(100, p.relacao + delta)) } : p));

/* Funções usadas pelos eventos de casamento e filhos: devolvem as mudanças no estado */
function casar(s) {
  const pessoas = s.pessoas.map(p => (p.tipo === 'namorado' ? { ...p, tipo: 'conjuge', relacao: Math.min(100, p.relacao + 10) } : p));
  if (!pessoas.some(p => p.tipo === 'conjuge')) pessoas.push(criarPessoa('conjuge', s, { relacao: entre(70, 95) }));
  return { casado: true, pessoas };
}

function novoFilho(s) {
  return { filhos: (s.filhos || 0) + 1, pessoas: [...s.pessoas, criarPessoa('filho', s, { relacao: entre(75, 100) })] };
}

/* Passa um ano para todo mundo. Devolve os acontecimentos para o jogo registrar. */
function passarAnoPessoas(s) {
  const acontecimentos = [];
  const restantes = [];
  s.pessoas.forEach(p => {
    const q = { ...p, idade: p.idade + 1 };
    const queda = ['amigo', 'namorado'].includes(q.tipo) ? entre(2, 7) : q.tipo === 'conjuge' ? entre(0, 3) : entre(0, 2);
    q.relacao = Math.max(0, q.relacao - queda);

    if ((q.tipo === 'mae' || q.tipo === 'pai') && Math.random() < 0.0008 * Math.pow(1.1, Math.max(0, q.idade - 30))) {
      acontecimentos.push({ texto: `${POSSESSIVO_PESSOA[q.tipo]}, ${q.nome}, faleceu aos ${q.idade} anos.`, efeitos: { felicidade: -15 } });
      return;
    }
    if ((q.tipo === 'amigo' || q.tipo === 'namorado') && q.relacao <= 3) {
      acontecimentos.push({ texto: `Você perdeu o contato com ${q.nome}.`, efeitos: { felicidade: -3 } });
      return;
    }
    restantes.push(q);
  });
  s.pessoas = restantes;
  return acontecimentos;
}

function acoesPessoa(p) {
  const semGrana = custo => s => (s.dinheiro < custo ? 'Sem saldo' : null);
  const acoes = [
    {
      id: `rel-${p.id}-conversar`, nome: 'Conversar', efeitos: { felicidade: 3 },
      set: s => ({ pessoas: mudarRel(s, p.id, 8) }), resultado: `Você teve uma boa conversa com ${p.nome}.`,
    },
    {
      id: `rel-${p.id}-sair`, nome: 'Sair juntos', efeitos: { felicidade: 5, dinheiro: -100 }, indisponivel: semGrana(100),
      set: s => ({ pessoas: mudarRel(s, p.id, 10) }), resultado: `Você e ${p.nome} passaram um dia incrível juntos.`,
    },
    {
      id: `rel-${p.id}-presente`, nome: 'Dar presente', efeitos: { felicidade: 2, dinheiro: -150 }, indisponivel: semGrana(150),
      set: s => ({ pessoas: mudarRel(s, p.id, 14) }), resultado: `${p.nome} adorou o presente.`,
    },
  ];
  if (p.tipo === 'namorado') {
    acoes.push({
      id: `rel-${p.id}-terminar`, nome: 'Terminar', efeitos: { felicidade: -6 },
      set: s => ({ pessoas: s.pessoas.filter(x => x.id !== p.id) }), resultado: `Você terminou com ${p.nome}.`,
    });
  }
  return acoes;
}

const ACOES_RELACIONAMENTO = [
  {
    id: 'novo-amigo', categoria: 'Conhecer pessoas', nome: 'Fazer um novo amigo', desc: 'Até 6 amigos ao mesmo tempo',
    min: 5, max: 90, condicao: s => s.pessoas.filter(p => p.tipo === 'amigo').length < 6, chance: 0.7,
    efeitos: { felicidade: 5 },
    set: s => ({ pessoas: [...s.pessoas, criarPessoa('amigo', s, { relacao: entre(35, 60) })] }),
    resultado: s => `Você conheceu ${s.pessoas[s.pessoas.length - 1].nome} e vocês viraram amigos.`,
    falha: { efeitos: { felicidade: -2 }, resultado: 'Você tentou puxar assunto, mas a conversa não rendeu.' },
  },
  {
    id: 'procurar-namoro', categoria: 'Conhecer pessoas', nome: 'Procurar um namorado(a)', desc: 'A aparência ajuda',
    min: 16, max: 70, condicao: s => !s.pessoas.some(p => p.tipo === 'namorado' || p.tipo === 'conjuge'),
    chance: s => 0.25 + s.aparencia / 200, efeitos: { felicidade: 10 },
    set: s => ({ pessoas: [...s.pessoas, criarPessoa('namorado', s, { relacao: entre(55, 80) })] }),
    resultado: s => `Você começou a namorar ${s.pessoas[s.pessoas.length - 1].nome}.`,
    falha: { efeitos: { felicidade: -4 }, resultado: 'Você levou um fora, mas a vida segue.' },
  },
];