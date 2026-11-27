// Gera CNPJs com dígitos verificadores válidos, para cada execução usar um documento novo
// (o sistema não aceita CNPJ repetido – RN01).
function digito(base, pesos) {
  const soma = base.split('').reduce((acc, n, i) => acc + Number(n) * pesos[i], 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

let sequencia = 0;
function gerarCnpj() {
  // 7 dígitos do relógio + 1 de sequência: CNPJs diferentes entre execuções e dentro da mesma execução.
  sequencia = (sequencia + 1) % 10;
  const raiz = String(Date.now()).slice(-7) + sequencia + '0001';
  const d1 = digito(raiz, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = digito(raiz + d1, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return raiz + d1 + d2;
}

// Mesmo CNPJ com o último dígito trocado: formato correto, dígito verificador errado.
function invalidarCnpj(cnpj) {
  const ultimo = (Number(cnpj.slice(-1)) + 1) % 10;
  return cnpj.slice(0, -1) + ultimo;
}

// "R$ 1.234,56" -> 1234.56
function lerMoeda(texto) {
  return Number(texto.replace(/[^\d,]/g, '').replace(',', '.'));
}

function formatarMoeda(valor) {
  // "R$ 1.234,56" com espaço comum: a tela de edição (Intl) usa espaço não separável e a ficha (PHP)
  // usa espaço comum, então as comparações normalizam os espaços com textoNormalizado().
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/\s/g, ' ');
}

function textoNormalizado($el) {
  return $el.text().replace(/\s+/g, ' ').trim();
}

module.exports = { gerarCnpj, invalidarCnpj, lerMoeda, formatarMoeda, textoNormalizado };
