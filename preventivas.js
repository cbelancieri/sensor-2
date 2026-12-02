// ============================================================
// Módulo: Preventivas (Cronograma, Programação Mensal, IMs, Cadastros e O.S.)
// ============================================================
const PreventivasUI = (() => {
  'use strict';

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const MESES = [
    { num: 1, curto: 'JAN', nome: 'JANEIRO' },
    { num: 2, curto: 'FEV', nome: 'FEVEREIRO' },
    { num: 3, curto: 'MAR', nome: 'MARÇO' },
    { num: 4, curto: 'ABR', nome: 'ABRIL' },
    { num: 5, curto: 'MAI', nome: 'MAIO' },
    { num: 6, curto: 'JUN', nome: 'JUNHO' },
    { num: 7, curto: 'JUL', nome: 'JULHO' },
    { num: 8, curto: 'AGO', nome: 'AGOSTO' },
    { num: 9, curto: 'SET', nome: 'SETEMBRO' },
    { num: 10, curto: 'OUT', nome: 'OUTUBRO' },
    { num: 11, curto: 'NOV', nome: 'NOVEMBRO' },
    { num: 12, curto: 'DEZ', nome: 'DEZEMBRO' }
  ];

  // Legenda fiel à planilha
  const STATUS_META = {
    programado: {
      label: 'Programado',
      sigla: 'P',
      bg: '#9ca3af',
      color: '#111827',
      border: '#6b7280',
      exigeAnexo: false
    },
    executado: {
      label: 'Executado',
      sigla: 'E',
      bg: '#16c60c',
      color: '#052e16',
      border: '#15803d',
      exigeAnexo: true
    },
    sem_evidencia: {
      label: 'Sem Evidência',
      sigla: 'SEM EVIDÊNCIA',
      bg: '#7030a0',
      color: '#ffffff',
      border: '#581c87',
      exigeAnexo: false
    },
    adiantado_preditiva: {
      label: 'Adiantado em função da análise da preditiva',
      sigla: 'AD. PRED',
      bg: '#1f4e5f',
      color: '#ffffff',
      border: '#13323d',
      exigeAnexo: false
    },
    adiantado_corretiva: {
      label: 'Adiantado em função da análise da corretiva',
      sigla: 'AD. CORR',
      bg: '#d95f02',
      color: '#ffffff',
      border: '#9a3412',
      exigeAnexo: false
    },
    reprogramado: {
      label: 'Reprogramado',
      sigla: 'REPROG',
      bg: '#ffff00',
      color: '#1f2937',
      border: '#ca8a04',
      exigeAnexo: false
    },
    cancelado: {
      label: 'Cancelado',
      sigla: 'CANC',
      bg: '#ff0000',
      color: '#ffffff',
      border: '#991b1b',
      exigeAnexo: false
    },
    parcial: {
      label: 'Executado parcialmente',
      sigla: 'PARCIAL',
      bg: '#92d050',
      color: '#14532d',
      border: '#4d7c0f',
      exigeAnexo: true
    }
  };

  const ui = {
    aba: 'cronograma', // 'cronograma' | 'mensal' | 'ims' | 'cadastros'
    ano: new Date().getFullYear(),
    mesSelecionado: null,
    filtroSetor: '',
    filtroLinha: '',
    filtroBusca: '',
    imEditandoId: null,
    setores: [],
    linhas: [],
    equipamentos: [],
    ims: [],
    cronograma: []
  };

  const root = () => document.getElementById('page-content');

  async function consulta(q) {
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data;
  }

  function injetarEstilos() {
    if (document.getElementById('sc-preventivas-style')) return;
    const style = document.createElement('style');
    style.id = 'sc-preventivas-style';
    style.textContent = `
      .prev-tabs { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:18px; }
      .prev-tab {
        padding:9px 16px; border-radius:6px; border:1px solid var(--border);
        background:#fff; color:var(--text-dark); font-size:13px; font-weight:600; cursor:pointer;
      }
      .prev-tab.active { background:var(--accent); color:#fff; border-color:var(--accent); }

      /* Tabela Cronograma Anual — ajustada para caber mais colunas e evitar bugs de sticky */
      .prev-crono-wrap {
        overflow:auto;
        max-height:calc(100vh - 250px);
        border:1px solid var(--border);
        border-radius:8px;
        background:#fff;
        position:relative;
      }
      .prev-crono-table {
        width:100%;
        border-collapse:separate;
        border-spacing:0;
        font-size:11.5px;
        --prev-row-bg:#ffffff;
        --prev-hdr-h1:28px;
      }
      .prev-crono-table th, .prev-crono-table td {
        border-right:1px solid #cbd5e1;
        border-bottom:1px solid #cbd5e1;
        padding:4px 5px;
        text-align:center;
        white-space:nowrap;
      }
      .prev-crono-table thead th {
        background:#1e293b;
        color:#fff;
        position:sticky;
        top:0;
        z-index:5;
        font-size:10.5px;
        height:var(--prev-hdr-h1);
      }
      .prev-crono-table thead tr:nth-child(2) th {
        top:var(--prev-hdr-h1);
        background:#334155;
        color:#fca5a5;
        font-size:9.5px;
        height:22px;
        z-index:6;
      }

      /* Primeira coluna fixa à esquerda com fundo sólido para não vazar conteúdo */
      .prev-crono-table td.col-equip {
        text-align:left;
        font-weight:600;
        min-width:175px;
        max-width:220px;
        overflow:hidden;
        text-overflow:ellipsis;
        position:sticky;
        left:0;
        background:var(--prev-row-bg);
        z-index:3;
        box-shadow:2px 0 4px rgba(15, 23, 42, 0.06);
      }
      .prev-crono-table thead th.col-equip {
        left:0;
        z-index:8;
        text-align:left;
        background:#1e293b;
        min-width:175px;
        max-width:220px;
      }
      .prev-crono-table tbody tr > td {
        background:var(--prev-row-bg);
      }

      /* Colunas de meses compactas para mostrar JAN..DEZ na tela */
      .prev-crono-cell {
        min-width:38px;
        width:38px;
        height:28px;
        padding:3px 2px !important;
        cursor:pointer;
        font-weight:700;
        font-size:10px;
        transition:filter .12s;
        user-select:none;
      }
      .prev-crono-cell:hover { filter:brightness(0.94); outline:2px solid #2563eb; outline-offset:-2px; }
      .prev-crono-cell.vazia { background:var(--prev-row-bg) !important; color:#64748b; font-weight:500; }

      /* Tons leves por setor (inspirados na escala de cores de referência) */
      .prev-crono-table tbody tr[data-setor="EMPASTE"],
      .prev-crono-table tbody tr[data-setor="MOINHO"] {
        --prev-row-bg:#eef2e6; /* verde-oliva suave */
      }
      .prev-crono-table tbody tr[data-setor="MONTAGEM"] {
        --prev-row-bg:#e8f1fa; /* azul suave */
      }
      .prev-crono-table tbody tr[data-setor="ACABAMENTO"] {
        --prev-row-bg:#e8f6ec; /* verde suave */
      }
      .prev-crono-table tbody tr[data-setor="CARGA"] {
        --prev-row-bg:#efeaf8; /* lilás/roxo suave */
      }
      .prev-crono-table tbody tr[data-setor="FUNDIÇÃO"],
      .prev-crono-table tbody tr[data-setor="SUPORTE"] {
        --prev-row-bg:#f1f3f5; /* cinza-chumbo leve */
      }
      .prev-crono-table tbody tr[data-setor="LABORATORIO"] {
        --prev-row-bg:#fdecec; /* vermelho/coral pastel */
      }
      .prev-crono-table tbody tr[data-setor="NOBREAKS"],
      .prev-crono-table tbody tr[data-setor="SALA CARREGADORES Nº01"],
      .prev-crono-table tbody tr[data-setor="SALA CARREGADORES Nº02"],
      .prev-crono-table tbody tr[data-setor="SPDA"],
      .prev-crono-table tbody tr[data-setor="SESMT"] {
        --prev-row-bg:#f8fafc; /* neutro claro */
      }

      /* Rodapé de totais */
      .prev-crono-total td { background:#d9ead3; font-weight:700; font-size:12px; color:#111827; position:sticky; bottom:44px; z-index:4; }
      .prev-crono-exec td { background:#92d050; font-weight:700; font-size:11.5px; color:#111827; position:sticky; bottom:22px; z-index:4; }
      .prev-crono-pend td { background:#cbd5e1; font-weight:700; font-size:11.5px; color:#1e293b; position:sticky; bottom:0; z-index:4; }

      /* Legenda */
      .prev-legenda-grid {
        display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr));
        gap:8px; margin-top:14px;
      }
      .prev-legenda-item {
        display:flex; align-items:center; justify-content:space-between; gap:10px;
        background:#fff; border:1px solid var(--border); border-radius:6px; padding:6px 10px; font-size:12px;
      }
      .prev-legenda-badge {
        min-width:96px; text-align:center; padding:4px 8px; border-radius:4px;
        font-weight:700; font-size:10.5px; border:1px solid transparent;
      }

      /* Grade de Meses (Programação Mensal) */
      .prev-meses-grid {
        display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:14px;
      }
      @media (max-width: 720px) { .prev-meses-grid { grid-template-columns:1fr; } }
      .prev-mes-btn {
        background:linear-gradient(180deg, #e4f2cf 0%, #c5e09b 100%);
        border:1px solid #9bbb59; border-radius:10px; padding:18px 20px;
        font-size:18px; font-weight:800; color:#111827; cursor:pointer;
        box-shadow:0 2px 4px rgba(0,0,0,.08); display:flex; justify-content:space-between; align-items:center;
      }
      .prev-mes-btn:hover { filter:brightness(0.97); transform:translateY(-1px); }
      .prev-mes-meta { font-size:12px; font-weight:600; color:#365314; }

      /* KPIs Mensais */
      .prev-mensal-kpis {
        display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:12px; margin-bottom:16px;
      }
      .prev-mensal-kpi {
        background:#fff; border:1px solid var(--border); border-radius:8px; padding:12px 14px; text-align:center;
      }
      .prev-mensal-kpi .lbl { font-size:11px; font-weight:700; color:var(--text-light); text-transform:uppercase; }
      .prev-mensal-kpi .val { font-size:20px; font-weight:800; margin-top:4px; }

      /* Modal próprio */
      .prev-modal-overlay {
        position:fixed; inset:0; background:rgba(15,23,42,.5);
        display:flex; align-items:center; justify-content:center; z-index:80;
      }
      .prev-modal {
        width:620px; max-width:95vw; max-height:90vh; overflow-y:auto;
        background:#fff; border-radius:8px; box-shadow:0 20px 50px rgba(0,0,0,.22);
      }
    `;
    document.head.appendChild(style);
  }

  // ============================================================
  // Carga de dados
  // ============================================================
  async function carregarBase() {
    const [setores, linhas, equipamentos, ims, itensIm, cronograma] = await Promise.all([
      consulta(supabaseClient.from('prev_setores').select('*').order('nome')),
      consulta(supabaseClient.from('prev_linhas').select('*').order('nome')),
      consulta(supabaseClient.from('prev_equipamentos').select('*').eq('ativo', true).order('id')),
      consulta(supabaseClient.from('prev_ims').select('*').order('codigo')),
      consulta(supabaseClient.from('prev_im_itens').select('*').order('ordem').order('id')),
      consulta(supabaseClient.from('prev_cronograma').select('*').eq('ano', ui.ano))
    ]);

    ui.setores = setores;
    ui.linhas = linhas;
    ui.equipamentos = equipamentos;
    ui.ims = ims.map(im => ({
      ...im,
      itens: itensIm.filter(it => it.im_id === im.id)
    }));
    ui.cronograma = cronograma;
  }

  function nomeSetor(id) {
    return ui.setores.find(s => s.id === id)?.nome || '—';
  }

  function nomeLinha(id) {
    return ui.linhas.find(l => l.id === id)?.nome || '';
  }

  function setorLinhaLabel(eq) {
    const s = nomeSetor(eq.setor_id);
    const l = nomeLinha(eq.linha_id);
    return l ? `${s} - LINHA ${l}` : s;
  }

  function formatarDataBr(isoDate) {
    if (!isoDate) return '';
    const [a, m, d] = String(isoDate).slice(0, 10).split('-');
    return `${d}/${m}/${a}`;
  }

  // ============================================================
  // Entrada principal
  // ============================================================
  async function abrir() {
    injetarEstilos();
    await carregarBase();
    if (state.page !== 'preventivas') return;
    desenhar();
  }

  function desenhar() {
    const abas = [
      { id: 'cronograma', label: 'Cronograma Anual' },
      { id: 'mensal', label: 'Programação Mensal' },
      { id: 'ims', label: 'IMs (Instruções)' },
      { id: 'cadastros', label: 'Setores / Linhas / Equipamentos' }
    ];

    root().innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Manutenção Preventiva</h1>
          <div class="page-subtitle">Cronograma anual, programação mensal, IMs e emissão de Ordem de Serviço (MOD-1231-SP)</div>
        </div>
        <div style="display:flex; gap:8px; align-items:center;">
          <label class="field-label" style="margin:0;">Ano:</label>
          <select id="prev-ano-select" style="width:100px; font-weight:700;">
            ${[ui.ano - 1, ui.ano, ui.ano + 1, ui.ano + 2].map(a => `<option value="${a}" ${a === ui.ano ? 'selected' : ''}>${a}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="prev-tabs">
        ${abas.map(a => `<button type="button" class="prev-tab ${ui.aba === a.id ? 'active' : ''}" data-prev-tab="${a.id}">${a.label}</button>`).join('')}
      </div>

      <div id="prev-body"></div>
      <div id="prev-modal-host"></div>
    `;

    document.getElementById('prev-ano-select').addEventListener('change', async (e) => {
      ui.ano = Number(e.target.value);
      await carregarBase();
      desenhar();
    });

    root().querySelectorAll('[data-prev-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.aba = btn.dataset.prevTab;
        if (ui.aba !== 'mensal') ui.mesSelecionado = null;
        desenhar();
      });
    });

    if (ui.aba === 'cronograma') renderCronograma();
    else if (ui.aba === 'mensal') renderMensal();
    else if (ui.aba === 'ims') renderIMs();
    else if (ui.aba === 'cadastros') renderCadastros();
  }

  // ============================================================
  // ABA 1: Cronograma Anual (visual idêntico à planilha + anexo obrigatório)
  // ============================================================
  function equipamentosFiltrados() {
    return ui.equipamentos.filter(eq => {
      if (ui.filtroSetor && String(eq.setor_id) !== ui.filtroSetor) return false;
      if (ui.filtroLinha && String(eq.linha_id || '') !== ui.filtroLinha) return false;
      if (ui.filtroBusca) {
        const termo = ui.filtroBusca.toLowerCase();
        const alvo = `${eq.nome} ${eq.numero_tag} ${eq.im_codigos} ${setorLinhaLabel(eq)}`.toLowerCase();
        if (!alvo.includes(termo)) return false;
      }
      return true;
    });
  }

  function renderCronograma() {
    const body = document.getElementById('prev-body');
    const listaEq = equipamentosFiltrados();
    const mapaCrono = new Map(ui.cronograma.map(c => [`${c.equipamento_id}|${c.mes}`, c]));

    const linhasDisponiveis = ui.filtroSetor
      ? ui.linhas.filter(l => String(l.setor_id) === ui.filtroSetor)
      : ui.linhas;

    // Totais mensais considerando os equipamentos exibidos
    const idsVisiveis = new Set(listaEq.map(e => e.id));
    const totaisMes = MESES.map(m => {
      const doMes = ui.cronograma.filter(c => c.mes === m.num && idsVisiveis.has(c.equipamento_id) && c.status !== 'cancelado');
      const executados = doMes.filter(c => c.status === 'executado' || c.status === 'parcial').length;
      const pendentes = doMes.length - executados;
      return { total: doMes.length, executados, pendentes };
    });

    body.innerHTML = `
      <div class="card" style="padding:14px 16px; margin-bottom:14px;">
        <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
          <input id="prev-f-busca" placeholder="Buscar máquina, tag ou IM..." value="${esc(ui.filtroBusca)}" style="flex:1; min-width:200px;">
          <select id="prev-f-setor">
            <option value="">Todos os setores</option>
            ${ui.setores.map(s => `<option value="${s.id}" ${String(s.id) === ui.filtroSetor ? 'selected' : ''}>${esc(s.nome)}</option>`).join('')}
          </select>
          <select id="prev-f-linha">
            <option value="">Todas as linhas</option>
            ${linhasDisponiveis.map(l => `<option value="${l.id}" ${String(l.id) === ui.filtroLinha ? 'selected' : ''}>Linha ${esc(l.nome)}</option>`).join('')}
          </select>
          <button type="button" class="btn-secondary" id="prev-f-limpar">Limpar filtros</button>
        </div>
        <div style="font-size:12px; color:var(--text-light); margin-top:8px;">
          Clique em qualquer célula de mês para programar, alterar status, anexar a O.S. preenchida ou imprimir a O.S.
        </div>
      </div>

      ${listaEq.length === 0 ? `
        <div class="card empty-state">
          Nenhum equipamento cadastrado para os filtros atuais. Use a aba <b>Setores / Linhas / Equipamentos</b> para cadastrar.
        </div>
      ` : `
        <div class="prev-crono-wrap">
          <table class="prev-crono-table">
            <thead>
              <tr>
                <th class="col-equip" rowspan="2">MÁQUINAS / EQUIPAMENTO</th>
                <th rowspan="2">Nº</th>
                <th rowspan="2">SETOR / LINHA</th>
                <th rowspan="2">IM</th>
                <th rowspan="2">TEMPO APROX.<br>(Horas)</th>
                <th rowspan="2">TEMPO ANO<br>(Horas)</th>
                <th rowspan="2">FRQ<br>(Meses)</th>
                ${MESES.map(m => `<th>${m.curto}</th>`).join('')}
              </tr>
              <tr>
                ${MESES.map(() => `<th style="color:#fca5a5;">ELE</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${listaEq.map(eq => {
                const regsEq = ui.cronograma.filter(c => c.equipamento_id === eq.id && c.status !== 'cancelado');
                const tempoAno = (Number(eq.tempo_horas) || 0) * regsEq.length;
                return `
                  <tr data-setor="${esc(nomeSetor(eq.setor_id))}">
                    <td class="col-equip">${esc(eq.nome)}</td>
                    <td>${esc(eq.numero_tag || '—')}</td>
                    <td style="text-align:left;">${esc(setorLinhaLabel(eq))}</td>
                    <td>${esc(eq.im_codigos || '—')}</td>
                    <td>${Number(eq.tempo_horas || 0)}</td>
                    <td>${tempoAno}</td>
                    <td>${eq.frequencia_meses}</td>
                    ${MESES.map(m => {
                      const reg = mapaCrono.get(`${eq.id}|${m.num}`);
                      if (!reg) {
                        return `<td class="prev-crono-cell vazia" data-celula="${eq.id}|${m.num}" title="Clique para programar ${m.nome}/${ui.ano}">+</td>`;
                      }
                      const meta = STATUS_META[reg.status] || STATUS_META.programado;
                      const temAnexo = reg.os_anexo_url ? ' 📎' : '';
                      return `<td class="prev-crono-cell" data-celula="${eq.id}|${m.num}"
                        style="background:${meta.bg}; color:${meta.color};"
                        title="${esc(meta.label)}${reg.data_programada ? ' · ' + formatarDataBr(reg.data_programada) : ''}${reg.os_anexo_url ? ' · O.S. anexada' : ''}">
                        ${esc(meta.sigla)}${temAnexo}
                      </td>`;
                    }).join('')}
                  </tr>
                `;
              }).join('')}
            </tbody>
            <tfoot>
              <tr class="prev-crono-total">
                <td colspan="7" style="text-align:right;">QUANTIDADE DE PREVENTIVAS NO MÊS</td>
                ${totaisMes.map(t => `<td>${t.total}</td>`).join('')}
              </tr>
              <tr class="prev-crono-exec">
                <td colspan="7" style="text-align:right;">EXECUTADAS / PARCIAIS</td>
                ${totaisMes.map(t => `<td>${t.executados}</td>`).join('')}
              </tr>
              <tr class="prev-crono-pend">
                <td colspan="7" style="text-align:right;">PENDENTES</td>
                ${totaisMes.map(t => `<td>${t.pendentes}</td>`).join('')}
              </tr>
            </tfoot>
          </table>
        </div>
      `}

      <div class="card" style="margin-top:16px;">
        <div class="section-title" style="margin-bottom:8px;">Legenda do Cronograma</div>
        <div class="prev-legenda-grid">
          ${Object.values(STATUS_META).map(m => `
            <div class="prev-legenda-item">
              <span>${esc(m.label)}${m.exigeAnexo ? ' <b style="color:#b91c1c;">(exige anexo O.S.)</b>' : ''}</span>
              <span class="prev-legenda-badge" style="background:${m.bg}; color:${m.color}; border-color:${m.border};">${esc(m.sigla)}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    document.getElementById('prev-f-busca').addEventListener('input', (e) => {
      ui.filtroBusca = e.target.value;
      renderCronograma();
    });
    document.getElementById('prev-f-setor').addEventListener('change', (e) => {
      ui.filtroSetor = e.target.value;
      ui.filtroLinha = '';
      renderCronograma();
    });
    document.getElementById('prev-f-linha').addEventListener('change', (e) => {
      ui.filtroLinha = e.target.value;
      renderCronograma();
    });
    document.getElementById('prev-f-limpar').addEventListener('click', () => {
      ui.filtroBusca = '';
      ui.filtroSetor = '';
      ui.filtroLinha = '';
      renderCronograma();
    });

    body.querySelectorAll('[data-celula]').forEach(td => {
      td.addEventListener('click', () => {
        const [eqId, mes] = td.dataset.celula.split('|').map(Number);
        abrirModalCelula(eqId, mes);
      });
    });
  }

  // ============================================================
  // MODAL DA CÉLULA: Status, Data/Turno, Anexo O.S. (com trava) e Impressão
  // ============================================================
  function abrirModalCelula(equipamentoId, mes) {
    const eq = ui.equipamentos.find(e => e.id === equipamentoId);
    if (!eq) return;
    const mesObj = MESES.find(m => m.num === mes);
    const reg = ui.cronograma.find(c => c.equipamento_id === equipamentoId && c.mes === mes) || {
      equipamento_id: equipamentoId,
      ano: ui.ano,
      mes,
      status: 'programado',
      data_programada: '',
      turno: '',
      executado_em: '',
      executor: '',
      solicitante: 'VALDIR PICAO',
      os_anexo_url: null,
      os_anexo_nome: null,
      observacao: ''
    };

    const host = document.getElementById('prev-modal-host');
    host.innerHTML = `
      <div class="prev-modal-overlay" id="prev-celula-overlay">
        <div class="prev-modal">
          <div class="modal-header">
            ${esc(eq.nome)} ${eq.numero_tag ? `(Nº ${esc(eq.numero_tag)})` : ''} — ${mesObj.nome} / ${ui.ano}
          </div>
          <div class="modal-content">
            <div style="font-size:12px; color:var(--text-light); margin-bottom:14px;">
              Setor/Linha: <b>${esc(setorLinhaLabel(eq))}</b> · IM: <b>${esc(eq.im_codigos || '—')}</b> · Tempo previsto: <b>${eq.tempo_horas}h</b>
            </div>

            <div class="field-group grid" style="grid-template-columns:1fr 1fr;">
              <div>
                <span class="field-label">Status (Legenda)</span>
                <select id="pm-status">
                  ${Object.entries(STATUS_META).map(([k, m]) => `<option value="${k}" ${reg.status === k ? 'selected' : ''}>${esc(m.label)} (${esc(m.sigla)})</option>`).join('')}
                </select>
              </div>
              <div>
                <span class="field-label">Solicitante (O.S.)</span>
                <input id="pm-solicitante" value="${esc(reg.solicitante || 'VALDIR PICAO')}">
              </div>
            </div>

            <div class="field-group grid" style="grid-template-columns:1fr 1fr;">
              <div>
                <span class="field-label">Data programada</span>
                <input id="pm-data" type="date" value="${reg.data_programada || ''}">
              </div>
              <div>
                <span class="field-label">Turno</span>
                <select id="pm-turno">
                  <option value="">Selecione...</option>
                  ${['TURNO A', 'TURNO B', 'TURNO C', 'ADM'].map(t => `<option value="${t}" ${reg.turno === t ? 'selected' : ''}>${t}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="field-group grid" style="grid-template-columns:1fr 1fr;">
              <div>
                <span class="field-label">Executado em</span>
                <input id="pm-exec-em" type="date" value="${reg.executado_em || ''}">
              </div>
              <div>
                <span class="field-label">Executor</span>
                <input id="pm-executor" placeholder="Nome / crachá do executante" value="${esc(reg.executor || '')}">
              </div>
            </div>

            <div class="field-group" style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:6px; padding:12px;">
              <span class="field-label" style="color:#1e293b; font-weight:600;">Anexo da Ordem de Serviço Preenchida (PDF ou Imagem)</span>
              <input id="pm-anexo-file" type="file" accept=".pdf,image/*" style="width:100%; margin-top:4px;">
              <div id="pm-anexo-atual" style="margin-top:8px; font-size:12px;">
                ${reg.os_anexo_url
                  ? `Arquivo anexado: <a href="${esc(reg.os_anexo_url)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent); font-weight:600;">${esc(reg.os_anexo_nome || 'Ver O.S. anexada')}</a>
                     <button type="button" id="pm-remover-anexo" style="margin-left:8px; color:#b91c1c; background:none; border:none; cursor:pointer; text-decoration:underline;">Remover anexo</button>`
                  : `<span style="color:#64748b;">Nenhum arquivo anexado.</span>`}
              </div>
              <div id="pm-aviso-evidencia" class="hidden" style="margin-top:8px; padding:8px 10px; border-radius:6px; background:#7030a0; color:#fff; font-size:12px; font-weight:600;">
                Bloqueado: para marcar como "${STATUS_META.executado.label}" ou "${STATUS_META.parcial.label}", anexe a O.S. preenchida ou selecione o status "Sem Evidência".
              </div>
            </div>

            <div class="field-group">
              <span class="field-label">Observação</span>
              <input id="pm-obs" value="${esc(reg.observacao || '')}" style="width:100%;" placeholder="Observações gerais da preventiva">
            </div>
          </div>
          <div class="modal-footer" style="justify-content:space-between; flex-wrap:wrap;">
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn-secondary" id="pm-imprimir-os">Imprimir O.S.</button>
              ${reg.id ? `<button type="button" class="btn-secondary" id="pm-excluir-celula" style="color:#b91c1c;">Remover do mês</button>` : ''}
            </div>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn-secondary" id="pm-fechar">Cancelar</button>
              <button type="button" class="btn-primary" id="pm-salvar">Salvar</button>
            </div>
          </div>
        </div>
      </div>
    `;

    let anexoUrl = reg.os_anexo_url || null;
    let anexoNome = reg.os_anexo_nome || null;

    const statusEl = document.getElementById('pm-status');
    const fileEl = document.getElementById('pm-anexo-file');
    const avisoEl = document.getElementById('pm-aviso-evidencia');

    function validarEvidenciaVisual() {
      const st = statusEl.value;
      const exige = STATUS_META[st]?.exigeAnexo;
      const temArquivo = Boolean(anexoUrl || fileEl.files.length > 0);
      avisoEl.classList.toggle('hidden', !(exige && !temArquivo));
      return !(exige && !temArquivo);
    }

    statusEl.addEventListener('change', validarEvidenciaVisual);
    fileEl.addEventListener('change', validarEvidenciaVisual);
    validarEvidenciaVisual();

    document.getElementById('pm-remover-anexo')?.addEventListener('click', () => {
      anexoUrl = null;
      anexoNome = null;
      document.getElementById('pm-anexo-atual').innerHTML = '<span style="color:#64748b;">Anexo removido (salve para confirmar).</span>';
      validarEvidenciaVisual();
    });

    document.getElementById('pm-fechar').addEventListener('click', () => { host.innerHTML = ''; });

    document.getElementById('pm-imprimir-os').addEventListener('click', () => {
      imprimirOrdemServico(eq, {
        ...reg,
        data_programada: document.getElementById('pm-data').value || null,
        turno: document.getElementById('pm-turno').value,
        solicitante: document.getElementById('pm-solicitante').value.trim() || 'VALDIR PICAO',
        executor: document.getElementById('pm-executor').value.trim(),
        executado_em: document.getElementById('pm-exec-em').value || null
      });
    });

    document.getElementById('pm-excluir-celula')?.addEventListener('click', async () => {
      if (!confirm('Remover esta preventiva deste mês?')) return;
      try {
        await consulta(supabaseClient.from('prev_cronograma').delete().eq('id', reg.id));
        host.innerHTML = '';
        await carregarBase();
        desenhar();
        showSuccess('Preventiva removida do mês.');
      } catch (err) {
        showError(err.message);
      }
    });

    document.getElementById('pm-salvar').addEventListener('click', async () => {
      if (!validarEvidenciaVisual()) {
        showError('Anexe a Ordem de Serviço preenchida antes de marcar como Executado, ou altere o status para "Sem Evidência".');
        return;
      }

      const btn = document.getElementById('pm-salvar');
      btn.disabled = true;
      btn.textContent = 'Salvando...';

      try {
        const arquivo = fileEl.files[0];
        if (arquivo) {
          const ext = arquivo.name.split('.').pop();
          const caminho = `${ui.ano}/${String(mes).padStart(2, '0')}/eq-${eq.id}-${Date.now()}.${ext}`;
          const { error: upErr } = await supabaseClient.storage.from('preventivas-os').upload(caminho, arquivo, { upsert: true });
          if (upErr) throw new Error('Falha no upload da O.S.: ' + upErr.message);
          const { data: pub } = supabaseClient.storage.from('preventivas-os').getPublicUrl(caminho);
          anexoUrl = pub.publicUrl;
          anexoNome = arquivo.name;
        }

        const payload = {
          equipamento_id: eq.id,
          ano: ui.ano,
          mes,
          status: statusEl.value,
          data_programada: document.getElementById('pm-data').value || null,
          turno: document.getElementById('pm-turno').value,
          executado_em: document.getElementById('pm-exec-em').value || null,
          executor: document.getElementById('pm-executor').value.trim(),
          solicitante: document.getElementById('pm-solicitante').value.trim() || 'VALDIR PICAO',
          os_anexo_url: anexoUrl,
          os_anexo_nome: anexoNome,
          observacao: document.getElementById('pm-obs').value.trim(),
          atualizado_em: new Date().toISOString()
        };

        await consulta(
          supabaseClient.from('prev_cronograma').upsert(payload, { onConflict: 'equipamento_id,ano,mes' })
        );

        host.innerHTML = '';
        await carregarBase();
        desenhar();
        showSuccess('Preventiva salva com sucesso.');
      } catch (err) {
        showError(err.message);
        btn.disabled = false;
        btn.textContent = 'Salvar';
      }
    });
  }

  // ============================================================
  // ABA 2: Programação Mensal (JANEIRO..DEZEMBRO -> Lista do mês + KPIs + Relatório PCP)
  // ============================================================
  function renderMensal() {
    const body = document.getElementById('prev-body');

    // Tela 2A: Seleção de mês
    if (!ui.mesSelecionado) {
      // Colunas na mesma ordem visual (Jan-Jun à esquerda, Jul-Dez à direita)
      const pares = [0, 1, 2, 3, 4, 5].map(i => [MESES[i], MESES[i + 6]]);
      body.innerHTML = `
        <div class="card">
          <div class="section-title" style="margin-bottom:14px;">Programação Mensal Preventivas — ${ui.ano}</div>
          <div class="prev-meses-grid">
            ${pares.flat().map(m => {
              const itensMes = ui.cronograma.filter(c => c.mes === m.num && c.status !== 'cancelado');
              const execs = itensMes.filter(c => c.status === 'executado' || c.status === 'parcial').length;
              return `
                <button type="button" class="prev-mes-btn" data-abrir-mes="${m.num}">
                  <span>${m.nome}</span>
                  <span class="prev-mes-meta">${itensMes.length} prevista(s) · ${execs} exec.</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;

      body.querySelectorAll('[data-abrir-mes]').forEach(btn => {
        btn.addEventListener('click', () => {
          ui.mesSelecionado = Number(btn.dataset.abrirMes);
          renderMensal();
        });
      });
      return;
    }

    // Tela 2B: Detalhe do mês selecionado
    const mesObj = MESES.find(m => m.num === ui.mesSelecionado);
    const eqMap = new Map(ui.equipamentos.map(e => [e.id, e]));
    const registros = ui.cronograma
      .filter(c => c.mes === ui.mesSelecionado && eqMap.has(c.equipamento_id))
      .map(c => ({ ...c, eq: eqMap.get(c.equipamento_id) }))
      .sort((a, b) => setorLinhaLabel(a.eq).localeCompare(setorLinhaLabel(b.eq), 'pt-BR') || a.eq.nome.localeCompare(b.eq.nome, 'pt-BR'));

    const ativos = registros.filter(r => r.status !== 'cancelado');
    const planejado = ativos.length;
    const executado = ativos.filter(r => r.status === 'executado' || r.status === 'parcial').length;
    const eficiencia = planejado > 0 ? ((executado / planejado) * 100).toFixed(1).replace('.', ',') + '%' : '0,0%';
    const totalHoras = ativos.reduce((soma, r) => soma + (Number(r.eq.tempo_horas) || 0), 0);

    body.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
        <div style="display:flex; align-items:center; gap:12px;">
          <button type="button" class="btn-secondary" id="pm-mes-voltar">← Voltar aos meses</button>
          <h2 style="margin:0; font-size:18px;">${mesObj.nome} / ${ui.ano}</h2>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn-secondary" id="pm-relatorio-pcp" ${registros.length === 0 ? 'disabled' : ''}>Relatório PCP</button>
          <button type="button" class="btn-primary" id="pm-salvar-lote">Salvar alterações de datas/execução</button>
        </div>
      </div>

      <div class="prev-mensal-kpis">
        <div class="prev-mensal-kpi"><div class="lbl">Planejado</div><div class="val">${planejado}</div></div>
        <div class="prev-mensal-kpi"><div class="lbl">Executado</div><div class="val" style="color:#15803d;">${executado}</div></div>
        <div class="prev-mensal-kpi"><div class="lbl">Eficiência</div><div class="val" style="color:var(--accent);">${eficiencia}</div></div>
        <div class="prev-mensal-kpi"><div class="lbl">Total Horas</div><div class="val">${totalHoras}h</div></div>
      </div>

      <div class="card" style="padding:0; overflow:auto;">
        ${registros.length === 0 ? '<div class="empty-state">Nenhuma preventiva prevista para este mês. Programe na aba Cronograma Anual.</div>' : `
        <table>
          <thead>
            <tr>
              <th>Nº</th>
              <th>Máquina / Equipamento</th>
              <th>Tag</th>
              <th>Setor / Linha</th>
              <th>IM</th>
              <th>Data Programada</th>
              <th>Turno</th>
              <th>Tempo (h)</th>
              <th>Executado em</th>
              <th>Executor</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            ${registros.map((r, idx) => {
              const meta = STATUS_META[r.status] || STATUS_META.programado;
              return `
                <tr data-mes-row="${r.id}">
                  <td>${idx + 1}</td>
                  <td style="font-weight:600;">${esc(r.eq.nome)}</td>
                  <td>${esc(r.eq.numero_tag || '—')}</td>
                  <td>${esc(setorLinhaLabel(r.eq))}</td>
                  <td>${esc(r.eq.im_codigos || '—')}</td>
                  <td><input type="date" data-campo="data_programada" value="${r.data_programada || ''}" style="padding:6px 8px;"></td>
                  <td>
                    <select data-campo="turno" style="padding:6px 8px;">
                      <option value="">—</option>
                      ${['TURNO A', 'TURNO B', 'TURNO C', 'ADM'].map(t => `<option value="${t}" ${r.turno === t ? 'selected' : ''}>${t}</option>`).join('')}
                    </select>
                  </td>
                  <td style="text-align:center;">${r.eq.tempo_horas}</td>
                  <td><input type="date" data-campo="executado_em" value="${r.executado_em || ''}" style="padding:6px 8px;"></td>
                  <td><input type="text" data-campo="executor" value="${esc(r.executor || '')}" placeholder="Executor" style="width:130px; padding:6px 8px;"></td>
                  <td>
                    <span class="badge" style="background:${meta.bg}; color:${meta.color}; font-weight:700;">
                      ${esc(meta.sigla)}${r.os_anexo_url ? ' 📎' : ''}
                    </span>
                  </td>
                  <td>
                    <div style="display:flex; gap:6px;">
                      <button type="button" class="btn-secondary" style="padding:6px 10px; font-size:12px;" data-editar-celula="${r.equipamento_id}">Status / Anexo</button>
                      <button type="button" class="btn-primary" style="padding:6px 10px; font-size:12px;" data-imprimir-row="${r.id}">Imprimir O.S.</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>`}
      </div>
    `;

    document.getElementById('pm-mes-voltar').addEventListener('click', () => {
      ui.mesSelecionado = null;
      renderMensal();
    });

    document.getElementById('pm-relatorio-pcp')?.addEventListener('click', () => {
      const listaAtualizada = registros.map(r => {
        const tr = body.querySelector(`[data-mes-row="${r.id}"]`);
        return {
          ...r,
          data_programada: tr?.querySelector('[data-campo="data_programada"]')?.value || r.data_programada || null,
          turno: tr?.querySelector('[data-campo="turno"]')?.value ?? r.turno ?? ''
        };
      });
      imprimirRelatorioPCP(mesObj, ui.ano, listaAtualizada);
    });

    body.querySelectorAll('[data-editar-celula]').forEach(btn => {
      btn.addEventListener('click', () => abrirModalCelula(Number(btn.dataset.editarCelula), ui.mesSelecionado));
    });

    body.querySelectorAll('[data-imprimir-row]').forEach(btn => {
      btn.addEventListener('click', () => {
        const reg = registros.find(r => String(r.id) === btn.dataset.imprimirRow);
        if (!reg) return;
        const tr = body.querySelector(`[data-mes-row="${reg.id}"]`);
        imprimirOrdemServico(reg.eq, {
          ...reg,
          data_programada: tr.querySelector('[data-campo="data_programada"]').value || null,
          turno: tr.querySelector('[data-campo="turno"]').value,
          executado_em: tr.querySelector('[data-campo="executado_em"]').value || null,
          executor: tr.querySelector('[data-campo="executor"]').value.trim()
        });
      });
    });

    document.getElementById('pm-salvar-lote')?.addEventListener('click', async () => {
      const btn = document.getElementById('pm-salvar-lote');
      btn.disabled = true;
      btn.textContent = 'Salvando...';
      try {
        const rows = [...body.querySelectorAll('[data-mes-row]')];
        for (const tr of rows) {
          const id = Number(tr.dataset.mesRow);
          await consulta(
            supabaseClient.from('prev_cronograma').update({
              data_programada: tr.querySelector('[data-campo="data_programada"]').value || null,
              turno: tr.querySelector('[data-campo="turno"]').value,
              executado_em: tr.querySelector('[data-campo="executado_em"]').value || null,
              executor: tr.querySelector('[data-campo="executor"]').value.trim(),
              atualizado_em: new Date().toISOString()
            }).eq('id', id)
          );
        }
        await carregarBase();
        renderMensal();
        showSuccess('Programação mensal atualizada.');
      } catch (err) {
        showError(err.message);
        btn.disabled = false;
        btn.textContent = 'Salvar alterações de datas/execução';
      }
    });
  }

  // ============================================================
  // RELATÓRIO DE CONFIRMAÇÃO DE PROGRAMAÇÃO PARA O PCP
  // ============================================================
  function corFundoSetorRelatorio(setorNome) {
    const s = String(setorNome || '').toUpperCase().trim();
    if (s === 'EMPASTE' || s === 'MOINHO') return '#ddd9c4';
    if (s === 'MONTAGEM') return '#d9e1f2';
    if (s === 'ACABAMENTO') return '#e2efda';
    if (s === 'CARGA') return '#e4dfec';
    if (s === 'FUNDIÇÃO' || s === 'SUPORTE') return '#ededed';
    if (s === 'LABORATORIO') return '#fce4d6';
    return '#f2f4f8';
  }

  function formatarSugestaoEletrica(reg) {
    const dataBr = reg.data_programada ? formatarDataBr(reg.data_programada) : '';
    const turnoLetra = String(reg.turno || '').replace(/^TURNO\s+/i, '').trim();
    if (dataBr && turnoLetra) return `${dataBr} - ${turnoLetra}`;
    if (dataBr) return dataBr;
    if (turnoLetra) return turnoLetra;
    return '';
  }

  function imprimirRelatorioPCP(mesObj, ano, registros) {
    const aba = window.open('', '_blank');
    if (!aba) {
      showError('Permita a abertura de pop-ups/novas abas para gerar o Relatório PCP.');
      return;
    }
    aba.opener = null;

    const itens = registros.filter(r => r.status !== 'cancelado');
    const totalHoras = itens.reduce((soma, r) => soma + (Number(r.eq.tempo_horas) || 0), 0);

    const linhasHtml = itens.map((r, idx) => {
      const setorRaw = nomeSetor(r.eq.setor_id);
      const setorBg = corFundoSetorRelatorio(setorRaw);
      const sugestao = formatarSugestaoEletrica(r);
      return `
        <tr>
          <td class="c-seq">${idx + 1}</td>
          <td class="c-maq">${esc(r.eq.nome)}</td>
          <td class="c-tag">${esc(r.eq.numero_tag || '')}</td>
          <td class="c-setor" style="background:${setorBg};">${esc(setorLinhaLabel(r.eq))}</td>
          <td class="c-sug">${esc(sugestao)}</td>
          <td class="c-hrs">${Number(r.eq.tempo_horas || 0)}</td>
        </tr>
      `;
    }).join('');

    aba.document.open();
    aba.document.write(`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Relatório PCP - Preventivas ${esc(mesObj.nome)}/${ano}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: Calibri, Arial, Helvetica, sans-serif; color: #000; margin: 14px; font-size: 11px; }
  .no-print { margin-bottom: 12px; display: flex; gap: 8px; }
  .no-print button {
    background: #2563eb; color: #fff; border: 0; border-radius: 6px;
    padding: 9px 16px; font-weight: 700; cursor: pointer;
  }
  .sheet { width: 100%; max-width: 900px; margin: 0 auto; }

  .rel-header {
    display: flex; align-items: center; justify-content: space-between;
    border: 1.5px solid #000; border-bottom: 0; padding: 8px 12px; background: #fff;
  }
  .logo-tudor {
    font-weight: 900; font-size: 24px; letter-spacing: -1px; color: #d31118;
    line-height: 1; font-family: Impact, Arial Black, sans-serif;
  }
  .logo-tudor small {
    display: block; font-size: 8px; color: #111; font-family: Arial, sans-serif;
    letter-spacing: 0.5px; text-align: right;
  }
  .rel-title {
    flex: 1; text-align: center;
  }
  .rel-title h1 {
    margin: 0; font-size: 15px; font-weight: 800; letter-spacing: 0.3px;
  }
  .rel-title .sub {
    margin-top: 2px; font-size: 11.5px; font-weight: 700; color: #1e293b;
  }

  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  th, td {
    border: 1px solid #000; padding: 4px 6px; vertical-align: middle;
    overflow-wrap: anywhere; text-align: center;
  }
  thead th {
    background: #fff; font-weight: 800; font-size: 11px; height: 38px; line-height: 1.2;
  }
  tbody td {
    height: 22px; font-size: 11.5px; font-weight: 500;
  }
  .c-seq { width: 6%; font-weight: 700; }
  .c-maq { width: 41%; }
  .c-tag { width: 6%; }
  .c-setor { width: 22%; }
  .c-sug { width: 15%; }
  .c-hrs { width: 10%; }

  tfoot td {
    font-weight: 800; font-size: 11.5px; background: #f1f5f9; height: 24px;
  }

  .rel-footer {
    margin-top: 10px; display: flex; justify-content: space-between; font-size: 10.5px; color: #334155;
  }

  @page { size: A4 portrait; margin: 8mm; }
  @media print {
    body { margin: 0; }
    .no-print { display: none; }
    .c-setor, tfoot td { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>
  <div class="no-print">
    <button type="button" id="btn-print-pcp">Imprimir / Salvar PDF</button>
  </div>

  <div class="sheet">
    <div class="rel-header">
      <div class="logo-tudor">TUDOR<small>Baterias</small></div>
      <div class="rel-title">
        <h1>PROGRAMAÇÃO DE MANUTENÇÃO PREVENTIVA ELÉTRICA — CONFIRMAÇÃO PCP</h1>
        <div class="sub">PERÍODO: ${esc(mesObj.nome)} / ${ano}</div>
      </div>
      <div style="width:68px;"></div>
    </div>

    <table>
      <thead>
        <tr>
          <th class="c-seq">Nº</th>
          <th class="c-maq">MÁQUINA/EQUIPAMENTO</th>
          <th class="c-tag">Nº</th>
          <th class="c-setor">SETOR</th>
          <th class="c-sug">SUGESTÃO ELÉTRICA</th>
          <th class="c-hrs">TEMPO<br>PREVISTO<br>EM<br>HORAS</th>
        </tr>
      </thead>
      <tbody>
        ${linhasHtml}
      </tbody>
      <tfoot>
        <tr>
          <td colspan="5" style="text-align:right; padding-right:10px;">TOTAL (${itens.length} PREVENTIVA${itens.length === 1 ? '' : 'S'}):</td>
          <td>${totalHoras}</td>
        </tr>
      </tfoot>
    </table>

    <div class="rel-footer">
      <span>Emitido em: ${formatarDataBr(new Date().toISOString())}</span>
      <span>Confirmação PCP: ____________________________________ Data: ____/____/______</span>
    </div>
  </div>
</body>
</html>`);
    aba.document.close();
    aba.document.getElementById('btn-print-pcp').addEventListener('click', () => aba.print());
  }

  // ============================================================
  // ABA 3: Cadastro de IMs e seus itens (puxados automaticamente na O.S.)
  // ============================================================
  function renderIMs() {
    const body = document.getElementById('prev-body');
    const imSelecionada = ui.ims.find(i => i.id === ui.imEditandoId) || ui.ims[0] || null;
    if (imSelecionada && !ui.imEditandoId) ui.imEditandoId = imSelecionada.id;

    body.innerHTML = `
      <div class="grid" style="grid-template-columns:340px 1fr; align-items:start;">
        <div class="card">
          <div class="section-title" style="margin-bottom:10px;">Nova Instrução (IM)</div>
          <div class="field-group">
            <span class="field-label">Código da IM (ex: 53, 3-6-28, IM-003)</span>
            <input id="im-novo-codigo" placeholder="Ex: 53" style="width:100%;">
          </div>
          <div class="field-group">
            <span class="field-label">Título / Descrição resumida</span>
            <input id="im-novo-titulo" placeholder="Ex: Preventiva Elétrica Nobreaks" style="width:100%;">
          </div>
          <button type="button" class="btn-primary" id="im-btn-criar" style="width:100%;">+ Cadastrar IM</button>

          <div class="section-title" style="margin:18px 0 8px;">IMs Cadastradas (${ui.ims.length})</div>
          <div style="display:flex; flex-direction:column; gap:6px;">
            ${ui.ims.length === 0 ? '<div class="page-subtitle">Nenhuma IM cadastrada ainda.</div>' : ui.ims.map(im => `
              <div data-sel-im="${im.id}" style="padding:10px; border-radius:6px; border:1px solid ${im.id === imSelecionada?.id ? 'var(--accent)' : 'var(--border)'}; background:${im.id === imSelecionada?.id ? '#eff6ff' : '#fff'}; cursor:pointer; display:flex; justify-content:space-between; align-items:center;">
                <div>
                  <div style="font-weight:700; font-size:13px;">${esc(im.codigo)}</div>
                  <div style="font-size:11.5px; color:var(--text-light);">${esc(im.titulo || 'Sem título')} · ${im.itens.length} item(ns)</div>
                </div>
                <button type="button" class="btn-icon danger" data-del-im="${im.id}" title="Excluir IM">×</button>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          ${!imSelecionada ? '<div class="empty-state">Cadastre ou selecione uma IM à esquerda para preencher os itens que sairão na O.S.</div>' : `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
              <div>
                <h2 style="margin:0; font-size:17px;">Itens da IM: ${esc(imSelecionada.codigo)}</h2>
                <div class="page-subtitle">${esc(imSelecionada.titulo || '')}</div>
              </div>
              <button type="button" class="btn-primary" id="im-salvar-itens">Salvar itens da IM</button>
            </div>

            <div style="display:flex; gap:8px; margin-bottom:14px;">
              <input id="im-novo-item-texto" placeholder="Descreva a atividade/verificação desta IM..." style="flex:1;">
              <button type="button" class="btn-secondary" id="im-add-item">+ Adicionar item</button>
            </div>

            <table>
              <thead>
                <tr><th style="width:65px;">Item</th><th>Descrição da Atividade</th><th style="width:60px;"></th></tr>
              </thead>
              <tbody id="im-itens-tbody">
                ${imSelecionada.itens.map((it, idx) => `
                  <tr data-im-item-row>
                    <td>${idx + 1}</td>
                    <td><input type="text" data-im-desc value="${esc(it.descricao)}" style="width:100%;"></td>
                    <td><button type="button" class="btn-icon danger" data-rem-im-item="${idx}">×</button></td>
                  </tr>
                `).join('') || '<tr><td colspan="3" class="empty-state">Nenhum item cadastrado nesta IM ainda.</td></tr>'}
              </tbody>
            </table>
          `}
        </div>
      </div>
    `;

    document.getElementById('im-btn-criar').addEventListener('click', async () => {
      const codigo = document.getElementById('im-novo-codigo').value.trim();
      const titulo = document.getElementById('im-novo-titulo').value.trim();
      if (!codigo) { showError('Informe o código da IM.'); return; }
      try {
        const criada = await consulta(supabaseClient.from('prev_ims').insert({ codigo, titulo }).select().single());
        ui.imEditandoId = criada.id;
        await carregarBase();
        renderIMs();
        showSuccess('IM cadastrada.');
      } catch (err) {
        showError(err.message);
      }
    });

    body.querySelectorAll('[data-sel-im]').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-del-im]')) return;
        ui.imEditandoId = Number(el.dataset.selIm);
        renderIMs();
      });
    });

    body.querySelectorAll('[data-del-im]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Excluir esta IM e todos os seus itens?')) return;
        try {
          await consulta(supabaseClient.from('prev_ims').delete().eq('id', Number(btn.dataset.delIm)));
          if (String(ui.imEditandoId) === btn.dataset.delIm) ui.imEditandoId = null;
          await carregarBase();
          renderIMs();
        } catch (err) { showError(err.message); }
      });
    });

    if (imSelecionada) {
      document.getElementById('im-add-item').addEventListener('click', () => {
        const input = document.getElementById('im-novo-item-texto');
        const texto = input.value.trim();
        if (!texto) return;
        imSelecionada.itens.push({ descricao: texto });
        renderIMs();
      });

      body.querySelectorAll('[data-rem-im-item]').forEach(btn => {
        btn.addEventListener('click', () => {
          imSelecionada.itens.splice(Number(btn.dataset.remImItem), 1);
          renderIMs();
        });
      });

      document.getElementById('im-salvar-itens').addEventListener('click', async () => {
        const descricoes = [...body.querySelectorAll('[data-im-desc]')]
          .map(inp => inp.value.trim())
          .filter(Boolean);
        try {
          await consulta(supabaseClient.from('prev_im_itens').delete().eq('im_id', imSelecionada.id));
          if (descricoes.length > 0) {
            await consulta(supabaseClient.from('prev_im_itens').insert(
              descricoes.map((descricao, i) => ({ im_id: imSelecionada.id, ordem: i + 1, descricao }))
            ));
          }
          await carregarBase();
          renderIMs();
          showSuccess('Itens da IM salvos.');
        } catch (err) {
          showError(err.message);
        }
      });
    }
  }

  // ============================================================
  // ABA 4: Cadastro de Setor, Linhas (A,B,C ou 1,2,3) e Equipamentos
  // ============================================================
  function renderCadastros() {
    const body = document.getElementById('prev-body');

    body.innerHTML = `
      <div class="grid" style="grid-template-columns:1fr 1fr; align-items:start;">
        <!-- Setores e Linhas -->
        <div class="card">
          <div class="section-title" style="margin-bottom:10px;">1. Setores e Linhas</div>
          <div style="display:flex; gap:8px; margin-bottom:16px;">
            <input id="cad-novo-setor" placeholder="Nome do setor (ex: EMPASTE, MOINHO)" style="flex:1;">
            <button type="button" class="btn-primary" id="cad-add-setor">+ Setor</button>
          </div>

          ${ui.setores.length === 0 ? '<div class="empty-state">Nenhum setor cadastrado.</div>' : ui.setores.map(setor => {
            const linhasSetor = ui.linhas.filter(l => l.setor_id === setor.id);
            return `
              <div style="border:1px solid var(--border); border-radius:6px; padding:12px; margin-bottom:10px; background:#fafafa;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                  <b>${esc(setor.nome)}</b>
                  <button type="button" class="btn-icon danger" data-del-prev-setor="${setor.id}" title="Remover setor">×</button>
                </div>
                <div style="display:flex; gap:8px; margin-bottom:8px;">
                  <input id="cad-nova-linha-${setor.id}" placeholder="Linha (ex: A, B, C ou 1, 2, 3)" style="flex:1; font-size:12px;">
                  <button type="button" class="btn-secondary" data-add-prev-linha="${setor.id}" style="padding:6px 10px; font-size:12px;">+ Linha</button>
                </div>
                <div style="display:flex; flex-wrap:wrap; gap:6px;">
                  ${linhasSetor.map(l => `
                    <span class="badge">Linha ${esc(l.nome)}
                      <span data-del-prev-linha="${l.id}" style="cursor:pointer; color:var(--warning); margin-left:4px;">×</span>
                    </span>
                  `).join('') || '<span style="font-size:11.5px; color:var(--text-light);">Sem linhas (setor direto)</span>'}
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Equipamentos -->
        <div class="card">
          <div class="section-title" style="margin-bottom:10px;">2. Cadastrar Equipamento</div>
          <div class="field-group grid" style="grid-template-columns:1fr 1fr;">
            <div>
              <span class="field-label">Setor *</span>
              <select id="eq-setor">
                <option value="">Selecione...</option>
                ${ui.setores.map(s => `<option value="${s.id}">${esc(s.nome)}</option>`).join('')}
              </select>
            </div>
            <div>
              <span class="field-label">Linha (opcional)</span>
              <select id="eq-linha"><option value="">Sem linha / Geral</option></select>
            </div>
          </div>

          <div class="field-group grid" style="grid-template-columns:2fr 1fr;">
            <div>
              <span class="field-label">Nome da Máquina / Equipamento *</span>
              <input id="eq-nome" placeholder="Ex: NOBREAKS VENDAS, ACUMULADOR Nº01">
            </div>
            <div>
              <span class="field-label">Nº / Tag</span>
              <input id="eq-tag" placeholder="Ex: 17">
            </div>
          </div>

          <div class="field-group grid" style="grid-template-columns:1.5fr 1fr 1fr;">
            <div>
              <span class="field-label">IM(s) vinculadas (separe por / ou ,)</span>
              <input id="eq-im" list="ims-sugestoes" placeholder="Ex: 53 ou IM-003 / IM-006">
              <datalist id="ims-sugestoes">
                ${ui.ims.map(i => `<option value="${esc(i.codigo)}">${esc(i.titulo)}</option>`).join('')}
              </datalist>
            </div>
            <div>
              <span class="field-label">Tempo aprox. (Horas)</span>
              <input id="eq-tempo" type="number" step="0.5" min="0.5" value="1">
            </div>
            <div>
              <span class="field-label">FRQ (Meses)</span>
              <input id="eq-frq" type="number" min="1" max="60" value="6">
            </div>
          </div>

          <button type="button" class="btn-primary" id="eq-btn-salvar" style="width:100%;">Cadastrar Equipamento</button>
        </div>
      </div>

      <div class="card" style="padding:0; overflow:auto;">
        <table>
          <thead>
            <tr>
              <th>Setor / Linha</th>
              <th>Máquina / Equipamento</th>
              <th>Nº</th>
              <th>IM</th>
              <th>Tempo (h)</th>
              <th>FRQ (Meses)</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${ui.equipamentos.map(eq => `
              <tr>
                <td>${esc(setorLinhaLabel(eq))}</td>
                <td style="font-weight:600;">${esc(eq.nome)}</td>
                <td>${esc(eq.numero_tag || '—')}</td>
                <td>${esc(eq.im_codigos || '—')}</td>
                <td>${eq.tempo_horas}</td>
                <td>${eq.frequencia_meses}</td>
                <td><button type="button" class="btn-icon danger" data-del-eq="${eq.id}" title="Remover equipamento">×</button></td>
              </tr>
            `).join('') || '<tr><td colspan="7" class="empty-state">Nenhum equipamento cadastrado.</td></tr>'}
          </tbody>
        </table>
      </div>
    `;

    // Setores & Linhas events
    document.getElementById('cad-add-setor').addEventListener('click', async () => {
      const nome = document.getElementById('cad-novo-setor').value.trim();
      if (!nome) return;
      try {
        await consulta(supabaseClient.from('prev_setores').insert({ nome }));
        await carregarBase();
        renderCadastros();
        showSuccess('Setor adicionado.');
      } catch (err) { showError(err.message); }
    });

    body.querySelectorAll('[data-add-prev-linha]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const setorId = Number(btn.dataset.addPrevLinha);
        const nome = document.getElementById(`cad-nova-linha-${setorId}`).value.trim();
        if (!nome) return;
        try {
          await consulta(supabaseClient.from('prev_linhas').insert({ setor_id: setorId, nome }));
          await carregarBase();
          renderCadastros();
        } catch (err) { showError(err.message); }
      });
    });

    body.querySelectorAll('[data-del-prev-setor]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Remover este setor?')) return;
        try {
          await consulta(supabaseClient.from('prev_setores').delete().eq('id', Number(btn.dataset.delPrevSetor)));
          await carregarBase();
          renderCadastros();
        } catch (err) { showError(err.message); }
      });
    });

    body.querySelectorAll('[data-del-prev-linha]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Remover esta linha?')) return;
        try {
          await consulta(supabaseClient.from('prev_linhas').delete().eq('id', Number(btn.dataset.delPrevLinha)));
          await carregarBase();
          renderCadastros();
        } catch (err) { showError(err.message); }
      });
    });

    // Cascade Setor -> Linha no cadastro de equipamento
    const eqSetor = document.getElementById('eq-setor');
    const eqLinha = document.getElementById('eq-linha');
    eqSetor.addEventListener('change', () => {
      const linhasSetor = ui.linhas.filter(l => String(l.setor_id) === eqSetor.value);
      eqLinha.innerHTML = `<option value="">Sem linha / Geral</option>` +
        linhasSetor.map(l => `<option value="${l.id}">Linha ${esc(l.nome)}</option>`).join('');
    });

    document.getElementById('eq-btn-salvar').addEventListener('click', async () => {
      const setor_id = Number(eqSetor.value);
      const linha_id = eqLinha.value ? Number(eqLinha.value) : null;
      const nome = document.getElementById('eq-nome').value.trim();
      const numero_tag = document.getElementById('eq-tag').value.trim();
      const im_codigos = document.getElementById('eq-im').value.trim();
      const tempo_horas = Number(document.getElementById('eq-tempo').value) || 1;
      const frequencia_meses = parseInt(document.getElementById('eq-frq').value, 10) || 6;

      if (!setor_id || !nome) {
        showError('Selecione o setor e informe o nome do equipamento.');
        return;
      }

      try {
        await consulta(supabaseClient.from('prev_equipamentos').insert({
          setor_id, linha_id, nome, numero_tag, im_codigos, tempo_horas, frequencia_meses
        }));
        await carregarBase();
        renderCadastros();
        showSuccess('Equipamento cadastrado.');
      } catch (err) { showError(err.message); }
    });

    body.querySelectorAll('[data-del-eq]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Remover este equipamento e seu cronograma?')) return;
        try {
          await consulta(supabaseClient.from('prev_equipamentos').delete().eq('id', Number(btn.dataset.delEq)));
          await carregarBase();
          renderCadastros();
        } catch (err) { showError(err.message); }
      });
    });
  }

  // ============================================================
  // IMPRESSÃO INDIVIDUAL DA O.S. (Esqueleto MOD-1231-SP)
  // ============================================================
  function resolverItensDasIMs(imCodigosRaw) {
    const texto = String(imCodigosRaw || '').trim();
    if (!texto) return [];

    // Se for uma sequência numérica com hífen (ex: "3-6-28", "1-3-6", "6-40"),
    // cada número separado por "-" é uma IM individual.
    // Caso contenha letras (ex: "IM-003 / IM-006"), separa por "/", "," ou ";".
    const codigos = /^[0-9\-\s/,;]+$/.test(texto) && !/[a-zA-Z]/.test(texto)
      ? texto.split(/[\-\s/,;]+/).map(s => s.trim()).filter(Boolean)
      : texto.split(/[\/,;]+/).map(s => s.trim()).filter(Boolean);

    const codigosUnicos = [...new Set(codigos.map(c => c.toLowerCase()))];
    const itens = [];

    for (const cod of codigosUnicos) {
      const im = ui.ims.find(i => i.codigo.trim().toLowerCase() === cod);
      if (im && im.itens.length) {
        for (const it of im.itens) {
          itens.push({
            imCodigo: im.codigo,
            descricao: it.descricao
          });
        }
      }
    }
    return itens;
  }

  function imprimirOrdemServico(eq, reg) {
    const aba = window.open('', '_blank');
    if (!aba) {
      showError('Permita a abertura de pop-ups/novas abas para imprimir a Ordem de Serviço.');
      return;
    }
    aba.opener = null;

    const itensIM = resolverItensDasIMs(eq.im_codigos);
    const totalLinhasAtividades = Math.max(16, itensIM.length + 2);
    const linhasAtividadesHtml = Array.from({ length: totalLinhasAtividades }, (_, idx) => {
      const item = itensIM[idx];
      return `
        <tr>
          <td class="c-item">${item ? esc(item.descricao) : ''}</td>
          <td class="c-exec"></td>
          <td class="c-obs"></td>
        </tr>
      `;
    }).join('');

    const linhasPecasHtml = Array.from({ length: 12 }, () => `
      <tr>
        <td></td>
        <td class="c-qtd"></td>
      </tr>
    `).join('');

    const imTexto = eq.im_codigos
      ? `REALIZAR ITENS DE RESPONSABILIDADE ELÉTRICA CONFORME: ${esc(eq.im_codigos)}`
      : 'REALIZAR ITENS DE RESPONSABILIDADE ELÉTRICA CONFORME IM APLICÁVEL';

    const dataProg = reg.data_programada ? formatarDataBr(reg.data_programada) : '';
    const dataExec = reg.executado_em ? formatarDataBr(reg.executado_em) : '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;';

    aba.document.open();
    aba.document.write(`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>O.S. Preventiva - ${esc(eq.nome)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #000; margin: 14px; font-size: 11px; }
  .no-print { margin-bottom: 12px; display: flex; gap: 8px; }
  .no-print button {
    background: #2563eb; color: #fff; border: 0; border-radius: 6px;
    padding: 9px 16px; font-weight: 700; cursor: pointer;
  }
  .sheet { width: 100%; max-width: 780px; margin: 0 auto; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  th, td { border: 1.5px solid #000; padding: 4px 6px; vertical-align: middle; overflow-wrap: anywhere; }

  .top-header {
    display: flex; align-items: center; justify-content: space-between;
    border: 1.5px solid #000; border-bottom: 0; padding: 6px 10px;
  }
  .logo-tudor {
    font-weight: 900; font-size: 26px; letter-spacing: -1px; color: #d31118;
    line-height: 1; font-family: Impact, Arial Black, sans-serif;
  }
  .logo-tudor small {
    display: block; font-size: 8px; color: #111; font-family: Arial, sans-serif;
    letter-spacing: 0.5px; text-align: right;
  }
  .doc-title {
    flex: 1; text-align: center; font-size: 18px; font-weight: 800; letter-spacing: 0.4px;
  }

  .hdr-table th { background: #fff; font-size: 11px; font-weight: 800; text-align: center; }
  .hdr-table td { height: 24px; text-align: center; font-weight: 700; font-size: 11px; }
  .bg-setor { background: #d9e2f3; }

  .desc-bar { margin-top: 4px; }
  .desc-bar td { font-size: 10px; font-weight: 800; padding: 5px 6px; }

  .ativ-table th { font-size: 11px; font-weight: 700; text-align: center; }
  .ativ-table td { height: 21px; font-size: 10.5px; }
  .c-item { width: 18%; text-align: center; font-weight: 700; }
  .c-exec { width: 12%; text-align: center; font-size: 13px; }
  .c-obs { width: 70%; text-align: left; }

  .pecas-table { margin-top: 8px; }
  .pecas-table th { font-size: 11px; font-weight: 700; text-align: center; }
  .pecas-table td { height: 21px; }
  .c-qtd { width: 18%; text-align: center; }

  .footer-table { margin-top: 6px; }
  .footer-table th { font-size: 10.5px; font-weight: 700; text-align: center; }
  .footer-table td { height: 26px; text-align: center; font-weight: 700; }
  .mod-code {
    text-align: right; font-weight: 800; color: #d31118; font-size: 11px; margin-top: 4px;
  }

  @page { size: A4 portrait; margin: 8mm; }
  @media print {
    body { margin: 0; }
    .no-print { display: none; }
    .bg-setor { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>
  <div class="no-print">
    <button type="button" id="btn-print-os">Imprimir / Salvar PDF</button>
  </div>

  <div class="sheet">
    <div class="top-header">
      <div class="logo-tudor">TUDOR<small>Baterias</small></div>
      <div class="doc-title">ORDEM DE SERVIÇO DE PREVENTIVA</div>
      <div style="width:72px;"></div>
    </div>

    <table class="hdr-table">
      <colgroup>
        <col style="width:13%">
        <col style="width:35%">
        <col style="width:10%">
        <col style="width:24%">
        <col style="width:18%">
      </colgroup>
      <thead>
        <tr>
          <th>DATA</th>
          <th>MÁQUINA/LINHA/EQUIPAMENTO</th>
          <th>Nº</th>
          <th>SETOR</th>
          <th>SOLICITANTE</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${esc(dataProg)}</td>
          <td>${esc(eq.nome)}</td>
          <td>${esc(eq.numero_tag || '')}</td>
          <td class="bg-setor">${esc(setorLinhaLabel(eq))}</td>
          <td>${esc(reg.solicitante || 'VALDIR PICAO')}</td>
        </tr>
      </tbody>
    </table>

    <table class="desc-bar">
      <colgroup>
        <col style="width:25%">
        <col style="width:75%">
      </colgroup>
      <tbody>
        <tr>
          <td>DESCRIÇÃO DAS ATIVIDADES:</td>
          <td style="text-align:center;">${imTexto}</td>
        </tr>
      </tbody>
    </table>

    <table class="ativ-table" style="border-top:0;">
      <thead>
        <tr>
          <th class="c-item">Item:</th>
          <th class="c-exec">Executado:</th>
          <th class="c-obs">Observação:</th>
        </tr>
      </thead>
      <tbody>
        ${linhasAtividadesHtml}
      </tbody>
    </table>

    <table class="pecas-table">
      <thead>
        <tr>
          <th>DESCRIÇÃO DA PEÇA</th>
          <th class="c-qtd">QUANTIDADE</th>
        </tr>
      </thead>
      <tbody>
        ${linhasPecasHtml}
      </tbody>
    </table>

    <table class="footer-table">
      <colgroup>
        <col style="width:38%">
        <col style="width:36%">
        <col style="width:13%">
        <col style="width:13%">
      </colgroup>
      <thead>
        <tr>
          <th>RESPONSÁVEL PELO SERVIÇO</th>
          <th>DATA DA EXECUÇÃO</th>
          <th>HORA INÍCIO</th>
          <th>HORA TÉRMINO</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${esc(reg.executor || '')}</td>
          <td>${dataExec}</td>
          <td>:</td>
          <td>:</td>
        </tr>
      </tbody>
    </table>

    <div class="mod-code">MOD-1231-SP</div>
  </div>
</body>
</html>`);
    aba.document.close();
    aba.document.getElementById('btn-print-os').addEventListener('click', () => aba.print());
  }

  return { abrir };
})();
