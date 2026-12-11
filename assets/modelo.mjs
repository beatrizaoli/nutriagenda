// Monta o modelo do site de uma nutricionista. Usado pela página pública (perfil.html)
// e pela prévia do formulário (editar.html), para que as duas fiquem sempre iguais.
import { iniciais, prepararLinkAgenda, urlWhatsapp } from "./regras.mjs";

const ICONE_WHATS = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.04 21.5h-.01a9.45 9.45 0 0 1-4.82-1.32l-.35-.21-3.58.94.96-3.49-.23-.36a9.43 9.43 0 0 1-1.45-5.03c0-5.22 4.25-9.46 9.48-9.46a9.4 9.4 0 0 1 6.7 2.78 9.4 9.4 0 0 1 2.77 6.69c0 5.22-4.25 9.46-9.47 9.46zm8.06-17.53A11.33 11.33 0 0 0 12.04.63C5.76.63.65 5.74.65 12.02c0 2 .52 3.96 1.52 5.69L.55 23.6l6.04-1.58a11.36 11.36 0 0 0 5.44 1.39h.01c6.28 0 11.39-5.11 11.39-11.39 0-3.04-1.18-5.9-3.34-8.05z"/></svg>';

const ESQUELETO = `
  <header class="m-topo">
    <div class="m-container">
      <div class="m-avatar" data-m="avatar"><span class="m-iniciais" data-m="iniciais"></span></div>
      <h1 class="m-nome" data-m="nome"></h1>
      <p class="m-profissao" data-m="profissao"></p>
      <p class="m-apresentacao" data-m="texto"></p>
    </div>
  </header>
  <main>
    <section class="m-agenda">
      <div class="m-container">
        <h2 class="m-titulo-agenda">Agende sua consulta</h2>
        <p class="m-sub">Escolha o melhor dia e horário para você.</p>
        <div class="m-cartao" data-m="cartao">
          <div class="m-agenda-vazia" data-m="vazia">
            <strong>A agenda aparece aqui</strong>
            <p>Assim que o link da agenda do Google for configurado, os horários disponíveis vão aparecer neste espaço.</p>
          </div>
        </div>
        <div class="m-confirmar" data-m="confirmar" hidden>
          <p>Depois de agendar, toque no botão abaixo para confirmar sua consulta pelo WhatsApp.</p>
          <a class="m-btn-whats" data-m="whats" href="#" target="_blank" rel="noopener">${ICONE_WHATS}Confirmar pelo WhatsApp</a>
        </div>
      </div>
    </section>
  </main>
  <footer class="m-rodape"><div class="m-container"><p data-m="rodape"></p></div></footer>
`;

export function urlFoto(perfil) {
  return perfil.fotoVersao ? `/api/fotos/${encodeURIComponent(perfil.slug)}?v=${perfil.fotoVersao}` : "";
}

// Cria o modelo dentro de `raiz` e devolve uma função para atualizá-lo com novos dados.
export function montarModelo(raiz) {
  raiz.classList.add("modelo");
  raiz.innerHTML = ESQUELETO;
  const el = (k) => raiz.querySelector(`[data-m="${k}"]`);
  let fotoAtual = null;
  let agendaAtual = null;

  function mostrarIniciais(nome) {
    const a = el("avatar");
    a.innerHTML = '<span class="m-iniciais" data-m="iniciais"></span>';
    el("iniciais").textContent = iniciais(nome);
  }

  // dados: { nome, profissao, texto, linkAgenda, whatsapp, mensagemWhatsapp }
  // foto: URL da imagem (ou "" para mostrar as iniciais)
  return function atualizar(dados, foto) {
    const nome = dados.nome || "";
    el("nome").textContent = nome;
    el("profissao").textContent = dados.profissao || "";
    el("texto").textContent = dados.texto || "";
    el("rodape").textContent = `© ${new Date().getFullYear()} ${nome}${dados.profissao ? " · " + dados.profissao : ""}`;

    // Foto, com reserva de iniciais se não carregar
    if (foto !== fotoAtual) {
      fotoAtual = foto;
      mostrarIniciais(nome);
      if (foto) {
        const img = new Image();
        img.alt = nome ? `Foto de ${nome}` : "";
        img.onload = () => {
          if (fotoAtual !== foto) return;
          el("avatar").replaceChildren(img);
        };
        img.src = foto;
      }
    } else if (!el("avatar").querySelector("img")) {
      mostrarIniciais(nome);
    }

    // Agenda
    const link = prepararLinkAgenda(dados.linkAgenda) || "";
    if (link !== agendaAtual) {
      agendaAtual = link;
      const cartao = el("cartao");
      cartao.querySelector("iframe")?.remove();
      el("vazia").hidden = !!link;
      if (link) {
        const f = document.createElement("iframe");
        f.src = link;
        f.title = "Agenda de consultas" + (nome ? " de " + nome : "");
        f.loading = "lazy";
        cartao.appendChild(f);
      }
    }

    // WhatsApp
    const url = urlWhatsapp(dados.whatsapp, dados.mensagemWhatsapp);
    el("confirmar").hidden = !url;
    if (url) el("whats").href = url;
  };
}
