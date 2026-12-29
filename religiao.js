/*
  FÉ E ESPIRITUALIDADE
  ---------------------
  Todos os caminhos, inclusive não seguir religião, funcionam exatamente com as mesmas regras.
  O "engajamento" (0 a 100) mostra o quanto o personagem se dedica à sua comunidade e aos seus valores,
  e cai um pouco a cada ano sem prática. Nada aqui compara ou julga crenças.
*/

const RELIGIOES = {
  catolicismo: { nome: 'Catolicismo', icone: '⛪' },
  protestantismo: { nome: 'Protestantismo e evangélicas', icone: '📖' },
  espiritismo: { nome: 'Espiritismo', icone: '🕯️' },
  matriz_africana: { nome: 'Umbanda e Candomblé', icone: '🥁' },
  judaismo: { nome: 'Judaísmo', icone: '🕎' },
  islamismo: { nome: 'Islamismo', icone: '☪️' },
  budismo: { nome: 'Budismo', icone: '☸️' },
  hinduismo: { nome: 'Hinduísmo', icone: '🕉️' },
  espiritualidade: { nome: 'Espiritualidade sem religião', icone: '✨' },
  sem_religiao: { nome: 'Sem religião (ateu ou agnóstico)', icone: '🔭' },
};

const ajustarFe = (s, delta) => ({ fe: Math.max(0, Math.min(100, (s.fe || 0) + delta)) });
const temCaminho = s => !!s.religiao && !!RELIGIOES[s.religiao];

const ACOES_FE = [
  {
    id: 'fe-encontros', categoria: 'Prática', nome: 'Participar dos encontros da comunidade', desc: 'Sobe o engajamento', min: 10, max: 95, condicao: temCaminho,
    efeitos: { felicidade: 3 }, set: s => ajustarFe(s, 8), resultado: 'Você participou dos encontros e se sentiu acolhido.',
  },
  {
    id: 'fe-voluntariado', categoria: 'Prática', nome: 'Fazer trabalho voluntário na comunidade', desc: 'Ajudar os outros', min: 12, max: 95, condicao: temCaminho,
    efeitos: { felicidade: 4 }, set: s => ({ ...ajustarFe(s, 5), voluntariados: (s.voluntariados || 0) + 1 }), resultado: 'Você ajudou quem precisava e voltou com o coração leve.',
  },
  {
    id: 'fe-estudar', categoria: 'Prática', nome: 'Estudar textos e tradições', desc: 'Aprender mais sobre os seus valores', min: 12, max: 95, condicao: temCaminho,
    efeitos: { inteligencia: 2 }, set: s => ajustarFe(s, 6), resultado: 'Você estudou e entendeu melhor a sua própria história.',
  },
  {
    id: 'fe-conversar', categoria: 'Prática', nome: 'Conversar com um líder da comunidade', desc: 'Um conselho de quem tem experiência', min: 12, max: 95, condicao: temCaminho,
    efeitos: { felicidade: 2 }, set: s => ajustarFe(s, 4), resultado: 'A conversa trouxe clareza e tranquilidade.',
  },
  {
    id: 'fe-retiro', categoria: 'Prática', nome: 'Fazer uma peregrinação ou retiro', desc: 'R$ 3.000', min: 16, max: 90, condicao: temCaminho,
    indisponivel: s => (s.dinheiro < 3000 ? 'Saldo insuficiente' : null),
    efeitos: { felicidade: 10, saude: 2, dinheiro: -3000 }, set: s => ({ ...ajustarFe(s, 15), peregrinou: true }),
    resultado: 'Dias de silêncio, caminhada e reflexão que você vai levar para a vida.',
  },
];

/* Passa um ano: sem prática o engajamento cai, e quem tem engajamento sente o apoio da comunidade */
function passarAnoFe(s) {
  if (!temCaminho(s)) return [];
  s.fe = Math.max(0, (s.fe || 0) - 3);
  if (s.fe >= 40) s.felicidade = Math.min(100, s.felicidade + 1);
  return [];
}