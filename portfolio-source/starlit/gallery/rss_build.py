"""Generate the production RSS file using the site's own public articles."""
from __future__ import annotations

import json
from datetime import date, datetime, time, timedelta, timezone
from email.utils import format_datetime
from pathlib import Path
from urllib.parse import quote, urlsplit
import xml.etree.ElementTree as ET

BOND_ORIGIN = "https://chenmuqingtongyan.bond"
OLD_FEED = b"https://chenmuqingtongyan.vercel.app/feed.xml"
ATOM = "http://www.w3.org/2005/Atom"
CHINA = timezone(timedelta(hours=8))
POSTS_MARKER = b"<script>window.previewPosts="

def public_posts(html: bytes) -> list[dict]:
    if html.count(POSTS_MARKER) != 1:
        raise ValueError("Expected one original public blog data script")
    start = html.index(POSTS_MARKER) + len(POSTS_MARKER)
    end = html.index(b"</script>", start)
    data, _ = json.JSONDecoder().raw_decode(html[start:end].decode("utf-8"))
    result, seen = [], set()
    for post in data:
        if post.get("draft") is not False:
            continue
        if not all(isinstance(post.get(k), str) and post[k].strip()
                   for k in ("slug", "title", "date", "summary")):
            raise ValueError("A public article is missing its URL, title, date or summary")
        slug = post["slug"]
        if slug in seen:
            raise ValueError("Duplicate public post URL: "+slug)
        seen.add(slug)
        date.fromisoformat(post["date"])
        result.append(post)
    if not result:
        raise ValueError("There are no public articles")
    return sorted(result, key=lambda p:p["date"], reverse=True)

def _date(value: str) -> str:
    # Only a calendar date exists in the source. Use midnight in the editorial
    # timezone to supply the time that the RSS date format requires.
    return format_datetime(datetime.combine(date.fromisoformat(value), time.min, CHINA))

def _feed(posts: list[dict], origin: str) -> bytes:
    ET.register_namespace("atom", ATOM)
    channel = ET.Element("channel")
    rss = ET.Element("rss", {"version":"2.0"})
    rss.append(channel)
    def node(parent, tag, value):
        el = ET.SubElement(parent,tag)
        el.text=value
        return el
    node(channel,"title","陈沐 · Blog")
    node(channel,"link",origin+"/#/blog")
    node(channel,"description","陈沐的博客文章与随笔。")
    node(channel,"language","zh-CN")
    ET.SubElement(channel,"{"+ATOM+"}link",{"href":origin+"/feed.xml","rel":"self","type":"application/rss+xml"})
    for post in posts:
        item = ET.SubElement(channel,"item")
        url=origin+"/#/blog/"+quote(post["slug"], safe="-_.~")
        node(item,"title",post["title"])
        node(item,"link",url)
        node(item,"guid",url).set("isPermaLink","true")
        node(item,"pubDate",_date(post["date"]))
        node(item,"description",post["summary"])
        if post.get("category"):
            node(item,"category",post["category"])
    ET.indent(rss,space="  ")
    return ET.tostring(rss,encoding="utf-8",xml_declaration=True)+b"\n"

def build_feed_and_rebase(html_bytes: bytes, output_root: str | Path,
                          origin: str=BOND_ORIGIN) -> tuple[bytes,int]:
    """Write feed.xml and return HTML with its RSS links rebased, plus item count.

    Applied to unmodified Copper HTML, before externalizing scripts. Other
    back-end fallback origins, outbound links, mail and Wiki authentication
    are preserved. The caller adds an alternate link in the document head.
    """
    origin=origin.rstrip("/")
    domain=urlsplit(origin)
    if domain.scheme!="https" or not domain.netloc or domain.path or domain.query or domain.fragment:
        raise ValueError("Expected a production HTTPS origin, without a path")
    posts=public_posts(html_bytes)
    new_url=(origin+"/feed.xml").encode("ascii")
    if OLD_FEED not in html_bytes:
        if b'Ty='+json.dumps(new_url.decode()).encode() not in html_bytes or html_bytes.count(rb'/^\/feed\.xml(?:[?#]|$)/')!=2:
            raise ValueError("Expected the original or the domain-configured RSS functions")
        html=html_bytes
    else:
        if html_bytes.count(OLD_FEED)!=1:
            raise ValueError("Expected one shared original RSS display / copy / open URL")
        html=html_bytes.replace(OLD_FEED,new_url,1)
        # The two original Link implementations send miscellaneous endpoints to
        # the legacy backend. Move just the feed to our domain, including queries.
        for arg, host in ((b"l",b"Kh"),(b"t",b"rl")):
            pattern=rb"/^\/(files|api|feed.xml|images|status)(\/|$)/.test("+arg+b")?"+host+b"+"+arg
            if html.count(pattern)!=1:
                raise ValueError("Original feed link resolver changed")
            replacement=(rb"/^\/feed\.xml(?:[?#]|$)/.test("+arg+b")?"+json.dumps(origin).encode()+b"+"+arg+b":"
                         + rb"/^\/(files|api|images|status)(\/|$)/.test("+arg+b")?"+host+b"+"+arg)
            html=html.replace(pattern,replacement,1)
    out=Path(output_root)
    out.mkdir(parents=True,exist_ok=True)
    (out/"feed.xml").write_bytes(_feed(posts,origin))
    return html,len(posts)
