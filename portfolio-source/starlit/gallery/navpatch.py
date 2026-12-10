"""Restore the original header layout and reduce only the bar's height by 40%."""
CSS="""<style id="colophon-nav">
:root{--studio-height:60px;--preview-header-height:var(--studio-height)}
:root .site-shell>.studio-header{height:var(--studio-height)}
@media(max-width:999px){:root{--studio-height:48px}}
</style>"""
def apply(page):
 assert b'colophon-nav' not in page and b'</head>' in page
 return page.replace(b'</head>',CSS.encode()+b'</head>',1)
