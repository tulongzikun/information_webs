# 知识图谱集

[通过 GitHub Pages 在线预览知识图谱集](https://tulongzikun.github.io/information_webs/)，点击「进入图谱」即可浏览哲学史网络图谱。

本地预览时，可打开 `index.html` 或在仓库根目录运行 `python3 -m http.server 8000`。离线打开时保留 data 目录和两个页面对应的脚本。

## 数据与构建

- data/source.json 保留原版的 234 位人物、478 条关系和独立的百科对照表。人物属性和分期优先沿用原版。
- data/expansion.json 保存 2026-12-17 采集整理的扩展快照。people 以 Wikidata QID 或本地 D 编号为键，每行依次为英文名、中文名、英文维基标题、出生年、去世年和流派数组。mapping 将已匹配的人物映射到原版 ID。links 每行保存来源、后继者及来源代码列表。
- tools/expand.py 合并人物和影响边，执行 Louvain 社区划分及 Graphviz sfdp 布局。tools/build.py 离线计算全部指标，生成 data/atlas.js。前端只读取这个数据文件。home.js 绘制预览，graph.js 负责浏览、筛选及导出。
- 在已安装 Graphviz（含 sfdp）的环境下依次运行下列命令。当前构建使用 Python 3.12、NetworkX 3.7 和 Graphviz 2.42.4。更换版本或数据可能改变社区编号和布局。构建直接使用仓库内的快照，无需联网。

```sh
python3 -m pip install networkx==3.7
python3 tools/build.py
python3 tools/verify.py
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
