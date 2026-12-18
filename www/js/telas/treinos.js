import { h, icone, abrirFolha, confirmar, avisar } from '../ui.js';
import { carregarExercicios } from '../dados.js';
import { listarTreinos, criarTreino, duplicarTreino, apagarTreino, blocos } from '../treinos.js';
import { ultimaSessaoPorTreino, sessaoEmAndamento, listarSessoes } from '../historico.js';
import { obterConfig } from '../config.js';

export const titulo = 'Treinos';

export async function mostrar(el, _params, { eAtual }) {
  const [dados, lista, ultimas, andamento, cfg, sessoes] = await Promise.all([
    carregarExercicios(),
    listarTreinos(),
    ultimaSessaoPorTreino(),
    sessaoEmAndamento(),
    obterConfig(),
    listarSessoes(),
  ]);
  if (!eAtual()) return;

  // Lembrete de backup: depois de alguns treinos, se faz mais de 14 dias sem backup.
  const semBackupHaMuito = !cfg.ultimoBackup || Date.now() - cfg.ultimoBackup > 14 * 86400000;
  const novidades = sessoes.filter((s) => !cfg.ultimoBackup || (s.fim || s.inicio) > cfg.ultimoBackup).length;
  if (semBackupHaMuito && novidades >= 3) {
    el.append(h('div.cartao.lembrete-backup',
      h('p.secundario', `${novidades} treinos feitos desde o último backup.`),
      h('a.botao.pequeno', { href: '#ajustes' }, 'Fazer backup')
    ));
  }

  if (andamento) {
    const t = lista.find((x) => x.id === andamento.treinoId);
    if (t) {
      el.append(h('div.cartao.cartao-andamento',
        h('p', 'Treino em andamento: ', h('strong', t.nome)),
        h('a.botao.principal', { href: `#treinar/${t.id}` }, 'Continuar treino')
      ));
    }
  }

  if (!lista.length) {
    el.append(h('div.vazio',
      h('h2', 'Monte seu primeiro treino'),
      h('p', 'Responda 3 perguntas e o app monta uma divisão A/B/C focada em emagrecer e definir. Ou monte do seu jeito.')
    ));
  }

  const cartoes = h('div.lista-treinos');
  for (const t of lista) cartoes.append(cartaoTreino(dados, t, ultimas.get(t.id)));
  el.append(cartoes);

  el.append(
    h('div.acoes-treinos',
      h('a.botao' + (lista.length ? '' : '.principal'), { href: '#montar' }, icone('raio'), 'Montar automático'),
      h('button.botao', { onclick: novoManual }, icone('mais'), 'Criar treino manual')
    )
  );
}

async function novoManual() {
  const t = await criarTreino();
  location.hash = `#editar/${t.id}`;
}

function quandoFoi(ms) {
  const dias = Math.floor((Date.now() - ms) / 86400000);
  const hoje = new Date().toDateString() === new Date(ms).toDateString();
  if (hoje) return 'hoje';
  if (dias <= 1) return 'ontem';
  return `há ${dias} dias`;
}

function cartaoTreino(dados, t, ultima) {
  const grupos = [...new Set(
    t.itens.map((i) => dados.porId.get(i.exId)).filter(Boolean).map((e) => dados.grupos[e.grupo])
  )];
  const bs = blocos(t.itens);
  const nBi = bs.filter((b) => b.length === 2).length;
  const nCirc = bs.filter((b) => b.length > 2).length;
  const resumo = [
    `${t.itens.length} exercício${t.itens.length === 1 ? '' : 's'}`,
    nBi ? `${nBi} bi-set${nBi > 1 ? 's' : ''}` : '',
    nCirc ? `${nCirc} circuito${nCirc > 1 ? 's' : ''}` : '',
  ].filter(Boolean).join(' · ');

  return h('article.cartao.cartao-treino',
    h('div.cartao-treino-topo',
      h('div',
        h('h3', t.nome),
        h('p.secundario', resumo),
        grupos.length ? h('p.secundario.grupos-treino', grupos.join(', ')) : null,
        ultima ? h('p.secundario.ultima-vez', `Feito ${quandoFoi(ultima.fim || ultima.inicio)}`) : null
      ),
      h('button.botao-icone', { 'aria-label': `Opções de ${t.nome}`, onclick: () => menuTreino(t) }, icone('menu'))
    ),
    t.itens.length
      ? h('a.botao.principal', { href: `#treinar/${t.id}` }, icone('play'), 'Começar')
      : h('a.botao', { href: `#editar/${t.id}` }, icone('mais'), 'Adicionar exercícios')
  );
}

function menuTreino(t) {
  const f = abrirFolha([
    h('a.botao', { href: `#editar/${t.id}` }, icone('editar'), 'Editar'),
    h('button.botao', {
      onclick: async () => {
        const novo = await duplicarTreino(t.id);
        f.fechar();
        avisar(`"${novo.nome}" criado`);
        setTimeout(() => dispatchEvent(new HashChangeEvent('hashchange')), 50);
      },
    }, icone('copiar'), 'Duplicar'),
    h('button.botao.perigo', {
      onclick: async () => {
        f.fechar();
        const ok = await confirmar(`Apagar "${t.nome}"? Não dá para desfazer.`, { sim: 'Apagar', perigo: true });
        if (!ok) return;
        await apagarTreino(t.id);
        avisar('Treino apagado');
        dispatchEvent(new HashChangeEvent('hashchange'));
      },
    }, icone('lixo'), 'Apagar'),
  ], { titulo: t.nome });
}
