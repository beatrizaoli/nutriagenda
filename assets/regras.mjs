// Regras compartilhadas entre o navegador (formulário e modelo) e o servidor (função do Netlify).
// Não importe nada aqui: este arquivo roda nos dois lugares.

export const LIMITES = {
  nome: 80,
  profissao: 60,
  texto: 1200,
  mensagemWhatsapp: 300,
  linkAgenda: 600,
  fotoBytes: 2 * 1024 * 1024,
};

// Endereços que não podem ser usados como /nome-do-site
export const RESERVADOS = new Set([
  "api", "assets", "editar", "criar", "perfil", "index", "admin", "login", "entrar",
  "sair", "conta", "contato", "sobre", "ajuda", "termos", "privacidade", "fotos",
  "static", "public", "netlify", "www", "app", "site", "sites", "favicon", "robots",
]);

export const CAMPOS_TEXTO = ["nome", "profissao", "texto", "linkAgenda", "whatsapp", "mensagemWhatsapp"];

// "Bea Amorim Nutri!" -> "bea-amorim-nutri"
export function sugerirSlug(texto) {
  return String(texto || "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

// Retorna null se estiver ok, ou uma mensagem de erro.
export function erroSlug(slug) {
  if (!slug) return "Escolha um endereço para o seu site.";
  if (slug.length < 3) return "O endereço precisa ter pelo menos 3 caracteres.";
  if (slug.length > 40) return "O endereço pode ter no máximo 40 caracteres.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return "Use só letras minúsculas, números e hífen (sem acentos ou espaços).";
  if (RESERVADOS.has(slug)) return "Esse endereço é reservado. Escolha outro.";
  return null;
}

// Aceita o link puro ou o código <iframe> inteiro copiado do Google e garante "gv=true".
// Retorna "" se estiver vazio e null se não for um link válido do Google Agenda.
export function prepararLinkAgenda(valor) {
  let s = String(valor || "").trim();
  if (!s) return "";
  const m = s.match(/src\s*=\s*["']([^"']+)["']/i);
  if (m) s = m[1];
  s = s.replace(/&amp;/g, "&").trim();
  let url;
  try { url = new URL(s); } catch { return null; }
  if (url.protocol !== "https:" || url.hostname !== "calendar.google.com") return null;
  if (url.searchParams.get("gv") !== "true") url.searchParams.set("gv", "true");
  return url.toString();
}

export function apenasDigitos(v) {
  return String(v || "").replace(/\D/g, "");
}

export function urlWhatsapp(numero, mensagem) {
  const n = apenasDigitos(numero);
  if (!n) return "";
  return "https://wa.me/" + n + (mensagem ? "?text=" + encodeURIComponent(mensagem) : "");
}

export function iniciais(nome) {
  const p = String(nome || "").trim().split(/\s+/).filter(Boolean);
  const i = p.length > 1 ? p[0][0] + p[p.length - 1][0] : (p[0] || "").charAt(0);
  return i.toUpperCase();
}

// Limpa e valida os campos de texto. Retorna { dados, erros } (erros: { campo: mensagem }).
export function validarPerfil(entrada) {
  const e = entrada || {};
  const dados = {};
  const erros = {};
  for (const c of CAMPOS_TEXTO) dados[c] = typeof e[c] === "string" ? e[c].trim() : "";

  if (!dados.nome) erros.nome = "Informe seu nome.";
  for (const c of ["nome", "profissao", "texto", "mensagemWhatsapp"]) {
    if (dados[c].length > LIMITES[c]) erros[c] = `Máximo de ${LIMITES[c]} caracteres.`;
  }

  if (dados.linkAgenda.length > LIMITES.linkAgenda * 3) {
    erros.linkAgenda = "Link muito longo.";
  } else {
    const link = prepararLinkAgenda(dados.linkAgenda);
    if (link === null) erros.linkAgenda = "Cole o link da agenda de agendamentos do Google (começa com https://calendar.google.com/).";
    else if (link.length > LIMITES.linkAgenda) erros.linkAgenda = "Link muito longo.";
    else dados.linkAgenda = link;
  }

  dados.whatsapp = apenasDigitos(dados.whatsapp);
  if (dados.whatsapp && (dados.whatsapp.length < 10 || dados.whatsapp.length > 15)) {
    erros.whatsapp = "Confira o número: código do país + DDD + número (no Brasil, 12 ou 13 dígitos).";
  }

  return { dados, erros };
}
