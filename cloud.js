import {firebaseConfig} from "./config.js";
const $ = id => document.getElementById(id);
const note = text => { $("login-note").textContent = text; };
const V = "https://www.gstatic.com/firebasejs/12.4.0/";

async function main() {
  if(!firebaseConfig.apiKey) return note("아직 로그인 서버가 연결되지 않았습니다.");
  const [{initializeApp},A,F] = await Promise.all([import(V+"firebase-app.js"),import(V+"firebase-auth.js"),import(V+"firebase-firestore.js")]);
  const app = initializeApp(firebaseConfig), auth = A.getAuth(app), store = F.getFirestore(app);
  auth.languageCode = "ko";
  const wrap = snap => ({id:snap.id,exists:snap.exists(),data:()=>snap.data(),metadata:snap.metadata});
  const doc = path => {
    const ref = F.doc(store,path);
    return {set:value=>F.setDoc(ref,value),delete:()=>F.deleteDoc(ref),
      onSnapshot:(next,error)=>F.onSnapshot(ref,{includeMetadataChanges:true},snap=>next(wrap(snap)),error)};
  };
  const db = {doc,collection:path=>({doc:id=>doc(path+"/"+id),
    onSnapshot:(next,error)=>F.onSnapshot(F.collection(store,path),{includeMetadataChanges:true},snap=>next({docs:snap.docs.map(wrap),metadata:snap.metadata}),error)})};
  const downloads = {save:async({filename,data})=>{
    const url = URL.createObjectURL(new Blob([data],{type:"application/json"}));
    const link = document.createElement("a");
    link.href = url; link.download = filename; link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }};

  let signedIn = false;
  A.onAuthStateChanged(auth,user=>{
    if(user) {
      signedIn = true;
      $("login").hidden = true;
      $("login-password").value = "";
      $("logout").hidden = false;
      document.querySelector(".planner-shell").inert = false;
      window.plannerSession.open({db,downloads,user:{id:async()=>user.uid}});
    } else if(signedIn) location.reload();      // 로그아웃하면 화면의 기록까지 지운다
    else { note("이메일과 비밀번호를 입력해 주세요."); $("login-submit").disabled = $("login-reset").disabled = false; }
  });
  $("login-form").addEventListener("submit",async event=>{
    event.preventDefault();
    $("login-submit").disabled = true;
    note("확인하는 중입니다.");
    try {
      await A.setPersistence(auth,$("login-keep").checked?A.browserLocalPersistence:A.browserSessionPersistence);
      await A.signInWithEmailAndPassword(auth,$("login-email").value.trim(),$("login-password").value);
    } catch(error) {
      $("login-password").value = "";
      note({"auth/too-many-requests":"여러 번 틀려 잠시 막혔습니다. 몇 분 뒤 다시 시도해 주세요.","auth/network-request-failed":"인터넷 연결을 확인해 주세요.",
        "auth/invalid-credential":"이메일 또는 비밀번호가 맞지 않습니다.","auth/wrong-password":"이메일 또는 비밀번호가 맞지 않습니다.","auth/user-not-found":"이메일 또는 비밀번호가 맞지 않습니다.","auth/invalid-email":"이메일 주소 형식을 확인해 주세요."}[error.code]||"로그인하지 못했습니다. 오류: "+(error.code||"알 수 없음"));
    } finally { $("login-submit").disabled = false; }
  });
  $("login-reset").addEventListener("click",async()=>{
    const email = $("login-email");
    if(!email.reportValidity()) return;
    try { await A.sendPasswordResetEmail(auth,email.value.trim()); } catch {}
    note("등록된 이메일이면 재설정 메일이 발송됩니다.");
  });
  $("logout").addEventListener("click",()=>A.signOut(auth));
}
$("login-form").addEventListener("submit",event=>event.preventDefault());
main().catch(()=>note("로그인 서버에 연결하지 못했습니다. 새로 고쳐 주세요."));
