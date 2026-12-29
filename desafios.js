/*
  DESAFIOS
  ---------
  O jogador pode escolher um desafio ao criar o personagem. Todo ano o jogo confere se ele
  foi cumprido ("cumprido"), se já não dá mais para cumprir ("falhou") ou se ainda está valendo ("andamento").
  Estado da vida: s.desafio = { id, status, idade (quando foi resolvido) }.

  Para criar um desafio novo, basta adicionar um objeto na lista:
    avaliar(s)   devolve 'cumprido', 'falhou' ou 'andamento'
    progresso(s) texto que mostra como o jogador está indo
    atravessa    true se o desafio continua com o herdeiro
*/

// "até" um limite de idade: cumpre se a condição for verdadeira, falha se a idade passar do limite
const ate = (limite, condicao) => s => (condicao(s) ? 'cumprido' : s.idade > limite ? 'falhou' : 'andamento');
const prazo = (limite, s) => `${s.idade} de ${limite} anos`;

const DESAFIOS = [
  /* ---------- FÁCIL ---------- */
  {
    id: 'casa-aos-30', nome: 'Casa própria até os 30', icone: '🏠', nivel: 'Fácil',
    desc: 'Comprar o primeiro imóvel antes de fazer 31 anos.',
    avaliar: ate(30, s => (s.imoveis || []).length > 0),
    progresso: s => `Imóveis: ${(s.imoveis || []).length}. Idade: ${prazo(30, s)}.`,
  },
  {
    id: 'familia-grande', nome: 'Família grande', icone: '👨‍👩‍👧‍👦', nivel: 'Fácil',
    desc: 'Ter 3 filhos até os 45 anos.',
    avaliar: ate(45, s => (s.filhos || 0) >= 3),
    progresso: s => `Filhos: ${s.filhos || 0} de 3. Idade: ${prazo(45, s)}.`,
  },
  {
    id: 'viajante-35', nome: 'Pé na estrada', icone: '✈️', nivel: 'Fácil',
    desc: 'Conhecer 8 destinos diferentes até os 35 anos.',
    avaliar: ate(35, s => (s.destinos || []).length >= 8),
    progresso: s => `Destinos: ${(s.destinos || []).length} de 8. Idade: ${prazo(35, s)}.`,
  },

  /* ---------- MÉDIO ---------- */
  {
    id: 'milionario-30', nome: 'Milionário aos 30', icone: '🤑', nivel: 'Médio',
    desc: 'Chegar a R$ 1 milhão de patrimônio até os 30 anos.',
    avaliar: ate(30, s => patrimonio(s) >= 1000000),
    progresso: s => `Patrimônio: ${reais(patrimonio(s))} de R$ 1.000.000. Idade: ${prazo(30, s)}.`,
  },
  {
    id: 'famoso-25', nome: 'Estrela jovem', icone: '🌟', nivel: 'Médio',
    desc: 'Chegar a 50 de fama até os 25 anos.',
    avaliar: ate(25, s => (s.fama || 0) >= 50),
    progresso: s => `Fama: ${s.fama || 0} de 50. Idade: ${prazo(25, s)}.`,
  },
  {
    id: 'mundo-45', nome: 'Volta ao mundo', icone: '🧭', nivel: 'Médio',
    desc: 'Conhecer os 6 continentes até os 45 anos.',
    avaliar: ate(45, s => continentesVisitados(s).length >= 6),
    progresso: s => `Continentes: ${continentesVisitados(s).length} de 6. Idade: ${prazo(45, s)}.`,
  },
  {
    id: 'rico-limpo', nome: 'Rico e de ficha limpa', icone: '🧼', nivel: 'Médio',
    desc: 'Juntar R$ 500 mil até os 50 anos sem nenhum antecedente criminal.',
    avaliar: s => ((s.antecedentes || 0) > 0 ? 'falhou' : patrimonio(s) >= 500000 ? 'cumprido' : s.idade > 50 ? 'falhou' : 'andamento'),
    progresso: s => `Patrimônio: ${reais(patrimonio(s))} de R$ 500.000. Antecedentes: ${s.antecedentes || 0}. Idade: ${prazo(50, s)}.`,
  },
  {
    id: 'sorte-no-cassino', nome: 'Sorte de principiante', icone: '🎰', nivel: 'Médio',
    desc: 'Ter R$ 100 mil de lucro no cassino até os 40 anos.',
    avaliar: ate(40, s => (s.cassinoLiquido || 0) >= 100000),
    progresso: s => `Lucro no cassino: ${reais(s.cassinoLiquido || 0)} de R$ 100.000. Idade: ${prazo(40, s)}.`,
  },
  {
    id: 'vereador-30', nome: 'Político precoce', icone: '🗳️', nivel: 'Médio',
    desc: 'Ser eleito vereador até os 30 anos.',
    avaliar: ate(30, s => !!s.politica && s.politica.cargo >= 0),
    progresso: s => `${s.politica && s.politica.cargo >= 0 ? 'Eleito!' : s.politica ? 'Filiado, ainda sem cargo.' : 'Ainda sem filiação.'} Idade: ${prazo(30, s)}.`,
  },

  /* ---------- DIFÍCIL ---------- */
  {
    id: 'presidente', nome: 'Presidente', icone: '🎖️', nivel: 'Difícil',
    desc: 'Ser eleito presidente antes de morrer.',
    avaliar: s => (s.politica && s.politica.cargo >= 4 ? 'cumprido' : 'andamento'),
    progresso: s => (s.politica ? `Cargo mais alto até agora: ${s.politica.cargo >= 0 ? CARGOS_POLITICOS[s.politica.cargo].nome : 'nenhum'}.` : 'Ainda sem filiação.'),
  },
  {
    id: 'medico-30', nome: 'Doutor jovem', icone: '🩺', nivel: 'Difícil',
    desc: 'Trabalhar como médico antes de fazer 30 anos.',
    avaliar: ate(29, s => !!s.carreira && s.carreira.id === 'saude' && !s.carreira.desempregado),
    progresso: s => `Carreira: ${s.carreira ? CARREIRAS[s.carreira.id].nome : 'nenhuma'}. Idade: ${prazo(29, s)}.`,
  },
  {
    id: 'centenario-sem-faculdade', nome: 'Cem anos sem diploma', icone: '🌳', nivel: 'Difícil',
    desc: 'Chegar aos 100 anos sem nunca ter feito faculdade.',
    avaliar: s => (s.trilha === 'faculdade' ? 'falhou' : s.idade >= 100 ? 'cumprido' : 'andamento'),
    progresso: s => `Idade: ${s.idade} de 100 anos. ${s.trilha === 'faculdade' ? 'Você fez faculdade.' : 'Sem faculdade até agora.'}`,
  },
  {
    id: 'pobre-feliz', nome: 'Pobre e feliz', icone: '😊', nivel: 'Difícil',
    desc: 'Chegar aos 80 anos com felicidade 80 ou mais, sem nunca passar de R$ 100 mil de patrimônio.',
    avaliar: s => (patrimonio(s) >= 100000 ? 'falhou' : s.idade >= 80 && s.felicidade >= 80 ? 'cumprido' : s.idade >= 80 ? 'falhou' : 'andamento'),
    progresso: s => `Patrimônio: ${reais(patrimonio(s))} (o limite é R$ 100.000). Felicidade: ${s.felicidade}. Idade: ${s.idade} de 80.`,
  },
  {
    id: 'dinastia', nome: 'Dinastia', icone: '🏰', nivel: 'Difícil', atravessa: true,
    desc: 'Levar a família até a 3ª geração, continuando a história pelos herdeiros.',
    avaliar: s => ((s.geracao || 1) >= 3 ? 'cumprido' : 'andamento'),
    progresso: s => `Geração atual: ${s.geracao || 1} de 3.`,
  },
  {
    id: 'da-cadeia-ao-cargo', nome: 'Da cadeia ao cargo', icone: '⚖️', nivel: 'Difícil',
    desc: 'Ser preso e, depois, ser eleito prefeito ou algo mais alto.',
    avaliar: s => (s.jaFoiPreso && s.politica && s.politica.cargo >= 1 && !(s.preso > 0) ? 'cumprido' : 'andamento'),
    progresso: s => `${s.jaFoiPreso ? 'Já foi preso.' : 'Ainda não foi preso.'} Cargo político: ${s.politica && s.politica.cargo >= 0 ? CARGOS_POLITICOS[s.politica.cargo].nome : 'nenhum'}.`,
  },
];

const desafioPorId = id => DESAFIOS.find(d => d.id === id) || null;