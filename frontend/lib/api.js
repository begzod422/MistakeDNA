async function request(path,{method='GET',body,headers:extraHeaders,...rest}={}){
  let response;
  try{
    response=await fetch('/api'+path,{method,credentials:'include',headers:{'Content-Type':'application/json',...(extraHeaders||{})},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',...rest});
  }catch{throw new Error('API_UNAVAILABLE');}
  let data={};try{data=await response.json();}catch{}
  if(!response.ok){
    const error=new Error(data.error || (response.status>=500 ? 'API_UNAVAILABLE' : `HTTP_${response.status}`));
    if(data.ban){
      error.ban=data.ban;
      if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('mistakedna:ban',{detail:data.ban}));
    }
    throw error;
  }
  return data;
}

// The access token lives 15 minutes. When it expires the server answers 401, we ask
// /auth/refresh for a new pair once (shared by all parallel requests) and repeat the request.
const NO_REFRESH=new Set(['/auth/login','/auth/register','/auth/refresh','/auth/logout','/auth/session']);
let refreshing=null;
function refreshSession(){
  if(!refreshing)refreshing=request('/auth/refresh',{method:'POST'}).then(()=>true,()=>false).finally(()=>{refreshing=null});
  return refreshing;
}

async function call(path,options={}){
  try{return await request(path,options);}
  catch(error){
    const expired=error.message==='Session expired'||error.message==='Login required';
    if(expired&&!NO_REFRESH.has(path.split('?')[0])&&await refreshSession())return request(path,options);
    throw error;
  }
}
export const qs=params=>new URLSearchParams(Object.entries(params).filter(([,v])=>v!==undefined&&v!==null)).toString();

// Several components ask "who am I?" on the same page load. The server rotates the refresh token on each call,
// so two parallel calls could clear each other's cookies. One shared request avoids that.
let sessionCheck=null;
export function api(path,options={}){
  const isSession=path==='/auth/session'&&(!options.method||options.method==='GET');
  if(!isSession)return call(path,options);
  sessionCheck??=call(path,options).finally(()=>{sessionCheck=null});
  return sessionCheck;
}
