import { Switch } from '@element-plus/icons-vue';
import ElementPlus from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import { createApp } from 'vue';

import App from './App.vue';

import './style.less';
import { GM_getResourceText } from '$';

if (window.top === window.self) {
  let css = GM_getResourceText('epStyle');
  css = css.replace(/(?<=[\.\-])el-/g, 'lumin-');
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const app = createApp(App);

  app.use(ElementPlus, {
    locale: zhCn, // 设置语言为中文
    namespace: 'lumin',
  });

  app.component('ElSwitch', Switch);

  app.mount(
    (() => {
      const rootDiv = document.createElement('div');
      rootDiv.id = 'lumin-app';
      document.body.append(rootDiv);
      return rootDiv;
    })()
  );
}
