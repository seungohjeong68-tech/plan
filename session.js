/* 로그인이 끝나면 플래너가 쓰는 저장소를 연결한다 */
{
  let open;
  const ready = new Promise(resolve=>{open=resolve;});
  window.plannerSession = {open};
  window.claude = {use:async name=>(await ready)[name]??null};
}
