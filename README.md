# Treino

App de treino de academia para uso pessoal. Funciona sem internet (PWA) e é instalado no Android pelo Chrome. Os dados ficam só no celular.

**Site:** https://viniciushartley-commits.github.io/app-treino/

## Funções

- **Exercícios:** 148 exercícios de academia (máquinas, halteres, barra, polia, cardio), com nome em português, animação, grupo muscular, equipamento e dica. Filtros por músculo e por equipamento.
- **Montar automático:** um questionário (nível, dias, tempo e ênfase) monta uma divisão A/B/C… para emagrecer e definir, com 12–15 repetições, descanso curto, bi-sets ou circuitos e cardio no fim. Dá para trocar qualquer exercício por outro do mesmo músculo.
- **Montagem manual:** criar, editar, duplicar e apagar treinos, reordenar arrastando, e definir séries, repetições, carga e descanso. Bi-sets e circuitos com "Fazer junto com o anterior".
- **Modo treino:** um exercício por vez, marcar séries, descanso automático com vibração e som, carga da última vez e tela sempre acesa.
- **Cronômetro:** calculado pelo horário de início salvo. Continua certo com o app fechado.
- **Ajustes:** descanso padrão, liga/desliga da carga anterior, da vibração e do som, e backup em arquivo (salvar, enviar e restaurar).

## Estrutura

```
www/                 o app (vai para o GitHub Pages e, depois, para o Capacitor)
  index.html, sw.js  página e modo offline
  js/versao.js       versão do app: aumente a cada publicação
  js/app.js          navegação entre telas
  js/telas/          uma tela por arquivo (treinos, editar, treinar, montar, biblioteca, cronometro, ajustes)
  js/componentes/    partes reutilizadas (lista de exercícios, arrastar)
  js/db.js           armazenamento no celular (IndexedDB)
  js/gerador.js      regras da montagem automática
  js/backup.js       exportar/importar backup
  data/exercicios.json  exercícios traduzidos (gerado pelos scripts de tools/)
tools/
  servidor.py            servidor local para testar no PC
  curadoria.py           lista de exercícios escolhidos, com nome e dica em português
  preparar_exercicios.py gera www/data/exercicios.json
  atualizar_sw.py        atualiza a lista de arquivos do modo offline
  gerar_icones.py        gera os ícones
```

## Testar no PC

Precisa do Python instalado.

```powershell
python tools/servidor.py
```

Abra <http://localhost:8080> no Chrome. Para simular um celular: F12 e depois Ctrl+Shift+M. No `localhost`, o app sempre busca os arquivos mais novos. Com o servidor desligado, ele usa a versão guardada.

## Publicar uma mudança

1. Aumente o número em `www/js/versao.js`.
2. Se criou ou apagou arquivos em `www/`, rode `python tools/atualizar_sw.py`.
3. Faça o commit e o `git push`. A aba **Actions** do GitHub publica sozinha em cerca de 30 segundos.
4. No celular, o app mostra "Nova versão disponível". Toque em **Atualizar**.

## Mudar a lista de exercícios

Edite `tools/curadoria.py` e rode:

```powershell
python -I tools/preparar_exercicios.py
```

## Imagens dos exercícios

Os textos vêm do [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (domínio público, Unlicense), traduzidos. As imagens **não** ficam neste repositório, porque a licença delas não está clara. Na primeira abertura, o app baixa as imagens do projeto original (via jsDelivr, numa versão fixa) direto para o celular e as guarda para usar offline.

## APK (depois)

A pasta `www/` já está pronta para o Capacitor (`webDir: "www"`). Todos os caminhos são relativos, e o app não depende de servidor. No APK, as imagens podem ir dentro do app, já que ele não é publicado.
