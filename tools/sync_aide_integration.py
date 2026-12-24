"""Preserve VERTEX-only integration hooks across the official Aide source mirror."""
from pathlib import Path
import re
import sys

def preserve(target: Path, previous: Path) -> None:
    # Preserve only the known integration scripts, not arbitrary local edits.
    old, new = previous / 'index.html', target / 'index.html'
    if old.is_file() and new.is_file():
        before, after = old.read_text(encoding='utf-8'), new.read_text(encoding='utf-8')
        additions = []
        for script in ('cal', 'dialog'):
            pat = r'<script\s+src=["\']\.\./shared/' + script + r'\.js(?:\?v=\d+)?["\']\s*></script>'
            m = re.search(pat, before)
            if m and not re.search(pat, after):
                additions.append(m.group(0))
        if additions:
            after, n = re.subn(r'<head\b[^>]*>', lambda m: m.group(0) + '\n' + '\n'.join(additions), after, count=1, flags=re.I)
            if n != 1:
                raise ValueError('Aide index has no head to preserve integration hooks')
            new.write_text(after, encoding='utf-8')
    # Never downgrade independently upgraded VERTEX cache-busting versions.
    for rel, asset in (('js/ai-bridge.js', 'ai.js'), ('js/team.js', 'demo.js')):
        old, new = previous / rel, target / rel
        if not (old.is_file() and new.is_file()):
            continue
        pat = re.compile(r'(?<![\w.-])' + re.escape(asset) + r'\?v=(\d+)')
        before, after = old.read_text(encoding='utf-8'), new.read_text(encoding='utf-8')
        versions = [int(x) for x in pat.findall(before)]
        if not versions:
            continue
        floor = max(versions)
        updated = pat.sub(lambda m: asset + '?v=' + str(max(floor, int(m.group(1)))), after)
        if updated != after:
            new.write_text(updated, encoding='utf-8')

if __name__ == '__main__':
    preserve(Path(sys.argv[1]), Path(sys.argv[2]))
