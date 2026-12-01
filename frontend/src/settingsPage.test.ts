import {expect,it} from 'vitest';
import {createSSRApp} from 'vue';
import {renderToString} from 'vue/server-renderer';
import SettingsPage from './components/SettingsPage.vue';
import {defaultSettings} from './settings';
it('keeps clearing available even if a corrupt saved record could not be displayed',async()=>{
 const html=await renderToString(createSSRApp(SettingsPage,{settings:defaultSettings(),hasKit:false}));
 expect(html).toContain('清除已保存清单');
 expect(html).not.toMatch(/<button[^>]*disabled[^>]*>清除已保存清单/);
});
