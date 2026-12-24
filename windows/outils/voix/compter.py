"""Compte les caractères du scénario : par voix, par film, au total (un caractère dit = un crédit)."""
import sys, collections, os
L = [l.rstrip('\n').split(' | ')[:3] for l in open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scenario.txt'), encoding='utf8') if l.strip() and l[0] != '#']
v, f = collections.Counter(), collections.Counter()
for r, q, t in L: v[q] += len(t) + 2; f[int(r.split('.')[0])] += len(t) + 2
print(len(L), 'répliques,', sum(v.values()), 'caractères'); print(dict(v.most_common())); print({k: f[k] for k in sorted(f)})
