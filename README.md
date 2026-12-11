# NutriAgenda

Plataforma para nutricionistas terem um site de agendamento sem precisar programar.

A nutricionista preenche um formulário e ganha uma página própria, como `nutriagenda.netlify.app/seu-nome`, com:

- foto, nome e uma apresentação;
- sua agenda do Google Agenda, onde os pacientes escolhem o horário e marcam a consulta sozinhos;
- um botão para o paciente confirmar a consulta pelo WhatsApp.

Depois de criado, o site pode ser editado a qualquer momento pelo link de edição que ela recebe.

## Tecnologias

HTML, CSS e JavaScript puro, publicado no Netlify. Os dados ficam no Netlify Blobs.

## Rodar localmente

```bash
npm install
npm run dev
```

Abra http://localhost:8888.
