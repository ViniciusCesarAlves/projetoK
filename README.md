# ✨ Projeto K — Universo Interativo de Cartas 3D

Experiência interativa cinematográfica onde cartas flutuam em um universo 3D estrelado. Ao clicar em qualquer envelope, ele voa em direção à tela, o lacre de cera racha com luz dourada e explode em fragmentos 3D, a aba com forro constelado se abre e o pergaminho se desdobra na frente do leitor com caligrafia animada.

## 🚀 Rodando localmente

```bash
npm install
npm run dev
```

## 💌 Como personalizar o nome e as cartas

Tudo fica centralizado em [`src/data/letters.ts`](./src/data/letters.ts):

- `PROJECT_CONFIG.recipientName`: Nome da pessoa homenageada exibido nos envelopes e no topo das cartas.
- `PROJECT_CONFIG.monogram`: Letra gravada em alto-relevo no lacre de cera (`"K"` por padrão).
- `LETTERS`: Lista com o nome de cada pessoa (`senderName`), relação/subtítulo opcional (`senderRole`), saudação (`greeting`), texto (`message`), despedida (`closing`) e cor do lacre (`crimson`, `gold`, `royal`, `emerald`, `rose`, `sapphire`).

## ▲ Subindo na Vercel via GitHub

O projeto já inclui `vercel.json` configurado para Vite:

1. Faça commit e push para o seu repositório no GitHub:
   ```bash
   git add .
   git commit -m "feat: universo interativo 3D de cartas"
   git push
   ```
2. Acesse [vercel.com/new](https://vercel.com/new), importe o repositório `projetoK` do GitHub e clique em **Deploy** (nenhuma variável de ambiente é necessária).
