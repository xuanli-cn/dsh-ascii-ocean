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

在 DSH 侧边栏打开**插件**页——安装入口在这个页面里，不在「设置」下面——点
**添加插件**，把本仓库地址填进「包名或地址」输入框：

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

### 安装报错 `spawn pnpm ENOENT`

```
Command failed with ENOENT: pnpm add 'https://github.com/xuanli-cn/dsh-ascii-ocean' ...
spawn pnpm ENOENT
```

DSH 通过 pnpm 安装所有插件，而 DSH 自身不附带 pnpm。当 `PATH` 里没有 `pnpm`
可执行文件时，安装会在读取本仓库之前就失败，所以这和插件本身无关。装一次 pnpm
再重新添加即可；运行中的 DSH 不用重启就能读到：

```sh
npm install -g pnpm    # 或用 corepack enable pnpm
pnpm -v
```

如果 pnpm 装在 `PATH` 覆盖不到的位置，也可以不折腾 PATH，直接在你的 profile 的
`cordis.patch.yml` 里加一行指过去：

```yaml
- id: plugin-manager
  config:
    pnpmCommand: /path/to/pnpm
```

卸载：`dsh plugin --profile web remove dsh-ascii-ocean-backdrop`，或在**插件**页停用。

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
