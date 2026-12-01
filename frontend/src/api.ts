export async function api(path:string,options:RequestInit={}){
 const response=await fetch('/api'+path,{...options,headers:{'Content-Type':'application/json',...options.headers}});
 if(!response.ok){
  if(response.status===429)throw new Error('请求较频繁，请稍后再试。');
  if(response.status===413)throw new Error('提交的内容过大，请减少内容后重试。');
  let message='服务暂不可用，请稍后重试';
  try{const body=await response.json();if(typeof body.message==='string'&&body.message)message=body.message}catch{ /* Proxies may return an HTML error page. */ }
  throw new Error(message);
 }
 return response.json();
}
