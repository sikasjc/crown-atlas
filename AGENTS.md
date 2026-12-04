# 王冠纪年维护说明

游戏源码与单文件发布版都保存在 `sikasjc/crown-atlas`。下列命令均从仓库根目录执行。[在线游戏](https://sikasjc.github.io/crown-atlas/)

如果仓库根目录存在 `AGENTS.local.md`，维护时也请阅读其中的本机说明。

## 源码入口

- 在 `dist/` 中编辑 HTML、CSS 和 JavaScript。`dist/index.html` 包含页面结构和版本号 `#release-version`，`dist/entrance.js` 负责进入主菜单、战役或教程。
- 存档记录 `dist/simulation.js` 中的 `GAME_VERSION`，它必须与 `#release-version` 一致，`tests/campaign-files.mjs` 会核对二者。读档时版本不同的存档会被拒绝，不做迁移，因此修改版本号会让此前的战役和教程进度都无法加载。
- 战役规则从 `dist/simulation.js` 读起，地图绘制从 `dist/atlas.js` 读起。野战、攻城和海战的入口分别是 `dist/battle.js`、`dist/siege.js` 和 `dist/naval-battle.js`。
- 地图、建筑和人物通过代码建模。运行时唯一的第三方库是通过 CDN 加载的 Three.js。站内资源使用相对路径，以兼容项目网址下的 `/crown-atlas/`。
- 根目录的 `index.html` 是发布文件。`tools/standalone.py` 将源码模块和样式嵌入其中，生成的文件也可以在浏览器中双击打开。

## 本地运行与打包

预览分模块源码时，启动本地服务器并打开游戏。[本地游戏](http://127.0.0.1:4173/)

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

发布游戏改动前，使用 Node.js 运行 `tests/` 下的测试。测试全部通过后，用 Python 3 生成仓库根目录的发布文件。

```sh
sh -ec 'for suite in tests/*.mjs; do node "$suite"; done' &&
  python3 tools/standalone.py --output index.html
```

## GitHub Pages 发布

GitHub Pages 从 `main` 分支的根目录 `/` 自动发布，`.nojekyll` 让 Pages 直接提供静态文件。游戏改动与重新生成的 `index.html` 一起提交到 `main`。在 Actions 中找到对应提交的 `pages build and deployment` 运行，确认部署成功。[部署记录](https://github.com/sikasjc/crown-atlas/actions)

在该提交的工作区执行下面的命令。退出状态为 0 表示线上首页与提交的发布文件逐字节相同。

```sh
curl -fsSL https://sikasjc.github.io/crown-atlas/ | cmp index.html -
```

打开线上主菜单，进入新手教程或新游戏，确认能够加载地图。验证存档时可使用独立的浏览器配置。玩家进度通常保存在当前浏览器的 `localStorage` 中，正式战役可以从“加载游戏”中导出和导入 JSON 存档。
