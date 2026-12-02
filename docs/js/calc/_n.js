/* Formatação numérica com vírgula decimal, compartilhada pelas calculadoras. */
export function n(v, casas = 2) {
  const x = Math.round(v * 10 ** casas) / 10 ** casas;
  return x.toFixed(casas).replace(".", ",").replace(/,?0+$/, (m) => (m.includes(",") ? "" : m));
}
export function num(txt) {
  return Number(String(txt).replace(",", ".").trim());
}
export function sorteio(a, b, passo = 1) {
  // toFixed limpa o ruído de ponto flutuante (0,85 não vira 0,8500000000000001)
  return Number((Math.round((a + Math.random() * (b - a)) / passo) * passo).toFixed(6));
}
export function embaralhar(lista) {
  const c = lista.slice();
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

/** Como n(), mas sempre com o número exato de casas — para percentuais e cortes. */
export function nf(v, casas = 1) {
  return (Math.round(v * 10 ** casas) / 10 ** casas).toFixed(casas).replace(".", ",");
}

/** Confere uma resposta numérica digitada (aceita vírgula) com tolerância absoluta. */
export function confereNumero(esperado, resposta, tolerancia) {
  const x = num(resposta);
  return Number.isFinite(x) && Math.abs(x - esperado) <= tolerancia;
}
