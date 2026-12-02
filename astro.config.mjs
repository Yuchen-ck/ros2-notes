import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import mermaid from 'astro-mermaid';

// GitHub Actions 部署時會帶入這兩個值，本機預覽用預設值即可
const site = process.env.SITE_URL || 'http://localhost:4321';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  integrations: [
    mermaid({ theme: 'neutral', autoTheme: true }),
    starlight({
      title: 'ROS 2 學習筆記',
      description: '從環境設定到 Action、Lifecycle、Component 的 ROS 2 Humble 中文學習筆記',
      defaultLocale: 'root',
      locales: { root: { label: '繁體中文', lang: 'zh-TW' } },
      social: [{ icon: 'github', label: 'Yuchen 的 GitHub', href: 'https://github.com/Yuchen-ck' }],
      head: [{ tag: 'meta', attrs: { name: 'author', content: 'Yuchen' } }],
      customCss: ['./src/styles/custom.css'],
      components: {
        Hero: './src/components/Hero.astro',
        PageTitle: './src/components/PageTitle.astro',
        Pagination: './src/components/Pagination.astro',
      },
      expressiveCode: {
        // 拿掉終端機外框，省下每個指令區塊上方的空白
        defaultProps: { frame: 'none' },
        styleOverrides: { borderRadius: '0.5rem' },
      },
      sidebar: [
        { label: '學習歷程', slug: 'journey' },
        { label: '入門', items: ['basics/getting-started', 'basics/python-node', 'basics/cpp-node', 'basics/commands'] },
        { label: '通訊機制', items: ['communication/topics', 'communication/services', 'communication/interfaces', 'communication/parameters', 'communication/launch-files'] },
        { label: 'Actions', items: ['actions/overview', 'actions/python', 'actions/cpp', 'actions/homework'] },
        { label: '機器人建模', items: ['modeling/tf', 'modeling/urdf-intro', 'modeling/urdf-writing', 'modeling/urdf-stl', 'modeling/broadcast-urdf'] },
        { label: '模擬與導航', items: ['simulation/gazebo', 'simulation/nav2'] },
        { label: '進階主題', items: ['advanced/lifecycle', 'advanced/lifecycle-python', 'advanced/lifecycle-cpp', 'advanced/executor', 'advanced/component', 'advanced/lifecycle-component', 'advanced/component-launch'] },
        { label: '專案實作', items: ['projects/turtlesim', 'projects/final-project', 'projects/step-1', 'projects/step-2', 'projects/step-3', 'projects/step-4'] },
        { label: '關於這份筆記', slug: 'about' },
      ],
    }),
  ],
});
