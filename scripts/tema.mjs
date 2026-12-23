// Cores, moldura e peças comuns das artes do perfil.
export const C = {
  fundo: "#0C0C0C", card: "#10141C", pilula: "#141A26", vazio: "#161C28",
  texto: "#D7E2EA", suave: "#8B98A8", apagado: "#6B7788",
  azul: "#1D4ED8", azulClaro: "#3B82F6", ciano: "#38BDF8",
};

export const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const n1 = (v) => Number(v.toFixed(1));

export function svg(w, h, titulo, corpo, estilo = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t">
<title id="t">${esc(titulo)}</title>
<style>
  text { font-family: 'Segoe UI', Inter, 'Helvetica Neue', Arial, sans-serif; }
  .mono { font-family: 'JetBrains Mono', 'Cascadia Code', Consolas, Menlo, monospace; }
  ${estilo}
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
</style>
<defs>
  <linearGradient id="linha" x1="0" x2="1"><stop offset="0" stop-color="${C.azul}"/><stop offset="1" stop-color="${C.ciano}"/></linearGradient>
  <linearGradient id="numero" x1="0" x2="1"><stop offset="0" stop-color="${C.azulClaro}"/><stop offset="1" stop-color="${C.ciano}"/></linearGradient>
</defs>
${corpo}
</svg>
`;
}

export const moldura = (w, h) =>
  `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="14" fill="${C.card}" stroke="${C.texto}" stroke-opacity="0.14"/>`;

export const texto = (x, y, s, { t = 16, cor = C.texto, peso = 400, ancora = "start", mono = false, extra = "" } = {}) =>
  `<text${mono ? ' class="mono"' : ""} x="${n1(x)}" y="${n1(y)}" font-size="${t}" font-weight="${peso}" fill="${cor}" text-anchor="${ancora}" ${extra}>${esc(s)}</text>`;

export const comando = (x, y, s) =>
  `<text class="mono" x="${x}" y="${y}" font-size="13" fill="${C.apagado}"><tspan fill="${C.ciano}">$</tspan> ${esc(s)}</text>`;

// Quebra o texto em linhas pelo número máximo de letras.
export function linhas(s, max) {
  const out = [""];
  for (const p of s.split(" ")) {
    if ((out.at(-1) + " " + p).trim().length > max) out.push(p);
    else out[out.length - 1] = (out.at(-1) + " " + p).trim();
  }
  return out;
}
