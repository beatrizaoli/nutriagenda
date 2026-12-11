# NutriAgenda

Plataforma para nutricionistas criarem o próprio site de agendamento preenchendo um formulário. Todo site segue o mesmo modelo:

- foto redonda, nome, profissão e apresentação;
- a agenda de agendamentos do Google Agenda embutida;
- um botão verde **Confirmar pelo WhatsApp**, com mensagem pronta;
- rodapé com nome e ano.

Cada nutricionista ganha um endereço próprio, como `seusite.netlify.app/bea`, e um **link secreto de edição** para mudar o site quando quiser. Não há login nem senha.

## Como funciona

| Endereço | O que é |
|---|---|
| `/` | Página inicial, com o botão **Criar meu site**. Também lista os sites já criados naquele navegador. |
| `/editar` | Formulário com prévia ao vivo. Sem parâmetros, cria um site novo. Com o link de edição, edita um site que já existe. |
| `/nome-dela` | O site da nutricionista (modelo `perfil.html`, preenchido com os dados dela). |
| `/api/...` | Função do Netlify que guarda e entrega os dados e as fotos. |

Não há framework nem build: as páginas são HTML, CSS e JavaScript puro. A única parte de servidor é uma função do Netlify, que guarda os dados no **Netlify Blobs**, o armazenamento do próprio Netlify. Não é preciso criar banco de dados nem configurar nada.

### Arquivos

```
index.html              página inicial
editar.html             formulário de criação/edição
perfil.html             modelo do site de cada nutricionista
assets/base.css         cores, fontes e o visual do modelo
assets/modelo.mjs       monta o modelo (usado pelo site e pela prévia)
assets/regras.mjs       validações usadas no navegador e no servidor
netlify/functions/api.mjs   função do Netlify (rotas /api/*)
netlify/lib/app.mjs         lógica da API
netlify.toml            rotas (/editar e /nome-dela)
```

### O link de edição

Ao criar o site, a nutricionista recebe um link assim:

```
https://seusite.netlify.app/editar?s=bea#t=CODIGO-SECRETO
```

- Quem tiver esse link consegue editar o site, por isso ele deve ser guardado com cuidado e não pode ser compartilhado.
- O servidor guarda só uma "impressão digital" (hash) do código, nunca o código em si.
- O navegador onde o site foi criado também lembra o link: ele aparece na página inicial, em **Seus sites neste navegador**.
- **Se ela perder o link**, não há como recuperar pela tela. Veja "Ajuda: link de edição perdido" mais abaixo.

### Regras

- **Endereço**: de 3 a 40 caracteres, só letras minúsculas, números e hífen, e não muda depois de criado. Alguns nomes são reservados (`api`, `editar`, `admin`...).
- **Foto**: o navegador corta em quadrado e reduz para 640 px antes de enviar. Formatos JPG, PNG ou WEBP, até 2 MB. Sem foto, aparecem as iniciais.
- **Agenda**: só são aceitos links do `calendar.google.com`, para ninguém conseguir embutir outro site na página. Pode colar o link puro ou o código `<iframe>` inteiro; o `gv=true` é adicionado se faltar. Sem link, aparece uma caixa tracejada.
- **WhatsApp**: só dígitos (de 10 a 15). Vazio, o botão some.

---

## Para a nutricionista: como criar a agenda no Google Agenda

1. No **computador**, abra o [Google Agenda](https://calendar.google.com).
2. Clique em **Criar** (+) → **Agenda de agendamentos**.
3. Dê um título (ex.: "Consulta de nutrição"), escolha a duração da consulta e os dias e horários em que você atende. Se quiser, ajuste o intervalo entre consultas e o local (presencial ou Google Meet).
4. Clique em **Próximo**, revise o formulário de reserva e clique em **Salvar**.
5. Abra a agenda criada e clique em **Compartilhar** → **Incorporar no site** → **Agenda inline** → **Copiar**.
6. No formulário do NutriAgenda, cole o que você copiou no campo **Link da agenda do Google** e salve.

> Os nomes dos botões do Google podem mudar um pouco com o tempo. Se não achar algum, procure por "agenda de agendamentos" na ajuda do Google Agenda.

---

## Publicar no Netlify

1. Envie este repositório para o GitHub. Pela web: crie o repositório, clique em **Add file → Upload files**, envie todos os arquivos e pastas, **menos** `node_modules`, e clique em **Commit changes**.
2. Entre em [netlify.com](https://www.netlify.com) com **Sign up with GitHub**.
3. Clique em **Add new site → Import an existing project → GitHub** e escolha o repositório.
4. Deixe **Build command** vazio. **Publish directory** já vem como `.` pelo `netlify.toml`. Clique em **Deploy**.
   O Netlify instala a dependência `@netlify/blobs` e publica a função `api` sozinho.
5. Para trocar o endereço aleatório: **Site configuration → General → Site details → Change site name**, por exemplo `nutriagenda`, o que gera `nutriagenda.netlify.app`.

Depois disso, **todo push para a branch `main` publica automaticamente**. Os sites das nutricionistas ficam guardados no Netlify Blobs e **não se perdem** com novas publicações.

> O plano gratuito do Netlify tem limites de uso das funções e do armazenamento, que bastam para começar. Confira os valores atuais em netlify.com/pricing.

### Domínio próprio

Em **Domain management → Add a domain** é possível usar, por exemplo, `nutriagenda.com.br`. Os sites passam a ser `nutriagenda.com.br/bea`.

---

## Rodar no computador

É preciso ter o [Node.js](https://nodejs.org) instalado.

```bash
npm install
npm run dev
```

Abra http://localhost:8888. O `netlify dev` simula as rotas, a função e o armazenamento localmente (os dados de teste ficam na pasta `.netlify`, que não vai para o GitHub).

---

## Ajuda: link de edição perdido

Os dados ficam no Netlify Blobs, na loja `perfis`, com o endereço do site como chave. Para gerar um novo link para uma nutricionista, o responsável pela plataforma precisa:

1. gerar um código novo, por exemplo com `node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"`;
2. calcular o hash SHA-256 dele, por exemplo com `node -e "console.log(require('crypto').createHash('sha256').update('CODIGO').digest('hex'))"`;
3. substituir o campo `tokenHash` do registro dela (pelo painel do Netlify em **Blobs**, ou com `npx netlify-cli blobs:get perfis bea` e `blobs:set`);
4. enviar para ela o link `https://seusite.netlify.app/editar?s=bea#t=CODIGO`.

Antes de fazer isso, confirme que é mesmo a dona do site, por exemplo pelo WhatsApp que está cadastrado nele.
