import { createApp } from "vue";
import App from "./App.vue";
import router from "./router";

import "./assets/reset.css";
import ElementPlus from "element-plus";
import "element-plus/dist/index.css";
import "@fontsource/noto-serif-sc/400.css";
import "@fontsource/noto-serif-sc/600.css";
import "@fontsource/noto-serif-sc/900.css";
import "./assets/theme.css";
import locale from "element-plus/es/locale/lang/zh-cn";

import * as ElementPlusIconsVue from "@element-plus/icons-vue";


export const app = createApp(App);

app.use(ElementPlus, { locale });
app.use(router);

app.mount("#app");
