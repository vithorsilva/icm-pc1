// Firebase (Firestore + login Google) do App Gestão PC1.
// A configuração abaixo é pública por natureza: quem protege os dados são as regras em firestore.rules.
import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,signInWithRedirect,getRedirectResult,onAuthStateChanged,signOut}
  from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,doc,getDoc,getDocs,collection,query,where,writeBatch,setDoc,deleteDoc,serverTimestamp,onSnapshot}
  from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';

const app=initializeApp({
  apiKey:'AIzaSyA95ZAaAbbYS5GrSemHOplEwBxHgTcNeCU',
  authDomain:'db-icm-app.firebaseapp.com',
  projectId:'db-icm-app',
  storageBucket:'db-icm-app.firebasestorage.app',
  messagingSenderId:'323101672758',
  appId:'1:323101672758:web:b6ff7f97165e88daecdf97'
});
const auth=getAuth(app); auth.languageCode='pt';
// cópia local do banco: o app abre e marca presença sem internet e sincroniza quando a conexão volta
const db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
const em=e=>String(e||'').trim().toLowerCase();

const FB={
  onUser(cb){getRedirectResult(auth).catch(()=>{});return onAuthStateChanged(auth,cb)},
  async entrar(){const p=new GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});
    try{return await signInWithPopup(auth,p)}
    catch(e){if(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment')return signInWithRedirect(auth,p);throw e}},
  sair(){return signOut(auth)},
  // primeira configuração: torna esta conta administradora, se ainda não houver nenhuma
  async tornarDono(email){const e=em(email),b=writeBatch(db);
    b.set(doc(db,'config','dono'),{email:e,em:serverTimestamp()});b.set(doc(db,'acesso',e),{grupo:'',admin:true});await b.commit();return {grupo:'',admin:true}},
  // acesso/{email}: {grupo:'' (geral) ou 'A'..'F', nome, admin}
  async perfil(email){const s=await getDoc(doc(db,'acesso',em(email)));return s.exists()?s.data():null},
  async grupos(){try{const s=await getDoc(doc(db,'config','grupos'));return s.exists()?s.data():{}}catch(e){return {}}},
  async membros(g){const c=collection(db,'membros');const s=await getDocs(g?query(c,where('grupo','==',g)):c);return s.docs.map(d=>Object.assign({id:d.id},d.data()))},
  // grava a listagem do mês: cria/atualiza quem está nela e remove quem saiu
  async importar(lista,grupos,ref){
    const atuais=await getDocs(collection(db,'membros')),novos=new Set(lista.map(m=>m.id));
    const ops=[];atuais.docs.forEach(d=>{if(!novos.has(d.id))ops.push(b=>b.delete(d.ref))});
    lista.forEach(m=>{const {id,...x}=m;ops.push(b=>b.set(doc(db,'membros',id),x))});
    ops.push(b=>b.set(doc(db,'config','grupos'),grupos));
    ops.push(b=>b.set(doc(db,'config','listagem'),{ref:ref||'',total:lista.length,em:serverTimestamp(),por:auth.currentUser?auth.currentUser.email:''}));
    for(let i=0;i<ops.length;i+=400){const b=writeBatch(db);ops.slice(i,i+400).forEach(f=>f(b));await b.commit()}
    return {removidos:atuais.docs.filter(d=>!novos.has(d.id)).length};
  },
  async listagem(){try{const s=await getDoc(doc(db,'config','listagem'));return s.exists()?s.data():null}catch(e){return null}},
  // presencas/{tipo_data_escopo}
  // o acesso geral (escopo '') lê todas as presenças, inclusive as dos grupos A a F
  async presencas(escopo,todos){const q=todos?collection(db,'presencas'):query(collection(db,'presencas'),where('escopo','==',escopo||''));const s=await getDocs(q);return s.docs.map(d=>d.data())},
  async presenca(id){const s=await getDoc(doc(db,'presencas',id));return s.exists()?s.data():null},
  salvarPresenca(id,d){return setDoc(doc(db,'presencas',id),d)},
  // ao vivo: avisa sempre que alguém grava presença no escopo (inclusive em outro aparelho)
  ouvirPresencas(escopo,cb){const q=escopo?query(collection(db,'presencas'),where('escopo','==',escopo)):collection(db,'presencas');return onSnapshot(q,s=>cb(s.docs.map(d=>d.data())),e=>console.warn('presenças ao vivo',e))},
  async acessos(){const s=await getDocs(collection(db,'acesso'));return s.docs.map(d=>Object.assign({email:d.id},d.data()))},
  salvarAcesso(email,d){return setDoc(doc(db,'acesso',em(email)),d)},
  removerAcesso(email){return deleteDoc(doc(db,'acesso',em(email)))},
  // louvores/{id}: n (número da coletânea, '' se avulso), t, c (coleção), tom, tema, l (letra), p (partitura), e (ensaio)
  async louvores(){const s=await getDocs(collection(db,'louvores'));return s.docs.map(d=>d.data())},
  // config/louvores: {letra: modelo do link da letra e cifra, com {id}}
  async louvoresConfig(){try{const s=await getDoc(doc(db,'config','louvores'));return s.exists()?s.data():{}}catch(e){return {}}},
  // listas/{data|tipo}: d, t, itens [{n, t, c?}], upd, del
  async listasLouvor(){const s=await getDocs(collection(db,'listas'));return s.docs.map(d=>d.data())},
  salvarLista(id,d){return setDoc(doc(db,'listas',id),d)},
  // importação do catálogo (admin): substitui a coletânea/avulsos e grava as listas do arquivo
  async importarLouvores({catalogo,letra,listas}){
    const atuais=await getDocs(collection(db,'louvores')),novos=new Set(catalogo.map(x=>x.id));
    const ops=[];atuais.docs.forEach(d=>{if(!novos.has(d.id))ops.push(b=>b.delete(d.ref))});
    catalogo.forEach(({id,...x})=>ops.push(b=>b.set(doc(db,'louvores',id),x)));
    ops.push(b=>b.set(doc(db,'config','louvores'),{letra:letra||'',em:serverTimestamp(),por:auth.currentUser?auth.currentUser.email:''}));
    (listas||[]).forEach(({id,...x})=>ops.push(b=>b.set(doc(db,'listas',id),x)));
    for(let i=0;i<ops.length;i+=400){const b=writeBatch(db);ops.slice(i,i+400).forEach(f=>f(b));await b.commit()}
    return {louvores:catalogo.length,removidos:atuais.docs.filter(d=>!novos.has(d.id)).length,listas:(listas||[]).length};
  }
};
window.PC1FB=FB;
window.dispatchEvent(new Event('pc1fb'));
