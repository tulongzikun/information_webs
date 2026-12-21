"""Merge the frozen open-data snapshot, preserving seed identifiers."""
import json
import subprocess
from pathlib import Path
from collections import defaultdict
import networkx as nx

DATA = Path(__file__).resolve().parents[1] / 'data' / 'philosophy'


def merge(data):
    ext = json.loads((DATA / 'philosophy-expansion.json').read_text(encoding='utf8'))
    ids = ext['mapping']
    nodes = {n['id']: n for n in data['nodes']}
    for key, uid in ids.items():
        if key.startswith('Q'):
            nodes[uid]['qid'] = key
    scores = {name:(r,s) for r,s,name in data['scoreSource']}
    for key, (name, zh, wiki, birth, death, schools) in ext['people'].items():
        uid = key
        if uid not in nodes:
            rank,score = scores.get(name,(None,None))
            nodes[uid] = dict(id=uid, name=name, zh=zh or name, wiki=wiki,
                              born=str(birth or ''), died=str(death or ''), year=birth,
                              school=', '.join(schools), era='Additional', nationality='',
                              score=score, rank=rank)
        if key.startswith('Q'):
            nodes[uid]['qid'] = key
    provenance = defaultdict(set)
    for a,b,t in data['edges']:
        if t == 'i':
            provenance[a,b].add('web')
    for a,b,sources in ext['links']:
        a,b = ids.get(a,a),ids.get(b,b)
        if a != b:
            if (a,b) not in provenance:
                data['edges'].append([a,b,'i'])
            provenance[a,b].update(sources)
    data['nodes'] = list(nodes.values())
    data['sources'] = {a+'|'+b:sorted(v) for (a,b),v in provenance.items()}
    data['asof'] = '2026-12-17'
    return data


def communities(graph):
    g = nx.Graph()
    g.add_nodes_from(graph)
    g.add_edges_from((v,w) for v in graph for w in sorted(graph[v]))
    groups = nx.community.louvain_communities(g, seed=42)
    groups.sort(key=lambda group: (-len(group),min(group)))
    return {v:i for i,group in enumerate(groups,1) for v in group if graph[v]}


def layout(data):
    ids = {n['id']:i for i,n in enumerate(data['nodes'])}
    dot = ['strict graph {','node [shape=point,width=0.12];']
    dot.extend(str(i)+';' for i in ids.values())
    dot.extend(f'{ids[a]} -- {ids[b]};' for a,b,t in data['edges'] if t=='i')
    plain = subprocess.run(['sfdp','-Gstart=42','-Goverlap=prism','-Tplain'],
                           input='\n'.join(dot+['}']),text=True,capture_output=True,check=True)
    for line in plain.stdout.splitlines():
        parts = line.split()
        if parts[0]=='graph':
            w,h=map(float,parts[2:4])
        if parts[0]=='node':
            n=data['nodes'][int(parts[1])]
            x,y=map(float,parts[2:4])
            n.update(x=round(760*(x/w-.5),2),y=round(760*(y/h-.5),2))
