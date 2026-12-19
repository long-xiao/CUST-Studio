"""Render the limited Markdown used in this README, offline."""
from pathlib import Path
import re,html
root=Path(__file__).resolve().parent
def inline(s):
    s=html.escape(s)
    s=re.sub(r'!\[(.*?)\]\((.*?)\)',r'<img alt="\1" src="\2">',s)
    s=re.sub(r'\[(.*?)\]\((.*?)\)',r'<a href="\2">\1</a>',s)
    s=re.sub(r'\*\*(.*?)\*\*',r'<strong>\1</strong>',s)
    return re.sub(r'`([^`]+)`',r'<code>\1</code>',s)
out=['''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CUST Studio · 使用与开发指南</title><style>
body{margin:0;color:#142641;font:16px/1.85 "Microsoft YaHei UI",sans-serif;background:#f1f5fc}main{max-width:970px;margin:auto;background:white;padding:clamp(16px,5vw,64px);overflow-wrap:anywhere}h1{background:#0d192f;color:#6cead4;padding:38px 28px;font-size:clamp(24px,4vw,36px);line-height:1.35;border-radius:14px}h2{margin-top:2.2em;border-top:1px solid #dce4f5;padding-top:20px}h3{color:#224be6}img{width:100%;border:1px solid #c9d6eb;border-radius:10px}table{border-collapse:collapse;width:100%;font-size:15px}th,td{border:1px solid #d6e0ec;padding:9px;text-align:left}th{background:#f0f5ff}code,pre{font:14px/1.65 Consolas,monospace;background:#edf3ff;padding:3px}pre{background:#10213b;color:#c7f8ef;padding:20px;border-radius:10px;overflow:auto}a{color:#204ddd}blockquote{border-left:4px solid #2764ff;margin:20px 0;background:#f3f7fe;padding:16px} </style><main>''']
mode=''
for s in (root/'README.md').read_text(encoding='utf8').splitlines():
    if mode=='pre':
        if s.startswith('```'):out.append('</pre>');mode=''
        else:out.append(html.escape(s))
        continue
    if s.startswith('|'):
        if not mode:out.append('<table>');mode='table';tag='th'
        if not s.startswith('|---'):
            out.append('<tr>'+''.join('<'+tag+'>'+inline(x.strip())+'</'+tag+'>' for x in s.strip('|').split('|'))+'</tr>');tag='td'
        continue
    if mode=='table':out.append('</table>');mode=''
    if s.startswith('- '):
        if not mode:out.append('<ul>');mode='ul'
        out.append('<li>'+inline(s[2:])+'</li>');continue
    if mode=='ul':out.append('</ul>');mode=''
    if s.startswith('```'):out.append('<pre>');mode='pre';continue
    if not s:continue
    if s.startswith('#'):tag='h'+str(len(s)-len(s.lstrip('#')));s=s.lstrip('# ')
    elif s.startswith('> '):tag='blockquote';s=s[2:]
    else:tag='p'
    out.append('<'+tag+'>'+inline(s)+'</'+tag+'>')
(root/'README.html').write_text('\n'.join(out)+'</main></html>',encoding='utf8')
