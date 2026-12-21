"""Build the curated calligraphy graph. Layout requires Graphviz."""
import json
import subprocess
from pathlib import Path
from graph_metrics import betweenness

data=Path(__file__).resolve().parents[1]/'data'/'calligraphy'
refs,people,links=(part.splitlines()[1:] for part in (data/'calligraphy-source.txt').read_text(encoding='utf8').strip().split('\n\n'))
sources={}
for line in refs:
    key,desc=line.split(' ',1)
    sources[key]=desc.rsplit(' ',1)
groups = dict(秦汉魏晋='#edbb75',南北朝='#cab4ee',隋唐五代='#7fcfc4',宋金元='#abbdf8',明清='#e9a3ac',作品='#f08060')
colors = dict(师承='#7be0bd',取法='#efc36c',创作='#fa8974',临摹='#93c1ff',传拓='#c6a8fa',题藏='#c9d69b',传称='#ed94cc',评析='#6cd1e6',亲属='#c5a7ff',论书='#ffac95',鉴赏='#a5cc8b')
nodes = {}
edges = []
adj = {}
for line in people:
    if line.startswith('@'):
        group=line[1:]
        continue
    key,name,bio=line.split(' ',2)
    assert key not in nodes
    nodes[key]=dict(id=key,zh=key,name=name,bio=bio,community=group)
    adj[key]=set()

for line in links:
    a,b,t,ref,note=line.split(' ',4)
    assert a!=b and b not in adj[a] and t in colors and ref in sources,line
    adj[a].add(b)
    adj[b].add(a)
    edges.append([a,b,t,note,ref])
# Retain single-person works as sourced catalogue entries, including
# works studied by (rather than authored by) their only linked person.
catalogue=[]
for a,b,t,note,ref in edges:
    if (nodes[a]['community']=='作品') != (nodes[b]['community']=='作品'):
        work,person=(a,b) if nodes[a]['community']=='作品' else (b,a)
        if len(adj[work])==1:
            item=nodes[work]
            nodes[person].setdefault('works',[]).append(
                dict(title=work,name=item['name'],bio=item['bio'],kind=t,note=note,ref=ref))
            adj[person].remove(work)
            adj[work].clear()
            continue
    catalogue.append([a,b,t,note,ref])
edges=catalogue
archive=[]
for key in list(nodes):
    if not adj[key]:
        n=nodes.pop(key)
        del adj[key]
        if n['community']!='作品':
            archive.append(n)

def layout(keys, pairs, prefix=''):
    ids={key:i for i,key in enumerate(keys)}
    dot=['strict graph {','node [shape=point,width=.18];']
    dot.extend(f'{i};' for i in ids.values())
    dot.extend(f'{ids[a]} -- {ids[b]};' for a,b,*_ in pairs)
    result=subprocess.run(['sfdp','-Gstart=42','-Goverlap=prism','-Gpack=12','-Tplain'],
        input='\n'.join(dot+['}']),capture_output=True,check=True,text=True)
    ordered=[nodes[k] for k in keys]
    for line in result.stdout.splitlines():
        fields=line.split()
        if fields[0]=='graph':
            width,height=map(float,fields[2:4])
        if fields[0]=='node':
            x,y=map(float,fields[2:4])
            node=ordered[int(fields[1])]
            node[prefix+'x']=round((x/width-.5)*848,2)
            node[prefix+'y']=round((y/height-.5)*812,2)

layout(nodes,edges)
learning=[(a,b) for a,b,t,*_ in edges if t in ('师承','取法')
          and all(nodes[k]['community']!='作品' for k in (a,b))]
layout(sorted({key for pair in learning for key in pair}),learning,'study')
scores=betweenness(adj)
for key,n in nodes.items():
    assert adj[key],key
    learners=[b for a,b in learning if a==key]
    periods={nodes[b]['name'].split('·')[0] for b in learners}
    periods.discard(n['name'].split('·')[0])
    n.update(pupils=len(learners),periods=len(periods))
    n.update(bridge=scores[key],degree=len(adj[key]))
payload=dict(archive=archive,nodes=list(nodes.values()),edges=edges,groups=groups,colors=colors,
             sources=sources)
path=data/'calligraphy-atlas.js'
path.write_text('window.CALLIGRAPHY_ATLAS='+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
print(len(nodes),len(edges),len(payload['sources']))
