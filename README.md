# 知识图谱集

[通过 GitHub Pages 在线预览知识图谱集](https://tulongzikun.github.io/information_webs/)

- [哲学史网络图谱](https://tulongzikun.github.io/information_webs/philosophy-history.html)
- [崩坏：星穹铁道 · 人物关系图](https://tulongzikun.github.io/information_webs/star-rail.html)（含剧情剧透）
- [中国书法传承图谱](https://tulongzikun.github.io/information_webs/calligraphy-history.html)

## 目录约定

页面入口保留在仓库根目录，静态资源的归属由目录和文件名共同表达，规则如下：

```text
.
├── index.html / philosophy-history.html / star-rail.html / calligraphy-history.html
├── frontend/
│   ├── shared/                       # 多张图共用，按作用命名
│   │   ├── graph-base.css             # 页面框架、面板与控件基础样式
│   │   ├── graph-canvas.js            # 画布视口引擎（mountAtlas）
│   │   ├── relation-explorer.css      # 星穹铁道与书法共用的关系图主题
│   │   └── relation-explorer.js       # 两张关系图共用的筛选、索引与人物档案控制
│   ├── home/                          # 首页专用
│   │   ├── home.css
│   │   └── home-preview.js            # 首页三张预览图
│   ├── philosophy/                    # 仅哲学史使用，以图谱名开头
│   │   ├── philosophy-graph.js
│   │   └── philosophy-theme.css
│   ├── star-rail/star-rail-theme.css
│   └── calligraphy/calligraphy-theme.css
├── data/                              # 数据层，按图谱分目录
│   ├── philosophy/
│   │   ├── philosophy-source.json     # 原始源数据
│   │   ├── philosophy-expansion.json  # 扩展快照
│   │   ├── philosophy-profiles.js     # 供前端读取的人物档案数据
│   │   ├── philosophy-communities.js  # 供前端读取的社区名称数据
│   │   └── philosophy-atlas.js        # 构建生成、供前端读取的图谱载荷
│   ├── star-rail/
│   │   ├── star-rail-source.txt       # 人工维护的源数据
│   │   └── star-rail-atlas.js         # 构建生成、供前端读取的图谱载荷
│   └── calligraphy/
│       ├── calligraphy-source.txt
│       └── calligraphy-atlas.js
└── tools/                             # 构建与校验脚本
    ├── graph_metrics.py               # 共用介数算法
    ├── philosophy_expand.py           # 以下均为对应图谱专用
    ├── philosophy_build.py
    ├── philosophy_verify.py
    ├── star_rail_build.py
    └── calligraphy_build.py
```

- `frontend/shared/` 只放多张图共用的文件，文件名说明作用而不是某一张图；图谱独有的前端文件放进 `frontend/<图谱>/`，并以 `philosophy-`、`star-rail-`、`calligraphy-` 开头。三张图的专属样式分别集中在各自的 `<图谱>-theme.css`，在共用样式之后加载；首页不是图谱，它的专属资源集中在 `frontend/home/`。
- `data/` 与 `frontend/` 分层：`*-source.txt`、`*.json` 是人工维护或冻结的数据源；`*-atlas.js` 是构建产物；`*.js` 数据文件只负责给 `window` 赋值（`PHILOSOPHY_ATLAS`、`STAR_RAIL_ATLAS`、`CALLIGRAPHY_ATLAS` 以及哲学档案/社区数据），前端脚本只读取这些数据并在画布上渲染，不反向写入数据目录。
- 数据流为：`data/<图谱>/*-source*` → `tools/<图谱>_*.py` → `data/<图谱>/*-atlas.js` → 根目录页面 → `frontend/` 脚本与样式。`tools/` 用下划线连接图谱名，保证 Python 可以直接 import；网页资源与数据用连字符。

本地预览时，可打开 `index.html` 或在仓库根目录运行 `python3 -m http.server 8000`。离线打开时保留 `frontend/` 与 `data/` 两个目录及根目录页面。

## 共用组件

三张图都使用 `frontend/shared/graph-base.css` 和 `frontend/shared/graph-canvas.js`。`mountAtlas` 接收当前视图状态、节点和连线、筛选与选中回调，共用画布缩放、拖动、标签避让、悬停提示、局部视图和 PNG 导出。`frontend/philosophy/philosophy-graph.js` 实现哲学史的筛选、指标与人物档案；星穹铁道与书法则共用 `frontend/shared/relation-explorer.js` 实现关系筛选和档案。

## 中国书法传承图谱

收录 358 位人物和 268 件作品。主图中 302 位人物和 21 件作品由 473 条关系连成一个网络。247 件只关联一人的作品列入相应档案，另有 56 位人物仅供检索。师承与取法视图包含 242 位人物、317 条关系。亲属、论书、鉴赏与风格评析均不计入直接传承。新增史料主要出自[《书史会要》及补遗](https://zh.wikisource.org/zh-hans/書史㑹要_%28四庫全書本%29/全覽)，保留传称与品评的区别。可直接查看[兰亭序](https://tulongzikun.github.io/information_webs/calligraphy-history.html?node=兰亭序)与[多宝塔碑](https://tulongzikun.github.io/information_webs/calligraphy-history.html?node=多宝塔碑)。圆点表示人物，方形表示作品。摹本、拓本和题跋记在关系说明里，点击「只看师承与取法」可隐藏作品和其他类型的关系。传称和评析以虚线标记。介数按图上保留的无向关系计算，直接传承只计人物间的师承和取法出边。部分人物仅有作品著录，未找到取法证据，排名仅供探索。

跨代取法按直接师承或取法者的不同年代标签统计，排除与本人相同的时期。

编辑 `data/calligraphy/calligraphy-source.txt` 内的节点、关系和来源表，安装 Graphviz（含 sfdp）后运行 `python3 tools/calligraphy_build.py` 生成 `data/calligraphy/calligraphy-atlas.js`。页面与星穹铁道共用 `frontend/shared/relation-explorer.css` 和 `frontend/shared/relation-explorer.js`。

## 星穹铁道人物关系图

收录 117 个人物节点、18 位星神、310 条关系。可直接查看[二相乐园](https://tulongzikun.github.io/information_webs/star-rail.html?group=二相乐园)、[背景人物与往事](https://tulongzikun.github.io/information_webs/star-rail.html?group=背景人物与往事)或[星神](https://tulongzikun.github.io/information_webs/star-rail.html?group=星神)。分组视图保留跨组关系，左侧索引只列组内成员。星形节点支持按命途搜索。「命途」包括信仰、传承和剧情关联，「神迹」包括瞥视、赐能与令使身份。另参考 [BWIKI 星神](https://wiki.biligame.com/sr/星神)和[二相乐园](https://wiki.biligame.com/sr/二相乐园)。内容由剧情和角色故事整理，参考[官方角色介绍](https://hsr.hoyoverse.com/zh-tw/character)、[BWIKI 人物](https://wiki.biligame.com/sr/过场提示/人物)及[角色列表](https://zh.wikipedia.org/wiki/崩坏：星穹铁道角色列表)。非官方作品，未收录所有人物和剧情，亦未逐条核验。点选人物可查看关联事件，关系圈只显示本人和直接相关者。

修改 `data/star-rail/star-rail-source.txt` 后运行 `python3 tools/star_rail_build.py`，一并提交生成的 `data/star-rail/star-rail-atlas.js`。该命令只依赖 Python 标准库。分组行指定阵营或剧情地区、颜色、坐标与半径。人物行使用竖线分隔显示名、检索别名、简介，星神行追加命途作为第四列并在外圈排列。关系行依次填写两个人物名、类别和说明，用空格分隔。同一对只保留一条代表性关系，按无向图计算介数。颜色代表编辑分组，人物大小仅反映本图的连接结构。

## 哲学史图谱数据与构建

- data/philosophy/philosophy-source.json 保留原版的 234 位人物、478 条关系和独立的百科对照表。人物属性和分期优先沿用原版。
- data/philosophy/philosophy-expansion.json 保存 2026-12-17 采集整理的扩展快照。people 只保存新增人物，以 Wikidata QID 或本地 D 编号为键，每行依次为英文名、中文名、英文维基标题、出生年、去世年和流派数组。mapping 将已匹配的人物映射到原版 ID，直接复用原版档案。links 每行保存来源、后继者及来源代码列表。
- tools/philosophy_expand.py 合并人物和影响边，执行 Louvain 社区划分及 Graphviz sfdp 布局。tools/philosophy_build.py 离线计算全部指标，生成 data/philosophy/philosophy-atlas.js。前端还会读取 data/philosophy/philosophy-profiles.js 和 data/philosophy/philosophy-communities.js。frontend/home/home-preview.js 绘制首页预览，frontend/philosophy/philosophy-graph.js 负责浏览、筛选及导出。
- 在已安装 Graphviz（含 sfdp）的环境下依次运行下列命令。当前构建使用 Python 3.12、NetworkX 3.7 和 Graphviz 2.42.4。更换版本或数据可能改变社区编号和布局。构建直接使用仓库内的快照，无需联网。

```sh
python3 -m pip install networkx==3.7
python3 tools/philosophy_build.py
python3 tools/philosophy_verify.py
```

## 采集口径

[Wikidata](https://www.wikidata.org/wiki/Property:P737)（CC0）使用 [查询服务](https://query.wikidata.org/)，两端均直接列明职业为哲学家。P737 表示受谁影响，保存为 a → b。

```sparql
SELECT DISTINCT ?a ?b WHERE {
  ?b wdt:P106 wd:Q4964182; wdt:P737 ?a.
  ?a wdt:P106 wd:Q4964182.
}
```

[DBpedia](https://dbpedia.org/sparql) 分别查询两个方向。两端均要求为 Philosopher，收录规则比 Simon Raper 2012 年文章中的查询更严格。

```sparql
SELECT DISTINCT ?a ?b WHERE {
  ?a a dbo:Philosopher. ?b a dbo:Philosopher.
  { ?a dbo:influenced ?b } UNION { ?b dbo:influencedBy ?a }
}
```

人物补充使用 DBpedia owl:sameAs 查候选 QID，再按 Wikidata 的英文维基 sitelink 与 DBpedia 标题匹配，无法匹配的保留本地编号。抓取中英文标签、P569、P570 和 P135，缺少中文时展示英文，出生年份冲突或不明时留空。原版通过百科标题、姓名和人工别名匹配。去掉明显拼接损坏的标题及自环。重名、别名、来源错误和重复身份仍可能存在。对照表保留原始 139 个匹配，新增按英文姓名精确匹配 65 条，仅作参考。

| 代码 | 来源 | 合并前保留的影响关系 |
|---|---|---:|
| web | The Philosophy Web | 410 |
| wd | Wikidata P737 | 2726 |
| db | DBpedia influenced | 449 |
| db2 | DBpedia influencedBy | 1634 |

同方向的影响关系只计一次，保留全部来源代码。批判和回应沿用原图，不计入网络指标。来源重合不等于独立史料相互印证。不同于原始历史图，当前版本仅代表此次知识库快照。

## 指标与筛选

最低连接数按全图入度和出度之和一次筛选，不递归剥离。页面筛选不重算排名。时间轴略去生年未知者，新增人物没有追溯原版的时期标签。

介数中心性用无向影响图的归一化 Brandes 算法，同长最短路径按比例分摊。反向 PageRank 阻尼为 0.85。社区采用无向、无权 Louvain，分辨率 1，随机种子 42。孤立点不分组，社区编号按规模排列，社区名称旁的人物为组内总度数最高者。社区可能只是独立的小连通分量。

两种熵均用直接后继者的 Shannon 熵，单位为比特。流派熵只计有标签的人，每人一票，按逗号拆分标签并均分；社区熵每人只计一个社区。无样本时为 null。原始 school 与新增 P135 的词表不同，未做同义词归并，标签覆盖、粒度和样本量都会影响结果。社区也依赖选用的网络与算法，不能直接等同哲学流派。

## 署名与许可

- [The Philosophy Web](https://github.com/MichaelMillerman/philosophyweb) 原始数据的 MIT 许可全文见图谱「数据与方法」。
- [DBpedia 和维基百科贡献者](https://www.dbpedia.org/imprint/)，提取、清洗并合并的扩展关系数据按 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) 分享。Wikidata 原始结构化数据为 CC0。
- 百科对照表沿用原版的 [Rollin 与 Lages（2025）表 2](https://doi.org/10.1140/epjds/s13688-025-00570-w)。
