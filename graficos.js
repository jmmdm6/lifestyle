/*
  GRÁFICOS
  ---------
  Desenha em SVG a evolução de uma vida. A série guarda um ponto por ano: [idade, patrimônio, felicidade, saúde].
  As cores vêm do CSS (classes g-*), então os gráficos seguem o tema escolhido.
  O SVG só leva números e palavras fixas, sem texto digitado pelo jogador.
*/

const MEDIDAS = { largura: 320, altura: 150, esquerda: 42, direita: 10, topo: 10, base: 22 };

function abreviarValor(n) {
  const a = Math.abs(n);
  const sinal = n < 0 ? '-' : '';
  if (a >= 1e6) return `${sinal}${(a / 1e6).toFixed(1).replace('.', ',')} mi`;
  if (a >= 1e3) return `${sinal}${Math.round(a / 1e3)} mil`;
  return `${sinal}${Math.round(a)}`;
}

// arredonda para um número "redondo" (1, 2, 5 ou 10 vezes uma potência de 10)
function arredondarEscala(max) {
  if (!(max > 0)) return 1000;
  const base = Math.pow(10, Math.floor(Math.log10(max)));
  const f = max / base;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * base;
}

/*
  linhas: [{ classe, pontos: [[x, y], ...], area }]
  eixo:   { min, max, formatar }
*/
function graficoSVG(linhas, eixo, descricao) {
  const { largura: w, altura: h, esquerda, direita, topo, base } = MEDIDAS;
  const xs = linhas.flatMap(l => l.pontos.map(p => p[0]));
  const xMin = Math.min(...xs);
  const xMax = Math.max(Math.max(...xs), xMin + 1);
  const X = x => esquerda + ((x - xMin) / (xMax - xMin)) * (w - esquerda - direita);
  const Y = y => topo + (1 - (y - eixo.min) / (eixo.max - eixo.min)) * (h - topo - base);

  let grade = '';
  for (let i = 0; i <= 4; i++) {
    const v = eixo.min + ((eixo.max - eixo.min) * i) / 4;
    const y = Y(v).toFixed(1);
    grade += `<line class="g-grade" x1="${esquerda}" x2="${w - direita}" y1="${y}" y2="${y}"/><text class="g-rotulo" x="${esquerda - 5}" y="${(+y + 3).toFixed(1)}" text-anchor="end">${eixo.formatar(v)}</text>`;
  }
  const idades = [];
  for (let x = Math.ceil(xMin / 10) * 10; x <= xMax; x += 10) idades.push(x);
  if (idades.length < 2) idades.splice(0, idades.length, Math.round(xMin), Math.round(xMax));
  idades.forEach(x => {
    grade += `<text class="g-rotulo" x="${X(x).toFixed(1)}" y="${h - 6}" text-anchor="middle">${x}</text>`;
  });
  if (eixo.min < 0) grade += `<line class="g-zero" x1="${esquerda}" x2="${w - direita}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}"/>`;

  let desenho = '';
  linhas.forEach(l => {
    const caminho = l.pontos.map(p => `${X(p[0]).toFixed(1)},${Y(Math.max(eixo.min, Math.min(eixo.max, p[1]))).toFixed(1)}`).join(' ');
    if (l.area) {
      const primeiro = X(l.pontos[0][0]).toFixed(1);
      const ultimo = X(l.pontos[l.pontos.length - 1][0]).toFixed(1);
      const chao = Y(Math.max(0, eixo.min)).toFixed(1);
      desenho += `<polygon class="g-area ${l.classe}" points="${primeiro},${chao} ${caminho} ${ultimo},${chao}"/>`;
    }
    desenho += `<polyline class="g-linha ${l.classe}" points="${caminho}"/>`;
  });

  return `<svg class="grafico" viewBox="0 0 ${w} ${h}" role="img" aria-label="${descricao}">${grade}${desenho}</svg>`;
}

/* Série da vida em dois gráficos: patrimônio e (felicidade + saúde) */
function graficosHTML(serie) {
  if (!serie || serie.length < 2) return '<p class="info">Ainda não há anos suficientes para desenhar o gráfico.</p>';
  const patrimonio = serie.map(p => [p[0], p[1]]);
  const valores = patrimonio.map(p => p[1]);
  const maxV = Math.max(...valores);
  const minV = Math.min(...valores);
  const eixoDinheiro = { min: minV < 0 ? -arredondarEscala(-minV) : 0, max: arredondarEscala(Math.max(maxV, 1)), formatar: abreviarValor };
  const dinheiro = graficoSVG([{ classe: 'g-patrimonio', pontos: patrimonio, area: true }], eixoDinheiro, 'Patrimônio ao longo da vida');
  const estado = graficoSVG([
    { classe: 'g-felicidade', pontos: serie.map(p => [p[0], p[2]]) },
    { classe: 'g-saude', pontos: serie.map(p => [p[0], p[3]]) },
  ], { min: 0, max: 100, formatar: v => String(Math.round(v)) }, 'Felicidade e saúde ao longo da vida');
  return `<div class="cartao-grafico"><p class="legenda"><i class="sw sw-patrimonio"></i>Patrimônio (R$) por idade</p>${dinheiro}</div>`
    + `<div class="cartao-grafico"><p class="legenda"><i class="sw sw-felicidade"></i>Felicidade <i class="sw sw-saude"></i>Saúde, por idade</p>${estado}</div>`;
}

/* Números de destaque de uma série, para o resumo de uma vida */
function resumoDaSerie(serie) {
  if (!serie || !serie.length) return null;
  let pico = serie[0];
  serie.forEach(p => { if (p[1] > pico[1]) pico = p; });
  const media = i => Math.round(serie.reduce((t, p) => t + p[i], 0) / serie.length);
  return { picoPatrimonio: pico[1], idadeDoPico: pico[0], felicidadeMedia: media(2), saudeMedia: media(3) };
}