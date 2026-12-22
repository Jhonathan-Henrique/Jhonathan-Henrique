// Gera assets/stats.svg e assets/stats.json a partir da API do GitHub.
// Sem dependências: só precisa do Node 20+ (já instalado nos runners do GitHub).
//
// Uso local (PowerShell): $env:GITHUB_TOKEN = gh auth token; node scripts/update-stats.mjs

import { mkdir, writeFile } from "node:fs/promises";

const USER = process.env.GITHUB_USER || process.env.GITHUB_REPOSITORY_OWNER || "Jhonathan-Henrique";
const TOKEN = process.env.GITHUB_TOKEN;
const OUT_DIR = new URL("../assets/", import.meta.url);

// Notebooks guardam gráficos e saídas dentro do próprio arquivo, então o tamanho deles
// não representa código escrito. Remova da lista se quiser contá-los.
const IGNORED_LANGUAGES = new Set(["Jupyter Notebook"]);
// O repositório do perfil só tem este script; não entra na conta de linguagens.
const IGNORED_REPOS = new Set([USER.toLowerCase()]);
const TOP = 5;

// ---------- Dados ----------

const QUERY = `
query ($login: String!, $cursor: String) {
  user(login: $login) {
    pullRequests { totalCount }
    contributionsCollection { totalCommitContributions }
    repositories(first: 100, after: $cursor, ownerAffiliations: OWNER, privacy: PUBLIC) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes {
        name
        isFork
        stargazerCount
        languages(first: 50, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name } }
        }
      }
    }
  }
}`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function graphql(variables, attempts = 4) {
  for (let attempt = 1; ; attempt++) {
    let failure;
    let canRetry = true;
    try {
      const res = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${TOKEN}`,
          "Content-Type": "application/json",
          "User-Agent": "profile-readme-stats",
        },
        body: JSON.stringify({ query: QUERY, variables }),
        signal: AbortSignal.timeout(30_000),
      });
      if (res.ok) {
        const body = await res.json();
        if (!body.errors && body.data?.user) return body.data.user;
        failure = new Error(`GraphQL: ${JSON.stringify(body.errors ?? "usuário não encontrado")}`);
      } else {
        failure = new Error(`GitHub respondeu HTTP ${res.status}`);
        canRetry = res.status >= 500 || res.status === 429 || res.status === 403;
      }
    } catch (error) {
      failure = error; // rede ou tempo esgotado
    }
    if (!canRetry || attempt >= attempts) throw failure;
    await sleep(2000 * attempt);
  }
}

async function collect() {
  const repos = [];
  let cursor = null;
  let user;
  do {
    user = await graphql({ login: USER, cursor });
    repos.push(...user.repositories.nodes);
    cursor = user.repositories.pageInfo.hasNextPage ? user.repositories.pageInfo.endCursor : null;
  } while (cursor);

  const bytes = new Map();
  for (const repo of repos) {
    if (repo.isFork || IGNORED_REPOS.has(repo.name.toLowerCase())) continue;
    for (const { size, node } of repo.languages.edges) {
      if (IGNORED_LANGUAGES.has(node.name)) continue;
      bytes.set(node.name, (bytes.get(node.name) ?? 0) + size);
    }
  }
  const total = [...bytes.values()].reduce((sum, size) => sum + size, 0);
  const languages = [...bytes]
    .sort((a, b) => b[1] - a[1])
    .map(([name, size]) => ({ name, bytes: size, percent: (size / total) * 100 }));

  return {
    user: USER,
    updatedAt: new Date().toISOString(),
    metrics: {
      repositories: user.repositories.totalCount,
      commitsLastYear: user.contributionsCollection.totalCommitContributions,
      pullRequests: user.pullRequests.totalCount,
      stars: repos.reduce((sum, repo) => sum + repo.stargazerCount, 0),
    },
    ignoredLanguages: [...IGNORED_LANGUAGES],
    languages,
  };
}

// ---------- Desenho ----------

const C = {
  page: "#010409",
  card: "#0b0d12",
  border: "#c9d1d9",
  text: "#f0f3f6",
  muted: "#9aa4af",
  grid: "#2b323b",
  accent: "#1fe0a5",
  other: "#6e7681",
};

// Cor fixa por linguagem: ela não muda quando a posição no ranking muda.
const LANGUAGE_COLORS = {
  Kotlin: "#9887ef",
  JavaScript: "#d28e05",
  HTML: "#e24d8b",
  CSS: "#338ced",
  TypeScript: "#00a888",
  Python: "#0aac23",
  Java: "#e76624",
  Dart: "#eb6263",
  Luau: "#338ced",
  Lua: "#338ced",
};

const colorOf = (name) => LANGUAGE_COLORS[name] ?? C.other;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const n1 = (v) => Number(v.toFixed(1));
const pct = (v) => `${v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
const int = (v) => v.toLocaleString("pt-BR");

const text = (x, y, content, { size = 14, fill = C.text, anchor = "start", weight = 400 } = {}) =>
  `<text x="${n1(x)}" y="${n1(y)}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}">${esc(content)}</text>`;

const card = (x, y, w, h) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${C.card}" stroke="${C.border}" stroke-width="1.5"/>`;

function radarCard(x, y, w, h, top) {
  const out = [card(x, y, w, h), text(x + 24, y + 36, "Radar de linguagens", { size: 16, fill: C.accent, weight: 600 })];
  if (top.length < 3) {
    out.push(text(x + 24, y + 70, "São necessárias pelo menos 3 linguagens.", { fill: C.muted }));
    return out.join("\n");
  }
  const cx = x + w / 2;
  const cy = y + h / 2 + 8;
  const r = Math.min(w, h) / 2 - 76;
  const max = Math.sqrt(top[0].percent);
  const point = (i, k) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / top.length;
    return [cx + Math.cos(angle) * r * k, cy + Math.sin(angle) * r * k];
  };
  const polygon = (scale) => top.map((_, i) => point(i, scale(i)).map(n1).join(",")).join(" ");

  for (const k of [0.25, 0.5, 0.75, 1]) out.push(`<polygon points="${polygon(() => k)}" fill="none" stroke="${C.grid}"/>`);
  top.forEach((_, i) => {
    const [px, py] = point(i, 1);
    out.push(`<line x1="${n1(cx)}" y1="${n1(cy)}" x2="${n1(px)}" y2="${n1(py)}" stroke="${C.grid}"/>`);
  });

  const value = (i) => Math.sqrt(top[i].percent) / max;
  out.push(`<polygon points="${polygon(value)}" fill="${C.accent}" fill-opacity="0.28" stroke="${C.accent}" stroke-width="2" stroke-linejoin="round"/>`);
  top.forEach((lang, i) => {
    const [vx, vy] = point(i, value(i));
    out.push(`<circle cx="${n1(vx)}" cy="${n1(vy)}" r="4.5" fill="${C.accent}" stroke="${C.card}" stroke-width="2"/>`);
    const [lx, ly] = point(i, 1 + 14 / r);
    const side = lx - cx;
    const anchor = Math.abs(side) < 8 ? "middle" : side > 0 ? "start" : "end";
    const dy = ly < cy - r * 0.8 ? 0 : ly > cy + r * 0.6 ? 12 : 5;
    out.push(text(lx, ly + dy, lang.name, { size: 14, anchor }));
  });
  out.push(text(x + 24, y + h - 20, "Proporção de código por linguagem, escala raiz quadrada", { size: 12.5, fill: C.muted }));
  return out.join("\n");
}

function languagesCard(x, y, w, h, rows, updated) {
  const left = x + 24;
  const inner = w - 48;
  const out = [card(x, y, w, h), text(left, y + 36, "Principais linguagens", { size: 16, fill: C.accent, weight: 600 })];

  // Barra empilhada com 2px de respiro entre os segmentos.
  const gap = 2;
  const usable = inner - gap * (rows.length - 1);
  let sx = left;
  out.push(`<clipPath id="stack"><rect x="${left}" y="${y + 54}" width="${inner}" height="9" rx="4.5"/></clipPath><g clip-path="url(#stack)">`);
  for (const row of rows) {
    const width = (row.percent / 100) * usable;
    out.push(`<rect x="${n1(sx)}" y="${y + 54}" width="${n1(width)}" height="9" fill="${row.color}"/>`);
    sx += width + gap;
  }
  out.push("</g>");

  const startY = y + 92;
  const step = (h - 92 - 46) / rows.length;
  rows.forEach((row, i) => {
    const ry = startY + i * step;
    out.push(
      `<circle cx="${left + 6}" cy="${n1(ry - 5)}" r="6" fill="${row.color}"/>`,
      text(left + 22, ry, row.name, { size: 15 }),
      text(left + inner, ry, pct(row.percent), { size: 15, fill: C.accent, anchor: "end", weight: 600 }),
      `<rect x="${left}" y="${n1(ry + 9)}" width="${inner}" height="4" rx="2" fill="${C.grid}"/>`,
      `<rect x="${left}" y="${n1(ry + 9)}" width="${n1(Math.max(4, (row.percent / 100) * inner))}" height="4" rx="2" fill="${row.color}"/>`,
    );
  });
  out.push(text(left, y + h - 20, `Atualizado em ${updated} · sem notebooks Jupyter`, { size: 12.5, fill: C.muted }));
  return out.join("\n");
}

function metricsCard(x, y, w, h, metrics) {
  const items = [
    ["Repositórios", metrics.repositories],
    ["Commits no último ano", metrics.commitsLastYear],
    ["Pull requests", metrics.pullRequests],
    ["Estrelas recebidas", metrics.stars],
  ];
  const cw = w / items.length;
  const out = [card(x, y, w, h)];
  items.forEach(([label, value], i) => {
    const ix = x + i * cw;
    if (i > 0) out.push(`<line x1="${n1(ix)}" y1="${y + 20}" x2="${n1(ix)}" y2="${y + h - 20}" stroke="${C.grid}"/>`);
    out.push(
      text(ix + 24, y + h / 2 - 12, label, { size: 14 }),
      text(ix + 24, y + h / 2 + 24, int(value), { size: 28, fill: C.accent, weight: 600 }),
    );
  });
  return out.join("\n");
}

function render(data) {
  const top = data.languages.slice(0, TOP);
  const rest = data.languages.slice(TOP).reduce((sum, lang) => sum + lang.percent, 0);
  const rows = top.map((lang) => ({ ...lang, color: colorOf(lang.name) }));
  if (rest > 0) rows.push({ name: "Outras", percent: rest, color: C.other });

  const updated = new Date(data.updatedAt).toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" });
  const summary =
    `Linguagens: ${rows.map((row) => `${row.name} ${pct(row.percent)}`).join(", ")}. ` +
    `Repositórios: ${int(data.metrics.repositories)}. Commits no último ano: ${int(data.metrics.commitsLastYear)}. ` +
    `Pull requests: ${int(data.metrics.pullRequests)}. Estrelas recebidas: ${int(data.metrics.stars)}. Atualizado em ${updated}.`;

  const width = 920;
  const height = 548;
  const body = [
    radarCard(12, 12, 442, 404, top),
    languagesCard(466, 12, 442, 404, rows, updated),
    metricsCard(12, 428, 896, 108, data.metrics),
  ];

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, 'Noto Sans', Helvetica, Arial, sans-serif">
<title id="title">Linguagens e atividade de ${esc(data.user)} no GitHub</title>
<desc id="desc">${esc(summary)}</desc>
<rect width="${width}" height="${height}" rx="10" fill="${C.page}"/>
${body.join("\n")}
</svg>
`;
}

// ---------- Execução ----------

if (!TOKEN) {
  console.error("Defina GITHUB_TOKEN para consultar a API do GitHub.");
  process.exit(1);
}

const data = await collect();
if (data.languages.length === 0) throw new Error("Nenhuma linguagem encontrada; os arquivos atuais foram mantidos.");

// Só grava depois que tudo deu certo: se a API falhar, o painel anterior continua no ar.
const files = {
  "stats.svg": render(data),
  "stats.json": `${JSON.stringify(data, null, 2)}\n`,
};
await mkdir(OUT_DIR, { recursive: true });
for (const [name, content] of Object.entries(files)) await writeFile(new URL(name, OUT_DIR), content);

console.log(data.metrics, data.languages.slice(0, TOP).map((lang) => `${lang.name} ${pct(lang.percent)}`).join(" · "));
