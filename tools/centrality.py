from collections import Counter, deque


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


