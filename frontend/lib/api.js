async function request(path,{method='GET',body,...rest}={}){
  let response;
  try{
    response=await fetch('/api'+path,{method,credentials:'include',headers:{'Content-Type':'application/json',...(rest.headers||{})},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',...rest});
  }catch{throw new Error('API_UNAVAILABLE');}
  let data={};try{data=await response.json();}catch{}
  if(!response.ok)throw new Error(data.error || (response.status>=500 ? 'API_UNAVAILABLE' : `HTTP_${response.status}`));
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

export async function api(path,options={}){
  try{return await request(path,options);}
  catch(error){
    const expired=error.message==='Session expired'||error.message==='Login required';
    if(expired&&!NO_REFRESH.has(path.split('?')[0])&&await refreshSession())return request(path,options);
    throw error;
  }
}
export const qs=params=>new URLSearchParams(Object.entries(params).filter(([,v])=>v!==undefined&&v!==null)).toString();
