// Gera profile/numeros.svg, linguagens.svg, historico.svg e historico-3d.svg com dados da API do GitHub.
// Sem dependências: só precisa do Node 20+.
// Uso local (PowerShell): $env:GITHUB_TOKEN = gh auth token; node scripts/atualizar-stats.mjs
import { mkdir, writeFile } from "node:fs/promises";
import { C, svg, moldura, texto, comando, esc, n1 } from "./tema.mjs";

const USER = process.env.GITHUB_REPOSITORY_OWNER || "Jhonathan-Henrique";
const TOKEN = process.env.GITHUB_TOKEN;
const DIR = new URL("../profile/", import.meta.url);

// Notebooks guardam gráficos e saídas no próprio arquivo, então o tamanho deles não representa código escrito.
const LINGUAGENS_FORA = new Set(["Jupyter Notebook"]);
const REPOS_FORA = new Set([USER.toLowerCase()]); // o repositório do perfil só tem estes scripts
const TOP = 7;

// ---------- Dados ----------

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function graphql(query, variables, tentativas = 4) {
  for (let t = 1; ; t++) {
    let erro, repete = true;
    try {
      const res = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json", "User-Agent": "profile-readme-stats" },
        body: JSON.stringify({ query, variables }),
        signal: AbortSignal.timeout(30_000),
      });
      if (res.ok) {
        const corpo = await res.json();
        if (!corpo.errors && corpo.data?.user) return corpo.data.user;
        erro = new Error(`GraphQL: ${JSON.stringify(corpo.errors ?? "usuário não encontrado")}`);
      } else {
        erro = new Error(`GitHub respondeu HTTP ${res.status}`);
        repete = res.status >= 500 || res.status === 429 || res.status === 403;
      }
    } catch (e) {
      erro = e; // rede ou tempo esgotado
    }
    if (!repete || t >= tentativas) throw erro;
    await espera(2000 * t);
  }
}

const Q_REPOS = `query ($login: String!, $cursor: String) { user(login: $login) { createdAt
  repositories(first: 100, after: $cursor, ownerAffiliations: OWNER, privacy: PUBLIC) {
    totalCount pageInfo { hasNextPage endCursor }
    nodes { name isFork languages(first: 50) { edges { size node { name } } } } } } }`;
const Q_ANO = `query ($login: String!, $de: DateTime!, $ate: DateTime!) { user(login: $login) {
  contributionsCollection(from: $de, to: $ate) { totalCommitContributions
    contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } } } }`;

let user, cursor = null;
const repos = [];
do {
  user = await graphql(Q_REPOS, { login: USER, cursor });
  repos.push(...user.repositories.nodes);
  cursor = user.repositories.pageInfo.hasNextPage ? user.repositories.pageInfo.endCursor : null;
} while (cursor);

const hoje = new Date().toISOString().slice(0, 10);
const anoInicial = Number(user.createdAt.slice(0, 4));
const anos = [];
for (let ano = anoInicial; ano <= Number(hoje.slice(0, 4)); ano++) {
  const c = (await graphql(Q_ANO, { login: USER, de: `${ano}-01-01T00:00:00Z`, ate: `${ano}-12-31T23:59:59Z` })).contributionsCollection;
  const dias = c.contributionCalendar.weeks.flatMap((s) => s.contributionDays)
    .filter((d) => d.date.startsWith(String(ano))).map((d) => ({ data: d.date, n: d.contributionCount }));
  anos.push({ ano, dias, total: c.contributionCalendar.totalContributions, commits: c.totalCommitContributions });
}
const soma = (lista, f) => lista.reduce((s, x) => s + f(x), 0);
const dias = anos.flatMap((a) => a.dias);
const ativos = dias.filter((d) => d.n > 0);
const total = soma(anos, (a) => a.total);

const bytes = new Map();
for (const repo of repos) {
  if (repo.isFork || REPOS_FORA.has(repo.name.toLowerCase())) continue;
  for (const { size, node } of repo.languages.edges)
    if (!LINGUAGENS_FORA.has(node.name)) bytes.set(node.name, (bytes.get(node.name) ?? 0) + size);
}
const totalBytes = soma([...bytes.values()], (v) => v);
const linguagens = [...bytes].sort((a, b) => b[1] - a[1]).map(([nome, b]) => ({ nome, pct: (b / totalBytes) * 100 }));

// ---------- Desenho ----------

await mkdir(DIR, { recursive: true });
const salvar = (nome, s) => writeFile(new URL(nome, DIR), s);
const num = (v, casas = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const NIVEIS = [C.vazio, "#0B3B78", C.azul, C.azulClaro, C.ciano];
const nivel = (n, max) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)));

// Números
const NUMEROS = [
  [total, `contribuições desde ${anoInicial}`],
  [soma(anos, (a) => a.commits), "commits no total"],
  [user.repositories.totalCount, "repositórios públicos"],
  [ativos.length, "dias com código"],
];
await salvar("numeros.svg", svg(880, 150, NUMEROS.map((x) => x.join(" ")).join(", "), `${moldura(880, 150)}
${NUMEROS.map(([v, rotulo], i) => {
  const x = 128 + i * 208;
  return `${i ? `<rect x="${x - 104}" y="34" width="1" height="62" fill="${C.texto}" fill-opacity="0.1"/>` : ""}${texto(x, 72, num(v), { t: 34, peso: 700, cor: "url(#numero)", ancora: "middle" })}${texto(x, 98, rotulo, { t: 13, cor: C.suave, ancora: "middle" })}`;
}).join("\n")}
${texto(440, 132, `só o que é público · atualizado em ${hoje.split("-").reverse().join("/")}`, { t: 11, cor: C.apagado, ancora: "middle", mono: true })}`));

// Linguagens: a cor é da linguagem, não da posição no ranking.
const COR_LINGUAGEM = { Kotlin: "#3B82F6", JavaScript: "#0EA5A4", HTML: "#6366F1", CSS: "#0EA5E9", TypeScript: "#2F5FE0", Python: "#2BA58B", SCSS: "#8579F2", Java: "#5B8DEF", Dart: "#1295B8" };
const visiveis = linguagens.slice(0, TOP);
const resto = soma(linguagens.slice(TOP), (l) => l.pct);
if (resto > 0) visiveis.push({ nome: "Outras", pct: resto });
const corDe = (nome) => COR_LINGUAGEM[nome] ?? C.apagado;
let bx = 32;
const util = 816 - 2 * (visiveis.length - 1);
const barras = visiveis.map((l) => {
  const w = (l.pct / 100) * util;
  const r = `<rect x="${n1(bx)}" y="58" width="${n1(Math.max(w, 1))}" height="12" fill="${corDe(l.nome)}"><title>${esc(l.nome)}: ${num(l.pct, 1)}%</title></rect>`;
  bx += w + 2;
  return r;
}).join("");
await salvar("linguagens.svg", svg(880, 170, "Linguagens mais usadas: " + visiveis.map((l) => `${l.nome} ${num(l.pct, 1)}%`).join(", "), `${moldura(880, 170)}
<clipPath id="barra"><rect x="32" y="58" width="816" height="12" rx="6"/></clipPath>
${comando(32, 40, "linguagens mais usadas")}
<g clip-path="url(#barra)">${barras}</g>
${visiveis.map((l, i) => {
  const x = 37 + (i % 4) * 204, y = 100 + (i >> 2) * 30;
  return `<circle cx="${x}" cy="${y}" r="5" fill="${corDe(l.nome)}"/><text x="${x + 13}" y="${y + 5}" font-size="14" fill="${C.texto}">${esc(l.nome)}<tspan class="mono" dx="8" font-size="12" fill="${C.suave}">${num(l.pct, 1)}%</tspan></text>`;
}).join("\n")}`));

// Histórico: uma linha por ano, um quadrado por semana.
const semanas = anos.map(({ ano, dias }) => {
  const lista = Array.from({ length: 53 }, () => null);
  dias.forEach((d, i) => {
    if (d.data > hoje || d.data < user.createdAt.slice(0, 10)) return;
    const s = Math.floor(i / 7);
    lista[s] = { n: (lista[s]?.n ?? 0) + d.n, de: lista[s]?.de ?? d.data };
  });
  return { ano, lista, total: soma(dias, (d) => d.n) };
});
const maxSemana = Math.max(1, ...semanas.flatMap((a) => a.lista.map((s) => s?.n ?? 0)));
const altH = 98 + anos.length * 19 + 28;
const legY = altH - 28;
await salvar("historico.svg", svg(880, altH, `${total} contribuições desde ${anoInicial}: ` + semanas.map((a) => `${a.total} em ${a.ano}`).join(", "), `${moldura(880, altH)}
${comando(32, 34, `${num(total)} contribuições desde ${anoInicial} · cada quadrado é uma semana`)}
${MESES.map((m, i) => texto(74 + (i * 53 / 12) * 13.8, 62, m, { t: 11, cor: C.suave })).join("")}
${semanas.map(({ ano, lista, total: t }, l) => {
  const y = 72 + l * 19;
  return texto(32, y + 11, ano, { t: 12, cor: C.suave }) + lista.map((s, i) => s ? `<rect x="${n1(74 + i * 13.8)}" y="${y}" width="11.5" height="14" rx="2.5" fill="${NIVEIS[nivel(s.n, maxSemana)]}"><title>semana de ${s.de.split("-").reverse().join("/")}: ${s.n}</title></rect>` : "").join("") + texto(848, y + 11, num(t), { t: 12, peso: 600, ancora: "end" });
}).join("\n")}
${texto(738, legY + 10, "menos", { t: 11, cor: C.suave, ancora: "end" })}${NIVEIS.map((c, i) => `<rect x="${744 + i * 15}" y="${legY}" width="12" height="12" rx="2.5" fill="${c}"/>`).join("")}${texto(824, legY + 10, "mais", { t: 11, cor: C.suave })}`));

// Histórico 3D: um bloco por mês, uma fileira por ano.
const porMes = anos.map(({ ano, dias }) => ({ ano, meses: MESES.map((_, m) => soma(dias.filter((d) => Number(d.data.slice(5, 7)) === m + 1), (d) => d.n)) }));
const todosMeses = porMes.flatMap(({ ano, meses }) => meses.map((n, m) => ({ ano, m, n })));
const pico = todosMeses.reduce((a, b) => (b.n > a.n ? b : a));
const escurece = (hex, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
const EX = [40, -7.5], EY = [25, 21]; // passo na tela de um mês e de um ano
const LADO = 0.78, ALTURA = 84;
const ox = 66, oy = 300 - 44 - (anos.length - 1) * EY[1];
const tela = (m, a, z) => [ox + m * EX[0] + a * EY[0], oy + m * EX[1] + a * EY[1] - z];
const face = (pts, cor) => `<polygon points="${pts.map((p) => p.map(n1).join(",")).join(" ")}" fill="${cor}"/>`;
const blocos = [];
porMes.forEach(({ ano, meses }, a) => {
  for (let m = 11; m >= 0; m--) {
    const n = meses[m], h = n ? 6 + (n / pico.n) * ALTURA : 2, cor = NIVEIS[nivel(n, pico.n)];
    const p = (dm, da, z) => tela(m + dm * LADO, a + da * LADO, z);
    blocos.push(`<g><title>${MESES[m]}/${ano}: ${n}</title>${face([p(0, 0, h), p(0, 1, h), p(0, 1, 0), p(0, 0, 0)], escurece(cor, 0.5))}${face([p(0, 1, h), p(1, 1, h), p(1, 1, 0), p(0, 1, 0)], escurece(cor, 0.72))}${face([p(0, 0, h), p(1, 0, h), p(1, 1, h), p(0, 1, h)], cor)}</g>`);
  }
});
const eixo = porMes.map(({ ano }, a) => { const [x, y] = tela(-0.12, a + 0.62, 0); return texto(x, y + 3, ano, { t: 11, cor: C.suave, ancora: "end" }); }).join("")
  + MESES.map((m, i) => { const [x, y] = tela(i + 0.5, anos.length - 0.05, 0); return texto(x, y + 12, m, { t: 11, cor: C.suave, ancora: "middle" }); }).join("");
const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const semana = DIAS.map((nome, i) => ({ nome, n: soma(ativos.filter((d) => new Date(d.data + "T12:00:00Z").getUTCDay() === i), (d) => d.n) }));
const melhor = semana.reduce((a, b) => (b.n > a.n ? b : a));
const LATERAL = [
  [num(pico.n), `no mês mais ativo (${MESES[pico.m]}/${pico.ano})`],
  [num(todosMeses.filter((x) => x.n).length), "meses com atividade"],
  [num(total / Math.max(1, ativos.length), 1), "por dia ativo, em média"],
  [melhor.nome, "dia da semana mais produtivo"],
];
await salvar("historico-3d.svg", svg(880, 300, "Contribuições por mês em 3D. " + LATERAL.map((x) => x.join(" ")).join(", "), `${moldura(880, 300)}
${comando(32, 34, "histórico em 3D · altura = contribuições do mês")}
${blocos.join("\n")}
${eixo}
<rect x="666" y="66" width="1" height="190" fill="${C.texto}" fill-opacity="0.12"/>
${LATERAL.map(([v, r], i) => texto(690, 92 + i * 52, v, { t: 24, peso: 700, cor: "url(#numero)" }) + texto(690, 111 + i * 52, r, { t: 12.5, cor: C.suave })).join("\n")}`));

console.log({ total, commits: NUMEROS[1][0], repos: NUMEROS[2][0], diasAtivos: ativos.length, linguagens: visiveis.map((l) => `${l.nome} ${l.pct.toFixed(1)}`).join(", ") });
