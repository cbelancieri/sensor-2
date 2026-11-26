// SensorControl: itens faltantes em pedidos recebidos parcialmente.
// Complemento independente: somente leitura, não altera pedidos, recebimentos ou estoque.
(() => {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const numeroPedido = n => 'SC-' + String(n).padStart(6, '0');
  const chavePc = pc => String(pc || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR');
  const comparar = (a, b) => String(a).localeCompare(String(b), 'pt-BR', { numeric: true, sensitivity: 'base' });

  // Agrupa itens faltantes por P.C. Pedidos sem P.C. ficam fora do relatório.
  function agrupar(pedidos, itens) {
    const porPedido = new Map(pedidos.map(p => [p.id, p]));
    const grupos = new Map();
    for (const item of itens) {
      const pedido = porPedido.get(item.pedido_id);
      const faltante = Number(item.quantidade) - Number(item.recebido);
      if (!pedido || !Number.isSafeInteger(faltante) || faltante <= 0) continue;
      const chave = chavePc(pedido.pc);
      if (!chave) continue;
      if (!grupos.has(chave)) grupos.set(chave, { pc: String(pedido.pc).trim(), pedidos: new Set(), linhas: [] });
      const grupo = grupos.get(chave);
      grupo.pedidos.add(pedido.id);
      grupo.linhas.push({ pedido, item, faltante });
    }
    return [...grupos.values()]
      .sort((a, b) => comparar(a.pc, b.pc))
      .map(g => ({
        ...g,
        linhas: g.linhas.sort((a, b) => comparar(a.pedido.numero ?? 0, b.pedido.numero ?? 0) || a.item.item - b.item.item)
      }));
  }

  if (typeof module !== 'undefined') module.exports = { agrupar };
  if (typeof document === 'undefined') return;

  async function consulta(q) {
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data;
  }
  async function todos(criar) {
    const resultado = [];
    for (let offset = 0; ; offset += 500) {
      const pagina = await consulta(criar().range(offset, offset + 499));
      resultado.push(...pagina);
      if (pagina.length < 500) break;
    }
    return resultado;
  }

  const estilos = `
    .sc-faltantes-card { margin-top:18px; }
    .sc-faltantes-card h2 { font-size:16px; margin:0 0 8px; }
    .sc-faltantes-pc { display:inline-block; padding:5px 10px; border-radius:6px; background:#eef4ff; color:#244c92; font-weight:700; }
    .sc-faltantes-aviso { color:#7f8a96; font-size:12.5px; margin:8px 0; }
    .sc-faltantes-card table { margin-top:10px; }
    .sc-faltantes-card td, .sc-faltantes-card th { overflow-wrap:anywhere; }
  `;

  function criarBotao(texto, fn) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn-secondary';
    b.textContent = texto;
    b.addEventListener('click', async () => {
      if (b.disabled) return;
      b.disabled = true;
      try { await fn(); }
      catch (e) { if (typeof showError === 'function') showError(e.message); else alert(e.message); }
      finally { b.disabled = false; }
    });
    return b;
  }

  async function relatorioGeral() {
    const aba = window.open('', '_blank');
    if (!aba) throw new Error('Permita a abertura de novas abas para gerar o relatório.');
    aba.opener = null;
    aba.document.title = 'Preparando relatório';
    aba.document.body.textContent = 'Preparando relatório de itens faltantes...';
    try {
      const parciais = await todos(() => supabaseClient.from('sc_pedidos')
        .select('id,numero,pc,apelido,status').eq('status', 'parcial').order('numero').order('id'));
      const comPc = parciais.filter(p => chavePc(p.pc));
      const semPc = parciais.length - comPc.length;
      let itens = [];
      for (let i = 0; i < comPc.length; i += 100) {
        const ids = comPc.slice(i, i + 100).map(p => p.id);
        itens.push(...await todos(() => supabaseClient.from('sc_pedido_itens')
          .select('id,pedido_id,item,descricao,cod_fabricante,dv,quantidade,recebido')
          .in('pedido_id', ids).order('pedido_id').order('item').order('id')));
      }
      const grupos = agrupar(comPc, itens);
      if (aba.closed) return;
      const secoes = grupos.map(g => `<section><h2>P.C. ${esc(g.pc)}</h2>
        <p class="meta">${g.pedidos.size} pedido(s) · ${g.linhas.length} item(ns) faltante(s)</p>
        <table><thead><tr><th>Pedido</th><th>Apelido / projeto</th><th>Item</th><th>Descrição</th><th>Cód. fabricante</th><th>DV</th><th>Solicitado</th><th>Recebido</th><th>Faltante</th></tr></thead><tbody>
        ${g.linhas.map(({ pedido, item, faltante }) => `<tr><td>${esc(numeroPedido(pedido.numero))}</td><td>${esc(pedido.apelido || '—')}</td><td>${esc(item.item)}</td><td>${esc(item.descricao)}</td><td>${esc(item.cod_fabricante || '—')}</td><td>${esc(item.dv || '—')}</td><td class="n">${esc(item.quantidade)}</td><td class="n">${esc(item.recebido)}</td><td class="n"><strong>${esc(faltante)}</strong></td></tr>`).join('')}
        </tbody></table></section>`).join('');
      const nota = semPc ? `<p class="meta">${semPc} pedido(s) parcial(is) sem P.C. não foram incluídos.</p>` : '';
      aba.document.open();
      aba.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Itens faltantes por P.C.</title><style>
        *{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#172033;margin:28px;font-size:12px}
        h1{font-size:22px;margin:0 0 8px}h2{font-size:16px;margin:26px 0 4px;color:#244c92}.meta{color:#64748b;line-height:1.6;margin:4px 0 10px}
        button{border:0;border-radius:6px;padding:10px 16px;background:#2563eb;color:white;cursor:pointer;margin-bottom:18px}
        table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid #dbe1e8;padding:7px;text-align:left;vertical-align:top;overflow-wrap:anywhere;white-space:pre-wrap}
        th{background:#edf2fa;font-size:10.5px}.n{text-align:right;font-variant-numeric:tabular-nums}thead{display:table-header-group}tr{break-inside:avoid}
        section{break-inside:auto;margin-bottom:12px}@page{size:A4 landscape;margin:10mm}@media print{body{margin:0}button{display:none}h2{break-after:avoid}}
        </style></head><body><button id="imprimir" type="button">Imprimir / Salvar como PDF</button>
        <h1>Itens faltantes por P.C.</h1><p class="meta">SensorControl · Gerado em ${esc(new Date().toLocaleString('pt-BR'))}<br>Pedidos com situação “Recebido parcialmente” e P.C. informado.</p>${nota}
        ${secoes || '<p>Nenhum item faltante encontrado em pedidos parciais com P.C. informado.</p>'}</body></html>`);
      aba.document.close();
      aba.document.getElementById('imprimir').addEventListener('click', () => aba.print());
    } catch (e) {
      if (!aba.closed) aba.document.body.textContent = 'Não foi possível gerar o relatório. Feche esta aba e tente novamente.';
      throw e;
    }
  }

  const root = () => document.getElementById('page-content');
  let versaoTela = 0;

  function injetarBotaoLista() {
    const novo = document.getElementById('pc-novo');
    if (!novo || document.getElementById('sc-faltantes-relatorio')) return;
    const b = criarBotao('Relatório de faltantes por P.C.', relatorioGeral);
    b.id = 'sc-faltantes-relatorio';
    novo.parentElement.append(b);
  }

  async function injetarDetalhe(h1) {
    const texto = h1.textContent.trim();
    const match = /^SC-(\d+)$/.exec(texto);
    const sub = h1.parentElement?.querySelector('.page-subtitle');
    if (!match || !sub || !/^Recebido parcialmente\b/.test(sub.textContent.trim()) || document.getElementById('sc-faltantes-card')) return;
    const token = ++versaoTela;
    const numero = Number(match[1]);
    const pedidos = await todos(() => supabaseClient.from('sc_pedidos').select('id,numero,pc,apelido,status').eq('numero', numero).order('id'));
    const pedido = pedidos[0];
    if (!pedido || pedido.status !== 'parcial') return;
    const itens = await todos(() => supabaseClient.from('sc_pedido_itens')
      .select('id,pedido_id,item,descricao,cod_fabricante,dv,quantidade,recebido').eq('pedido_id', pedido.id).order('item').order('id'));
    if (token !== versaoTela || document.getElementById('sc-faltantes-card') || root().querySelector('h1')?.textContent.trim() !== texto) return;
    const faltantes = itens.filter(i => Number(i.quantidade) > Number(i.recebido));
    const card = document.createElement('div');
    card.id = 'sc-faltantes-card';
    card.className = 'card sc-faltantes-card';
    const pc = String(pedido.pc || '').trim();
    card.innerHTML = `<h2>Itens faltantes</h2><div><span class="sc-faltantes-pc">P.C.: ${esc(pc || 'Não informado')}</span></div>
      ${pc ? '' : '<p class="sc-faltantes-aviso">Informe o P.C. deste pedido para incluí-lo no relatório único por P.C.</p>'}
      <div class="pedido-tabela" style="padding:0;overflow:auto"><table><thead><tr><th>Item</th><th>Descrição</th><th>Cód. fabricante</th><th>DV</th><th>Solicitado</th><th>Recebido</th><th>Faltante</th></tr></thead><tbody>
      ${faltantes.map(i => `<tr><td>${esc(i.item)}</td><td style="white-space:pre-wrap">${esc(i.descricao)}</td><td>${esc(i.cod_fabricante)}</td><td>${esc(i.dv)}</td><td>${esc(i.quantidade)}</td><td>${esc(i.recebido)}</td><td><strong>${esc(i.quantidade - i.recebido)}</strong></td></tr>`).join('') || '<tr><td colspan="7">Nenhum item faltante.</td></tr>'}
      </tbody></table></div>`;
    const botao = criarBotao('Relatório único de todos os P.C.', relatorioGeral);
    botao.style.marginTop = '12px';
    card.append(botao);
    const primeira = [...root().querySelectorAll('table')].find(t => [...t.querySelectorAll('thead th')].some(th => th.textContent.trim().toLowerCase() === 'solicitado'));
    (primeira?.closest('.card') || root()).after(card);
  }

  function atualizar() {
    const h1 = root()?.querySelector('h1');
    if (!h1) return;
    if (h1.textContent.trim() === 'Pedidos de compra') injetarBotaoLista();
    else injetarDetalhe(h1).catch(e => { if (typeof showError === 'function') showError('Itens faltantes: ' + e.message); });
  }

  const iniciar = () => {
    const alvo = root();
    if (!alvo || document.getElementById('sc-faltantes-estilo')) return;
    const style = document.createElement('style');
    style.id = 'sc-faltantes-estilo';
    style.textContent = estilos;
    document.head.append(style);
    let agendado = false;
    const observer = new MutationObserver(() => {
      if (agendado) return;
      agendado = true;
      requestAnimationFrame(() => {
        agendado = false;
        observer.disconnect();
        try { atualizar(); } finally { observer.observe(alvo, { childList: true, subtree: true }); }
      });
    });
    atualizar();
    observer.observe(alvo, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  else iniciar();
})();
