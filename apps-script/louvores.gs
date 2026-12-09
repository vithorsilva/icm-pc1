/**
 * App Gestão PC1 · Lista de louvores
 * Planilha compartilhada do histórico de louvores.
 *
 * Abas:
 *  - Louvores:  catálogo com cabeçalho Coleção | Nº | Título | Tom | Tema (demais colunas são ignoradas).
 *               Coleção "Coletânea ICM" é buscada pelo número; Avulsos e CIAs pelo nome.
 *    (alternativa simples: aba Coletanea com A=Numero, B=Louvor)
 *  - Listas:    criada pelo script. Uma linha por louvor cantado:
 *               Data | Culto | Ordem | Numero | Louvor | Colecao | Atualizado
 *               (Colecao vazia = Coletânea ICM; CIAs, Avulsos ou Avulso digitado)
 *
 * Publicar: Implantar › Nova implantação › Tipo: App da Web
 *   Executar como: Eu · Quem pode acessar: Qualquer pessoa
 * Copie o endereço que termina em /exec e cole no app (Louvores › Análise › Planilha compartilhada).
 */
const ABA_LISTAS = 'Listas';
const ABA_CAT = 'Louvores';
const ABA_COL = 'Coletanea';
const CAB = ['Data', 'Culto', 'Ordem', 'Numero', 'Louvor', 'Colecao', 'Atualizado'];

function doGet() { const r = ler_(); r.catalogo = catalogo_(); r.extras = extras_(); return resposta_(r); }

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const req = JSON.parse(e.postData.contents || '{}');
    if (req.acao === 'sync') gravar_(req.listas || []);
    const r = ler_();
    if (req.cat) { r.catalogo = catalogo_(); r.extras = extras_(); }
    return resposta_(r);
  } catch (err) {
    return resposta_({ ok: false, erro: String(err) });
  } finally { lock.releaseLock(); }
}

function aba_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(ABA_LISTAS);
  if (!sh) { sh = ss.insertSheet(ABA_LISTAS); sh.appendRow(CAB); sh.setFrozenRows(1); }
  return sh;
}
const iso_ = v => v instanceof Date ? Utilities.formatDate(v, 'America/Sao_Paulo', 'yyyy-MM-dd') : String(v);

// Lê as linhas e devolve as listas agrupadas por data + culto
function linhas_() {
  const sh = aba_(), n = sh.getLastRow();
  return n < 2 ? [] : sh.getRange(2, 1, n - 1, CAB.length).getValues().filter(r => String(r[0]).trim());
}
function ler_() {
  const g = {};
  linhas_().forEach(r => {
    const d = iso_(r[0]), t = String(r[1]), k = d + '|' + t;
    const l = g[k] = g[k] || { d, t, itens: [], upd: 0 };
    const num = String(r[3] || ''), col = String(r[5] || '');
    const it = { o: Number(r[2]) || 0, n: col ? '' : num, t: String(r[4]) };
    if (col && num) it.d = num;
    if (col && col !== 'Avulso') it.c = col;
    l.itens.push(it);
    l.upd = Math.max(l.upd, Number(r[6]) || 0);
  });
  const listas = Object.values(g).map(l => {
    l.itens.sort((a, b) => a.o - b.o);
    l.itens = l.itens.map(({ o, ...it }) => it);
    return l;
  });
  return { ok: true, listas };
}

// Substitui as listas enviadas (a mais recente vence); lista vazia/del apaga
function gravar_(listas) {
  if (!listas.length) return;
  const atual = {};
  ler_().listas.forEach(l => atual[l.d + '|' + l.t] = l.upd);
  const trocar = {};
  listas.forEach(l => { const k = l.d + '|' + l.t; if (!(k in atual) || (l.upd || 0) >= atual[k]) trocar[k] = l; });
  const keys = Object.keys(trocar);
  if (!keys.length) return;
  const sh = aba_();
  const manter = linhas_().filter(r => !(iso_(r[0]) + '|' + r[1] in trocar));
  keys.forEach(k => {
    const l = trocar[k];
    if (l.del) return;
    (l.itens || []).forEach((it, i) => manter.push([l.d, l.t, i + 1, it.n || it.d || '', it.t, it.n ? '' : (it.c || 'Avulso'), l.upd || Date.now()]));
  });
  manter.sort((a, b) => iso_(a[0]).localeCompare(iso_(b[0])) || String(a[1]).localeCompare(String(b[1])) || a[2] - b[2]);
  const n = sh.getLastRow();
  if (n > 1) sh.getRange(2, 1, n - 1, CAB.length).clearContent();
  if (manter.length) {
    sh.getRange(2, 1, manter.length, 1).setNumberFormat('@');
    sh.getRange(2, 1, manter.length, CAB.length).setValues(manter.map(r => [iso_(r[0]), r[1], r[2], r[3], r[4], r[5], r[6]]));
  }
}

// Catálogo: [numero, titulo, colecao, tom, tema, numeroOutraColecao, idLouvando, idPartitura, idEnsaio]
function catalogo_() {
  const ss = SpreadsheetApp.getActive(), out = [];
  const cat = ss.getSheetByName(ABA_CAT);
  if (cat && cat.getLastRow() > 1) {
    const v = cat.getDataRange().getDisplayValues();
    const h = v[0].map(x => String(x).trim().toLowerCase());
    const col = nome => h.findIndex(x => x.indexOf(nome) === 0);
    const iC = col('cole'), iN = col('n'), iT = col('t\u00edtulo') >= 0 ? col('t\u00edtulo') : col('titulo'), iTom = col('tom'), iTema = col('tema');
    const iL = col('id louvando'), iP = col('id partitura'), iE = col('id ensaio');
    const id = (r, i) => i >= 0 ? String(r[i] || '').trim() : '';
    v.slice(1).forEach(r => {
      const t = String(r[iT] || '').trim(); if (!t) return;
      const c = iC >= 0 ? String(r[iC]).trim() : '';
      const icm = !c || /colet[aâ]nea icm/i.test(c);
      const num = String(iN >= 0 ? r[iN] : '').trim();
      const n = icm && /^\d+$/.test(num) ? String(parseInt(num, 10)) : '';
      const curta = icm ? '' : /cia/i.test(c) ? 'CIAs' : /avuls/i.test(c) ? 'Avulsos' : c;
      const d = !icm && /^\d+$/.test(num) ? String(parseInt(num, 10)) : '';
      out.push([n, t, curta, iTom >= 0 ? String(r[iTom]).trim() : '', iTema >= 0 ? String(r[iTema]).trim() : '', d, id(r, iL), id(r, iP), id(r, iE)]);
    });
    return out;
  }
  const sh = ss.getSheetByName(ABA_COL);
  if (sh && sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues().forEach(([n, t]) => {
      n = String(n).trim(); t = String(t).trim();
      if (t) out.push([/^\d+$/.test(n) ? String(parseInt(n, 10)) : n, t, '', '', '']);
    });
  }
  return out;
}

// Endereço da letra/cifra (descoberto a partir dos links "Abrir" da aba Louvores) e as pastas da aba "Pastas e coleções"
function extras_() {
  const ss = SpreadsheetApp.getActive(), ex = { letra: '', pastas: [] };
  const cat = ss.getSheetByName(ABA_CAT);
  if (cat && cat.getLastRow() > 1) {
    const h = cat.getRange(1, 1, 1, cat.getLastColumn()).getDisplayValues()[0].map(x => String(x).trim().toLowerCase());
    const iL = h.findIndex(x => x.indexOf('id louvando') === 0), iK = h.findIndex(x => x.indexOf('letra') === 0);
    if (iL >= 0 && iK >= 0) {
      const n = Math.min(cat.getLastRow() - 1, 60);
      const ids = cat.getRange(2, iL + 1, n, 1).getDisplayValues();
      const rt = cat.getRange(2, iK + 1, n, 1).getRichTextValues();
      const fx = cat.getRange(2, iK + 1, n, 1).getFormulas();
      for (let i = 0; i < n && !ex.letra; i++) {
        const idv = String(ids[i][0]).trim(); if (!idv) continue;
        let url = rt[i][0] && rt[i][0].getLinkUrl();
        if (!url) { const m = String(fx[i][0]).match(/HYPERLINK\(\s*"([^"]+)"/i); if (m) url = m[1]; }
        if (url && url.indexOf(idv) >= 0) ex.letra = url.replace(idv, '{id}');
      }
    }
  }
  const pa = ss.getSheetByName('Pastas e cole\u00e7\u00f5es');
  if (pa && pa.getLastRow() > 1) {
    const n = pa.getLastRow() - 1, v = pa.getRange(2, 1, n, 3).getDisplayValues(), rt = pa.getRange(2, 3, n, 1).getRichTextValues(), fx = pa.getRange(2, 3, n, 1).getFormulas();
    v.forEach((r, i) => {
      let url = rt[i][0] && rt[i][0].getLinkUrl();
      if (!url) { const m = String(fx[i][0]).match(/HYPERLINK\(\s*"([^"]+)"/i); if (m) url = m[1]; }
      if (url && r[1]) ex.pastas.push([String(r[0]), String(r[1]), url]);
    });
  }
  return ex;
}

function resposta_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
