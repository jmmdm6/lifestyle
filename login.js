/*
  CONTAS E TELA DE LOGIN
  -----------------------
  O jogo não tem servidor, então as contas ficam no próprio navegador (localStorage):
    lifestyle:contas   { usuario: { nome, sal, hash, criada } }
    lifestyle:sessao   { id } da conta que está logada, ou { convidado: true }

  Cada conta tem os seus próprios saves, vidas, conquistas e desafios: as chaves do jogo ganham o
  prefixo "u:<usuario>:". O modo convidado usa as chaves de sempre, então os saves antigos continuam lá.

  A senha nunca é guardada: só um hash (PBKDF2 com sal quando o navegador tem crypto.subtle, e um hash
  simples quando não tem). Como tudo fica no aparelho, isto separa os jogos de cada pessoa, mas não
  é segurança de verdade contra quem mexe no navegador.
*/
const Conta = (() => {
  const CHAVE_CONTAS = 'lifestyle:contas';
  const CHAVE_SESSAO = 'lifestyle:sessao';
  const USUARIO_VALIDO = /^[a-z0-9_]{2,20}$/;
  const SENHA_MINIMA = 4;
  let atual = null; // { id, nome } ou { convidado: true }
  const ganchos = { recarregar: () => location.reload() }; // os testes trocam por uma função vazia, o jsdom não recarrega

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

  function validar(usuario, senha) {
    if (!USUARIO_VALIDO.test(normalizar(usuario))) return 'O usuário precisa ter de 2 a 20 letras minúsculas, números ou _ (sem espaços ou acentos).';
    if (String(senha || '').length < SENHA_MINIMA) return `A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`;
    return null;
  }

  async function criar(usuario, senha) {
    const erro = validar(usuario, senha);
    if (erro) return { erro };
    const id = normalizar(usuario);
    const todas = contas();
    if (todas[id]) return { erro: 'Esse usuário já existe. Tente outro nome ou entre na conta.' };
    const sal = sorteioHex(8);
    todas[id] = { nome: String(usuario).trim(), sal, hash: await gerarHash(senha, sal), criada: Date.now() };
    gravar(CHAVE_CONTAS, todas);
    atual = { id, nome: todas[id].nome };
    gravar(CHAVE_SESSAO, { id });
    return { ok: true };
  }

  async function entrar(usuario, senha) {
    const id = normalizar(usuario);
    const conta = contas()[id];
    // mesma mensagem para usuário inexistente e senha errada
    const generico = { erro: 'Usuário ou senha incorretos.' };
    if (!conta) return generico;
    const certo = await conferirHash(String(senha || ''), conta.sal, conta.hash);
    if (certo === null) return { erro: 'Esta conta foi criada em um navegador com outro tipo de proteção e não abre aqui.' };
    if (!certo) return generico;
    atual = { id, nome: conta.nome };
    gravar(CHAVE_SESSAO, { id });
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
  let modo = 'entrar';

  function mostrarLogin(aoEntrar) {
    const $ = s => document.querySelector(s);
    ['#tela-criar', '#tela-jogo', '#tela-fim', '#tela-conquistas'].forEach(sel => { const e = $(sel); if (e) e.hidden = true; });
    $('#tela-login').hidden = false;

    const erro = $('#login-erro');
    const mostrarErro = texto => { erro.textContent = texto || ''; erro.hidden = !texto; };

    const trocarModo = novo => {
      modo = novo;
      $('#login-aba-entrar').setAttribute('aria-pressed', String(novo === 'entrar'));
      $('#login-aba-criar').setAttribute('aria-pressed', String(novo === 'criar'));
      $('#login-confirma-bloco').hidden = novo !== 'criar';
      $('#login-enviar').textContent = novo === 'criar' ? 'Criar conta' : 'Entrar';
      $('#login-senha').autocomplete = novo === 'criar' ? 'new-password' : 'current-password';
      mostrarErro('');
    };

    const concluir = () => {
      $('#tela-login').hidden = true;
      $('#login-senha').value = ''; $('#login-senha2').value = '';
      aoEntrar();
    };

    if (!ligada) {
      ligada = true;
      $('#login-aba-entrar').addEventListener('click', () => trocarModo('entrar'));
      $('#login-aba-criar').addEventListener('click', () => trocarModo('criar'));
      $('#login-mostrar').addEventListener('change', e => {
        const tipo = e.target.checked ? 'text' : 'password';
        $('#login-senha').type = tipo; $('#login-senha2').type = tipo;
      });
      $('#login-convidado').addEventListener('click', () => { entrarComoConvidado(); concluir(); });
      $('#form-login').addEventListener('submit', async e => {
        e.preventDefault();
        const botao = $('#login-enviar');
        const usuario = $('#login-usuario').value;
        const senha = $('#login-senha').value;
        mostrarErro('');
        if (modo === 'criar' && senha !== $('#login-senha2').value) return mostrarErro('As duas senhas não são iguais.');
        botao.disabled = true;
        try {
          const r = modo === 'criar' ? await criar(usuario, senha) : await entrar(usuario, senha);
          if (r.erro) mostrarErro(r.erro); else concluir();
        } catch (err) {
          mostrarErro('Não foi possível concluir agora. Tente de novo.');
        } finally {
          botao.disabled = false;
        }
      });
    }
    // já existe alguma conta? abre em "Entrar"; senão, em "Criar conta"
    trocarModo(Object.keys(contas()).length ? 'entrar' : 'criar');
    const campo = $('#login-usuario');
    if (campo.focus) campo.focus();
  }

  return { ganchos, logado, chave, nome: nomeAtual, ehConvidado, mostrarLogin, criar, entrar, entrarComoConvidado, sair, excluir, validar, restaurar };
})();