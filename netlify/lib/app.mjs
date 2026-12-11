// Lógica da API. Recebe uma função que devolve uma "loja" de dados (Netlify Blobs),
// para poder ser testada sem o Netlify.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { LIMITES, erroSlug, validarPerfil } from "../../assets/regras.mjs";

const TIPOS_FOTO = {
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/png": (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  "image/webp": (b) => b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP",
};

const json = (status, corpo, extra = {}) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });

const hash = (token) => createHash("sha256").update(token).digest("hex");

function tokenConfere(token, hashGuardado) {
  if (!token || !hashGuardado) return false;
  const a = Buffer.from(hash(token), "hex");
  const b = Buffer.from(hashGuardado, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

// Converte "data:image/jpeg;base64,..." em { tipo, bytes } ou lança erro com mensagem amigável.
function lerFoto(dataUrl) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl));
  if (!m) throw new Error("Formato de foto não aceito. Use JPG, PNG ou WEBP.");
  const bytes = Buffer.from(m[2], "base64");
  if (bytes.length > LIMITES.fotoBytes) throw new Error("A foto é grande demais (máximo de 2 MB).");
  if (!TIPOS_FOTO[m[1]](bytes)) throw new Error("O arquivo da foto parece estar corrompido.");
  return { tipo: m[1], bytes };
}

function publico(p) {
  const { tokenHash, ...resto } = p;
  return resto;
}

export function criarApp(loja) {
  const perfis = () => loja("perfis");
  const fotos = () => loja("fotos");

  async function lerCorpo(req) {
    const texto = await req.text();
    if (texto.length > 4 * 1024 * 1024) throw Object.assign(new Error("Envio grande demais."), { status: 413 });
    try { return JSON.parse(texto); } catch { throw Object.assign(new Error("Dados inválidos."), { status: 400 }); }
  }

  async function salvarFoto(slug, dataUrl) {
    const { tipo, bytes } = lerFoto(dataUrl);
    const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    await fotos().set(slug, ab, { metadata: { tipo } });
  }

  async function criar(req) {
    const corpo = await lerCorpo(req);
    const slug = String(corpo.slug || "").trim().toLowerCase();
    const { dados, erros } = validarPerfil(corpo);
    const eSlug = erroSlug(slug);
    if (eSlug) erros.slug = eSlug;
    if (Object.keys(erros).length) return json(422, { erro: "Confira os campos destacados.", erros });

    // Valida a foto antes de reservar o endereço
    if (corpo.foto) {
      try { lerFoto(corpo.foto); } catch (e) { return json(422, { erro: e.message, erros: { foto: e.message } }); }
    }

    const token = randomBytes(24).toString("base64url");
    const agora = new Date().toISOString();
    const perfil = {
      slug, ...dados,
      fotoVersao: corpo.foto ? 1 : 0,
      tokenHash: hash(token),
      criadoEm: agora,
      atualizadoEm: agora,
    };

    const r = await perfis().setJSON(slug, perfil, { onlyIfNew: true });
    if (r && r.modified === false) {
      return json(409, { erro: "Esse endereço já está em uso. Escolha outro.", erros: { slug: "Esse endereço já está em uso." } });
    }
    if (corpo.foto) await salvarFoto(slug, corpo.foto);

    return json(201, { slug, token, perfil: publico(perfil) });
  }

  async function atualizar(req, slug) {
    const atual = await perfis().get(slug, { type: "json" });
    if (!atual) return json(404, { erro: "Site não encontrado." });

    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    if (!tokenConfere(token, atual.tokenHash)) {
      return json(403, { erro: "Link de edição inválido. Use o link que você recebeu ao criar o site." });
    }

    const corpo = await lerCorpo(req);
    const { dados, erros } = validarPerfil(corpo);
    if (Object.keys(erros).length) return json(422, { erro: "Confira os campos destacados.", erros });

    let fotoVersao = atual.fotoVersao || 0;
    if (corpo.foto === null) {
      // pedido para remover a foto
      await fotos().delete(slug);
      fotoVersao = 0;
    } else if (corpo.foto) {
      try { await salvarFoto(slug, corpo.foto); } catch (e) { return json(422, { erro: e.message, erros: { foto: e.message } }); }
      fotoVersao = Math.max(fotoVersao, 0) + 1;
    }

    const perfil = { ...atual, ...dados, fotoVersao, atualizadoEm: new Date().toISOString() };
    await perfis().setJSON(slug, perfil);
    return json(200, { slug, perfil: publico(perfil) });
  }

  async function obter(slug) {
    const p = await perfis().get(slug, { type: "json" });
    if (!p) return json(404, { erro: "Site não encontrado." });
    return json(200, publico(p), { "cache-control": "public, max-age=0, must-revalidate" });
  }

  async function disponivel(slug) {
    const e = erroSlug(slug);
    if (e) return json(200, { disponivel: false, motivo: e });
    const p = await perfis().getMetadata(slug);
    return json(200, p ? { disponivel: false, motivo: "Esse endereço já está em uso." } : { disponivel: true });
  }

  async function foto(slug) {
    const r = await fotos().getWithMetadata(slug, { type: "arrayBuffer" });
    if (!r) return new Response("Foto não encontrada", { status: 404 });
    return new Response(r.data, {
      headers: {
        "content-type": TIPOS_FOTO[r.metadata?.tipo] ? r.metadata.tipo : "application/octet-stream",
        // O endereço da foto muda a cada troca (?v=), então pode ficar em cache por muito tempo.
        "cache-control": "public, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      },
    });
  }

  return async function rotear(req) {
    const url = new URL(req.url);
    const partes = url.pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
    const [recurso, slugBruto] = partes;
    const slug = (slugBruto || "").toLowerCase();

    try {
      if (recurso === "perfis" && partes.length === 1 && req.method === "POST") return await criar(req);
      if (recurso === "perfis" && partes.length === 2) {
        if (req.method === "GET") return await obter(slug);
        if (req.method === "PUT") return await atualizar(req, slug);
      }
      if (recurso === "disponivel" && partes.length === 2 && req.method === "GET") return await disponivel(slug);
      if (recurso === "fotos" && partes.length === 2 && req.method === "GET") return await foto(slug);
      return json(404, { erro: "Rota não encontrada." });
    } catch (e) {
      if (e.status) return json(e.status, { erro: e.message });
      console.error(e);
      return json(500, { erro: "Algo deu errado do nosso lado. Tente de novo em instantes." });
    }
  };
}
