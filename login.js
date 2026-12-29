/*
  CONTAS E TELA DE LOGIN
  -----------------------
  O jogo não tem servidor, então as contas ficam no próprio navegador (localStorage):
    lifestyle:contas   { usuario: { nome, email, sal, hash, criada } }
    lifestyle:sessao   { id } da conta que está logada, ou { convidado: true }

  Cada conta tem os seus próprios saves, vidas, conquistas e desafios: as chaves do jogo ganham o
  prefixo "u:<usuario>:". O modo convidado usa as chaves de sempre, então os saves antigos continuam lá.

  CÓDIGO POR E-MAIL
  Ao criar a conta (e ao esquecer a senha) a pessoa recebe um código de 6 números no e-mail.
  Como não existe servidor, o e-mail sai pelo EmailJS (emailjs.com, plano grátis). Preencha as três
  chaves em EMAILJS abaixo. Sem elas o jogo entra em "modo demonstração": o código aparece na tela.
  O código é gerado no navegador, então isto confirma que o e-mail é da pessoa, mas não é segurança
  de verdade contra quem mexe nas ferramentas do navegador.

  A senha nunca é guardada: só um hash (PBKDF2 com sal quando o navegador tem crypto.subtle, e um hash
  simples quando não tem).
*/
const Conta = (() => {
  // Preencha com os dados da sua conta no EmailJS (passo a passo na mensagem do chat)
  const EMAILJS = { servico: 'service_lifestyle', modelo: '', chave: '' };

  const CHAVE_CONTAS = 'lifestyle:contas';
  const CHAVE_SESSAO = 'lifestyle:sessao';
  const USUARIO_VALIDO = /^[a-z0-9_]{2,20}$/;
  const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const SENHA_MINIMA = 4;
  const VALIDADE_CODIGO = 10 * 60 * 1000; // 10 minutos
  const TENTATIVAS_MAXIMAS = 5;
  const ESPERA_REENVIO = 30 * 1000; // 30 segundos entre um envio e outro

  let atual = null; // { id, nome } ou { convidado: true }
  let pendente = null; // cadastro ou troca de senha esperando o código do e-mail

  // Os testes trocam estas funções; o jsdom não recarrega a página nem envia e-mail
  const ganchos = {
    recarregar: () => location.reload(),
    agora: () => Date.now(),
    enviarEmail: async (para, nome, codigo) => {
      if (!EMAILJS.servico || !EMAILJS.modelo || !EMAILJS.chave) return { demo: true };
      const resposta = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: EMAILJS.servico,
          template_id: EMAILJS.modelo,
          user_id: EMAILJS.chave,
          template_params: { to_email: para, to_name: nome, codigo },
        }),
      });
      if (!resposta.ok) throw new Error('falha no envio');
      return { enviado: true };
    },
  };

  const ler = (chave, padrao) => {
    try { const v = JSON.parse(localStorage.getItem(chave)); return v == null ? padrao : v; } catch (e) { return padrao; }
  };
  const gravar = (chave, valor) => { try { localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) { /* sem storage */ } };

  const contas = () => ler(CHAVE_CONTAS, {});
  const normalizar = nome => String(nome || '').trim().toLowerCase();

  /* ---------- hash da senha ---------- */

  function sorteioHex(bytes) {
    const lista = new Uint8Array(bytes);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(lista);
    else for (let i = 0; i < bytes; i++) lista[i] = Math.floor(Math.random() * 256);
    return [...lista].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function sorteioCodigo() {
    let n;
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) n = crypto.getRandomValues(new Uint32Array(1))[0];
    else n = Math.floor(Math.random() * 4294967296);
    return String(n % 1000000).padStart(6, '0');
  }

  const temSubtle = () => typeof crypto !== 'undefined' && !!crypto.subtle && typeof TextEncoder !== 'undefined';

  async function pbkdf2(senha, sal) {
    const codificador = new TextEncoder();
    const material = await crypto.subtle.importKey('raw', codificador.encode(senha), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: codificador.encode(sal), iterations: 100000, hash: 'SHA-256' }, material, 256);
    return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // plano B para navegadores sem crypto.subtle (FNV-1a repetido); só embaralha, não protege
  function hashSimples(senha, sal) {
    let h = 2166136261;
    const texto = `${sal}:${senha}`;
    for (let volta = 0; volta < 2000; volta++) {
      for (let i = 0; i < texto.length; i++) {
        h ^= texto.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
      }
    }
    return h.toString(16).padStart(8, '0');
  }

  async function gerarHash(senha, sal) {
    return temSubtle() ? `p:${await pbkdf2(senha, sal)}` : `f:${hashSimples(senha, sal)}`;
  }

  async function conferirHash(senha, sal, hash) {
    if (hash.startsWith('p:')) return temSubtle() ? `p:${await pbkdf2(senha, sal)}` === hash : null; // null = não dá para conferir aqui
    return `f:${hashSimples(senha, sal)}` === hash;
  }

  /* ---------- regras ---------- */

  function validar(usuario, senha, email) {
    if (!USUARIO_VALIDO.test(normalizar(usuario))) return 'O usuário precisa ter de 2 a 20 letras, números ou _ (sem espaços ou acentos).';
    if (String(senha || '').length < SENHA_MINIMA) return `A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`;
    if (email !== undefined && !EMAIL_VALIDO.test(normalizar(email))) return 'Digite um e-mail válido, por exemplo nome@gmail.com.';
    return null;
  }

  // jo***@gmail.com: mostra só o começo do e-mail na tela
  const esconderEmail = email => {
    const [nome, dominio] = String(email).split('@');
    return `${nome.slice(0, 2)}${'*'.repeat(Math.max(1, Math.min(6, nome.length - 2)))}@${dominio}`;
  };

  // acha a conta pelo usuário ou pelo e-mail
  function acharId(texto) {
    const t = normalizar(texto);
    const todas = contas();
    if (todas[t]) return t;
    if (t.includes('@')) return Object.keys(todas).find(id => normalizar(todas[id].email) === t) || null;
    return null;
  }

  async function criar(usuario, senha, email) {
    const erro = validar(usuario, senha, email);
    if (erro) return { erro };
    const id = normalizar(usuario);
    const todas = contas();
    if (todas[id]) return { erro: 'Esse usuário já existe. Tente outro nome ou entre na conta.' };
    const sal = sorteioHex(8);
    todas[id] = { nome: String(usuario).trim(), email: email ? normalizar(email) : '', sal, hash: await gerarHash(senha, sal), criada: Date.now() };
    gravar(CHAVE_CONTAS, todas);
    atual = { id, nome: todas[id].nome };
    gravar(CHAVE_SESSAO, { id });
    return { ok: true };
  }

  async function entrar(usuarioOuEmail, senha) {
    const id = acharId(usuarioOuEmail);
    const conta = id ? contas()[id] : null;
    // mesma mensagem para usuário inexistente e senha errada
    const generico = { erro: 'Usuário, e-mail ou senha incorretos.' };
    if (!conta) return generico;
    const certo = await conferirHash(String(senha || ''), conta.sal, conta.hash);
    if (certo === null) return { erro: 'Esta conta foi criada em um navegador com outro tipo de proteção e não abre aqui.' };
    if (!certo) return generico;
    atual = { id, nome: conta.nome };
    gravar(CHAVE_SESSAO, { id });
    return { ok: true };
  }

  /* ---------- código de verificação por e-mail ---------- */

  async function enviarCodigo(p) {
    p.codigo = sorteioCodigo();
    p.expira = ganchos.agora() + VALIDADE_CODIGO;
    p.tentativas = 0;
    p.enviadoEm = ganchos.agora();
    try {
      const r = await ganchos.enviarEmail(p.email, p.nome, p.codigo);
      return { ok: true, email: esconderEmail(p.email), demo: r && r.demo ? p.codigo : undefined };
    } catch (e) {
      return { erro: 'Não foi possível enviar o e-mail agora. Confira o endereço e tente de novo.' };
    }
  }

  // passo 1 do cadastro: confere os dados e manda o código
  async function iniciarCadastro(usuario, email, senha) {
    const erro = validar(usuario, senha, email);
    if (erro) return { erro };
    const id = normalizar(usuario);
    const todas = contas();
    if (todas[id]) return { erro: 'Esse usuário já existe. Tente outro nome ou entre na conta.' };
    if (Object.values(todas).some(c => c.email && normalizar(c.email) === normalizar(email))) {
      return { erro: 'Esse e-mail já tem uma conta. Entre, ou toque em "Esqueci minha senha".' };
    }
    const p = { tipo: 'cadastro', usuario: String(usuario).trim(), nome: String(usuario).trim(), email: normalizar(email), senha };
    const r = await enviarCodigo(p);
    if (r.erro) return r;
    pendente = p;
    return r;
  }

  // passo 1 da troca de senha: acha a conta e manda o código
  async function iniciarRedefinicao(usuarioOuEmail) {
    const id = acharId(usuarioOuEmail);
    const conta = id ? contas()[id] : null;
    if (!conta) return { erro: 'Não achei uma conta com esse usuário ou e-mail.' };
    if (!conta.email) return { erro: 'Esta conta é antiga e não tem e-mail cadastrado, então não dá para trocar a senha por aqui.' };
    const p = { tipo: 'redefinir', id, nome: conta.nome, email: conta.email };
    const r = await enviarCodigo(p);
    if (r.erro) return r;
    pendente = p;
    return r;
  }

  async function reenviarCodigo() {
    if (!pendente) return { erro: 'Comece de novo: toque em voltar.' };
    if (ganchos.agora() - pendente.enviadoEm < ESPERA_REENVIO) return { erro: 'Espere alguns segundos para pedir outro código.' };
    return enviarCodigo(pendente);
  }

  function cancelarPendente() { pendente = null; }

  function conferirCodigo(codigo) {
    if (!pendente) return { erro: 'Comece de novo: toque em voltar.' };
    if (ganchos.agora() > pendente.expira) { pendente = null; return { erro: 'O código venceu. Volte e peça outro.' }; }
    if (pendente.tentativas >= TENTATIVAS_MAXIMAS) { pendente = null; return { erro: 'Muitas tentativas erradas. Volte e peça outro código.' }; }
    if (String(codigo || '').replace(/\s/g, '') !== pendente.codigo) {
      pendente.tentativas += 1;
      const restam = TENTATIVAS_MAXIMAS - pendente.tentativas;
      return { erro: restam > 0 ? `Código incorreto. Restam ${restam} tentativa${restam === 1 ? '' : 's'}.` : 'Muitas tentativas erradas. Volte e peça outro código.' };
    }
    return { ok: true };
  }

  // passo 2 do cadastro: com o código certo, cria a conta e entra
  async function confirmarCadastro(codigo) {
    const c = conferirCodigo(codigo);
    if (c.erro) return c;
    const p = pendente;
    pendente = null;
    return criar(p.usuario, p.senha, p.email);
  }

  // passo 2 da troca de senha: com o código certo, grava a senha nova e entra
  async function confirmarRedefinicao(codigo, novaSenha) {
    if (String(novaSenha || '').length < SENHA_MINIMA) return { erro: `A senha nova precisa ter pelo menos ${SENHA_MINIMA} caracteres.` };
    const c = conferirCodigo(codigo);
    if (c.erro) return c;
    const p = pendente;
    pendente = null;
    const todas = contas();
    const conta = todas[p.id];
    if (!conta) return { erro: 'Essa conta não existe mais.' };
    conta.sal = sorteioHex(8);
    conta.hash = await gerarHash(novaSenha, conta.sal);
    gravar(CHAVE_CONTAS, todas);
    atual = { id: p.id, nome: conta.nome };
    gravar(CHAVE_SESSAO, { id: p.id });
    return { ok: true };
  }

  function entrarComoConvidado() {
    atual = { convidado: true };
    gravar(CHAVE_SESSAO, { convidado: true });
  }

  // lembra quem estava logado ao recarregar a página
  function restaurar() {
    const sessao = ler(CHAVE_SESSAO, null);
    if (!sessao) return false;
    if (sessao.convidado) { atual = { convidado: true }; return true; }
    const conta = contas()[sessao.id];
    if (!conta) return false;
    atual = { id: sessao.id, nome: conta.nome };
    return true;
  }

  function sair(recarregar = true) {
    atual = null;
    try { localStorage.removeItem(CHAVE_SESSAO); } catch (e) { /* ignora */ }
    if (recarregar) { try { ganchos.recarregar(); } catch (e) { /* ignora */ } }
  }

  // apaga a conta e todos os jogos dela
  function excluir(recarregar = true) {
    if (!atual || !atual.id) return false;
    const prefixo = `u:${atual.id}:`;
    try {
      Object.keys(localStorage).filter(k => k.startsWith(prefixo)).forEach(k => localStorage.removeItem(k));
      const todas = contas();
      delete todas[atual.id];
      gravar(CHAVE_CONTAS, todas);
    } catch (e) { /* ignora */ }
    sair(recarregar);
    return true;
  }

  const logado = () => atual !== null || restaurar();
  const chave = base => (atual && atual.id ? `u:${atual.id}:${base}` : base);
  const nomeAtual = () => (atual ? (atual.convidado ? 'Convidado' : atual.nome) : '');
  const ehConvidado = () => !!(atual && atual.convidado);

  /* ---------- tela de login ---------- */

  let ligada = false;
  let modo = 'entrar'; // entrar ou criar
  let fluxo = 'cadastro'; // cadastro ou redefinir (qual código está esperando)

  function mostrarLogin(aoEntrar) {
    const $ = s => document.querySelector(s);
    ['#tela-criar', '#tela-jogo', '#tela-fim', '#tela-conquistas'].forEach(sel => { const e = $(sel); if (e) e.hidden = true; });
    $('#tela-login').hidden = false;

    const escrever = (sel, texto) => { const e = $(sel); e.textContent = texto || ''; e.hidden = !texto; };
    const erroLogin = texto => escrever('#login-erro', texto);
    const erroCodigo = texto => escrever('#codigo-erro', texto);

    const mostrarEtapa = etapa => {
      $('#form-login').hidden = etapa !== 'form';
      $('#form-codigo').hidden = etapa !== 'codigo';
    };

    const trocarModo = novo => {
      modo = novo;
      $('#login-aba-entrar').setAttribute('aria-pressed', String(novo === 'entrar'));
      $('#login-aba-criar').setAttribute('aria-pressed', String(novo === 'criar'));
      $('#login-email-bloco').hidden = novo !== 'criar';
      $('#login-esqueci').hidden = novo !== 'entrar';
      $('#login-rotulo-usuario').textContent = novo === 'criar' ? 'Usuário (o nome da sua conta)' : 'Usuário ou e-mail';
      $('#login-enviar').textContent = novo === 'criar' ? 'Receber código por e-mail' : 'Entrar';
      $('#login-senha').autocomplete = novo === 'criar' ? 'new-password' : 'current-password';
      erroLogin('');
    };

    const concluir = () => {
      $('#tela-login').hidden = true;
      $('#login-senha').value = ''; $('#login-senha-nova').value = ''; $('#login-codigo').value = '';
      mostrarEtapa('form');
      aoEntrar();
    };

    // abre a tela do código, depois que o e-mail foi enviado
    const abrirCodigo = (qualFluxo, r) => {
      fluxo = qualFluxo;
      mostrarEtapa('codigo');
      $('#codigo-texto').textContent = `Enviamos um código de 6 números para ${r.email}. Ele vale por 10 minutos. Olhe também a caixa de spam.`;
      $('#login-senha-nova-bloco').hidden = qualFluxo !== 'redefinir';
      $('#codigo-enviar').textContent = qualFluxo === 'redefinir' ? 'Trocar a senha' : 'Confirmar e criar a conta';
      escrever('#codigo-demo', r.demo ? `Modo demonstração: o envio de e-mail ainda não foi configurado, então o seu código é ${r.demo}.` : '');
      escrever('#codigo-aviso', '');
      erroCodigo('');
      $('#login-codigo').value = '';
      if ($('#login-codigo').focus) $('#login-codigo').focus();
    };

    if (!ligada) {
      ligada = true;
      $('#login-aba-entrar').addEventListener('click', () => trocarModo('entrar'));
      $('#login-aba-criar').addEventListener('click', () => trocarModo('criar'));
      $('#login-mostrar').addEventListener('change', e => {
        const tipo = e.target.checked ? 'text' : 'password';
        $('#login-senha').type = tipo; $('#login-senha-nova').type = tipo;
      });
      $('#login-convidado').addEventListener('click', () => { entrarComoConvidado(); concluir(); });

      $('#form-login').addEventListener('submit', async e => {
        e.preventDefault();
        const botao = $('#login-enviar');
        const usuario = $('#login-usuario').value;
        const senha = $('#login-senha').value;
        erroLogin('');
        botao.disabled = true;
        try {
          if (modo === 'criar') {
            const r = await iniciarCadastro(usuario, $('#login-email').value, senha);
            if (r.erro) erroLogin(r.erro); else abrirCodigo('cadastro', r);
          } else {
            const r = await entrar(usuario, senha);
            if (r.erro) erroLogin(r.erro); else concluir();
          }
        } catch (err) {
          erroLogin('Não foi possível concluir agora. Tente de novo.');
        } finally {
          botao.disabled = false;
        }
      });

      $('#login-esqueci').addEventListener('click', async () => {
        const quem = $('#login-usuario').value.trim();
        if (!quem) return erroLogin('Digite o seu usuário ou e-mail e toque em "Esqueci minha senha".');
        erroLogin('');
        try {
          const r = await iniciarRedefinicao(quem);
          if (r.erro) erroLogin(r.erro); else abrirCodigo('redefinir', r);
        } catch (err) {
          erroLogin('Não foi possível concluir agora. Tente de novo.');
        }
      });

      $('#form-codigo').addEventListener('submit', async e => {
        e.preventDefault();
        const botao = $('#codigo-enviar');
        erroCodigo('');
        botao.disabled = true;
        try {
          const codigo = $('#login-codigo').value;
          const r = fluxo === 'redefinir' ? await confirmarRedefinicao(codigo, $('#login-senha-nova').value) : await confirmarCadastro(codigo);
          if (r.erro) erroCodigo(r.erro); else concluir();
        } catch (err) {
          erroCodigo('Não foi possível concluir agora. Tente de novo.');
        } finally {
          botao.disabled = false;
        }
      });

      $('#codigo-reenviar').addEventListener('click', async () => {
        erroCodigo(''); escrever('#codigo-aviso', '');
        const r = await reenviarCodigo();
        if (r.erro) return erroCodigo(r.erro);
        escrever('#codigo-aviso', 'Mandamos um código novo.');
        escrever('#codigo-demo', r.demo ? `Modo demonstração: o seu código novo é ${r.demo}.` : '');
      });

      $('#codigo-voltar').addEventListener('click', () => { cancelarPendente(); mostrarEtapa('form'); });
    }

    // já existe alguma conta? abre em "Entrar"; senão, em "Criar conta"
    mostrarEtapa('form');
    trocarModo(Object.keys(contas()).length ? 'entrar' : 'criar');
    const campo = $('#login-usuario');
    if (campo.focus) campo.focus();
  }

  return {
    ganchos, logado, chave, nome: nomeAtual, ehConvidado, mostrarLogin, criar, entrar, entrarComoConvidado, sair, excluir, validar, restaurar,
    iniciarCadastro, confirmarCadastro, iniciarRedefinicao, confirmarRedefinicao, reenviarCodigo, cancelarPendente,
  };
})();
