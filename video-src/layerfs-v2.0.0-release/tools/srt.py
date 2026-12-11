# Writes the SRT. With vo/narration.json present the subtitles are the spoken words (each line's "sub", timed to its audio);
# Also writes src/subs.js, the same cues for the burned-in subtitles.
# otherwise they come from the CAPS list in src/hud.js (colour marks stripped). Usage: python3 tools/srt.py out.srt
import re, sys, json, pathlib
HERE = pathlib.Path(__file__).parent.parent
ts = lambda t: '%02d:%02d:%02d,%03d' % (t // 3600, t % 3600 // 60, int(t % 60), round(t * 1000) % 1000)
cues = []
NARR = HERE / 'vo/narration.json'
if NARR.exists():
    def wrap(s, w=42):   # at most two lines per cue; longer lines split at sentence ends (or a comma) into several cues
        out, cur = [], ''
        for word in s.split():
            if cur and len(cur) + 1 + len(word) > w: out.append(cur); cur = word
            else: cur = (cur + ' ' + word).strip()
        return out + [cur]
    def lines2(x, w=42):   # a cue on at most two lines, broken where it reads best: a sentence end, then a comma or colon, then the most even space
        if len(x) <= w: return [x]
        best = None
        for m in re.finditer(r'(?<=[.?!])\s|(?<=[,:])\s|\s', x):
            a, b = x[:m.start()], x[m.end():]
            if len(a) > w or len(b) > w: continue
            rank = 0 if a[-1] in '.?!' else 1 if a[-1] in ',:' else 2
            key = (rank, abs(len(a) - len(b)))
            if best is None or key < best[0]: best = (key, [a, b])
        return best[1] if best else wrap(x)
    for l in sorted(json.load(open(NARR)), key=lambda l: l['t']):
        parts = []
        for sent in re.split(r'(?<=[.?!])\s+', l['sub']):   # a sentence too long for two lines splits at its most central comma
            while len(wrap(sent)) > 2 and ', ' in sent:
                cs = [m.end() for m in re.finditer(', ', sent)]; k = min(cs, key=lambda c: abs(c - len(sent) / 2))
                parts.append(sent[:k].strip()); sent = sent[k:]
            parts.append(sent)
        groups, g = [], ''
        for p in parts:
            if g and len(wrap(g + ' ' + p)) > 2: groups.append(g); g = p
            else: g = (g + ' ' + p).strip()
        groups.append(g)
        n = sum(len(x) for x in groups); t = l['t']
        for x in groups:
            d = (l['end'] - l['t']) * len(x) / n; cues.append((t, t + d, '\n'.join(lines2(x)))); t += d
else:
    body = (HERE / 'src/hud.js').read_text().split('export const CAPS = [', 1)[1].split('\n];', 1)[0]
    plain = lambda s: re.sub(r'\{[bogr]:([^}]*)\}', r'\1', s).replace('’', "'")
    for m in re.finditer(r"\[([\d.]+),\s*([\d.]+),\s*'[^']*',\s*'([^']*)'(?:,\s*'([^']*)')?\]", body):
        cues.append((float(m[1]), float(m[2]), '\n'.join([plain(m[3])] + ([plain(m[4])] if m[4] else []))))
out = '\n'.join(f'{i}\n{ts(a)} --> {ts(b)}\n{txt}\n' for i, (a, b, txt) in enumerate(cues, 1))
pathlib.Path(sys.argv[1]).write_text(out); print(len(cues), 'cues →', sys.argv[1])
# the same cues for the burned-in subtitles (src/hud.js draws them)
(HERE / 'src/subs.js').write_text("// Burned-in subtitles, written by tools/srt.py with the .srt (same timing and line breaks). [t0, t1, line1, line2?]\nexport const SUBS = "
    + json.dumps([[round(a, 3), round(b, 3)] + txt.split('\n') for a, b, txt in cues], ensure_ascii=False) + ";\n")
