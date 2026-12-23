// Gera as artes fixas do perfil em profile/. Uso: node scripts/gerar-artes.mjs
import { mkdir, writeFile } from "node:fs/promises";
import { C, svg, moldura, texto, comando, linhas, n1 } from "./tema.mjs";

const DIR = new URL("../profile/", import.meta.url);
await mkdir(DIR, { recursive: true });
const salvar = (nome, conteudo) => writeFile(new URL(nome, DIR), conteudo);

// ---------- Cabeçalho ----------

const monograma = `<g transform="translate(58 63)">
  <path d="M24 0H76V82a42 42 0 0 1-42 42H20L0 100H32a18 18 0 0 0 18-18V24H46Z" fill="#F4F7FA"/>
  <path d="M88 0H114V48H134V22L156 0H160V124H134V74H114V102L92 124H88Z" fill="${C.azulClaro}"/>
</g>`;

await salvar("header.svg", svg(880, 250,
  "Jhonathan Henrique, Engenheiro de Software. Apps Android, sites, automações e dados.",
  `<defs>
  <clipPath id="quadro"><rect width="880" height="250" rx="18"/></clipPath>
  <filter id="nevoa" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="48"/></filter>
  <pattern id="grade" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="${C.texto}" stroke-opacity="0.05"/></pattern>
</defs>
<g clip-path="url(#quadro)">
  <rect width="880" height="250" fill="${C.fundo}"/>
  <rect width="880" height="250" fill="url(#grade)"/>
  <g filter="url(#nevoa)">
    <circle class="luz-a" cx="640" cy="40" r="120" fill="${C.azul}" opacity="0.55"/>
    <circle class="luz-b" cx="820" cy="220" r="110" fill="${C.ciano}" opacity="0.28"/>
  </g>
</g>
<rect x="0.5" y="0.5" width="879" height="249" rx="18" fill="none" stroke="${C.texto}" stroke-opacity="0.14"/>
${monograma}
<g class="sobe">${texto(264, 95, "Jhonathan Henrique", { t: 44, peso: 700 })}</g>
<g class="sobe">${texto(264, 131, "Engenheiro de Software", { t: 22, peso: 600, cor: C.azulClaro })}</g>
<rect class="traco" x="264" y="146" width="120" height="3" rx="1.5" fill="url(#linha)"/>
${texto(264, 178, "Apps Android, sites, automações e dados", { t: 17, cor: "#A3AFBD" })}
<text class="mono" x="264" y="206" font-size="13.5" fill="${C.suave}"><tspan fill="${C.ciano}">~</tspan> Guarabira (PB) · atendo o Brasil inteiro<tspan class="cursor" fill="${C.ciano}"> ▍</tspan></text>`,
  `.luz-a { animation: vai 14s ease-in-out infinite alternate; }
  .luz-b { animation: vem 18s ease-in-out infinite alternate; }
  .traco { transform-box: fill-box; transform-origin: 0 50%; animation: cresce 1.4s cubic-bezier(.2,.8,.2,1) both .2s; }
  .sobe { animation: sobe .8s ease-out both; }
  .cursor { animation: pisca 1.1s steps(1) infinite; }
  @keyframes vai { to { transform: translate(80px, 30px); } }
  @keyframes vem { to { transform: translate(-110px, -20px); } }
  @keyframes cresce { from { transform: scaleX(0); } }
  @keyframes sobe { from { opacity: 0; transform: translateY(8px); } }
  @keyframes pisca { 50% { opacity: 0; } }`));

// ---------- Títulos ----------

// [arquivo, título, x onde a linha começa]
const TITULOS = [
  ["sobre", "Sobre", 154],
  ["servicos", "O que eu faço", 236],
  ["projetos", "Projetos em destaque", 312],
  ["outros", "Outros projetos e estudos", 360],
  ["tecnologias", "Tecnologias", 214],
  ["formacao", "Formação e certificados", 344],
  ["atividade", "Atividade", 190],
  ["contato", "Contato", 178],
];
for (const [i, [arquivo, titulo, x]] of TITULOS.entries()) {
  const num = String(i + 1).padStart(2, "0");
  await salvar(`titulo-${arquivo}.svg`, svg(880, 54, `${num} / ${titulo}`, `${texto(2, 35, `${num} /`, { t: 15, cor: C.azulClaro, mono: true })}
${texto(62, 36, titulo, { t: 22, peso: 600 })}
<rect x="${x}" y="28" width="${878 - x}" height="1" fill="${C.texto}" fill-opacity="0.14"/>
<rect x="${x}" y="27.5" width="64" height="2" rx="1" fill="url(#linha)"/>`));
}

// ---------- Sobre ----------

const SOBRE = "Sou engenheiro de software em Guarabira (PB), formado pela Unopar. Crio apps Android nativos com Kotlin, sites, automações em Python e análises de dados. Tenho experiência em suporte técnico e telecom e, no YouTube, falo de tecnologia para quem quer dar o primeiro passo na área.";
const AGORA = ["Construindo o GuaraFood", "Estudando redes e fibra óptica", "Tecnologia explicada no YouTube"];
await salvar("sobre.svg", svg(880, 230, SOBRE, `${moldura(880, 230)}
${comando(32, 42, "whoami")}
${linhas(SOBRE, 60).map((l, i) => texto(32, 78 + i * 26, l, { t: 16 })).join("\n")}
<rect x="566" y="56" width="1" height="140" fill="${C.texto}" fill-opacity="0.12"/>
${comando(590, 42, "no momento")}
${AGORA.map((s, i) => {
  const y = 84 + i * 40;
  return `<circle cx="599" cy="${y}" r="9" fill="${C.azul}" fill-opacity="0.18" stroke="${C.azulClaro}" stroke-opacity="0.6"/><path d="M595 ${y}l3 3l5 -6" fill="none" stroke="${C.ciano}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>${texto(620, y + 5, s, { t: 14.5 })}`;
}).join("\n")}`));

// ---------- O que eu faço ----------

const TRACO = `fill="none" stroke="${C.ciano}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"`;
const SERVICOS = [
  ["Apps Android", "Nativos, em Kotlin e Jetpack Compose, com login, banco e painel de gestão.",
    `<rect x="17" y="12" width="16" height="26" rx="3.5" ${TRACO}/><path d="M23 33.5h4" ${TRACO}/>`],
  ["Sites e landing pages", "Rápidos e responsivos, com animação e 3D quando o projeto pede.",
    `<rect x="12" y="14" width="26" height="21" rx="3" ${TRACO}/><path d="M12 20.5h26" ${TRACO}/><path d="M22 25l-3 3l3 3M28 25l3 3l-3 3" ${TRACO}/>`],
  ["Automação e dados", "Scripts em Python, integração com APIs e bancos SQL.",
    `<path d="M13 36h24" ${TRACO}/><path d="M16 32v-7M22 32v-12M28 32v-9M34 32v-16" ${TRACO}/>`],
  ["Suporte e redes", "Atendimento N1/N2, conectividade e estudo de fibra óptica.",
    `<path d="M13 22a17 17 0 0 1 24 0M17 27a11 11 0 0 1 16 0M21 32a5.5 5.5 0 0 1 8 0" ${TRACO}/><circle cx="25" cy="36" r="1.6" fill="${C.ciano}"/>`],
];
await salvar("servicos.svg", svg(880, 224, SERVICOS.map((s) => `${s[0]}: ${s[1]}`).join(" "), `${moldura(880, 224)}
<rect x="440" y="36" width="1" height="152" fill="${C.texto}" fill-opacity="0.1"/><rect x="40" y="112" width="800" height="1" fill="${C.texto}" fill-opacity="0.1"/>
${SERVICOS.map(([nome, desc, icone], i) => {
  const x = 40 + (i % 2) * 424, y = 36 + (i >> 1) * 92;
  return `<g transform="translate(${x} ${y})"><rect width="50" height="50" rx="12" fill="${C.azul}" fill-opacity="0.14" stroke="${C.azulClaro}" stroke-opacity="0.35"/>${icone}</g>
${texto(x + 68, y + 18, nome, { t: 18, peso: 600 })}
${linhas(desc, 40).map((l, k) => texto(x + 68, y + 40 + k * 20, l, { t: 15, cor: C.suave })).join("")}`;
}).join("\n")}`));

// ---------- Projetos ----------

const PROJETOS = [
  ["guarafood", "APLICATIVO · DELIVERY", "EM DESENVOLVIMENTO", "GuaraFood", "Delivery para cliente e lojista: cardápio, sacola, acompanhamento do pedido e financeiro. O pagamento ainda é simulado.", ["Kotlin", "Compose", "Firebase", "TypeScript"]],
  ["corpo-livre", "APLICATIVO · ACADEMIA", "VER CÓDIGO", "Corpo Livre Fitness", "Treino do dia, cargas, dieta, evolução e mensalidades, com área do aluno e painel do treinador.", ["Kotlin", "Compose", "Firebase"]],
  ["site-academia", "SITE · ACADEMIA", "NO AR", "Site Corpo Livre", "Uma peça 3D muda de forma a cada seção da página, com grade de horários e contato pelo WhatsApp.", ["JavaScript", "WebGL", "Vite", "Lenis"]],
  ["show-tecnologia", "SITE · RASTREAMENTO", "NO AR", "Show Tecnologia", "Site de rastreamento veicular com uma nuvem de pontos 3D que se transforma conforme a rolagem.", ["Three.js", "GSAP", "Vite", "Lenis"]],
  ["pipeline", "DADOS · AUTOMAÇÃO", "VÍDEO", "Pipeline ETL Python", "Monitora a cotação do Bitcoin e salva cada leitura no banco de dados, de forma automática.", ["Python", "PostgreSQL", "ETL"]],
  ["portfolio", "SITE · PORTFÓLIO", "NO AR", "Meu portfólio", "Um site que se monta sozinho na sua frente, com 18 cursores animados e JavaScript puro.", ["JavaScript", "GSAP", "Vite", "CSS"]],
];
for (const [arquivo, area, selo, nome, desc, techs] of PROJETOS) {
  const lSelo = n1(selo.length * 6.7 + 32), xSelo = 410 - lSelo;
  let x = 26;
  const pilulas = techs.map((t) => {
    const l = n1(t.length * 7 + 18);
    const p = `<rect x="${n1(x)}" y="170" width="${l}" height="22" rx="11" fill="${C.pilula}" stroke="${C.texto}" stroke-opacity="0.16"/>${texto(x + l / 2, 185, t, { t: 11.5, ancora: "middle", mono: true })}`;
    x += l + 8;
    return p;
  }).join("");
  await salvar(`projeto-${arquivo}.svg`, svg(434, 214, `${nome}: ${desc} Tecnologias: ${techs.join(", ")}.`, `<clipPath id="canto"><rect width="434" height="214" rx="14"/></clipPath>
${moldura(434, 214)}
<rect width="434" height="3" fill="url(#linha)" clip-path="url(#canto)"/>
${texto(26, 38, area, { t: 11.5, cor: C.ciano, mono: true, extra: 'letter-spacing="0.4"' })}
<rect x="${n1(xSelo)}" y="22" width="${lSelo}" height="24" rx="12" fill="${C.azul}" fill-opacity="0.16" stroke="${C.azulClaro}" stroke-opacity="0.45"/>
<circle class="pulso" cx="${n1(xSelo + 13)}" cy="34" r="3.5" fill="${C.ciano}"/>
${texto(xSelo + 22, 38, selo, { t: 10.5, peso: 700, mono: true })}
${texto(26, 74, nome, { t: 22, peso: 700 })}
${texto(406, 74, "↗", { t: 18, cor: C.suave, ancora: "end" })}
${linhas(desc, 54).map((l, i) => texto(26, 100 + i * 20, l, { t: 13.5, cor: C.suave })).join("")}
${pilulas}`, `.pulso { animation: pulso 2.2s ease-in-out infinite; }
  @keyframes pulso { 50% { opacity: .25; } }`));
}

// ---------- Formação ----------

const FORMACAO = [
  ["Engenharia de Software", "Bacharelado · Unopar", "concluído em 2024"],
  ["Engenheiro Front-End", "Curso profissional · EBAC", "2023 a 2024"],
  ["Kotlin", "Curso · EBAC", "desenvolvimento Android"],
  ["Fibra óptica, FTTH e PON", "Curso · Be Telecom", "em andamento"],
];
await salvar("formacao.svg", svg(880, 190, FORMACAO.map((f) => f.join(", ")).join(". "), `${moldura(880, 190)}
${comando(32, 42, "formação")}
<rect x="39" y="82" width="802" height="1" fill="${C.texto}" fill-opacity="0.14"/><rect x="39" y="81.5" width="624" height="2" fill="url(#linha)"/>
${FORMACAO.map(([nome, onde, quando], i) => {
  const x = 32 + i * 208, fim = i === FORMACAO.length - 1;
  return `<circle cx="${x + 7}" cy="82.5" r="7" fill="${C.card}" stroke="${C.ciano}" stroke-width="2"/>${fim ? "" : `<circle cx="${x + 7}" cy="82.5" r="3" fill="${C.ciano}"/>`}
${texto(x, 116, nome, { t: 15.5, peso: 600 })}${texto(x, 137, onde, { t: 13, cor: C.suave })}${texto(x, 157, quando, { t: 11.5, cor: C.suave, mono: true })}`;
}).join("\n")}`));

// ---------- Rodapé ----------

await salvar("rodape.svg", svg(880, 90, "Obrigado pela visita", `<defs><linearGradient id="brilho" x1="0" x2="1"><stop offset="0" stop-color="${C.ciano}" stop-opacity="0"/><stop offset=".5" stop-color="${C.ciano}"/><stop offset="1" stop-color="${C.ciano}" stop-opacity="0"/></linearGradient></defs>
<rect y="20" width="880" height="1" fill="${C.texto}" fill-opacity="0.14"/>
<rect class="passa" y="19.5" width="180" height="2" fill="url(#brilho)"/>
<text x="440" y="60" font-size="15" fill="${C.suave}" text-anchor="middle">Obrigado pela visita <tspan fill="${C.ciano}">·</tspan> bora criar alguma coisa juntos</text>`,
  `.passa { animation: passa 6s ease-in-out infinite alternate; }
  @keyframes passa { to { transform: translateX(700px); } }`));
