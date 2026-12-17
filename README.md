# 知识图谱集

打开 index.html，或在仓库根目录运行 `python3 -m http.server 8000`。两页共享同一份外部数据，离线使用时请保留目录结构。

## 维护数据

1. 编辑 data/source.json。nodes 保存人物、流派、坐标及对照信息，edges 保存 [来源 ID, 目标 ID, 类型]。i 代表影响，c 代表批判，r 代表回应。scoreSource 为独立的百科对照表，未匹配的条目不作为图节点。
2. 运行 `python3 tools/build.py`（Python 3.9 以上，无第三方依赖）。将生成的 data/atlas.js 与源数据一起提交。该文件只包含预计算的数据赋值，便于离线打开。
3. 首页由 home.js 绘制预览，图谱由 graph.js 呈现、筛选和导出。两页均不需要单独维护人数或连线统计。

## 指标

所有指标只使用去重后的直接影响关系，页面筛选不重算。介数中心性在无向图上使用 Brandes 算法，同长最短路径按比例分摊，按全图节点数归一化。反向 PageRank 阻尼系数为 0.85。

后继者流派熵采用 Shannon 熵，单位为比特。每人权重 1，按原始 school 字段中的逗号分隔，标签去重后均分权重。缺失流派的后继者不计；没有有效样本时为 null。标签未经同义词归并，多标签和样本量会影响结果。展开人物档案中的流派分布可核对各标签权重。

## 来源

人物和关系沿用原图谱的 [The Philosophy Web](https://github.com/MichaelMillerman/philosophyweb) 数据，MIT 许可全文见图谱「数据与方法」。百科对照表来自 [Rollin 与 Lages（2025）表 2](https://doi.org/10.1140/epjds/s13688-025-00570-w)。未逐条验证原始关系。
