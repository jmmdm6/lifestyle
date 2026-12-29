/*
  TEMAS
  ------
  Cada tema só troca as variáveis de cor do CSS (veja style.css, "Temas").
  A escolha fica salva no navegador. Na primeira vez, o jogo usa o tema escuro
  se o aparelho estiver no modo escuro, e o claro nos outros casos.
*/

const TEMAS = [
  // claros
  { id: 'papel', grupo: 'Claros', nome: 'Papel', desc: 'Como um diário', cor: '#f3ecdc', cores: ['#f3ecdc', '#fffaf0', '#e4572e', '#f4b73f'] },
  { id: 'mare', grupo: 'Claros', nome: 'Praia', desc: 'Areia e mar raso', cor: '#e4f1f0', cores: ['#e4f1f0', '#f7fcfb', '#1d7fa6', '#f2c46d'] },
  { id: 'sol', grupo: 'Claros', nome: 'Pôr do sol', desc: 'Laranja e coral, bem quente', cor: '#ffe9d6', cores: ['#ffe9d6', '#fff6ee', '#e8453c', '#ffb347'] },
  { id: 'algodao', grupo: 'Claros', nome: 'Algodão-doce', desc: 'Rosa e azul-bebê', cor: '#fde8f1', cores: ['#fde8f1', '#fff7fb', '#f0508f', '#8fd3f4'] },
  { id: 'grafite', grupo: 'Claros', nome: 'Grafite', desc: 'Cinza sóbrio com laranja', cor: '#eceff1', cores: ['#eceff1', '#fafbfb', '#ff5a1f', '#cfd6dc'] },
  // escuros
  { id: 'noite', grupo: 'Escuros', nome: 'Noite', desc: 'Tons quentes, bom à noite', cor: '#1b1713', cores: ['#1b1713', '#2a231c', '#e4572e', '#f4b73f'] },
  { id: 'mar', grupo: 'Escuros', nome: 'Mar', desc: 'Oceano profundo com coral', cor: '#06222f', cores: ['#06222f', '#0b3447', '#ff7a63', '#f2cf8a'] },
  { id: 'floresta', grupo: 'Escuros', nome: 'Floresta', desc: 'Tons de verde e dourado', cor: '#10211a', cores: ['#10211a', '#1a3328', '#f0b44a', '#c9d86a'] },
  // especiais
  { id: 'led', grupo: 'Especiais', nome: 'LED', desc: 'Neon sobre preto, com brilho', cor: '#05050a', cores: ['#05050a', '#12121c', '#ff2e93', '#00ff9c'] },
  { id: 'retro', grupo: 'Especiais', nome: 'Retrô', desc: 'Verde de console antigo', cor: '#8bac0f', cores: ['#8bac0f', '#9bbc0f', '#306230', '#0f380f'] },
  { id: 'contraste', grupo: 'Especiais', nome: 'Alto contraste', desc: 'Preto, branco e amarelo, mais fácil de ler', cor: '#000000', cores: ['#000000', '#ffffff', '#ffd400', '#00e676'] },
];

const CHAVE_TEMA = 'lifestyle:tema';

function temaPadrao() {
  try { return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'noite' : 'papel'; } catch (e) { return 'papel'; }
}

function temaAtual() {
  try {
    const salvo = localStorage.getItem(CHAVE_TEMA);
    if (TEMAS.some(t => t.id === salvo)) return salvo;
  } catch (e) { /* sem storage, usa o padrão */ }
  return temaPadrao();
}

function aplicarTema(id, salvar = true) {
  const tema = TEMAS.find(t => t.id === id) || TEMAS[0];
  if (document.documentElement) document.documentElement.dataset.tema = tema.id;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', tema.cor); // cor da barra do navegador no celular
  if (salvar) {
    try { localStorage.setItem(CHAVE_TEMA, tema.id); } catch (e) { /* ignora */ }
  }
  return tema.id;
}