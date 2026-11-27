# dsh-ascii-ocean-backdrop

中文 | [English](README.md)

一个 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 插件：把
[`ascii-sharks`](https://github.com/stackedlol/ascii-sharks) 的活体 ASCII 海洋放到
新建会话首页的背后——四条鲨鱼、成群的小鱼和青色尾迹，画在会话内容**下方**的画布上。

```
                             ;'
                              %%'
                               .t;.               .oooo
                                S;:S%              %8S8.
                                 ;:tt%t '..        XX%%S
t'                            ''XSSS8SSX%XX8#.    %XSX%
  :;'               ;.''X8%8XX%%S%%S%SStt%tSX8S#X8't%ttt.
```

## 它做什么

- 在会话的 `conversation.hero.frame` 槽位注册一层——和官方首页鲸鱼用的是同一个位置——
  并以 `z-index: -1` 绘制画布。会话根节点在 hero 阶段会隔离层叠上下文，所以海洋正好
  落在会话底色之上、**所有控件之下**：不会盖住标题、输入框或任何按钮。
- 鲨鱼、鱼群与尾迹的模拟完全复用上游 `ascii-sharks` 引擎；仓库里只多了帧循环、
  透明画布和跟随主题这几部分。
- 跟随明暗主题，使用项目自带的纸白与黑底两套调色板；以 30 fps 重绘，标签页隐藏时暂停，
  系统开启“减少动态效果”时只画一帧静止画面。
- 鱼群会躲避指针；在首页空白处点击会溅起水花。
- 仅在独立会话的空白首页（hero）显示。打开会话后 DSH 的聊天区域是不透明的，
  因此那里不会绘制海洋。

## 安装

在 DSH Web 界面：**设置 → 插件 → 添加插件**，填入本仓库地址：

```
https://github.com/xuanli-cn/dsh-ascii-ocean
```

命令行（以 `web` profile 为例）：

```sh
dsh plugin --profile web add github:xuanli-cn/dsh-ascii-ocean
```

仓库已提交构建好的浏览器产物（`dist/client.js`），因此安装过程不需要构建，也不需要
`allowBuilds` 授权。想固定版本，可以追加 tag 或提交：

```sh
dsh plugin --profile web add github:xuanli-cn/dsh-ascii-ocean#v1.1.0
```

卸载：`dsh plugin --profile web remove dsh-ascii-ocean-backdrop`，或在
**设置 → 插件**里停用。

## 工作原理

DSH 对每个包只加载一个浏览器产物，所以源码拆成几个小模块，`dist/client.js` 是它们的构建输出。

| 文件 | 作用 |
| --- | --- |
| `package.json` | Bundle 清单：`dsh.bundle.patch` 与 `dsh.client` 浏览器产物。 |
| `cordis.patch.yml` | 插入插件行。 |
| `index.js` | Host 侧；插件是纯 Client 插件，这里只为在插件列表里有一行。 |
| `src/entry.js` | 浏览器入口：模块加载器工厂、`inject`、`apply` 与槽位注册。 |
| `src/layer.js` | `conversation.hero.frame` 图层，以及 hero 期间挂载的画布元素。 |
| `src/ocean.js` | 模拟驱动：固定步长、尺寸、主题跟随、指针、暂停、减少动态效果。 |
| `src/renderer.js` | 渲染器子类：把黑底舞台换成透明舞台。 |
| `src/config.js` | 旋钮：鲨鱼阵容、鱼数量、透明度、时间参数、插件 id。 |
| `dist/client.js` | Web 界面实际加载的构建产物——**生成文件，不要手改**。 |
| `upstream/src/` | vendored 的 `ascii-sharks` 源码，MIT，对应上游提交 `fff1af0`。 |
| `locale/` | 插件页显示文案（英文与中文）。 |
| `icon.svg` | 插件图标。 |

修改 `src/` 后重新构建：

```sh
npm install
npm run build       # 压缩后的 dist/client.js（发布用）
npm run build:dev   # 不压缩、可读，便于调试
npm run check       # 对产物执行 node --check
```

`dist/client.js` 由 [`scripts/build.mjs`](scripts/build.mjs) 生成。它必须保持单个自包含
IIFE 的模块加载器形式（`window.__ModuleLoader__.load`，factory 接收 `require` 并返回
`{ inject, apply }`）；React 通过这个 `require` 从 shell 的共享模块表解析，不打进包体。

可调参数在 [`src/config.js`](src/config.js)：`SHARKS`、`FISH` 和 `OPACITY`（当前 `0.42`）
分别控制鲨鱼阵容、鱼的数量，以及海洋在首页背后的存在感。

## 许可

MIT。模拟与 ASCII 绘图来自
[`ascii-sharks`](https://github.com/stackedlol/ascii-sharks)，Copyright (c)
2026 drewdi，MIT——见 [`LICENSE`](LICENSE)。插件代码同样是 MIT。
