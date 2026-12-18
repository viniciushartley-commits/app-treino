# Treino

App de treino de academia para uso pessoal. Funciona sem internet (PWA) e é instalado no Android pelo Chrome. Os dados ficam só no celular.

## Estrutura

```
www/          o app (é o que vai para o GitHub Pages e, depois, para o Capacitor)
  js/versao.js  versão do app: aumente a cada publicação
  sw.js         modo offline: liste aqui todo arquivo novo do app
tools/        scripts que rodam só no PC (ícones, preparação dos exercícios)
.github/      publicação automática no GitHub Pages
```

## Testar no PC

Precisa do Python instalado.

```powershell
python -m http.server 8080 --bind 127.0.0.1 --directory www
```

Abra <http://localhost:8080> no Chrome. Para simular um celular: F12 e depois o ícone de celular (Ctrl+Shift+M).

## Publicar

Cada `git push` na branch `main` publica sozinho (aba **Actions** do repositório). Antes de publicar uma mudança, aumente o número em `www/js/versao.js`. Assim o celular mostra o aviso "Nova versão disponível".

## Imagens dos exercícios

Os textos dos exercícios vêm do [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (domínio público, Unlicense), traduzidos. As imagens **não** ficam neste repositório, porque a licença delas não está clara. O app baixa as imagens do projeto original direto para o celular e as guarda para usar offline.

## APK (depois)

A pasta `www/` foi pensada para o Capacitor (`webDir: "www"`). Todos os caminhos são relativos, e o app não depende de servidor.
