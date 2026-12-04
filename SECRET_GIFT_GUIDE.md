# 圣诞树隐藏红礼盒 / 追加包

这是原版「Grand Luxury Interactive Christmas Tree」的增量更新：原来的 3D 圣诞树、旋转、散开与金粉都保留；树底增加了一只小酒红色礼盒。点击后依次出现信封和圣诞贺卡。

## 先写给她的暗号（建议）

打开 `src/secretWish.ts`：

- `privateHint` 默认为空。把它替换成你们独有的一句短话（需要双引号或单引号包住文本）。
- `salutation`、`paragraphs`、`signature` 可以按喜好修改；没必要写真实姓名。
- **请勿放她不愿公开的私人信息**，因为这是一个公开网站；隐藏入口并不是安全的隐私保护。

## 用 GitHub Desktop 上传

1. 在 GitHub Desktop 当前仓库 `luxury-christmasy-tree` 中点击 **Show in Finder**。
2. 解压这个补丁包，把其中的 `src`、`public` 两个文件夹复制到仓库文件夹里，选择「合并」文件夹及替换同名文件。务必保留目录结构。
3. 在 GitHub Desktop 查看变化。应有新的 `src/components/SecretGift.tsx`、`src/secretWish.ts`、`public/christmas-secret-card.png`，同时 `src/App.tsx`、`src/styles.css` 有修改。
4. 填写 Summary：`Add hidden Christmas gift`，点击 **Commit to main**，然后 **Push origin**。
5. Netlify 会随新的 GitHub 提交自动部署。检查 Deploys 中的最新记录。

> 建议在备份原始源码后操作。如果之前你在线上手动改过 App.tsx 或 styles.css，替换它们会覆盖那些更改；此时可只复制新文件，并手动合并两处组件插入和新增 CSS。

## 网页体验

进入网站 → 树底找到小红礼盒 → 点击 → 红色火漆信封 →「拆开这封信」→ 贺卡和秘密留言 → Esc 或 × 关闭。

## 技术说明

这次只新增 React/HTML/CSS 内容，不需要安装新的 npm 依赖，也没有改动 Three.js 的树叶/装饰物/后期处理实现。`npx vite build` 仍可用于 Netlify 的 Build command。
