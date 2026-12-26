"""Le texte à envoyer pour une voix et des films : python3 grouper.py yusuf 1 2 3"""
import sys, os
L = [l.rstrip('\n').split(' | ') for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scenario.txt'), encoding='utf8') if l.strip() and l[0] != '#']
q, films = sys.argv[1], [int(x) for x in sys.argv[2:]]; T = [l for l in L if l[1] == q and (not films or int(l[0].split('.')[0]) in films)]
print('\n\n'.join(l[2] for l in T)); print('----', len(T), 'répliques', len('\n\n'.join(l[2] for l in T)), 'caractères', ' '.join(l[0] for l in T), file=sys.stderr)
