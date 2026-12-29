/*
  VIAGENS
  --------
  Destinos no Brasil e no mundo, com custo aproximado por viagem (cerca de 10 dias, uma pessoa).
  Você pode fazer uma viagem por ano. Cada destino novo conta para as conquistas, e viagens
  podem trazer imprevistos (mala extraviada, virose, roubo) ou novas amizades.
*/

const DESTINOS = [
  // No Brasil
  { id: 'rio', nome: 'Rio de Janeiro', pais: 'Brasil', continente: 'América do Sul', categoria: 'No Brasil', custo: 2500 },
  { id: 'aracaju', nome: 'Aracaju (SE)', pais: 'Brasil', continente: 'América do Sul', categoria: 'No Brasil', custo: 2500 },
  { id: 'salvador', nome: 'Salvador', pais: 'Brasil', continente: 'América do Sul', categoria: 'No Brasil', custo: 3000 },
  { id: 'gramado', nome: 'Gramado', pais: 'Brasil', continente: 'América do Sul', categoria: 'No Brasil', custo: 3500 },
  { id: 'jericoacoara', nome: 'Jericoacoara', pais: 'Brasil', continente: 'América do Sul', categoria: 'No Brasil', custo: 4000 },
  { id: 'bonito', nome: 'Bonito (MS)', pais: 'Brasil', continente: 'América do Sul', categoria: 'No Brasil', custo: 4500 },
  { id: 'noronha', nome: 'Fernando de Noronha', pais: 'Brasil', continente: 'América do Sul', categoria: 'No Brasil', custo: 9000 },
  // América Latina
  { id: 'montevideu', nome: 'Montevidéu', pais: 'Uruguai', continente: 'América do Sul', categoria: 'América Latina', custo: 6500 },
  { id: 'buenos-aires', nome: 'Buenos Aires', pais: 'Argentina', continente: 'América do Sul', categoria: 'América Latina', custo: 7000 },
  { id: 'santiago', nome: 'Santiago', pais: 'Chile', continente: 'América do Sul', categoria: 'América Latina', custo: 8000 },
  { id: 'cusco', nome: 'Cusco e Machu Picchu', pais: 'Peru', continente: 'América do Sul', categoria: 'América Latina', custo: 11000 },
  { id: 'cancun', nome: 'Cancún', pais: 'México', continente: 'América do Norte', categoria: 'América Latina', custo: 12000 },
  // Europa
  { id: 'lisboa', nome: 'Lisboa', pais: 'Portugal', continente: 'Europa', categoria: 'Europa', custo: 16000 },
  { id: 'barcelona', nome: 'Barcelona', pais: 'Espanha', continente: 'Europa', categoria: 'Europa', custo: 19000 },
  { id: 'roma', nome: 'Roma', pais: 'Itália', continente: 'Europa', categoria: 'Europa', custo: 21000 },
  { id: 'paris', nome: 'Paris', pais: 'França', continente: 'Europa', categoria: 'Europa', custo: 22000 },
  { id: 'amsterda', nome: 'Amsterdã', pais: 'Países Baixos', continente: 'Europa', categoria: 'Europa', custo: 23000 },
  { id: 'londres', nome: 'Londres', pais: 'Reino Unido', continente: 'Europa', categoria: 'Europa', custo: 24000 },
  // América do Norte
  { id: 'toronto', nome: 'Toronto', pais: 'Canadá', continente: 'América do Norte', categoria: 'América do Norte', custo: 23000 },
  { id: 'orlando', nome: 'Orlando', pais: 'Estados Unidos', continente: 'América do Norte', categoria: 'América do Norte', custo: 24000 },
  { id: 'nova-york', nome: 'Nova York', pais: 'Estados Unidos', continente: 'América do Norte', categoria: 'América do Norte', custo: 25000 },
  { id: 'los-angeles', nome: 'Los Angeles', pais: 'Estados Unidos', continente: 'América do Norte', categoria: 'América do Norte', custo: 26000 },
  // Ásia
  { id: 'bangcoc', nome: 'Bangcoc', pais: 'Tailândia', continente: 'Ásia', categoria: 'Ásia', custo: 22000 },
  { id: 'dubai', nome: 'Dubai', pais: 'Emirados Árabes', continente: 'Ásia', categoria: 'Ásia', custo: 28000 },
  { id: 'seul', nome: 'Seul', pais: 'Coreia do Sul', continente: 'Ásia', categoria: 'Ásia', custo: 29000 },
  { id: 'toquio', nome: 'Tóquio', pais: 'Japão', continente: 'Ásia', categoria: 'Ásia', custo: 30000 },
  // África e Oceania
  { id: 'marrakech', nome: 'Marrakech', pais: 'Marrocos', continente: 'África', categoria: 'África e Oceania', custo: 20000 },
  { id: 'cidade-do-cabo', nome: 'Cidade do Cabo', pais: 'África do Sul', continente: 'África', categoria: 'África e Oceania', custo: 27000 },
  { id: 'sydney', nome: 'Sydney', pais: 'Austrália', continente: 'Oceania', categoria: 'África e Oceania', custo: 38000 },
];

const CONTINENTES = ['América do Sul', 'América do Norte', 'Europa', 'Ásia', 'África', 'Oceania'];

const continentesVisitados = s => {
  const ids = s.destinos || [];
  return CONTINENTES.filter(c => DESTINOS.some(d => d.continente === c && ids.includes(d.id)));
};

/* Devolve as mudanças no estado ao viajar. O custo e os efeitos base já foram aplicados antes. */
function fazerViagem(s, destino) {
  const conhecidos = s.destinos || [];
  const novo = !conhecidos.includes(destino.id);
  const mudancas = { viagemAno: s.idade, destinos: novo ? [...conhecidos, destino.id] : conhecidos };
  let texto = novo ? `Você conheceu ${destino.nome} (${destino.pais}) pela primeira vez.` : `Você voltou a ${destino.nome} e revisitou os seus lugares favoritos.`;
  let felicidade = s.felicidade + (novo ? 3 : 0);
  const r = Math.random();
  if (r < 0.08) { mudancas.dinheiro = s.dinheiro - 800; texto += ' A sua mala foi extraviada e você gastou R$ 800 com o que precisou.'; }
  else if (r < 0.14) { mudancas.saude = Math.max(0, s.saude - 6); texto += ' Você pegou uma virose no meio da viagem.'; }
  else if (r < 0.18) { mudancas.dinheiro = s.dinheiro - 1500; felicidade -= 3; texto += ' Você foi roubado e perdeu R$ 1.500.'; }
  else if (r < 0.28 && s.pessoas.filter(p => p.tipo === 'amigo').length < 6) {
    const amigo = criarPessoa('amigo', s, { relacao: entre(45, 70) });
    mudancas.pessoas = [...s.pessoas, amigo];
    texto += ` Você fez uma nova amizade: ${amigo.nome}.`;
  }
  mudancas.felicidade = Math.max(0, Math.min(100, felicidade));
  mudancas.viagemTexto = texto;
  return mudancas;
}

const acaoDeViagem = d => ({
  id: `viagem-${d.id}`, categoria: d.categoria, nome: d.nome,
  desc: `${d.pais}, ${reais(d.custo)}`, min: 18, max: 90,
  indisponivel: s => (s.viagemAno === s.idade ? 'Você já viajou este ano' : s.dinheiro < d.custo ? 'Saldo insuficiente' : null),
  efeitos: {
    felicidade: d.custo < 5000 ? 6 : d.custo < 15000 ? 9 : d.custo < 25000 ? 12 : 14,
    inteligencia: d.pais === 'Brasil' ? 0 : d.custo >= 15000 ? 3 : 2,
    saude: 2, dinheiro: -d.custo,
  },
  set: s => fazerViagem(s, d),
  resultado: s => s.viagemTexto,
});

const ACOES_VIAGEM = DESTINOS.map(acaoDeViagem);