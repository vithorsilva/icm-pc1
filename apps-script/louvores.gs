/**
 * App Gestão PC1 · Lista de louvores
 * Planilha compartilhada do histórico de louvores.
 *
 * Abas:
 *  - Coletanea: A=Numero, B=Louvor (cabeçalho na linha 1). Preenchida por você.
 *  - Listas:    criada pelo script. Uma linha por louvor cantado:
 *               Data | Culto | Ordem | Numero | Louvor | Avulso | Atualizado
 *
 * Publicar: Implantar › Nova implantação › Tipo: App da Web
 *   Executar como: Eu · Quem pode acessar: Qualquer pessoa
 * Copie o endereço que termina em /exec e cole no app (Louvores › Análise › Planilha compartilhada).
 */
const ABA_LISTAS = 'Listas';
const ABA_COL = 'Coletanea';
const CAB = ['Data', 'Culto', 'Ordem', 'Numero', 'Louvor', 'Avulso', 'Atualizado'];

function doGet() { return resposta_(ler_()); }

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const req = JSON.parse(e.postData.contents || '{}');
    if (req.acao === 'sync') gravar_(req.listas || []);
    return resposta_(ler_());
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
    l.itens.push({ o: Number(r[2]) || 0, n: String(r[3] || ''), t: String(r[4]) });
    l.upd = Math.max(l.upd, Number(r[6]) || 0);
  });
  const listas = Object.values(g).map(l => {
    l.itens.sort((a, b) => a.o - b.o);
    l.itens = l.itens.map(({ n, t }) => ({ n, t }));
    return l;
  });
  const coletanea = {};
  const col = SpreadsheetApp.getActive().getSheetByName(ABA_COL);
  if (col && col.getLastRow() > 1) {
    col.getRange(2, 1, col.getLastRow() - 1, 2).getValues().forEach(([n, t]) => {
      if (String(n).trim() && String(t).trim()) coletanea[String(n).trim()] = String(t).trim();
    });
  }
  return { ok: true, listas, coletanea };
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
    (l.itens || []).forEach((it, i) => manter.push([l.d, l.t, i + 1, it.n || '', it.t, it.n ? '' : 'sim', l.upd || Date.now()]));
  });
  manter.sort((a, b) => iso_(a[0]).localeCompare(iso_(b[0])) || String(a[1]).localeCompare(String(b[1])) || a[2] - b[2]);
  const n = sh.getLastRow();
  if (n > 1) sh.getRange(2, 1, n - 1, CAB.length).clearContent();
  if (manter.length) {
    sh.getRange(2, 1, manter.length, 1).setNumberFormat('@');
    sh.getRange(2, 1, manter.length, CAB.length).setValues(manter.map(r => [iso_(r[0]), r[1], r[2], r[3], r[4], r[5], r[6]]));
  }
}

function resposta_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
