#!/usr/bin/env python3
"""Prefix root-relative HTML paths inside _site/ for GitHub Pages subpath preview."""
import os
import re
import sys

prefix = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else ""
site_dir = sys.argv[2] if len(sys.argv) > 2 else "_site"

if not prefix or prefix == "/":
    sys.exit(0)

# Rewrite href="/...", src="/...", srcset/imagesrcset entries starting with / (not //)
attr_re = re.compile(r'((?:href|src)=["\'])/(?!/)([^"\']*)')
srcset_re = re.compile(r'((?:srcset|imagesrcset)=["\'])([^"\']+)(["\'])')

def fix_srcset(match):
    head, val, tail = match.group(1), match.group(2), match.group(3)
    parts = []
    for item in val.split(","):
        s = item.strip()
        if s.startswith("/") and not s.startswith("//"):
            parts.append(prefix + s)
        else:
            parts.append(s)
    return head + ", ".join(parts) + tail

count = 0
for dp, _, fns in os.walk(site_dir):
    for fn in fns:
        if not fn.endswith(".html"):
            continue
        fp = os.path.join(dp, fn)
        txt = open(fp, encoding="utf-8").read()
        new_txt = attr_re.sub(rf'\1{prefix}/\2', txt)
        new_txt = srcset_re.sub(fix_srcset, new_txt)
        if new_txt != txt:
            open(fp, "w", encoding="utf-8").write(new_txt)
            count += 1

print(f"Prefixed root-relative paths with {prefix} in {count} HTML files under {site_dir}/")
