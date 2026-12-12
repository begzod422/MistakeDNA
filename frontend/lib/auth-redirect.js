const JOIN_RE=/^[A-Z0-9]{6,16}$/i;
export const joinFromUrl=()=>{const join=new URLSearchParams(window.location.search).get('join');return JOIN_RE.test(join||'')?join:''};
// Sends a signed-in person to the right home screen, keeping a class invitation (?join=) when there is one.
export function redirectAfterAuth(router,user){
  const join=joinFromUrl();
  router.replace(user.role==='student'&&join?'/app/plan?join='+encodeURIComponent(join):user.role==='teacher'?'/app/teacher':'/app/dashboard');
  router.refresh();
}
