"""Validate full-website PDF content and source provenance."""
from pathlib import Path
from hashlib import sha256
import json
import unicodedata
from pypdf import PdfReader

root = Path(__file__).resolve().parent.parent / 'site' / 'assets' / 'pdf'
manifest = json.loads((root / 'manifest.json').read_text(encoding='utf-8'))
source_files = {'index.html','image-sources.html','app.js','design.css','research-content.js','assets/jialei-liu.png',
                'assets/selfos-preview.png','assets/agent-team-preview.png','assets/inbox-butler-preview.png','assets/project-previews.json','assets/sap-dcom-ai-speaker-20260611.png'}
assert set(manifest['sourceSha256']) == source_files, 'Incomplete source manifest'
for file, digest in manifest['sourceSha256'].items():
    assert sha256((root.parent.parent / file).read_bytes()).hexdigest() == digest, 'Stale source: ' + file
assert {pdf['file'] for pdf in manifest['pdfs']} == {'Jialei-Liu-Website-CN.pdf','Jialei-Liu-Website-EN.pdf'}
for pdf in manifest['pdfs']:
    assert sha256((root / pdf['file']).read_bytes()).hexdigest() == pdf['sha256'], 'PDF digest mismatch'
required = ['SAP Labs China','OpenText','SelfOS','Agent Team Manager','InboxButler',
            'MemAnno','RSI','ECA','Error Message Interpret Solution','jialei.liu@foxmail.com','jialei.liu.sh@gmail.com']
for language in ('CN','EN'):
    reader = PdfReader(root / ('Jialei-Liu-Website-' + language + '.pdf'))
    assert len(reader.pages) >= 2, 'Full website PDF is incomplete: ' + language
    text = ''.join(page.extract_text() or '' for page in reader.pages)
    # CJK fonts may map a glyph to its Unicode compatibility equivalent.
    # Normalize those equivalents and extractor-added whitespace, not content.
    compact = ''.join(unicodedata.normalize('NFKC', text).split())
    assert all(''.join(value.split()) in compact for value in required), 'Required content missing: ' + language
    if not ('尚未显示' in compact if language == 'CN' else 'havenotshown' in compact):
        print('Research-limit extraction diagnostic:', language, repr(text[-2400:]))
        raise AssertionError('Research limitation missing')
    assert 'JavaScript' in compact and 'Rust' in compact and 'Python' in compact
    images = set()
    for page in reader.pages:
        resources = page.get('/Resources', {}).get_object()
        xobjects = resources.get('/XObject')
        if xobjects:
            for reference in xobjects.get_object().values():
                if reference.get_object().get('/Subtype') == '/Image':
                    images.add((reference.idnum, reference.generation))
        for annotation in page.get('/Annots', []):
            action = annotation.get_object().get('/A', {})
            assert '127.0.0.1' not in str(action) and 'localhost' not in str(action), 'Private build URL in PDF'
    assert len(images) >= 4, 'Portrait or project images missing: ' + language
print('Both full-website PDFs preserve content, research limits, images and public links.')
