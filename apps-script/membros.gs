/**
 * App Gestão PC1 · Membros
 * Entrega a relação de membros ao app, só para quem manda uma senha válida.
 *
 * Aba "Membros" (cabeçalho na linha 1; a ordem das colunas não importa):
 *   Pessoa | Nome completo | Situação | Grupo de Assistência | Grupo | Categoria | Sexo | Aniversário
 *   - Grupo de Assistência no formato "Grupo C - Marcos" (o nome do líder vira o nome do grupo no app).
 *   - Aniversário em dd/mm (se a planilha converter para data, o script volta para dd/mm).
 *
 * Senhas: Configurações do projeto (engrenagem) › Propriedades do script:
 *   SENHA_GERAL          acesso a todos os grupos
 *   SENHA_A … SENHA_F    acesso só ao grupo
 *   REFERENCIA           (opcional) data da listagem, ex.: 09/12/2026 — aparece no rodapé do app
 * As senhas ficam só aqui, nunca no repositório.
 *
 * Publicar: Implantar › Nova implantação › App da Web
 *   Executar como: Eu · Quem pode acessar: Qualquer pessoa
 * O endereço /exec vai na constante MEMB_URL do index.html.
 */
const ABA_MEMBROS = 'Membros';
const MAX_FALHAS = 10;          // tentativas erradas…
const JANELA_FALHAS = 600;      // …em 10 minutos bloqueiam novas tentativas por 10 minutos

function doGet() { return resposta_({ ok: false, erro: 'use POST' }); }

function doPost(e) {
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const cache = CacheService.getScriptCache();
    const falhas = Number(cache.get('falhas') || 0);
    if (falhas >= MAX_FALHAS) return resposta_({ ok: false, erro: 'bloqueado' });

    const escopo = escopo_(String(req.pw || ''));
    if (escopo === null) {
      cache.put('falhas', String(falhas + 1), JANELA_FALHAS);
      Utilities.sleep(800);
      return resposta_({ ok: false, erro: 'senha' });
    }
    return resposta_({ ok: true, db: dados_(escopo) });
  } catch (err) {
    return resposta_({ ok: false, erro: String(err) });
  }
}

/** '' = acesso geral, 'A'..'F' = grupo, null = senha inválida */
function escopo_(pw) {
  if (!pw) return null;
  const pr = PropertiesService.getScriptProperties().getProperties();
  if (pr.SENHA_GERAL && pw === pr.SENHA_GERAL) return '';
  for (const L of ['A', 'B', 'C', 'D', 'E', 'F']) if (pr['SENHA_' + L] && pw === pr['SENHA_' + L]) return L;
  return null;
}

function dados_(escopo) {
  const sh = SpreadsheetApp.getActive().getSheetByName(ABA_MEMBROS);
  if (!sh) throw new Error('Aba "' + ABA_MEMBROS + '" não encontrada');
  const v = sh.getDataRange().getValues();
  const cab = v.shift().map(h => String(h).trim().toLowerCase());
  const c = n => cab.indexOf(n);
  const iP = c('pessoa'), iNC = c('nome completo'), iS = c('situação'), iGA = c('grupo de assistência'),
        iG = c('grupo'), iCat = c('categoria'), iSx = c('sexo'), iAn = c('aniversário');
  if (iP < 0 || (iG < 0 && iGA < 0)) throw new Error('Cabeçalho precisa de Pessoa e Grupo');
  const tz = Session.getScriptTimeZone();
  const grupos = {}, p = [];
  for (const r of v) {
    const nome = String(r[iP] || '').trim();
    if (!nome) continue;
    const ga = iGA >= 0 ? String(r[iGA] || '') : '';
    const m = ga.match(/Grupo\s+([A-F])\s*-\s*(.+)/i);
    const L = (iG >= 0 && String(r[iG]).trim()) ? String(r[iG]).trim().toUpperCase() : (m ? m[1].toUpperCase() : '');
    if (!L) continue;
    if (m && !grupos[L]) grupos[L] = m[2].trim();
    if (!grupos[L]) grupos[L] = L;
    if (escopo && L !== escopo) continue;
    const sit = iS >= 0 ? String(r[iS] || '') : '';
    const cat = iCat >= 0 ? String(r[iCat] || '') : '';
    let an = iAn >= 0 ? r[iAn] : '';
    if (typeof an === 'string') an = an.trim();
    if (an instanceof Date) an = Utilities.formatDate(an, tz, 'dd/MM');
    p.push([
      nome, L,
      /^(adulto|jovem)/i.test(cat) ? 'A' : 'C',        // Adolescentes e crianças contam como CIAS
      /^visitante/i.test(sit) ? 'V' : 'M',
      String(an || ''),
      iNC >= 0 ? String(r[iNC] || '') : '',
      sit, cat,
      iSx >= 0 ? String(r[iSx] || '') : ''
    ]);
  }
  const gs = {};
  Object.keys(grupos).sort().forEach(L => { if (!escopo || L === escopo) gs[L] = grupos[L]; });
  if (escopo && !gs[escopo]) gs[escopo] = escopo;
  const ref = PropertiesService.getScriptProperties().getProperty('REFERENCIA') || '';
  return { scope: escopo, grupos: gs, p: p, ref: ref };
}

function resposta_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
