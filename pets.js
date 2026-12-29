/*
  PETS
  -----
  Cada pet é um objeto { id, especie, nome, idade, relacao (0 a 100), cor }.
  O desenho (SVG) muda com a espécie e com a cor da pelagem ou da plumagem.
  Você pode ter até 3 pets. Eles envelhecem e, no fim da vida, podem morrer.
*/

const PELAGENS = [
  { n: 'Caramelo', c: '#c98b4b' }, { n: 'Preto', c: '#2b2b2f' }, { n: 'Branco', c: '#f1f1ef' },
  { n: 'Cinza', c: '#8d939c' }, { n: 'Marrom', c: '#6b4226' }, { n: 'Laranja', c: '#e08a3c' },
];
const PLUMAGENS = [
  { n: 'Verde', c: '#3ba55d' }, { n: 'Vermelho', c: '#d9363e' }, { n: 'Azul', c: '#3b82c4' }, { n: 'Amarelo', c: '#f2c230' },
];

const ESPECIES_PET = {
  cachorro: { nome: 'Cachorro', icone: '🐶', vida: 13, custo: 2000, cores: PELAGENS },
  gato: { nome: 'Gato', icone: '🐱', vida: 15, custo: 1800, cores: PELAGENS },
  coelho: { nome: 'Coelho', icone: '🐰', vida: 9, custo: 800, cores: PELAGENS },
  papagaio: { nome: 'Papagaio', icone: '🦜', vida: 25, custo: 700, cores: PLUMAGENS },
};

const MAX_PETS = 3;
const NOMES_PETS = ['Thor', 'Mel', 'Bolinha', 'Luna', 'Simba', 'Nina', 'Fred', 'Pipoca', 'Bob', 'Mia', 'Zeca', 'Pingo', 'Teddy', 'Amora', 'Rex', 'Lola', 'Bidu', 'Nala', 'Chico', 'Kiara', 'Biscoito', 'Jade', 'Tobias', 'Pretinho'];

const nomePet = () => pick(NOMES_PETS);
const custoPets = s => (s.pets || []).reduce((t, p) => t + ESPECIES_PET[p.especie].custo, 0);

/* Devolve as mudanças no estado ao adotar (serve para o menu e para os eventos) */
function novoPet(s, especie, extra = {}) {
  const esp = ESPECIES_PET[especie];
  const pet = {
    id: `a${Date.now().toString(36)}${entre(0, 99999)}`,
    especie, nome: nomePet(), idade: entre(0, 2), relacao: entre(50, 75), cor: entre(0, esp.cores.length - 1), ...extra,
  };
  return { pets: [...(s.pets || []), pet] };
}

/* Passa um ano para os pets e devolve os acontecimentos (como a morte de um pet) */
function passarAnoPets(s) {
  const acontecimentos = [];
  const vivos = [];
  (s.pets || []).forEach(p => {
    const q = { ...p, idade: p.idade + 1, relacao: Math.max(0, p.relacao - entre(0, 3)) };
    const esp = ESPECIES_PET[q.especie];
    const risco = q.idade >= esp.vida ? 0.5 : q.idade >= esp.vida - 3 ? 0.12 : 0.01;
    if (Math.random() < risco) {
      acontecimentos.push({ texto: `${q.nome}, seu ${esp.nome.toLowerCase()}, morreu aos ${q.idade} anos.`, efeitos: { felicidade: -12 } });
      return;
    }
    if (q.relacao >= 50) s.felicidade = Math.min(100, s.felicidade + 1); // um pet bem cuidado alegra a casa
    vivos.push(q);
  });
  s.pets = vivos;
  return acontecimentos;
}

const mudarRelPet = (s, id, delta) => s.pets.map(p => (p.id === id ? { ...p, relacao: Math.max(0, Math.min(100, p.relacao + delta)) } : p));

function acoesPet(p) {
  const acoes = [
    {
      id: `pet-${p.id}-brincar`, nome: 'Brincar', efeitos: { felicidade: 3 },
      set: s => ({ pets: mudarRelPet(s, p.id, 8) }), resultado: `Você brincou um bom tempo com ${p.nome}.`,
    },
    {
      id: `pet-${p.id}-vet`, nome: 'Ir ao veterinário', efeitos: { dinheiro: -300, felicidade: 1 },
      indisponivel: s => (s.dinheiro < 300 ? 'Sem saldo' : null),
      set: s => ({ pets: mudarRelPet(s, p.id, 6) }), resultado: `${p.nome} fez um check-up e está saudável.`,
    },
  ];
  if (p.especie === 'cachorro') {
    acoes.push({
      id: `pet-${p.id}-passear`, nome: 'Passear', efeitos: { saude: 2, felicidade: 2 },
      set: s => ({ pets: mudarRelPet(s, p.id, 6) }), resultado: `Você e ${p.nome} deram uma volta pelo bairro.`,
    });
  }
  return acoes;
}

const ACOES_ADOCAO = Object.entries(ESPECIES_PET).map(([especie, esp]) => ({
  id: `adotar-${especie}`, categoria: 'Adotar um pet',
  nome: `Adotar um ${esp.nome.toLowerCase()}`,
  desc: `Custa cerca de R$ ${esp.custo.toLocaleString('pt-BR')} por ano`,
  min: 10, max: 95, condicao: s => (s.pets || []).length < MAX_PETS,
  efeitos: { felicidade: 8 },
  set: s => novoPet(s, especie),
  resultado: s => `Você adotou ${s.pets[s.pets.length - 1].nome}, um ${esp.nome.toLowerCase()}.`,
}));

/* ---------- Desenho dos pets ---------- */

// mistura uma cor com preto (alvo 0) ou branco (alvo 255): f vai de 0 a 1
const mistura = (hex, alvo, f) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v + (alvo - v) * f)).join(',')})`;
};

function petSVG(pet) {
  const esp = ESPECIES_PET[pet.especie] || ESPECIES_PET.cachorro;
  const cor = (esp.cores[pet.cor] || esp.cores[0]).c;
  const escuro = mistura(cor, 0, 0.25);
  const claro = mistura(cor, 255, 0.35);
  const escala = pet.idade < 1 ? 0.78 : 1;
  const olhos = (y, x1 = 39, x2 = 61) => `<circle cx="${x1}" cy="${y}" r="3.4" fill="#1b1b1b"/><circle cx="${x2}" cy="${y}" r="3.4" fill="#1b1b1b"/><circle cx="${x1 + 1}" cy="${y - 1}" r="1" fill="#fff"/><circle cx="${x2 + 1}" cy="${y - 1}" r="1" fill="#fff"/>`;
  let miolo = '';

  if (pet.especie === 'gato') {
    miolo = `<path d="M22 100 Q24 82 50 80 Q76 82 78 100 Z" fill="${cor}"/>`
      + `<path d="M27 42 L31 12 L50 30 Z" fill="${cor}"/><path d="M73 42 L69 12 L50 30 Z" fill="${cor}"/>`
      + '<path d="M32 36 L34 20 L44 30 Z" fill="#f2a6b3"/><path d="M68 36 L66 20 L56 30 Z" fill="#f2a6b3"/>'
      + `<circle cx="50" cy="54" r="26" fill="${cor}"/>`
      + '<ellipse cx="40" cy="51" rx="4" ry="4.6" fill="#9bd45c"/><ellipse cx="60" cy="51" rx="4" ry="4.6" fill="#9bd45c"/>'
      + '<ellipse cx="40" cy="51" rx="1.3" ry="3.8" fill="#111"/><ellipse cx="60" cy="51" rx="1.3" ry="3.8" fill="#111"/>'
      + '<path d="M46.5 60 L53.5 60 L50 64 Z" fill="#f08aa0"/>'
      + '<path d="M50 64 Q46 69 41 66 M50 64 Q54 69 59 66" stroke="#222" fill="none" stroke-width="1.4" stroke-linecap="round"/>'
      + '<path d="M30 62 L14 59 M30 66 L14 68 M70 62 L86 59 M70 66 L86 68" stroke="rgba(120,120,120,.8)" stroke-width="1" stroke-linecap="round"/>';
  } else if (pet.especie === 'coelho') {
    miolo = `<path d="M24 100 Q26 82 50 80 Q74 82 76 100 Z" fill="${cor}"/>`
      + `<ellipse cx="38" cy="26" rx="8" ry="24" fill="${cor}"/><ellipse cx="62" cy="26" rx="8" ry="24" fill="${cor}"/>`
      + '<ellipse cx="38" cy="27" rx="4" ry="18" fill="#f2a6b3"/><ellipse cx="62" cy="27" rx="4" ry="18" fill="#f2a6b3"/>'
      + `<ellipse cx="50" cy="62" rx="24" ry="22" fill="${cor}"/>`
      + `<ellipse cx="50" cy="68" rx="12" ry="9" fill="${claro}"/>`
      + olhos(57, 40, 60)
      + '<ellipse cx="50" cy="65" rx="3" ry="2.2" fill="#f08aa0"/>'
      + '<path d="M50 67 L50 71 M45 73 Q50 76 55 73" stroke="#444" fill="none" stroke-width="1.3" stroke-linecap="round"/>'
      + '<rect x="47" y="72.5" width="6" height="6" rx="1.5" fill="#fff" stroke="#ccc" stroke-width=".6"/>';
  } else if (pet.especie === 'papagaio') {
    miolo = `<path d="M40 100 L38 80 L66 80 L64 100 Z" fill="${escuro}"/>`
      + `<ellipse cx="50" cy="84" rx="25" ry="24" fill="${cor}"/><ellipse cx="36" cy="86" rx="11" ry="19" fill="${escuro}"/>`
      + `<path d="M46 22 Q43 8 53 3 Q53 14 58 22 Z" fill="${escuro}"/>`
      + `<circle cx="52" cy="44" r="24" fill="${cor}"/>`
      + '<ellipse cx="57" cy="42" rx="10" ry="9" fill="#f7f1e3"/>'
      + '<circle cx="57" cy="41" r="3.6" fill="#111"/><circle cx="58" cy="40" r="1.1" fill="#fff"/>'
      + '<path d="M66 38 Q90 40 80 60 Q70 56 66 48 Z" fill="#f0a030"/><path d="M68 50 Q78 52 76 58 Q70 56 68 52 Z" fill="#c9791c"/>';
  } else { // cachorro
    miolo = `<path d="M22 100 Q24 80 50 78 Q76 80 78 100 Z" fill="${cor}"/>`
      + `<ellipse cx="25" cy="42" rx="9" ry="17" transform="rotate(12 25 42)" fill="${escuro}"/><ellipse cx="75" cy="42" rx="9" ry="17" transform="rotate(-12 75 42)" fill="${escuro}"/>`
      + `<circle cx="50" cy="50" r="27" fill="${cor}"/>`
      + `<ellipse cx="50" cy="63" rx="15" ry="11" fill="${claro}"/>`
      + olhos(46)
      + '<ellipse cx="50" cy="57.5" rx="5.5" ry="3.8" fill="#161616"/>'
      + '<path d="M50 61 L50 65 M43 67 Q50 73 57 67" stroke="#222" fill="none" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="50" cy="71.5" rx="4" ry="3" fill="#e57a8a"/>';
  }

  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esp.nome}">`
    + `<g transform="translate(50 100) scale(${escala}) translate(-50 -100)">${miolo}</g></svg>`;
}