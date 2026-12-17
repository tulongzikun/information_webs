"""Rebuild the offline browser payload with NetworkX and Graphviz."""
import json
from expand import merge, communities, layout
from collections import Counter, deque
from math import log2
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / 'data'


def betweenness(graph):
    """Brandes on an unweighted, undirected graph, counting ordered pairs."""
    scores = dict.fromkeys(graph, 0.)
    for root in graph:
        order, queue = [], deque([root])
        parents = {v: [] for v in graph}
        dist, paths = {root: 0}, Counter({root: 1})
        while queue:
            v = queue.popleft()
            order.append(v)
            for w in sorted(graph[v]):
                if w not in dist:
                    dist[w] = dist[v] + 1
                    queue.append(w)
                if dist[w] == dist[v] + 1:
                    paths[w] += paths[v]
                    parents[w].append(v)
        dep = Counter()
        for w in reversed(order):
            for v in parents[w]:
                dep[v] += paths[v] / paths[w] * (1 + dep[w])
            if w != root:
                scores[w] += dep[w]
    size = len(graph)
    scale = (size - 1) * (size - 2) if size > 2 else 1
    return {v: round(s / scale, 10) for v, s in scores.items()}


def pagerank(incoming):
    size = len(incoming)
    rank = dict.fromkeys(incoming, 1 / size)
    for _ in range(500):
        dangling = sum(rank[v] for v in incoming if not incoming[v])
        new = dict.fromkeys(incoming, (.15 + .85 * dangling) / size)
        for v, sources in incoming.items():
            for w in sorted(sources):
                new[w] += .85 * rank[v] / len(sources)
        if sum(abs(new[v] - rank[v]) for v in rank) < 1e-13:
            return new
        rank = new
    raise ValueError('PageRank did not converge')


def diversity(schools):
    weights = Counter()
    count = 0
    for school in schools:
        labels = sorted({x.strip() for x in (school or '').split(',') if x.strip()})
        if labels:
            count += 1
            for label in labels:
                weights[label] += 1 / len(labels)
    shares = {k: w / count for k, w in weights.most_common()}
    entropy = sum(-p * log2(p) for p in shares.values()) if count else None
    return dict(entropy=round(entropy, 10) if count else None,
                schoolSample=count, schoolShares=shares)


def build(data):
    nodes = {n['id']: n for n in data['nodes']}
    if not nodes or len(nodes) != len(data['nodes']):
        raise ValueError('Missing nodes or duplicate IDs')
    inc, out = ({v: set() for v in nodes} for _ in range(2))
    for a, b, kind in data['edges']:
        if a not in nodes or b not in nodes or kind not in ('i','c','r'):
            raise ValueError((a, b, kind))
        if kind == 'i' and a != b:
            inc[b].add(a)
            out[a].add(b)
    bridge = betweenness({v: inc[v] | out[v] for v in nodes})
    groups = communities({v:inc[v] | out[v] for v in nodes})
    pr = pagerank(inc)
    for v, n in nodes.items():
        mix = diversity(str(groups[w]) for w in sorted(out[v]) if w in groups)
        n.update(community=groups.get(v), communityEntropy=mix['entropy'],
                 communityShares=mix['schoolShares'])
        n.update(inDegree=len(inc[v]), outDegree=len(out[v]),
                 degree=len(inc[v])+len(out[v]), bridge=bridge[v],
                 pagerank=round(pr[v], 10),
                 **diversity(nodes[w].get('school') for w in sorted(out[v])))
    return data


if __name__ == '__main__':
    atlas = build(merge(json.loads((DATA / 'source.json').read_text(encoding='utf8'))))
    layout(atlas)
    payload = json.dumps(atlas, ensure_ascii=False, separators=(',', ':'))
    (DATA / 'atlas.js').write_text('window.ATLAS=' + payload + ';\n', encoding='utf8')
