# Builds ../film.html from film.template.html, embedding the CC0 sound clips as base64 so the film works offline.
import base64, json, pathlib
here = pathlib.Path(__file__).parent
sounds = {p.stem: base64.b64encode(p.read_bytes()).decode() for p in sorted((here / 'sounds').glob('*.mp3'))}
html = (here / 'film.template.html').read_text().replace('__SOUNDS__', json.dumps(sounds))
(here.parent / 'film.html').write_text(html)
print('film.html', len(html) // 1024, 'KB')
