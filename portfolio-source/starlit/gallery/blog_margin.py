"""Align the Blog exhibit and photo index with the portfolio's editorial gutters."""
CSS = b"""<style id="cm-blog-layout">
/* .site-shell supplies the original 1600px width limit. The Blog index and
   About already use --page-gutter through .editorial-wrap and .page-intro. */
.tr-shell.vesper-wrap,
.tr-shell.ta-shell { max-width:none; padding-inline:var(--page-gutter); }
.tr-shell.vesper-wrap { padding-block:0 18px; }
.vesper-wrap .ta-entry { margin:0; padding:0; }
.tr-shell .ta-entry > a:first-child { padding-inline-start:0; }
.vesper-frame {
  display:block; width:100%; min-height:320px; border:0; background:#19171c;
  height:calc(100vh - var(--preview-header-height) - 46px);
  height:calc(100dvh - var(--preview-header-height) - 46px);
}
.vesper-meta {
  display:flex; justify-content:space-between; align-items:center;
  padding:14px 0; font:12px system-ui; color:var(--ed-muted);
}
@media(max-width:620px) {
  .tr-shell .ta-entry span,.vesper-meta span { display:none; }
  .tr-shell .ta-entry { gap:16px; }
  .tr-shell .ta-entry a { font-size:13px; white-space:nowrap; }
}
</style>"""

def apply(page: bytes)->bytes:
    assert b'cm-blog-layout' not in page and b'</head>' in page
    return page.replace(b'</head>',CSS + b'</head>',1)
