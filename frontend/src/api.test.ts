import {expect,it,vi,afterEach} from 'vitest';
import {api} from './api';
afterEach(()=>vi.unstubAllGlobals());
it('explains rate limiting even when a proxy returns HTML',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('<html>Busy</html>',{status:429})));
 await expect(api('/recommendations')).rejects.toThrow('请求较频繁');
});
it('keeps useful backend validation messages',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({message:'温度无效'}),{status:400})));
 await expect(api('/recommendations')).rejects.toThrow('温度无效');
});
