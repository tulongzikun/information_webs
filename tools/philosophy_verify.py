"""Run after building the philosophy atlas to verify its metrics."""
import json
from math import isclose
from pathlib import Path
from collections import Counter
import networkx as nx
from philosophy_build import diversity

data = Path(__file__).resolve().parents[1] / 'data' / 'philosophy'
atlas = json.loads((data/'philosophy-atlas.js').read_text(encoding='utf8').removeprefix('window.PHILOSOPHY_ATLAS=').strip()[:-1])
seed = json.loads((data/'philosophy-source.json').read_text(encoding='utf8'))
nodes = {n['id']:n for n in atlas['nodes']}
edges = set(map(tuple,atlas['edges']))
assert len(nodes)==len(atlas['nodes']) and len(edges)==len(atlas['edges'])
assert set(map(tuple,seed['edges'])) <= edges
assert all(nodes[n['id']]['name']==n['name'] for n in seed['nodes'])
g = nx.DiGraph()
g.add_nodes_from(nodes)
for a,b,t in edges:
    assert a!=b and a in nodes and b in nodes
    if t=='i':
        assert atlas['sources'][a+'|'+b]
        g.add_edge(a,b)
assert len(atlas['sources'])==g.number_of_edges()
assert isclose(sum(n['pagerank'] for n in nodes.values()),1,abs_tol=1e-7)
assert diversity([])['entropy'] is None
assert diversity(['A','A'])['entropy']==0
assert diversity(['A','B'])['entropy']==1
assert diversity(['A,B','B'])['schoolShares']=={'B':.75,'A':.25}
for v,n in nodes.items():
    assert n['degree']==g.degree(v) and n['outDegree']==g.out_degree(v)
    assert bool(n['community'])==bool(g.degree(v))
    assert n['schoolSample']<=n['outDegree']
    for shares,metric in [('schoolShares','entropy'),('communityShares','communityEntropy')]:
        dist=n[shares]
        assert isclose(sum(dist.values()),1 if dist else 0)
        assert bool(dist)==(n[metric] is not None)
    assert Counter(nodes[x]['community'] for x in g[v])==Counter({int(k):round(p*g.out_degree(v)) for k,p in n['communityShares'].items()})
for v,val in nx.betweenness_centrality(g.to_undirected()).items():
    assert isclose(val,nodes[v]['bridge'],abs_tol=1e-9)
print('Verified',len(nodes),'nodes and',len(edges),'edges')
