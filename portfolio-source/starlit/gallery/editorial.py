"""Small accessibility and narrow-screen refinements to the original portfolio pages.

The template owns the Wiki subject list, RSS controls, About timeline, and styles
in both colour modes. Keep the original page components and route state intact.
"""
CSS = b"""<style id="cm-original-page-refinements">
.wiki-index-page .wiki-subject-group { min-width: 0; }
.wiki-index-page .wiki-subject-group button:focus-visible,
.wiki-index-page .wiki-readme-toggle:focus-visible {
  outline: 2px solid currentColor; outline-offset: 3px;
}
.rss-page .rss-feed-surface code { overflow-wrap: anywhere; }
.about-archive .about-section-body { min-width: 0; }
@media (max-width: 600px) {
  .wiki-index-page .wiki-subject-group :is(a,button) { overflow-wrap: anywhere; }
  .about-archive .education-description { overflow-wrap: break-word; }
}
</style>"""

def editorial(page: bytes) -> bytes:
    if b'cm-original-page-refinements' in page:
        return page
    assert b'</head>' in page
    return page.replace(b'</head>', CSS + b'</head>', 1)

apply = editorial

# Modules are live decoration only. RSS and Wiki original controls and the original
# About timeline remain the single sources of page content and interaction.
from pathlib import Path
_base=Path(__file__).resolve().parent
def apply(page: bytes) -> bytes:
    page=editorial(page)
    if b'cm-editorial-motion-suite' in page:return page
    css='\n'.join((_base/name).read_text() for name in ['editorial_shared.css','wiki_art.css','rss_art.css','about_art.css'])
    code='\n;\n'.join((_base/name).read_text() for name in ['wiki_art.js','rss_art.js','about_art.js','editorial_runtime.js'])
    assert '</style' not in css.lower() and '</script' not in code.lower()
    page=page.replace(b'</head>',('<style id="cm-editorial-motion-suite">'+css+'</style></head>').encode(),1)
    end=page.rfind(b'</body>');assert end!=-1
    return page[:end]+('<script id="cm-editorial-runtime">'+code+'</script>').encode()+page[end:]
