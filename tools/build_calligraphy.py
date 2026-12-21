"""Build the curated calligraphy graph. Coordinates are editorial."""
import json
from pathlib import Path
from centrality import betweenness

data=Path(__file__).resolve().parents[1]/'data'
refs,people,links=(part.splitlines()[1:] for part in (data/'calligraphy.txt').read_text(encoding='utf8').strip().split('\n\n'))
sources={}
for line in refs:
    key,desc=line.split(' ',1)
    sources[key]=desc.rsplit(' ',1)
groups = dict(汉魏两晋='#edbb75',隋唐五代='#7fcfc4',宋元='#abbdf8',明清='#e9a3ac',作品='#f08060',版本='#c4acde')
colors = dict(师承='#7be0bd',取法='#efc36c',创作='#fa8974',临摹='#93c1ff',传拓='#c6a8fa',题藏='#c9d69b',传称='#ed94cc',评析='#6cd1e6')
nodes = {}
edges = []
adj = {}
for line in people:
    if line.startswith('@'):
        group=line[1:]
        continue
    key,x,y,name,bio=line.split(' ',4)
    assert key not in nodes
    nodes[key]=dict(id=key,zh=key,x=int(x),y=int(y),name=name,bio=bio,community=group)
    adj[key]=set()

for line in links:
    a,b,t,ref,note=line.split(' ',4)
    assert a!=b and b not in adj[a] and t in colors and ref in sources,line
    adj[a].add(b)
    adj[b].add(a)
    edges.append([a,b,t,note,ref])
scores=betweenness(adj)
for key,n in nodes.items():
    assert adj[key],key
    learners=[b for a,b,t,*_ in edges if a==key and t in ('师承','取法')]
    periods={nodes[b]['name'].split('·')[0] for b in learners}
    periods.discard(n['name'].split('·')[0])
    n.update(pupils=len(learners),periods=len(periods))
    n.update(bridge=scores[key],degree=len(adj[key]))
payload=dict(nodes=list(nodes.values()),edges=edges,groups=groups,colors=colors,
             sources={e[4]:sources[e[4]] for e in edges})
path=Path(__file__).resolve().parents[1]/'data/calligraphy.js'
path.write_text('window.INK='+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
print(len(nodes),len(edges),len(payload['sources']))
