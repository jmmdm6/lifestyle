/*
  BANCO DE NOMES
  ---------------
  Usado para sortear o nome do personagem e dar nome a pais, amigos,
  parceiros e filhos. Para ampliar o banco, basta adicionar nomes às listas.
*/

const NOMES = {
  masculino: ['João', 'Pedro', 'Lucas', 'Gabriel', 'Matheus', 'Rafael', 'Gustavo', 'Felipe', 'Bruno', 'Thiago', 'Carlos', 'Marcelo', 'Diego', 'Leonardo', 'André', 'Rodrigo', 'Daniel', 'Vinícius', 'Henrique', 'Eduardo', 'Caio', 'Fernando', 'Ricardo', 'Murilo', 'Davi', 'Samuel', 'Enzo', 'Arthur'],
  feminino: ['Maria', 'Ana', 'Juliana', 'Beatriz', 'Camila', 'Larissa', 'Fernanda', 'Mariana', 'Gabriela', 'Letícia', 'Amanda', 'Bruna', 'Carolina', 'Patrícia', 'Aline', 'Isabela', 'Renata', 'Vitória', 'Sofia', 'Helena', 'Luana', 'Priscila', 'Tatiane', 'Bianca', 'Clara', 'Laura', 'Manuela', 'Alice'],
  sobrenomes: ['Silva', 'Santos', 'Oliveira', 'Souza', 'Pereira', 'Costa', 'Rodrigues', 'Emily', 'Nascimento', 'Lima', 'Araújo', 'Ribeiro', 'Carvalho', 'Gomes', 'Martins', 'Barbosa', 'Ferreira', 'Rocha', 'Dias', 'Moreira', 'Cardoso', 'Teixeira', 'Mendes', 'Barros', 'Freitas', 'Pinto', 'Monteiro', 'Cavalcanti', 'Ariele', 'Moura', 'Farias', 'Cunha', 'Vieira', 'Assis', 'Azevedo', 'Castro', 'Duarte', 'Macedo', 'Coelho', 'Batista', 'Lopes', 'Ramos', 'Nogueira'],
};

const pick = lista => lista[Math.floor(Math.random() * lista.length)];
const entre = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;

function sortearNome(genero) {
  const lista = NOMES[genero === 'feminino' ? 'feminino' : 'masculino'];
  return `${pick(lista)} ${pick(NOMES.sobrenomes)}`;
}

const reais = n => 'R$ ' + Math.round(n).toLocaleString('pt-BR');