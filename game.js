(() => {
  'use strict';

  const CHAVE_SAVE = 'vidasim:save:v1';
  const CHAVE_CONQUISTAS = 'vidasim:conquistas:v1';
  const CHAVE_VIDAS = 'lifestyle:vidas';
  const CHAVE_DESAFIOS = 'lifestyle:desafios';
  const MAX_VIDAS = 30;
  const MAX_PASSADO = 120;
  const STATS = ['saude', 'felicidade', 'inteligencia', 'aparencia'];
  const EXTRAS = ['fama', 'notas'];
  const ROTULO = {
    saude: 'saúde', felicidade: 'felicidade', inteligencia: 'inteligência',
    aparencia: 'aparência', dinheiro: 'dinheiro', salario: 'salário',
    fama: 'fama', notas: 'notas',
  };

  const $ = sel => document.querySelector(sel);
  const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const sortear = lista => lista[Math.floor(Math.random() * lista.length)];
  const clamp = v => Math.max(0, Math.min(100, Math.round(v)));
  const brl = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const valor = (v, estado) => (typeof v === 'function' ? v(estado) : v);
  const fmt = n => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} mi`
    : n >= 1000 ? `${(n / 1000).toFixed(1).replace('.', ',')} mil` : String(n));
  const el = (tag, classe, texto) => {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto;
    return e;
  };

  let s = null;            // estado da vida atual
  let emEscolha = false;   // true enquanto algum painel está aberto
  let painelLivre = false; // true se o painel aberto pode ser fechado (menus), false para escolhas de eventos
  let globais = [];        // conquistas já desbloqueadas em qualquer vida
  let passado = [];        // fotos do passado, para voltar no tempo (ficam só na memória)
  let registroAtual = null; // id da vida registrada no histórico (para desfazer se voltar no tempo)
  let tituloDoPainel = null; // painel aberto agora, para só voltar ao topo quando for outro painel
  let ultimoDesafio = null; // último desafio resolvido { id, ok } (para desfazer se voltar no tempo)
  let visualNovo = visualPadrao();
  let generoAnterior = visualNovo.genero;

  /* ---------- Estado e persistência ---------- */

  function novaVida(nome, cidade, visual) {
    const vida = {
      nome, cidade, visual, idade: 0,
      saude: rand(60, 100), felicidade: rand(60, 100),
      inteligencia: rand(30, 90), aparencia: rand(30, 90),
      dinheiro: 0, salario: 0, profissao: '', trilha: '',
      casado: false, filhos: 0, conquistas: [],
      fama: 0, notas: 70, treinos: 0, bola: 0, marciais: 0, meditacoes: 0, seguidores: 0,
      invest: { poupanca: 0, tesouro: 0, acoes: 0, cripto: 0 }, bens: [], pessoas: [], usadas: [],
      imoveis: [], moradia: 'familia', celular: null, computador: null, veiculos: [], pets: [],
      carreira: null, bootcamp: false, antecedentes: 0, preso: 0, vicio: 0, apostasAno: 0, cassinoLiquido: 0,
      destinos: [], viagemAno: -1, religiao: null, fe: 0, voluntariados: 0, politica: null, geracao: 1,
      serie: [], registrada: false, desafio: null,
      agenda: [], marcas: [], consequencias: 0,
      emprestimo: 0, previdencia: 0, nomeSujo: 0, faliu: 0, anosContribuidos: 0, picoSalario: 0,
      plano: 'nenhum', doencas: [], pendentes: [], checkups: 0, checkupAno: -99, curasGraves: 0, prevenidoAno: false,
      materias: null,
      vivo: true, causa: '', vistos: [], recentes: [],
      feed: [{ idade: 0, itens: [{ texto: `Você nasceu em ${cidade}.`, tipo: 'evento' }] }],
    };
    vida.materias = sortearMaterias(vida.inteligencia);
    vida.pessoas = pessoasIniciais(vida);
    const [mae, pai] = vida.pessoas;
    vida.feed[0].itens[0].texto = `Você nasceu em ${cidade}, ${visual.genero === 'feminino' ? 'filha' : 'filho'} de ${mae.nome} e ${pai.nome}.`;
    return vida;
  }

  // Completa campos que não existiam em jogos salvos por versões anteriores
  function migrar(e) {
    e.conquistas = e.conquistas || [];
    e.vistos = e.vistos || [];
    e.recentes = e.recentes || [];
    e.usadas = e.usadas || [];
    e.bens = e.bens || [];
    e.imoveis = e.imoveis || [];
    e.celular = e.celular || null;
    e.computador = e.computador || null;
    e.veiculos = e.veiculos || [];
    e.pets = e.pets || [];
    ['antecedentes', 'preso', 'vicio', 'apostasAno', 'cassinoLiquido', 'fe', 'voluntariados'].forEach(k => { e[k] = e[k] || 0; });
    ['emprestimo', 'previdencia', 'nomeSujo', 'faliu', 'anosContribuidos', 'picoSalario'].forEach(k => { e[k] = e[k] || 0; });
    e.destinos = e.destinos || [];
    if (e.viagemAno === undefined) e.viagemAno = -1;
    e.religiao = e.religiao || null;
    e.politica = e.politica || null;
    e.geracao = e.geracao || 1;
    e.serie = e.serie || [];
    if (e.desafio === undefined) e.desafio = null;
    e.agenda = e.agenda || [];
    e.plano = e.plano || 'nenhum';
    e.doencas = e.doencas || [];
    e.pendentes = e.pendentes || [];
    e.checkups = e.checkups || 0;
    if (e.checkupAno === undefined) e.checkupAno = -99;
    e.curasGraves = e.curasGraves || 0;
    if (!e.materias) e.materias = sortearMaterias(e.inteligencia);
    e.marcas = e.marcas || [];
    e.consequencias = e.consequencias || 0;
    if (e.carreira === undefined) {
      // jogos antigos: descobre a carreira pelo nome do cargo
      e.carreira = null;
      Object.entries(CARREIRAS).forEach(([id, def]) => {
        const nivel = def.niveis.findIndex(n => n.nome === e.profissao);
        if (nivel >= 0 && !e.carreira) e.carreira = { id, nivel, desempenho: 60, anos: 0, desempregado: false };
      });
    }
    // moto e carro eram itens da loja nas versões antigas: viram veículos
    ['moto', 'carro'].forEach(id => {
      if (!e.bens.includes(id)) return;
      e.bens = e.bens.filter(b => b !== id);
      e.veiculos.push({ id: `v-${id}`, tipo: id, nome: id === 'moto' ? 'Moto' : 'Carro usado', valor: id === 'moto' ? 9000 : 22000, saldo: 0, parcela: 0, anos: 0 });
    });
    e.moradia = e.moradia || (e.idade >= 18 ? 'aluguel' : 'familia');
    e.visual = normalizarVisual(e.visual);
    e.invest = e.invest || { poupanca: 0, tesouro: 0, acoes: 0, cripto: 0 };
    ['fama', 'treinos', 'bola', 'marciais', 'meditacoes', 'seguidores'].forEach(k => { e[k] = e[k] || 0; });
    if (e.notas === undefined) e.notas = 70;
    if (!e.pessoas) e.pessoas = pessoasIniciais(e);
    e.pessoas.forEach(p => { if (!p.visual) p.visual = visualDaPessoa(p.tipo, p.genero, e); });
    return e;
  }

  function salvar() {
    try { localStorage.setItem(Conta.chave(CHAVE_SAVE), JSON.stringify(s)); } catch (e) { /* sem storage, segue o jogo */ }
  }

  function carregar() {
    try {
      const bruto = localStorage.getItem(Conta.chave(CHAVE_SAVE));
      return bruto ? migrar(JSON.parse(bruto)) : null;
    } catch (e) { return null; }
  }

  function apagarSave() {
    try { localStorage.removeItem(Conta.chave(CHAVE_SAVE)); } catch (e) { /* ignora */ }
  }

  function carregarGlobais() {
    try {
      const lista = JSON.parse(localStorage.getItem(Conta.chave(CHAVE_CONQUISTAS)));
      return Array.isArray(lista) ? lista : [];
    } catch (e) { return []; }
  }

  function salvarGlobais() {
    try { localStorage.setItem(Conta.chave(CHAVE_CONQUISTAS), JSON.stringify(globais)); } catch (e) { /* ignora */ }
  }

  /* ---------- Voltar no tempo ---------- */

  // Guarda o estado antes de cada ano. O histórico de texto (feed) só cresce,
  // então basta lembrar quantas linhas existiam para cortar na volta.
  function guardarPassado() {
    const { feed, ...resto } = s;
    const ultimo = feed[feed.length - 1];
    passado.push({ resto: JSON.parse(JSON.stringify(resto)), nFeed: feed.length, nItens: ultimo.itens.length });
    if (passado.length > MAX_PASSADO) passado.shift();
  }

  function voltarNoTempo(anos = 1) {
    if (!passado.length) return;
    let foto = null;
    for (let i = 0; i < anos && passado.length; i++) foto = passado.pop();
    const feed = s.feed.slice(0, foto.nFeed);
    feed[feed.length - 1].itens = feed[feed.length - 1].itens.slice(0, foto.nItens);
    s = { ...foto.resto, feed };
    if (registroAtual) { // a vida que tinha terminado deixa de existir no histórico
      salvarVidas(carregarVidas().filter(v => v.id !== registroAtual));
      registroAtual = null;
    }
    if (ultimoDesafio && s.desafio && s.desafio.id === ultimoDesafio.id && s.desafio.status === 'andamento') desfazerRegistroDesafio();
    log(`Você voltou no tempo e está com ${s.idade} anos de novo.`, null, 'quieto');
    fecharEscolha();
    $('#tela-fim').hidden = true;
    render();
    salvar();
  }

  /* ---------- Regras do jogo ---------- */

  function aplicar(efeitos = {}, set) {
    STATS.forEach(k => {
      if (!efeitos[k]) return;
      // quanto mais alto o atributo, mais difícil melhorar (retorno decrescente)
      const ganho = efeitos[k] > 0 && s[k] >= 80 ? Math.ceil(efeitos[k] / 2) : efeitos[k];
      s[k] = clamp(s[k] + ganho);
    });
    EXTRAS.forEach(k => { if (efeitos[k]) s[k] = clamp((s[k] || 0) + efeitos[k]); });
    if (efeitos.dinheiro) s.dinheiro += efeitos.dinheiro;
    if (efeitos.salario) s.salario = Math.max(0, s.salario + efeitos.salario);
    const mudancas = valor(set, s);
    if (mudancas) Object.assign(s, mudancas);
  }

  function desgasteDoTempo() {
    s.felicidade = clamp(s.felicidade - rand(0, 3)); // a rotina também cansa
    if (s.idade > 70) s.saude = clamp(s.saude - rand(0, 3));
    else if (s.idade > 50) s.saude = clamp(s.saude - rand(0, 2));
    else if (s.idade > 30) s.saude = clamp(s.saude - rand(0, 1));
    if (s.idade > 40) s.aparencia = clamp(s.aparencia - 1);
    if (s.idade > 60) s.inteligencia = clamp(s.inteligencia - rand(0, 2));
  }

  function atualizarNotas() {
    if (!estudando(s)) return;
    derivarMaterias(s);
    s.notas = clamp(s.notas + (s.inteligencia - 50) / 10 + bonusComputador(s) / 10 + rand(-4, 3));
    if (s.notas < 35) {
      aplicar({ felicidade: -4 });
      log(s.idade < 18 ? 'Você ficou de recuperação e passou raspando.' : 'Você pegou dependência em uma matéria.', { felicidade: -4 }, 'resultado');
    } else if (s.notas >= 90) {
      aplicar({ felicidade: 3 });
      log('Você foi um dos melhores alunos da turma.', { felicidade: 3 }, 'resultado');
    }
  }

  function atualizarFama() {
    if (s.fama > 0) s.fama = clamp(s.fama - 2);
    if (s.fama >= 30) s.dinheiro += s.fama * 400; // patrocínios e publis
    s.seguidores = Math.round(s.seguidores * 0.97);
  }

  function atualizarFinancas() {
    const ganho = rendimentoAnual(s);
    if (ganho !== 0) log(`Seus investimentos ${ganho > 0 ? 'renderam' : 'perderam'} ${brl(Math.abs(ganho))} neste ano.`, null, 'resultado');
    if (ganho > 0) {
      const imp = Math.round(ganho * IMPOSTO_SOBRE_GANHOS);
      s.dinheiro -= imp;
      log(`Imposto sobre o lucro dos investimentos: ${brl(imp)}.`, null, 'quieto');
    }
  }

  function atualizarPessoas() {
    passarAnoPessoas(s).forEach(ev => {
      aplicar(ev.efeitos);
      log(ev.texto, ev.efeitos, 'evento');
    });
  }

  function atualizarPrisao() {
    passarAnoPrisao(s).forEach(ev => {
      aplicar(ev.efeitos);
      log(ev.texto, ev.efeitos, 'evento');
    });
  }

  function atualizarSaude() {
    passarAnoSaude(s).forEach(ev => {
      if (ev.morte) { if (s.vivo) morrer(ev.morte); return; }
      aplicar(ev.efeitos);
      log(ev.texto, ev.efeitos, 'evento');
    });
  }

  function atualizarFe() {
    passarAnoFe(s);
  }

  function atualizarPolitica() {
    passarAnoPolitica(s).forEach(ev => {
      aplicar(ev.efeitos);
      log(ev.texto, ev.efeitos, 'evento');
    });
  }

  function atualizarCarreira() {
    passarAnoCarreira(s).forEach(ev => {
      aplicar(ev.efeitos);
      log(ev.texto, ev.efeitos, 'evento');
    });
  }

  function atualizarCassino() {
    passarAnoCassino(s).forEach(ev => {
      aplicar(ev.efeitos);
      log(ev.texto, ev.efeitos, 'evento');
    });
  }

  function atualizarPets() {
    passarAnoPets(s).forEach(ev => {
      aplicar(ev.efeitos);
      log(ev.texto, ev.efeitos, 'evento');
    });
  }

  function atualizarVeiculos() {
    passarAnoVeiculos(s).forEach(ev => {
      aplicar(ev.efeitos);
      log(ev.texto, ev.efeitos, 'evento');
    });
  }

  function atualizarImoveis() {
    passarAnoImoveis(s).forEach(ev => {
      aplicar(ev.efeitos);
      log(ev.texto, ev.efeitos, 'evento');
    });
  }

  /* ---------- Histórico: gráficos e vidas anteriores ---------- */

  function carregarVidas() {
    try {
      const lista = JSON.parse(localStorage.getItem(Conta.chave(CHAVE_VIDAS)));
      return Array.isArray(lista) ? lista : [];
    } catch (e) { return []; }
  }

  function salvarVidas(lista) {
    try { localStorage.setItem(Conta.chave(CHAVE_VIDAS), JSON.stringify(lista.slice(0, MAX_VIDAS))); } catch (e) { /* ignora */ }
  }

  // um ponto por ano: [idade, patrimônio, felicidade, saúde]; no mesmo ano, o ponto é atualizado
  function registrarSerie() {
    const ponto = [s.idade, Math.round(patrimonio(s)), s.felicidade, s.saude];
    const ultimo = s.serie[s.serie.length - 1];
    if (ultimo && ultimo[0] === s.idade) s.serie[s.serie.length - 1] = ponto;
    else s.serie.push(ponto);
  }

  function registrarVida() {
    if (s.registrada) return;
    const final = FINAIS.find(f => f.ok(s));
    const registro = {
      id: `v${Date.now()}${rand(0, 999)}`, nome: s.nome, geracao: s.geracao || 1, cidade: s.cidade, idade: s.idade, causa: s.causa,
      final: `${final.icone} ${final.titulo}`, patrimonio: Math.round(patrimonio(s)), profissao: s.profissao || fase(),
      nota: Math.round(STATS.reduce((soma, k) => soma + s[k], 0) / STATS.length), conquistas: s.conquistas.length,
      visual: s.visual, serie: s.serie,
    };
    salvarVidas([registro, ...carregarVidas()]);
    s.registrada = true;
    registroAtual = registro.id;
    salvar();
  }

  /* ---------- Desafios ---------- */

  function carregarDesafios() {
    try {
      const registros = JSON.parse(localStorage.getItem(Conta.chave(CHAVE_DESAFIOS)));
      return registros && typeof registros === 'object' ? registros : {};
    } catch (e) { return {}; }
  }

  function salvarDesafios(registros) {
    try { localStorage.setItem(Conta.chave(CHAVE_DESAFIOS), JSON.stringify(registros)); } catch (e) { /* ignora */ }
  }

  function registrarDesafio(id, cumprido) {
    const registros = carregarDesafios();
    const r = registros[id] || { cumprido: 0, tentativas: 0 };
    r.tentativas += 1;
    if (cumprido) r.cumprido += 1;
    registros[id] = r;
    salvarDesafios(registros);
    ultimoDesafio = { id, ok: cumprido };
  }

  function desfazerRegistroDesafio() {
    const registros = carregarDesafios();
    const r = registros[ultimoDesafio.id];
    if (r) {
      r.tentativas = Math.max(0, r.tentativas - 1);
      if (ultimoDesafio.ok) r.cumprido = Math.max(0, r.cumprido - 1);
      salvarDesafios(registros);
    }
    ultimoDesafio = null;
  }

  function verificarDesafio() {
    const escolhido = s.desafio;
    if (!escolhido || escolhido.status !== 'andamento') return;
    const def = desafioPorId(escolhido.id);
    if (!def) return;
    let resultado = def.avaliar(s);
    if (resultado === 'andamento' && !s.vivo) {
      // desafios de família continuam se houver herdeiro
      resultado = def.atravessa && herdeirosPossiveis(s).length ? 'andamento' : 'falhou';
    }
    if (resultado === 'andamento') return;
    escolhido.status = resultado;
    escolhido.idade = s.idade;
    registrarDesafio(def.id, resultado === 'cumprido');
    if (resultado === 'cumprido') {
      aplicar({ felicidade: 10 });
      log(`Desafio cumprido: ${def.icone} ${def.nome}!`, { felicidade: 10 }, 'conquista');
    } else {
      log(`Desafio não cumprido: ${def.icone} ${def.nome}.`, null, 'quieto');
    }
  }

  function textoDoDesafio() {
    const def = desafioPorId(s.desafio.id);
    const { status, idade } = s.desafio;
    if (status === 'cumprido') return `Cumprido aos ${idade} anos!`;
    if (status === 'falhou') return idade === s.idade && !s.vivo ? 'Não cumprido.' : `Não cumprido (a chance acabou aos ${idade} anos).`;
    return s.vivo ? def.progresso(s) : 'Em andamento: continue a história com um herdeiro.';
  }

  function morrer(causa) {
    s.vivo = false;
    s.causa = causa;
    log(`Você faleceu aos ${s.idade} anos. Causa: ${causa}.`, null, 'morte');
  }

  function checarMorte() {
    if (s.saude <= 0) { morrer(causaDaMorte(s)); return true; }
    const base = s.idade > 30 ? 0.0008 * Math.pow(1.1, s.idade - 30) : 0.001;
    const fator = 1 + (50 - s.saude) / 100;
    if (Math.random() < base * fator || s.idade >= 110) {
      morrer(sortear(s.idade < 40 ? CAUSAS_JOVEM : CAUSAS_IDOSO));
      return true;
    }
    return false;
  }

  function escolherEvento() {
    const ok = e => !e.condicao || e.condicao(s);
    const marco = EVENTOS.find(e => e.idadeExata === s.idade && !s.vistos.includes(e.id) && ok(e));
    if (marco) return marco;

    // consequências de escolhas antigas: dispara a primeira que já venceu e cujas condições ainda valem
    const devidas = s.agenda.filter(a => a.quando <= s.idade);
    for (const a of devidas) {
      const consequencia = EVENTOS.find(e => e.id === a.id);
      if (!consequencia) { s.agenda = s.agenda.filter(x => x !== a); continue; }
      if (ok(consequencia)) { s.agenda = s.agenda.filter(x => x !== a); return consequencia; }
      if (s.idade - a.quando >= 3) s.agenda = s.agenda.filter(x => x !== a); // esperou demais: a história se perdeu
    }
    if (Math.random() > 0.7) return null;

    const pool = EVENTOS.filter(e =>
      e.idadeExata === undefined && !e.encadeado &&
      s.idade >= (e.min ?? 0) && s.idade <= (e.max ?? 120) &&
      !s.recentes.includes(e.id) &&
      !(e.unico && s.vistos.includes(e.id)) &&
      ok(e)
    );
    if (!pool.length) return null;
    // sorteio com peso: eventos com "peso" maior aparecem mais (o padrão é 1)
    let sorte = Math.random() * pool.reduce((soma, e) => soma + (e.peso || 1), 0);
    for (const e of pool) {
      sorte -= e.peso || 1;
      if (sorte <= 0) return e;
    }
    return pool[pool.length - 1];
  }

  function registrarEvento(ev) {
    s.vistos.push(ev.id);
    if (ev.encadeado) s.consequencias = (s.consequencias || 0) + 1;
    s.recentes.push(ev.id);
    if (s.recentes.length > 6) s.recentes.shift();
  }
  
  /* ---------- Fluxo de um ano ---------- */

  function envelhecer() {
    if (!s || !s.vivo || emEscolha) return;
    guardarPassado();
    s.idade++;
    s.feed.push({ idade: s.idade, itens: [] });
    s.usadas = [];
    desgasteDoTempo();
    atualizarNotas();
    atualizarFama();
    atualizarFinancas();
    atualizarPessoas();
    atualizarPets();
    atualizarSaude();
    if (!s.vivo) return concluir();
    const estavaPreso = s.preso > 0;
    atualizarPrisao();
    atualizarCarreira();
    atualizarCassino();
    s.apostasAno = 0;
    atualizarFe();
    atualizarPolitica();
    if (s.idade >= 18) {
      const imposto = impostoDeRenda(s);
      s.dinheiro += s.salario + rendaImoveis(s) - gastoAnual(s) - imposto;
      if (imposto > 0) log(`Você pagou ${brl(imposto)} de imposto de renda.`, null, 'quieto');
    }
    atualizarVeiculos();
    atualizarImoveis();
    passarAnoDinheiro(s).forEach(ev => { aplicar(ev.efeitos); log(ev.texto, ev.efeitos, 'evento'); });
    if (checarMorte()) return concluir();
    if (estavaPreso) {
      log('Mais um ano atrás das grades.', null, 'quieto');
      return concluir();
    }

    const ev = escolherEvento();
    if (!ev) {
      log(sortear(FRASES_ANO_TRANQUILO), null, 'quieto');
      return concluir();
    }
    executar(ev);
  }

  function executar(ev) {
    registrarEvento(ev);
    const texto = valor(ev.texto, s);
    if (!ev.escolhas) {
      log(texto, ev.efeitos, 'evento');
      aplicar(ev.efeitos, ev.set);
      aplicarEncadeamento(ev);
      return concluir();
    }
    log(texto, null, 'evento');
    abrirEscolha(texto, ev.escolhas.filter(e => !e.se || e.se(s)));
  }

  // "marca" guarda uma decisão na história da vida; "agenda" marca um evento para daqui a alguns anos
  function aplicarEncadeamento(r) {
    [].concat(r.marca || []).forEach(m => { if (!s.marcas.includes(m)) s.marcas.push(m); });
    [].concat(r.agenda || []).forEach(a => s.agenda.push({ id: a.id, quando: s.idade + rand(a.em[0], a.em[1]) }));
  }

  // "reabrir" volta para o painel de onde a ação saiu (menus)
  function resolver(escolha, reabrir) {
    let r = escolha;
    if (escolha.chance !== undefined && Math.random() > valor(escolha.chance, s)) r = escolha.falha;
    aplicar(r.efeitos, r.set);
    aplicarEncadeamento(r);
    log(valor(r.resultado, s), r.efeitos, 'resultado');
    const folha = document.querySelector('.folha');
    const rolagem = folha ? folha.scrollTop : 0; // o painel fecha e reabre, então guardo a posição da lista
    const titulo = tituloDoPainel;
    fecharEscolha();
    concluir();
    if (reabrir && s.vivo) {
      if (s.preso > 0) abrirPrisao(); // quem foi preso só tem acesso à prisão
      else {
        reabrir();
        if (folha && titulo && tituloDoPainel === titulo) folha.scrollTop = rolagem; // mesmo painel: volta para onde estava
      }
    }
  }

  function verificarConquistas() {
    verificarDesafio();
    CONQUISTAS.forEach(c => {
      if (s.conquistas.includes(c.id) || !c.ok(s)) return;
      s.conquistas.push(c.id);
      if (!globais.includes(c.id)) globais.push(c.id);
      log(`Conquista desbloqueada: ${c.icone} ${c.nome}`, null, 'conquista');
    });
    salvarGlobais();
  }

  function concluir() {
    if (s.vivo && s.saude <= 0) morrer(causaDaMorte(s));
    if (s.vivo && verificarLiberdade(s)) {
      aplicar({ felicidade: 8 });
      log('Você foi solto e tenta recomeçar a vida.', { felicidade: 8 }, 'evento');
    }
    verificarConquistas();
    registrarSerie();
    render();
    salvar();
    if (!s.vivo) mostrarFim();
  }

  /* ---------- Log ---------- */

  function log(texto, efeitos, tipo) {
    const ano = s.feed[s.feed.length - 1];
    const temEfeito = efeitos && Object.keys(efeitos).length > 0;
    ano.itens.push({ texto, efeitos: temEfeito ? efeitos : null, tipo });
  }

  /* ---------- Interface: tela principal ---------- */

  function fase() {
    if (s.idade < 3) return 'Bebê';
    if (s.idade < 13) return 'Criança';
    if (s.idade < 18) return 'Adolescente';
    if (s.idade < 65) return 'Adulto';
    return 'Idoso';
  }

  function escolaAtual() {
    if (s.idade >= 6 && s.idade <= 14) return `${s.idade - 5}º ano do Fundamental`;
    if (s.idade >= 15 && s.idade <= 17) return `${s.idade - 14}º ano do Ensino Médio`;
    if (s.trilha === 'faculdade' && s.idade >= 18 && s.idade <= 21) return `${s.idade - 17}º ano de ${s.curso}`;
    return '';
  }

  function criarTags(efeitos) {
    const wrap = el('div', 'tags');
    Object.entries(efeitos).forEach(([k, v]) => {
      if (!v) return;
      const sinal = v > 0 ? '+' : '';
      const texto = (k === 'dinheiro' || k === 'salario')
        ? `${ROTULO[k]} ${sinal}${brl(v)}`
        : `${sinal}${v} ${ROTULO[k]}`;
      wrap.append(el('span', `tag tag-${k}`, texto));
    });
    return wrap;
  }

  function renderFeed() {
    const lista = $('#feed');
    lista.innerHTML = '';
    s.feed.forEach(ano => {
      const li = el('li', 'ano');
      li.append(el('h3', '', ano.idade === 0 ? 'Nascimento' : `${ano.idade} anos`));
      ano.itens.forEach(item => {
        li.append(el('p', item.tipo || '', item.texto));
        if (item.efeitos) li.append(criarTags(item.efeitos));
      });
      lista.append(li);
    });
    lista.scrollTop = lista.scrollHeight;
  }

  function render() {
    $('#nome').textContent = s.nome;
    $('#profissao').textContent = ((estudando(s) && escolaAtual()) || s.profissao || fase()) + (s.geracao > 1 ? ` (${s.geracao}ª geração)` : '');
    $('#avatar').innerHTML = avatarSVG(s.visual, s.idade); // só desenha cores de paletas fixas, sem texto digitado
    $('#idade').textContent = s.idade;
    const din = $('#dinheiro');
    din.textContent = brl(s.dinheiro);
    din.classList.toggle('negativo', s.dinheiro < 0);
    STATS.forEach(k => {
      $(`#barra-${k}`).style.width = `${s[k]}%`;
      $(`#valor-${k}`).textContent = s[k];
    });
    EXTRAS.forEach(k => {
      $(`#barra-${k}`).style.width = `${s[k] || 0}%`;
      $(`#valor-${k}`).textContent = s[k] || 0;
    });
    $('#linha-notas').hidden = !estudando(s);
    $('#linha-fama').hidden = !(s.fama > 0);
    $('#btn-envelhecer').disabled = !s.vivo;
    $('#btn-menu').disabled = !s.vivo;
    renderFeed();
  }

  /* ---------- Interface: painéis (escolhas e menus) ---------- */

  function abrirEscolha(texto, escolhas) {
    emEscolha = true;
    painelLivre = false;
    tituloDoPainel = null;
    $('#btn-x').hidden = true; // uma escolha de evento precisa ser respondida
    $('#modal-texto').textContent = texto;
    const caixa = $('#modal-opcoes');
    caixa.innerHTML = '';
    escolhas.forEach(e => {
      const b = el('button', 'opcao', e.label);
      b.type = 'button';
      b.addEventListener('click', () => resolver(e));
      caixa.append(b);
    });
    $('#modal').hidden = false;
    caixa.querySelector('button')?.focus();
    render();
  }

  function fecharEscolha() {
    emEscolha = false;
    painelLivre = false;
    tituloDoPainel = null;
    $('#btn-x').hidden = true;
    $('#modal').hidden = true;
  }

  function abrirPainel(titulo) {
    emEscolha = true;
    painelLivre = true;
    const folha = document.querySelector('.folha');
    if (folha && titulo !== tituloDoPainel) folha.scrollTop = 0; // painel novo abre no topo; o mesmo painel mantém a posição
    tituloDoPainel = titulo;
    $('#btn-x').hidden = false; // painéis de menu podem ser fechados pelo ✕ no topo
    $('#modal-texto').textContent = titulo;
    const caixa = $('#modal-opcoes');
    caixa.innerHTML = '';
    $('#modal').hidden = false;
    return caixa;
  }

  function rodape(caixa) {
    const linha = el('div', 'rodape-painel');
    const menu = el('button', 'link', 'Voltar ao menu');
    menu.type = 'button';
    menu.addEventListener('click', abrirHub);
    const fechar = el('button', 'link', 'Fechar');
    fechar.type = 'button';
    fechar.addEventListener('click', fecharEscolha);
    linha.append(menu, fechar);
    caixa.append(linha);
  }

  function botaoAcao(caixa, a, reabrir) {
    const b = el('button', 'opcao');
    b.type = 'button';
    b.append(el('strong', '', a.nome));
    const motivo = a.indisponivel ? a.indisponivel(s) : null;
    const usada = s.usadas.includes(a.id);
    const apoio = motivo || (usada ? 'Já feito este ano' : valor(a.desc, s));
    if (apoio) b.append(el('small', '', apoio));
    if (motivo || usada) b.disabled = true;
    else b.addEventListener('click', () => { s.usadas.push(a.id); resolver(a, reabrir); });
    caixa.append(b);
  }

  function listaAcoes(caixa, acoes, reabrir) {
    const visiveis = acoes.filter(a => s.idade >= (a.min ?? 0) && s.idade <= (a.max ?? 120) && (!a.condicao || a.condicao(s)));
    if (!visiveis.length) caixa.append(el('p', 'info', 'Nada disponível nesta idade.'));
    let grupo = null;
    visiveis.forEach(a => {
      if (a.categoria && a.categoria !== grupo) { grupo = a.categoria; caixa.append(el('h4', 'grupo', `${ICONE_GRUPO[grupo] || ''} ${grupo}`.trim())); }
      botaoAcao(caixa, a, reabrir);
    });
  }

  // Painel padrão: informação opcional no topo + lista de ações
  function abrirSecao(titulo, acoes, intro) {
    const caixa = abrirPainel(titulo);
    if (intro) intro(caixa);
    listaAcoes(caixa, acoes, () => abrirSecao(titulo, acoes, intro));
    rodape(caixa);
  }

  function resumo(caixa, linhas) {
    const dl = el('dl', 'resumo');
    linhas.forEach(([k, v]) => {
      const linha = el('div');
      linha.append(el('dt', '', k), el('dd', '', v));
      dl.append(linha);
    });
    caixa.append(dl);
  }

  function abrirHub() {
    if (!s || !s.vivo) return;
    if (s.preso > 0) return abrirPrisao();
    const caixa = abrirPainel('Menu');
    const itens = [
      ['🏃', 'Atividades', 'Corpo, mente e vida social', () => abrirSecao('Atividades', ATIVIDADES.filter(a => ['Corpo e esporte', 'Mente', 'Vida social'].includes(a.categoria)))],
      ['🎓', 'Escola e faculdade', 'Boletim, matérias, estágio e pós', abrirEducacao],
      ['💼', 'Carreira', 'Promoções, mudança de área e emprego', abrirCarreira],
      ['❤️', 'Relacionamentos', 'Família, amigos e amor', abrirRelacionamentos],
      ['🩺', 'Saúde', 'Plano, check-up e tratamentos', abrirSaude],
      ['🐾', 'Pets', 'Adote e cuide dos seus bichos', abrirPets],
      ['📈', 'Finanças e investimentos', 'Saldo, patrimônio e rendimentos', abrirFinancas],
      ['🏠', 'Imóveis', 'Compre, financie, alugue e venda', abrirImoveis],
      ['🚗', 'Veículos', 'Compre, financie e venda carros e motos', abrirVeiculos],
      ['🛍️', 'Shopping', 'Celulares, computadores, roupas e mais', abrirShopping],
      ['📱', 'Redes sociais e fama', 'Seguidores, publis e carreira artística', abrirRedes],
      ['🧭', 'Caminhos de vida', 'Viagens, fé e política', abrirCaminhos],
      ['🎰', 'Cassino', 'Roleta, caça-níquel, apostas e loteria', abrirCassino],
      ['🕵️', 'Crimes', 'Dinheiro rápido, risco alto', abrirCrimes],
      ['💇', 'Aparência', 'Mude o seu visual', abrirAparencia],
      ['⏪', 'Voltar no tempo', 'Desfaça anos da sua vida', abrirTempo],
      ['📊', 'Histórico e gráficos', 'Evolução desta vida e vidas anteriores', abrirHistorico],
      ['🎯', 'Desafios', 'Seu desafio e todos os outros', abrirDesafios],
      ['🎨', 'Tema', 'Claro, escuro e outros visuais', abrirTemas],
      ['👤', 'Conta', `${Conta.nome()}${Conta.ehConvidado() ? ' (sem conta)' : ''}`, abrirConta],
    ];
    itens.forEach(([icone, nome, desc, fn]) => {
      const b = el('button', 'opcao hub');
      b.type = 'button';
      b.append(el('span', 'hub-icone', icone), el('strong', '', nome), el('small', '', desc));
      b.addEventListener('click', fn);
      caixa.append(b);
    });
    const fechar = el('button', 'link', 'Fechar');
    fechar.type = 'button';
    fechar.addEventListener('click', fecharEscolha);
    caixa.append(fechar);
  }

  function abrirMenu() {
    if (!s || !s.vivo || emEscolha) return;
    abrirHub();
  }

  function abrirConta() {
    const caixa = abrirPainel('Conta');
    caixa.append(el('p', 'info', Conta.ehConvidado()
      ? 'Você está jogando como convidado. Crie uma conta para ter vidas, conquistas e saves separados.'
      : `Você está logado como ${Conta.nome()}. Os saves, as vidas e as conquistas desta conta ficam separados dos outros.`));
    const sair = el('button', 'opcao', Conta.ehConvidado() ? '🔑 Entrar ou criar conta' : '🚪 Sair da conta');
    sair.type = 'button';
    sair.addEventListener('click', () => { salvar(); Conta.sair(); });
    caixa.append(sair);
    if (!Conta.ehConvidado()) {
      const apagar = el('button', 'opcao', '🗑️ Apagar esta conta e os jogos dela');
      apagar.type = 'button';
      apagar.addEventListener('click', () => {
        if (confirm('Apagar a conta e todas as vidas, conquistas e saves dela? Isso não tem volta.')) Conta.excluir();
      });
      caixa.append(apagar);
    }
    rodape(caixa);
  }

  function abrirEducacao() {
    const ordem = ['Estudos', 'Matérias', 'Faculdade'];
    const acoes = ATIVIDADES.filter(a => ordem.includes(a.categoria)).sort((a, b) => ordem.indexOf(a.categoria) - ordem.indexOf(b.categoria));
    abrirSecao('Escola e faculdade', acoes, caixa => {
      const concluido = s.vistos.includes('marco-22-faculdade');
      const texto = estudando(s) ? `Você está no ${escolaAtual()}.`
        : concluido ? `Você se formou em ${s.curso}.`
          : s.trancou ? `Você trancou o curso de ${s.curso || 'faculdade'} e foi trabalhar.`
            : 'Você não está estudando agora.';
      caixa.append(el('p', 'info', texto));
      if (estudando(s)) {
        const situacao = s.notas >= 60 ? 'Aprovado' : s.notas >= 35 ? 'Em recuperação' : 'Reprovando';
        resumo(caixa, [['Nota geral', `${s.notas} de 100 (${situacao})`]].concat(Object.entries(MATERIAS).map(([k, m]) => [`${m.icone} ${m.nome}`, `${s.materias[k]} de 100`])));
      }
      const trajetoria = [];
      if (s.iniciacao) trajetoria.push('Iniciação científica');
      if (s.intercambioUniversitario) trajetoria.push('Intercâmbio na faculdade');
      if (s.posGraduacao) trajetoria.push('Pós-graduação');
      if (s.idioma) trajetoria.push('Inglês fluente');
      if (s.olimpiada) trajetoria.push('Medalha em olimpíada de matemática');
      if (s.redacao) trajetoria.push('Premiado em concurso de redação');
      if (trajetoria.length) resumo(caixa, [['Trajetória', trajetoria.join(', ')]]);
    });
  }

  function abrirSaude() {
    const caixa = abrirPainel('Saúde');
    const nomePlano = s.idade < 18 ? 'Plano da família' : PLANOS[s.plano || 'nenhum'].nome;
    resumo(caixa, [['Saúde', `${s.saude} de 100`], ['Atendimento', nomePlano], ['Check-ups feitos', String(s.checkups || 0)]]);
    caixa.append(el('h4', 'grupo', '🩺 Seu quadro de saúde'));
    const visiveis = doencasVisiveis(s);
    if (!visiveis.length) caixa.append(el('p', 'info', 'Nenhum problema de saúde diagnosticado. Check-ups ajudam a descobrir cedo o que ainda não dá sintomas.'));
    visiveis.forEach(d => {
      const def = DOENCAS[d.id];
      const a = atendimento(s, d);
      const card = el('div', 'pessoa');
      const topo = el('div', 'pessoa-topo');
      topo.append(el('strong', '', `${def.icone} ${def.nome}`), el('small', '', def.tipo === 'grave' ? 'Grave' : 'Crônica'));
      const custo = s.idade < 18 ? 'A família cuida do tratamento.' : a.publico ? 'Rede pública: de graça, com fila.' : `Tratamento: ${reais(a.custo)} por ano.`;
      card.append(topo, el('p', 'info', `${d.tratando ? 'Em tratamento.' : 'Sem tratamento.'} ${custo}`));
      const b = el('button', 'opcao pequeno', d.tratando ? 'Interromper o tratamento' : 'Começar o tratamento');
      b.type = 'button';
      b.addEventListener('click', () => {
        s.doencas = s.doencas.map(x => (x.id === d.id ? { ...x, tratando: !x.tratando } : x));
        salvar();
        abrirSaude();
      });
      card.append(b);
      caixa.append(card);
    });
    listaAcoes(caixa, ACOES_SAUDE.concat(ACOES_PLANO), abrirSaude);
    rodape(caixa);
  }

  function abrirRedes() {
    abrirSecao('Redes sociais e fama', REDES.concat(ATIVIDADES.filter(a => a.categoria === 'Fama')), caixa => {
      resumo(caixa, [['Seguidores', fmt(s.seguidores || 0)], ['Fama', String(s.fama)]]);
    });
  }

  function abrirRelacionamentos() {
    const caixa = abrirPainel('Relacionamentos');
    listaAcoes(caixa, ACOES_RELACIONAMENTO, abrirRelacionamentos);
    if (!s.pessoas.length) caixa.append(el('p', 'info', 'Você ainda não tem ninguém por perto.'));
    s.pessoas.forEach(p => {
      const card = el('div', 'pessoa pessoa-com-foto');
      const topo = el('div', 'pessoa-topo');
      topo.append(el('strong', '', p.nome), el('small', '', `${ROTULO_PESSOA[p.tipo]}, ${p.idade} anos`));
      const trilho = el('div', 'trilho');
      const barra = el('i');
      barra.style.width = `${p.relacao}%`;
      trilho.append(barra);
      const linha = el('div', 'linha-botoes');
      acoesPessoa(p).forEach(a => {
        const b = el('button', 'opcao pequeno', a.nome);
        b.type = 'button';
        const bloqueada = (a.indisponivel && a.indisponivel(s)) || s.usadas.includes(a.id);
        if (bloqueada) b.disabled = true;
        else b.addEventListener('click', () => { s.usadas.push(a.id); resolver(a, abrirRelacionamentos); });
        linha.append(b);
      });
      const corpo = el('div', 'pessoa-corpo');
      corpo.append(topo, trilho, linha);
      const foto = el('div', 'avatar avatar-pessoa');
      foto.innerHTML = avatarSVG(p.visual, p.idade); // só paletas fixas
      card.append(foto, corpo);
      caixa.append(card);
    });
    rodape(caixa);
  }
  
  function abrirFinancas() {
    const caixa = abrirPainel('Finanças e investimentos');
    resumo(caixa, [
      ['Saldo em conta', brl(s.dinheiro)],
      ['Salário por ano', brl(s.salario)],
      ['Gastos por ano', brl(gastoAnual(s))],
      ['Imposto de renda por ano', brl(impostoDeRenda(s))],
      ['Dívida do empréstimo', brl(s.emprestimo || 0)],
      ['Previdência privada', brl(s.previdencia || 0)],
      ['Investido', brl(totalInvestido(s))],
      ['Patrimônio total', brl(patrimonio(s))],
    ]);
    if (s.idade < 18) {
      caixa.append(el('p', 'info', 'Você poderá investir a partir dos 18 anos.'));
      rodape(caixa);
      return;
    }
    if (s.nomeSujo > 0) caixa.append(el('p', 'info', `Nome sujo por mais ${s.nomeSujo} ano(s): sem crédito.`));
    if (s.dinheiro < 0) caixa.append(el('p', 'info', 'Saldo negativo: o cheque especial cobra 40% de juros ao ano.'));
    caixa.append(el('h4', 'grupo', '💳 Crédito e previdência'));
    ACOES_DINHEIRO.forEach(a => {
      if (a.visivel && !a.visivel(s)) return;
      const motivo = a.bloqueio(s);
      const b = el('button', 'opcao pequeno', a.nome);
      b.type = 'button';
      b.disabled = !!motivo;
      b.append(el('small', '', motivo || valor(a.desc, s)));
      b.addEventListener('click', () => {
        const r = a.aplicar(s);
        log(r.texto, r.efeitos, 'resultado');
        render(); salvar(); abrirFinancas();
      });
      caixa.append(b);
    });
    INVESTIMENTOS.forEach(inv => {
      const saldo = s.invest[inv.id] || 0;
      caixa.append(el('h4', 'grupo', `${inv.icone} ${inv.nome} (${inv.risco})`));
      caixa.append(el('p', 'info', `Aplicado: ${brl(saldo)}`));
      const linha = el('div', 'linha-botoes');
      [5000, 20000].forEach(v => {
        const b = el('button', 'opcao pequeno', `Aplicar ${brl(v)}`);
        b.type = 'button';
        b.disabled = s.dinheiro < v;
        b.addEventListener('click', () => {
          investir(s, inv.id, v);
          log(`Você aplicou ${brl(v)} em ${inv.nome}.`, { dinheiro: -v }, 'resultado');
          render(); salvar(); abrirFinancas();
        });
        linha.append(b);
      });
      const r = el('button', 'opcao pequeno', 'Resgatar tudo');
      r.type = 'button';
      r.disabled = saldo <= 0;
      r.addEventListener('click', () => {
        const v = resgatar(s, inv.id);
        log(`Você resgatou ${brl(v)} de ${inv.nome}.`, { dinheiro: v }, 'resultado');
        render(); salvar(); abrirFinancas();
      });
      linha.append(r);
      caixa.append(linha);
    });
    rodape(caixa);
  }

  function abrirShopping() {
    const caixa = abrirPainel('Shopping');
    resumo(caixa, [
      ['Saldo', brl(s.dinheiro)],
      ['Celular', nomeAparelho(s, 'celular')],
      ['Computador', nomeAparelho(s, 'computador')],
    ]);
    const secoes = [
      ['📱', 'Celulares', 'iPhone, Galaxy, Motorola, Xiaomi e mais', CELULARES_ACOES, 'celular'],
      ['💻', 'Computadores', 'Notebooks, MacBooks e PCs de mesa', COMPUTADORES_ACOES, 'computador'],
      ['🛒', 'Outras compras', 'Roupas, viagens, bicicleta e mais', LOJA_ACOES, null],
    ];
    secoes.forEach(([icone, nome, desc, acoes, tipo]) => {
      const b = el('button', 'opcao hub');
      b.type = 'button';
      b.append(el('span', 'hub-icone', icone), el('strong', '', nome), el('small', '', desc));
      b.addEventListener('click', () => abrirSecao(nome, acoes, c => {
        const linhas = [['Saldo', brl(s.dinheiro)]];
        if (tipo) linhas.push(['Seu aparelho atual', nomeAparelho(s, tipo)], ['Valor de troca', brl(valorAparelho(s, tipo))]);
        resumo(c, linhas);
      }));
      caixa.append(b);
    });
    rodape(caixa);
  }

  function abrirDesafios() {
    const caixa = abrirPainel('Desafios');
    const registros = carregarDesafios();
    if (s && s.desafio) {
      const def = desafioPorId(s.desafio.id);
      caixa.append(el('h4', 'grupo', '🎯 Seu desafio'));
      const card = el('div', 'pessoa');
      const topo = el('div', 'pessoa-topo');
      topo.append(el('strong', '', `${def.icone} ${def.nome}`), el('small', '', def.nivel));
      const estado = el('p', 'info', textoDoDesafio());
      card.append(topo, el('p', 'info', def.desc), estado);
      const rotulo = { cumprido: 'Cumprido', falhou: 'Não cumprido', andamento: 'Em andamento' }[s.desafio.status];
      card.append(el('span', `desafio-status ${s.desafio.status}`, rotulo));
      caixa.append(card);
    } else {
      caixa.append(el('p', 'info', 'Você está em jogo livre. Escolha um desafio ao criar o próximo personagem.'));
    }
    ['Fácil', 'Médio', 'Difícil'].forEach(nivel => {
      caixa.append(el('h4', 'grupo', nivel));
      DESAFIOS.filter(d => d.nivel === nivel).forEach(d => {
        const r = registros[d.id];
        const card = el('div', 'pessoa');
        const topo = el('div', 'pessoa-topo');
        topo.append(el('strong', '', `${d.icone} ${d.nome}`), el('small', '', r && r.cumprido ? `✓ ${r.cumprido}x` : ''));
        card.append(topo, el('p', 'info', d.desc), el('p', 'info', r ? `Cumprido ${r.cumprido} de ${r.tentativas} tentativa(s).` : 'Ainda não tentado.'));
        caixa.append(card);
      });
    });
    const linha = el('div', 'rodape-painel');
    if (s && s.vivo) {
      const menu = el('button', 'link', 'Voltar ao menu');
      menu.type = 'button';
      menu.addEventListener('click', abrirHub);
      linha.append(menu);
    }
    const fechar = el('button', 'link', 'Fechar');
    fechar.type = 'button';
    fechar.addEventListener('click', fecharEscolha);
    linha.append(fechar);
    caixa.append(linha);
  }

  function blocoGraficos(serie) {
    const bloco = el('div');
    bloco.innerHTML = graficosHTML(serie); // só números e palavras fixas
    return bloco;
  }

  function abrirHistorico() {
    const caixa = abrirPainel('Histórico e gráficos');
    if (s) {
      caixa.append(el('h4', 'grupo', '📈 Esta vida'));
      caixa.append(blocoGraficos(s.serie));
    }
    caixa.append(el('h4', 'grupo', '🕰️ Vidas anteriores'));
    const vidas = carregarVidas();
    if (!vidas.length) caixa.append(el('p', 'info', 'Nenhuma vida terminada ainda. Quando um personagem morrer, ele aparece aqui.'));
    vidas.forEach(v => {
      const b = el('button', 'opcao herdeiro');
      b.type = 'button';
      const foto = el('div', 'avatar');
      foto.innerHTML = avatarSVG(v.visual, v.idade); // só paletas fixas
      b.append(foto, el('strong', '', `${v.nome}${v.geracao > 1 ? ` (${v.geracao}ª geração)` : ''}`), el('small', '', `${v.idade} anos, ${v.final}, ${brl(v.patrimonio)}`));
      b.addEventListener('click', () => abrirVidaAnterior(v));
      caixa.append(b);
    });
    const linha = el('div', 'rodape-painel');
    if (s && s.vivo) {
      const menu = el('button', 'link', 'Voltar ao menu');
      menu.type = 'button';
      menu.addEventListener('click', abrirHub);
      linha.append(menu);
    }
    const fechar = el('button', 'link', 'Fechar');
    fechar.type = 'button';
    fechar.addEventListener('click', fecharEscolha);
    linha.append(fechar);
    caixa.append(linha);
  }

  function abrirVidaAnterior(v) {
    const caixa = abrirPainel(v.nome);
    resumo(caixa, [
      ['Geração', `${v.geracao}ª`], ['Cidade', v.cidade], ['Morreu aos', `${v.idade} anos`], ['Causa', v.causa],
      ['Final', v.final], ['Profissão', v.profissao], ['Patrimônio', brl(v.patrimonio)], ['Nota da vida', `${v.nota}/100`], ['Conquistas', String(v.conquistas)],
    ]);
    const r = resumoDaSerie(v.serie);
    if (r) resumo(caixa, [['Maior patrimônio', `${brl(r.picoPatrimonio)} aos ${r.idadeDoPico} anos`], ['Felicidade média', `${r.felicidadeMedia} de 100`], ['Saúde média', `${r.saudeMedia} de 100`]]);
    caixa.append(blocoGraficos(v.serie));
    const linha = el('div', 'rodape-painel');
    const voltar = el('button', 'link', 'Voltar ao histórico');
    voltar.type = 'button';
    voltar.addEventListener('click', abrirHistorico);
    const fechar = el('button', 'link', 'Fechar');
    fechar.type = 'button';
    fechar.addEventListener('click', fecharEscolha);
    linha.append(voltar, fechar);
    caixa.append(linha);
  }

  function abrirTemas() {
    const folha = document.querySelector('.folha');
    const rolagem = folha ? folha.scrollTop : 0; // mantém a posição da lista ao trocar de tema
    const caixa = abrirPainel('Tema do jogo');
    caixa.append(el('p', 'info', 'Escolha o visual. A escolha fica salva neste aparelho.'));
    const atual = temaAtual();
    const iconeGrupo = { Claros: '☀️', Escuros: '🌙', Especiais: '✨' };
    let grupoAtual = null;
    TEMAS.forEach(tema => {
      if (tema.grupo !== grupoAtual) {
        grupoAtual = tema.grupo;
        caixa.append(el('h4', 'grupo', `${iconeGrupo[grupoAtual] || ''} ${grupoAtual}`.trim()));
      }
      const b = el('button', 'opcao tema');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(tema.id === atual));
      const previa = el('span', 'tema-previa');
      tema.cores.forEach(cor => { const bolinha = el('i'); bolinha.style.background = cor; previa.append(bolinha); });
      b.append(el('strong', '', `${tema.id === atual ? '✓ ' : ''}${tema.nome}`), el('small', '', tema.desc), previa);
      b.addEventListener('click', () => { aplicarTema(tema.id); abrirTemas(); });
      caixa.append(b);
    });
    const linha = el('div', 'rodape-painel');
    if (s && s.vivo) {
      const menu = el('button', 'link', 'Voltar ao menu');
      menu.type = 'button';
      menu.addEventListener('click', abrirHub);
      linha.append(menu);
    }
    const fechar = el('button', 'link', 'Fechar');
    fechar.type = 'button';
    fechar.addEventListener('click', fecharEscolha);
    linha.append(fechar);
    caixa.append(linha);
    $('#modal').hidden = false;
    if (folha) folha.scrollTop = rolagem;
  }

  function abrirCaminhos() {
    const caixa = abrirPainel('Caminhos de vida');
    const itens = [
      ['✈️', 'Viagens', 'Conheça lugares no Brasil e no mundo', abrirViagens],
      ['✨', 'Fé e espiritualidade', 'Religião, valores e comunidade', abrirFe],
      ['🗳️', 'Política', 'Do bairro ao país, de forma fictícia', abrirPolitica],
    ];
    itens.forEach(([icone, nome, desc, fn]) => {
      const b = el('button', 'opcao hub');
      b.type = 'button';
      b.append(el('span', 'hub-icone', icone), el('strong', '', nome), el('small', '', desc));
      b.addEventListener('click', fn);
      caixa.append(b);
    });
    rodape(caixa);
  }

  function abrirViagens() {
    abrirSecao('Viagens', ACOES_VIAGEM, caixa => {
      resumo(caixa, [
        ['Destinos conhecidos', `${(s.destinos || []).length} de ${DESTINOS.length}`],
        ['Continentes', `${continentesVisitados(s).length} de ${CONTINENTES.length}`],
        ['Viagem deste ano', s.viagemAno === s.idade ? 'Já feita' : 'Disponível'],
      ]);
      caixa.append(el('p', 'info', 'Custo aproximado de uma viagem de cerca de 10 dias. Você pode fazer uma por ano.'));
    });
  }

  function abrirFe() {
    const caixa = abrirPainel('Fé e espiritualidade');
    const caminho = temCaminho(s) ? RELIGIOES[s.religiao] : null;
    resumo(caixa, [
      ['Caminho', caminho ? `${caminho.icone} ${caminho.nome}` : 'Ainda não escolhido'],
      ['Engajamento na comunidade', `${s.fe || 0} de 100`],
    ]);
    caixa.append(el('p', 'info', 'Todas as crenças, e a ausência delas, funcionam com as mesmas regras no jogo. A escolha é sua.'));
    if (s.idade < 10) {
      caixa.append(el('p', 'info', 'Você poderá escolher o seu caminho a partir dos 10 anos.'));
      rodape(caixa);
      return;
    }
    if (caminho) listaAcoes(caixa, ACOES_FE, abrirFe);
    caixa.append(el('h4', 'grupo', caminho ? '🔄 Mudar de caminho' : '🧭 Escolher um caminho'));
    const jaEscolheu = s.usadas.includes('fe-escolher');
    const linha = el('div', 'linha-botoes');
    Object.entries(RELIGIOES).forEach(([id, r]) => {
      if (id === s.religiao) return;
      const b = el('button', 'opcao pequeno', `${r.icone} ${r.nome}`);
      b.type = 'button';
      b.disabled = jaEscolheu;
      b.addEventListener('click', () => {
        s.usadas.push('fe-escolher');
        const mudou = !!s.religiao;
        s.religiao = id;
        s.fe = mudou ? 25 : 35;
        aplicar({ felicidade: mudou ? -1 : 3 });
        log(`Você escolheu o caminho: ${r.nome}.`, { felicidade: mudou ? -1 : 3 }, 'resultado');
        verificarConquistas(); render(); salvar(); abrirFe();
      });
      linha.append(b);
    });
    caixa.append(linha);
    if (jaEscolheu) caixa.append(el('p', 'info', 'Você já escolheu um caminho este ano.'));
    rodape(caixa);
  }

  function abrirPolitica() {
    abrirSecao('Política', ACOES_POLITICA, caixa => {
      const p = s.politica;
      resumo(caixa, p ? [
        ['Cargo', p.emExercicio ? `${CARGOS_POLITICOS[p.cargo].nome} (ano ${p.anos + 1} de 4)` : p.cargo >= 0 ? `Ex-${CARGOS_POLITICOS[p.cargo].nome}` : 'Filiado, sem cargo'],
        ['Popularidade', `${p.popularidade} de 100`],
        ['Mandatos', String(p.mandatos)],
      ] : [['Situação', 'Sem filiação']]);
      caixa.append(el('p', 'info', 'Tudo aqui é fictício: não há partidos nem políticos reais, e nenhum lado é favorecido.'));
    });
  }

  function abrirCarreira() {
    abrirSecao('Carreira', ACOES_CARREIRA.concat(ACOES_MUDANCA), caixa => {
      resumo(caixa, resumoCarreira(s));
      caixa.append(el('p', 'info', 'Formação e bootcamp abrem novas carreiras. Antecedentes criminais fecham algumas portas.'));
    });
  }

  function abrirCrimes() {
    abrirSecao('Crimes', ACOES_CRIMES, caixa => {
      resumo(caixa, [['Antecedentes', String(s.antecedentes || 0)]]);
      caixa.append(el('p', 'info', 'Crime rende dinheiro rápido, mas pode dar multa e cadeia. Quem já tem antecedentes corre mais risco.'));
    });
  }

  function abrirPrisao() {
    abrirSecao('Prisão', ACOES_PRISAO, caixa => {
      resumo(caixa, [['Pena restante', `${s.preso} ${s.preso === 1 ? 'ano' : 'anos'}`]]);
      caixa.append(el('p', 'info', 'Você está preso. Cada ano que passa cobra a saúde e a felicidade, e o emprego é perdido.'));
    });
  }

  function abrirCassino() {
    const caixa = abrirPainel('Cassino');
    resumo(caixa, [
      ['Saldo', brl(s.dinheiro)],
      ['Resultado líquido no cassino', brl(s.cassinoLiquido || 0)],
      ['Nível de vício em jogos', `${Math.round(s.vicio || 0)} de 10`],
    ]);
    if (s.idade < 18) {
      caixa.append(el('p', 'info', 'Apostas só a partir dos 18 anos.'));
      rodape(caixa);
      return;
    }
    caixa.append(el('p', 'info', 'A casa sempre leva vantagem a longo prazo. Apostar demais vicia, e o vício cobra o seu preço.'));
    JOGOS.forEach(jogo => {
      caixa.append(el('h4', 'grupo', `${jogo.icone} ${jogo.nome}`));
      caixa.append(el('p', 'info', jogo.desc));
      const linha = el('div', 'linha-botoes');
      jogo.apostas.forEach(valorAposta => {
        const b = el('button', 'opcao pequeno', `Apostar ${brl(valorAposta)}`);
        b.type = 'button';
        b.disabled = s.dinheiro < valorAposta;
        b.addEventListener('click', () => {
          const resultado = jogo.jogar(valorAposta);
          registrarAposta(s, resultado);
          aplicar({ felicidade: resultado.delta > 0 ? 2 : -1 });
          log(resultado.texto, { dinheiro: resultado.delta }, 'resultado');
          verificarConquistas(); render(); salvar(); abrirCassino();
        });
        linha.append(b);
      });
      caixa.append(linha);
    });
    if ((s.vicio || 0) >= 3) {
      caixa.append(el('h4', 'grupo', '🙏 Ajuda'));
      const ajuda = el('button', 'opcao', `Procurar um grupo de apoio (${brl(CUSTO_AJUDA)})`);
      ajuda.type = 'button';
      ajuda.disabled = s.dinheiro < CUSTO_AJUDA;
      ajuda.addEventListener('click', () => {
        procurarAjuda(s);
        aplicar({ felicidade: 3 });
        log('Você começou a frequentar um grupo de apoio e sente que está retomando o controle.', { dinheiro: -CUSTO_AJUDA, felicidade: 3 }, 'resultado');
        verificarConquistas(); render(); salvar(); abrirCassino();
      });
      caixa.append(ajuda);
    }
    rodape(caixa);
  }
  
  function abrirPets() {
    const caixa = abrirPainel('Pets');
    resumo(caixa, [
      ['Pets', `${s.pets.length} de ${MAX_PETS}`],
      ['Custo por ano (ração e veterinário)', brl(custoPets(s))],
    ]);
    listaAcoes(caixa, ACOES_ADOCAO, abrirPets);
    s.pets.forEach(p => {
      const esp = ESPECIES_PET[p.especie];
      const card = el('div', 'pessoa pessoa-com-foto');
      const topo = el('div', 'pessoa-topo');
      topo.append(el('strong', '', p.nome), el('small', '', `${esp.icone} ${esp.nome}, ${p.idade} ${p.idade === 1 ? 'ano' : 'anos'}`));
      const trilho = el('div', 'trilho');
      const barra = el('i');
      barra.style.width = `${p.relacao}%`;
      trilho.append(barra);
      const linha = el('div', 'linha-botoes');
      acoesPet(p).forEach(a => {
        const b = el('button', 'opcao pequeno', a.nome);
        b.type = 'button';
        const bloqueada = (a.indisponivel && a.indisponivel(s)) || s.usadas.includes(a.id);
        if (bloqueada) b.disabled = true;
        else b.addEventListener('click', () => { s.usadas.push(a.id); resolver(a, abrirPets); });
        linha.append(b);
      });
      const corpo = el('div', 'pessoa-corpo');
      corpo.append(topo, trilho, linha);
      const foto = el('div', 'avatar avatar-pessoa');
      foto.innerHTML = petSVG(p); // só paletas fixas
      card.append(foto, corpo);
      caixa.append(card);
    });
    if (!s.pets.length) caixa.append(el('p', 'info', 'Você ainda não tem nenhum pet.'));
    rodape(caixa);
  }

  function abrirVeiculos() {
    const caixa = abrirPainel('Veículos');
    resumo(caixa, [
      ['Veículos na garagem', `${s.veiculos.length} de ${MAX_VEICULOS}`],
      ['Valor dos veículos', brl(valorVeiculos(s))],
      ['Dívida do financiamento', brl(dividaVeiculos(s))],
      ['Custo por ano (IPVA, seguro e combustível)', brl(custoVeiculos(s))],
    ]);
    if (s.idade < 18) {
      caixa.append(el('p', 'info', 'Você poderá ter um veículo a partir dos 18 anos.'));
      rodape(caixa);
      return;
    }

    const agir = fn => { fn(); verificarConquistas(); render(); salvar(); abrirVeiculos(); };
    const botao = (texto, desligado, fn) => {
      const b = el('button', 'opcao pequeno', texto);
      b.type = 'button';
      b.disabled = desligado;
      b.addEventListener('click', () => agir(fn));
      return b;
    };

    s.veiculos.forEach(v => {
      const card = el('div', 'pessoa');
      const topo = el('div', 'pessoa-topo');
      topo.append(el('strong', '', v.nome), el('small', '', v.tipo === 'moto' ? 'Moto' : 'Carro'));
      const detalhe = `Vale ${brl(v.valor)}${v.saldo ? `, dívida ${brl(v.saldo)}, parcela de ${brl(v.parcela)} por ano (${v.anos} anos)` : ', quitado'}`;
      const linha = el('div', 'linha-botoes');
      linha.append(botao('Vender', false, () => {
        const liquido = venderVeiculo(s, v.id);
        log(`Você vendeu ${v.nome} e ${liquido >= 0 ? 'recebeu' : 'pagou'} ${brl(Math.abs(liquido))} no acerto.`, { dinheiro: liquido }, 'resultado');
      }));
      card.append(topo, el('p', 'info', detalhe), linha);
      caixa.append(card);
    });

    const cheio = s.veiculos.length >= MAX_VEICULOS;
    const comprar = (item, financiar) => {
      const entrada = financiar ? entradaVeiculo(item) : item.valor;
      Object.assign(s, comprarVeiculo(s, item.id, financiar));
      aplicar({ felicidade: item.felicidade, aparencia: item.aparencia });
      log(`Você comprou ${item.nome} por ${brl(item.valor)}${financiar ? ', financiado em 5 anos' : ' à vista'}.`, { dinheiro: -entrada, felicidade: item.felicidade, aparencia: item.aparencia }, 'resultado');
    };
    ['moto', 'carro'].forEach(tipo => {
      caixa.append(el('h4', 'grupo', tipo === 'moto' ? '🏍️ Comprar uma moto' : '🚙 Comprar um carro'));
      CATALOGO_VEICULOS.filter(v => v.tipo === tipo).forEach(item => {
        const card = el('div', 'pessoa');
        const topo = el('div', 'pessoa-topo');
        topo.append(el('strong', '', item.nome), el('small', '', brl(item.valor)));
        const linha = el('div', 'linha-botoes');
        linha.append(
          botao('À vista', cheio || s.dinheiro < item.valor, () => comprar(item, false)),
          botao(`Financiar (entrada ${brl(entradaVeiculo(item))})`, cheio || s.dinheiro < entradaVeiculo(item), () => comprar(item, true)),
        );
        card.append(topo, linha);
        caixa.append(card);
      });
    });
    if (cheio) caixa.append(el('p', 'info', `A garagem está cheia (${MAX_VEICULOS} veículos). Venda um para comprar outro.`));
    rodape(caixa);
  }

  function textoMoradia() {
    const casa = s.imoveis.find(i => i.uso === 'moro');
    if (casa) return `${casa.nome} (seu)`;
    return s.moradia === 'familia' ? 'Com a família' : 'Aluguel';
  }

  function abrirImoveis() {
    const caixa = abrirPainel('Imóveis');
    resumo(caixa, [
      ['Moradia', textoMoradia()],
      ['Valor dos imóveis', brl(valorImoveis(s))],
      ['Dívida do financiamento', brl(dividaImoveis(s))],
      ['Renda de aluguel por ano', brl(rendaImoveis(s))],
    ]);
    if (s.idade < 18) {
      caixa.append(el('p', 'info', 'Você poderá ter imóveis a partir dos 18 anos.'));
      rodape(caixa);
      return;
    }

    const agir = fn => { fn(); verificarConquistas(); render(); salvar(); abrirImoveis(); };
    const botao = (texto, desligado, fn) => {
      const b = el('button', 'opcao pequeno', texto);
      b.type = 'button';
      b.disabled = desligado;
      b.addEventListener('click', () => agir(fn));
      return b;
    };

    if (!moroEmImovelProprio(s)) {
      caixa.append(el('h4', 'grupo', '🏡 Onde você mora'));
      const linha = el('div', 'linha-botoes');
      linha.append(
        botao('Morar com a família (grátis)', s.moradia === 'familia' || s.idade >= 30, () => { s.moradia = 'familia'; log('Você voltou a morar com a família.', null, 'resultado'); }),
        botao('Alugar um lugar (R$ 12.000 por ano)', s.moradia === 'aluguel', () => { s.moradia = 'aluguel'; log('Você alugou um lugar só seu.', null, 'resultado'); }),
      );
      caixa.append(linha);
    }

    s.imoveis.forEach(im => {
      const card = el('div', 'pessoa');
      const topo = el('div', 'pessoa-topo');
      topo.append(el('strong', '', im.nome), el('small', '', { moro: 'Você mora aqui', alugado: 'Alugado', vazio: 'Vazio' }[im.uso]));
      const detalhe = `Valor ${brl(im.valor)}${im.saldo ? `, dívida ${brl(im.saldo)}, parcela de ${brl(im.parcela)} por ano (${im.anos} anos)` : ', quitado'}`;
      const linha = el('div', 'linha-botoes');
      linha.append(
        botao('Morar aqui', im.uso === 'moro', () => { morarEm(s, im.id); log(`Você se mudou para ${im.nome}.`, null, 'resultado'); }),
        botao('Alugar para terceiros', im.uso === 'alugado', () => { alugarImovel(s, im.id); log(`Você colocou ${im.nome} para alugar.`, null, 'resultado'); }),
        botao('Vender', false, () => {
          const eraMoro = im.uso === 'moro';
          const liquido = venderImovel(s, im.id);
          if (eraMoro) s.moradia = 'aluguel';
          log(`Você vendeu ${im.nome} e recebeu ${brl(liquido)} líquidos.`, { dinheiro: liquido }, 'resultado');
        }),
      );
      card.append(topo, el('p', 'info', detalhe), linha);
      caixa.append(card);
    });

    caixa.append(el('h4', 'grupo', '🏗️ Comprar um imóvel'));
    const cheio = s.imoveis.length >= MAX_IMOVEIS;
    const comprar = (item, financiar) => {
      const entrada = financiar ? entradaImovel(item) : item.valor;
      Object.assign(s, comprarImovel(s, item.tipo, financiar));
      aplicar({ felicidade: 8 });
      log(`Você comprou ${item.nome} por ${brl(item.valor)}${financiar ? ', financiado em 30 anos' : ' à vista'}.`, { dinheiro: -entrada, felicidade: 8 }, 'resultado');
    };
    CATALOGO_IMOVEIS.forEach(item => {
      const card = el('div', 'pessoa');
      const topo = el('div', 'pessoa-topo');
      topo.append(el('strong', '', item.nome), el('small', '', brl(item.valor)));
      const linha = el('div', 'linha-botoes');
      linha.append(
        botao('À vista', cheio || s.dinheiro < item.valor, () => comprar(item, false)),
        botao(`Financiar (entrada ${brl(entradaImovel(item))})`, cheio || s.dinheiro < entradaImovel(item), () => comprar(item, true)),
      );
      card.append(topo, linha);
      caixa.append(card);
    });
    if (cheio) caixa.append(el('p', 'info', `Você já tem o máximo de ${MAX_IMOVEIS} imóveis.`));
    rodape(caixa);
  }

  function abrirAparencia() {
    const caixa = abrirPainel('Aparência');
    const rascunho = { ...s.visual };
    const custo = 150;
    const previa = el('div', 'avatar avatar-grande');
    previa.innerHTML = avatarSVG(rascunho, s.idade); // só paletas fixas
    const pickers = el('div');
    const salvarVisual = el('button', 'opcao', `Salvar visual (${brl(custo)})`);
    salvarVisual.type = 'button';

    const atualizar = () => {
      previa.innerHTML = avatarSVG(rascunho, s.idade);
      const mudou = JSON.stringify(rascunho) !== JSON.stringify(s.visual);
      salvarVisual.disabled = !mudou || s.dinheiro < custo || s.usadas.includes('visual');
    };

    caixa.append(previa, pickers, salvarVisual);
    criarPickers(pickers, rascunho, atualizar, ['pele', 'genero']);
    atualizar();
    salvarVisual.addEventListener('click', () => {
      s.usadas.push('visual');
      s.visual = rascunho;
      resolver({ efeitos: { dinheiro: -custo, aparencia: 2, felicidade: 2 }, resultado: 'Você renovou o visual e saiu do salão se sentindo outra pessoa.' }, abrirAparencia);
    });
    rodape(caixa);
  }

  function abrirTempo() {
    const caixa = abrirPainel('Voltar no tempo');
    caixa.append(el('p', 'info', passado.length
      ? `Você pode voltar até ${passado.length} ano(s). Tudo o que aconteceu depois será desfeito.`
      : 'Ainda não há passado para voltar. Envelheça pelo menos um ano.'));
    [1, 5].forEach(n => {
      const b = el('button', 'opcao', n === 1 ? 'Voltar 1 ano' : 'Voltar 5 anos');
      b.type = 'button';
      b.disabled = passado.length < n;
      b.addEventListener('click', () => voltarNoTempo(n));
      caixa.append(b);
    });
    rodape(caixa);
  }

  /* ---------- Interface: fim da vida ---------- */

  function epitafio() {
    const [melhor] = STATS.map(k => [k, s[k]]).sort((a, b) => b[1] - a[1])[0];
    const frases = {
      felicidade: 'Viveu feliz e rodeado de gente querida',
      inteligencia: 'Deixou muita sabedoria por onde passou',
      saude: 'Cuidou do corpo e colheu os frutos',
      aparencia: 'Sempre chamou atenção por onde passou',
    };
    const total = patrimonio(s);
    const fim = total > 100000 ? ' e deixou uma boa herança.' : total < 0 ? ', mas deixou algumas dívidas.' : '.';
    return frases[melhor] + fim;
  }

  function mostrarFim() {
    verificarDesafio(); // garante que o desafio esteja resolvido antes de mostrar o resultado
    registrarVida();
    $('#fim-grafico').innerHTML = graficosHTML(s.serie); // só números e palavras fixas
    const caixaDesafio = $('#fim-desafio');
    const defDesafio = s.desafio ? desafioPorId(s.desafio.id) : null;
    caixaDesafio.hidden = !defDesafio;
    if (defDesafio) {
      caixaDesafio.className = `fim-desafio ${s.desafio.status}`;
      caixaDesafio.textContent = `🎯 Desafio: ${defDesafio.icone} ${defDesafio.nome}. ${textoDoDesafio()}`;
    }
    const nota = Math.round(STATS.reduce((soma, k) => soma + s[k], 0) / STATS.length);
    $('#fim-foto').innerHTML = avatarSVG(s.visual, s.idade); // o rosto da última idade, só paletas fixas
    $('#fim-titulo').textContent = s.nome;
    $('#fim-idade').textContent = `${s.idade} anos`;
    $('#fim-causa').textContent = `Causa: ${s.causa}`;
    $('#fim-epitafio').textContent = epitafio();
    $('#fim-profissao').textContent = s.profissao || fase();
    $('#fim-dinheiro').textContent = brl(patrimonio(s));
    $('#fim-nota').textContent = `${nota}/100`;

    const final = FINAIS.find(f => f.ok(s));
    $('#fim-final').textContent = `${final.icone} ${final.titulo}`;
    $('#fim-final-desc').textContent = final.desc;

    const lista = $('#fim-conquistas');
    lista.innerHTML = '';
    s.conquistas.forEach(id => {
      const c = CONQUISTAS.find(x => x.id === id);
      if (c) lista.append(el('li', '', `${c.icone} ${c.nome}`));
    });
    $('#fim-conq').hidden = lista.children.length === 0;
    $('#btn-fim-voltar').disabled = passado.length === 0;

    // herdeiros: filhos com 16 anos ou mais podem continuar a história
    const listaHerdeiros = $('#fim-herdeiros-lista');
    listaHerdeiros.innerHTML = '';
    const herdeiros = herdeirosPossiveis(s);
    const filhos = filhosDe(s);
    $('#fim-herdeiros').hidden = filhos.length === 0;
    if (filhos.length && !herdeiros.length) {
      listaHerdeiros.append(el('p', 'info', 'Seus filhos ainda são jovens demais para continuar a história.'));
    }
    const casa = casaDaFamilia(s);
    herdeiros.forEach(h => {
      const b = el('button', 'opcao herdeiro');
      b.type = 'button';
      const foto = el('div', 'avatar');
      foto.innerHTML = avatarSVG(h.visual, h.idade); // só paletas fixas
      b.append(foto, el('strong', '', h.nome), el('small', '', `${h.idade} anos, herda ${brl(valorHeranca(s))}${casa ? ` e a casa (${casa.nome})` : ''}`));
      b.addEventListener('click', () => continuarComHerdeiro(h.id));
      listaHerdeiros.append(b);
    });
    $('#tela-fim').hidden = false;
    $('#btn-fim-nova').focus();
  }

  function continuarComHerdeiro(id) {
    const filho = s.pessoas.find(p => p.id === id);
    if (!filho) return;
    const base = novaVida(filho.nome, s.cidade, { ...filho.visual });
    s = montarHerdeiro(s, filho, base);
    registroAtual = null;
    ultimoDesafio = null;
    // o que a família já conquistou entra sem aviso, para o histórico do herdeiro não começar lotado
    const novas = s.geracao === 2 ? ['herdeiro'] : s.geracao === 3 ? ['dinastia'] : []; // só essas geram aviso
    CONQUISTAS.forEach(c => { if (!novas.includes(c.id) && c.ok(s)) s.conquistas.push(c.id); });
    passado = [];
    fecharEscolha();
    $('#tela-fim').hidden = true;
    mostrar('jogo');
    verificarConquistas();
    registrarSerie();
    render();
    salvar();
  }

  function abrirConquistas() {
    const lista = $('#lista-conquistas');
    lista.innerHTML = '';
    CONQUISTAS.forEach(c => {
      const li = el('li', globais.includes(c.id) ? 'conquista-item ganha' : 'conquista-item');
      const texto = el('div', 'conquista-texto');
      texto.append(el('strong', '', c.nome), el('span', '', c.desc));
      li.append(el('span', 'conquista-icone', c.icone), texto);
      lista.append(li);
    });
    const total = CONQUISTAS.filter(c => globais.includes(c.id)).length;
    $('#contagem-conquistas').textContent = `${total} de ${CONQUISTAS.length} desbloqueadas`;
    $('#tela-conquistas').hidden = false;
    $('#btn-conq-fechar').focus();
  }

  /* ---------- Criação do personagem e início ---------- */

  function mostrar(tela) {
    $('#tela-criar').hidden = tela !== 'criar';
    $('#tela-jogo').hidden = tela !== 'jogo';
  }

  function atualizarPrevia() {
    $('#previa').innerHTML = avatarSVG(visualNovo, 25); // só paletas fixas
  }

  // Ao trocar o gênero, ajusta o cabelo padrão e esconde a barba para o feminino
  function aoMudarVisual() {
    if (visualNovo.genero !== generoAnterior) {
      generoAnterior = visualNovo.genero;
      if (visualNovo.genero === 'feminino') {
        if (visualNovo.estilo === 'curto') visualNovo.estilo = 'longo';
        visualNovo.barba = 'nenhuma';
      } else if (visualNovo.estilo === 'longo') {
        visualNovo.estilo = 'curto';
      }
      criarPickers($('#pickers'), visualNovo, aoMudarVisual);
    }
    atualizarPrevia();
  }

  function atualizarDescDesafio() {
    const def = desafioPorId($('#campo-desafio').value);
    const caixa = $('#desc-desafio');
    if (!def) { caixa.textContent = 'Sem meta definida: jogue do seu jeito.'; return; }
    const r = carregarDesafios()[def.id];
    caixa.textContent = `${def.desc} Nível: ${def.nivel}.${r ? ` Cumprido ${r.cumprido} de ${r.tentativas} tentativa(s).` : ''}`;
  }

  function preencherDesafios() {
    const seletor = $('#campo-desafio');
    seletor.innerHTML = '';
    const livre = document.createElement('option');
    livre.value = '';
    livre.textContent = 'Sem desafio, jogo livre';
    seletor.append(livre);
    ['Fácil', 'Médio', 'Difícil'].forEach(nivel => {
      const grupo = document.createElement('optgroup');
      grupo.label = nivel;
      DESAFIOS.filter(d => d.nivel === nivel).forEach(d => {
        const op = document.createElement('option');
        op.value = d.id;
        op.textContent = `${d.icone} ${d.nome}`;
        grupo.append(op);
      });
      seletor.append(grupo);
    });
    seletor.addEventListener('change', atualizarDescDesafio);
    atualizarDescDesafio();
  }

  function prepararCriacao() {
    visualNovo = visualPadrao();
    generoAnterior = visualNovo.genero;
    criarPickers($('#pickers'), visualNovo, aoMudarVisual);
    atualizarPrevia();
  }

  function mostrarErro(e) {
    const caixa = $('#erro-jogo');
    if (!caixa) return;
    caixa.textContent = `Algo deu errado: ${e && e.message ? e.message : e}`;
    caixa.hidden = false;
  }

  function comecar(e) {
    e.preventDefault();
    try {
      const digitado = $('#campo-nome').value.trim();
      const nome = digitado || sortearNome(visualNovo.genero); // sem nome? sorteia do banco de nomes
      s = novaVida(nome, $('#campo-cidade').value, { ...visualNovo });
      registroAtual = null; // uma vida nova não pode desfazer o registro da anterior
      ultimoDesafio = null;
      const idDesafio = $('#campo-desafio').value;
      s.desafio = idDesafio ? { id: idDesafio, status: 'andamento', idade: null } : null;
      passado = [];
      mostrar('jogo');
      registrarSerie();
      render();
      salvar();
    } catch (erro) {
      console.error(erro);
      mostrarErro(erro);
    }
  }

  function reiniciar() {
    if (s && s.vivo && !confirm('Começar uma nova vida? A vida atual será perdida.')) return;
    apagarSave();
    s = null;
    passado = [];
    registroAtual = null;
    ultimoDesafio = null;
    fecharEscolha();
    $('#tela-fim').hidden = true;
    $('#campo-nome').value = '';
    $('#campo-desafio').value = '';
    atualizarDescDesafio();
    prepararCriacao();
    mostrar('criar');
    $('#campo-nome').focus();
  }

  function init() {
    // sem conta logada, mostra a tela de login e começa de novo quando a pessoa entrar
    if (!Conta.logado()) { aplicarTema(temaAtual(), false); return Conta.mostrarLogin(init); }
    $('#form-criar').addEventListener('submit', comecar);
    preencherDesafios();
    $('#btn-vidas-criar').addEventListener('click', abrirHistorico);
    $('#btn-tema-criar').addEventListener('click', abrirTemas);
    aplicarTema(temaAtual(), false);
    $('#btn-sortear').addEventListener('click', () => { $('#campo-nome').value = sortearNome(visualNovo.genero); });
    $('#btn-envelhecer').addEventListener('click', envelhecer);
    $('#btn-menu').addEventListener('click', abrirMenu);
    $('#btn-nova').addEventListener('click', reiniciar);
    $('#btn-fim-nova').addEventListener('click', reiniciar);
    $('#btn-fim-voltar').addEventListener('click', () => voltarNoTempo(1));
    $('#btn-fim-ver').addEventListener('click', () => { $('#tela-fim').hidden = true; });
    $('#btn-conquistas').addEventListener('click', abrirConquistas);
    $('#btn-conquistas-criar').addEventListener('click', abrirConquistas);
    $('#btn-conq-fechar').addEventListener('click', () => { $('#tela-conquistas').hidden = true; });
    $('#btn-x').addEventListener('click', fecharEscolha);
    $('#modal').addEventListener('click', e => { if (e.target === $('#modal') && painelLivre) fecharEscolha(); }); // toque no fundo escuro também fecha
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && emEscolha && painelLivre) fecharEscolha(); });

    globais = carregarGlobais();
    const salvo = carregar();
    prepararCriacao();
    if (salvo) {
      s = salvo;
      mostrar('jogo');
      render();
      if (!s.vivo) mostrarFim();
    } else {
      mostrar('criar');
    }
  }

  init();
})();