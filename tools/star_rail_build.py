"""Build a static payload from the curated cast and undirected links."""
import json
from pathlib import Path
from math import cos, sin, sqrt, tau
from collections import Counter
from graph_metrics import betweenness

root = Path(__file__).resolve().parents[1] / 'data' / 'star-rail'
groups, nodes, edges, adj = {}, {}, [], {}
colors = dict(同伴='#73deca',亲友='#ff98bd',师承='#eac16b',职务='#89bbff',对立='#ff815e',往事='#afa0ff',命途='#ffe797',神迹='#52e4ff')
lines=(root/'star-rail-source.txt').read_text(encoding='utf8').splitlines()
sizes=Counter()
for line in lines:
    if line.startswith('@'):
        group=line[1:].split('|')[0]
    elif '|' in line and not line.startswith('#'):
        sizes[group]+=1
for line in lines:
    if not line or line.startswith('#'):
        continue
    if line.startswith('@'):
        group, color, center, size = line[1:].split('|')
        cx, cy = map(int,center.split(','))
        groups[group] = color
        i = 0
    elif '|' in line:
        name, aliases, bio, *path = line.split('|')
        assert len(path) == int(group == '星神'), line
        assert name not in nodes
        r = int(size)*sqrt(i/max(1,sizes[group]-1))
        a = i*2.39996
        if path:
            r = int(size)
            a = tau * (i/sizes[group] - .25)
        nodes[name] = dict(id=name, zh=name, name=aliases, community=group, bio=bio,
                           x=round(cx+r*cos(a)),y=round(cy+r*sin(a)))
        if path:
            nodes[name]['path'] = path[0]
        adj[name] = set()
        i += 1
    else:
        a,b,t,note = line.split(' ',3)
        assert a != b and b not in adj[a] and t in colors and note,line
        adj[a].add(b)
        adj[b].add(a)
        edges.append([a,b,t,note])
scores = betweenness(adj)
for k,n in nodes.items():
    assert adj[k],k
    n.update(bridge=scores[k],degree=len(adj[k]))
payload=dict(groups=groups,colors=colors,nodes=list(nodes.values()),edges=edges)
(root/'star-rail-atlas.js').write_text('window.STAR_RAIL_ATLAS='+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
print(len(nodes),len(edges))
