/*
  CASSINO E APOSTAS
  ------------------
  Todos os jogos dão vantagem à casa a longo prazo. Apostar muito aumenta o nível de vício (0 a 10).
  Com vício alto, o personagem perde dinheiro por compulsão, e só um grupo de apoio reduz o vício.
*/

const VERMELHOS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const cot = n => n.toFixed(1).replace('.', ',');

const JOGOS = [
  {
    id: 'roleta', nome: 'Roleta', icone: '🎡', desc: 'Você aposta no vermelho: quase 50% de chance, paga o dobro.', apostas: [100, 1000, 10000],
    jogar: a => {
      const n = entre(0, 36);
      const ganhou = VERMELHOS.has(n);
      const cor = n === 0 ? 'verde' : ganhou ? 'vermelho' : 'preto';
      return { delta: ganhou ? a : -a, texto: `A bolinha caiu no ${n}, ${cor}. ${ganhou ? `Você ganhou ${reais(a)}!` : `Você perdeu ${reais(a)}.`}` };
    },
  },
  {
    id: 'caca-niquel', nome: 'Caça-níquel', icone: '🎰', desc: 'Prêmios de 2x, 5x e 50x, mas a casa leva vantagem.', apostas: [50, 500, 5000],
    jogar: a => {
      const r = Math.random();
      const mult = r < 0.006 ? 50 : r < 0.056 ? 5 : r < 0.226 ? 2 : 0;
      return {
        delta: a * mult - a, grande: mult === 50,
        texto: mult === 50 ? `JACKPOT! Você ganhou ${reais(a * 49)}!`
          : mult ? `Combinação premiada de ${mult}x! Você lucrou ${reais(a * (mult - 1))}.` : `Nenhuma combinação. Você perdeu ${reais(a)}.`,
      };
    },
  },
  {
    id: 'blackjack', nome: 'Blackjack', icone: '🃏', desc: 'Vitória paga o dobro. Empate devolve a aposta.', apostas: [100, 1000, 10000],
    jogar: a => {
      const r = Math.random();
      if (r < 0.43) return { delta: a, texto: `Você fez 21 e ganhou ${reais(a)}!` };
      if (r < 0.52) return { delta: 0, texto: 'Deu empate e a aposta voltou para você.' };
      return { delta: -a, texto: `O dealer venceu e você perdeu ${reais(a)}.` };
    },
  },
  {
    id: 'bet', nome: 'Apostas esportivas', icone: '⚽', desc: 'Quanto maior a cotação, menor a chance de acertar.', apostas: [100, 1000, 10000],
    jogar: a => {
      const cotacao = entre(15, 40) / 10;
      const ganhou = Math.random() < 0.9 / cotacao;
      const premio = Math.round(a * (cotacao - 1));
      return { delta: ganhou ? premio : -a, texto: `Cotação ${cot(cotacao)}: ${ganhou ? `seu palpite acertou e você ganhou ${reais(premio)}!` : `seu palpite errou e você perdeu ${reais(a)}.`}` };
    },
  },
  {
    id: 'raspadinha', nome: 'Raspadinha', icone: '🎟️', desc: 'Bilhete de R$ 5, com prêmios pequenos.', apostas: [5],
    jogar: a => {
      const r = Math.random();
      const mult = r < 0.01 ? 20 : r < 0.07 ? 5 : r < 0.23 ? 2 : 0;
      return { delta: a * mult - a, texto: mult ? `Bilhete premiado! Você ganhou ${reais(a * mult)}.` : 'Bilhete sem prêmio.' };
    },
  },
  {
    id: 'loteria', nome: 'Loteria', icone: '🍀', desc: 'Bilhete de R$ 10. A chance de ganhar o prêmio de 5 milhões é de 1 em um milhão.', apostas: [10],
    jogar: a => {
      const ganhou = Math.random() < 1e-6;
      return { delta: ganhou ? 5000000 - a : -a, grande: ganhou, texto: ganhou ? 'VOCÊ GANHOU NA LOTERIA! R$ 5 milhões!' : 'Os números sorteados não foram os seus.' };
    },
  },
];

/* Aplica o resultado de uma aposta e aumenta o vício */
function registrarAposta(s, resultado) {
  s.dinheiro += resultado.delta;
  s.cassinoLiquido = (s.cassinoLiquido || 0) + resultado.delta;
  s.vicio = Math.min(10, (s.vicio || 0) + 0.35);
  s.apostasAno = (s.apostasAno || 0) + 1;
  if (resultado.grande) s.sorteGrande = true;
}

/* Passa um ano: sem apostar, o vício cai; com vício alto, a compulsão custa dinheiro */
function passarAnoCassino(s) {
  const eventos = [];
  if (!(s.apostasAno > 0)) s.vicio = Math.max(0, (s.vicio || 0) - 0.6);
  if (s.vicio >= 6 && s.dinheiro > 0) {
    const perda = Math.round(s.dinheiro * entre(5, 15) / 100);
    s.dinheiro -= perda;
    eventos.push({ texto: `O vício em apostas falou mais alto e você perdeu ${reais(perda)}.`, efeitos: { felicidade: -6, saude: -2 } });
  }
  return eventos;
}

const CUSTO_AJUDA = 800;

function procurarAjuda(s) {
  s.dinheiro -= CUSTO_AJUDA;
  s.vicio = Math.max(0, (s.vicio || 0) - 5);
  s.procurouAjuda = true;
}