# Puts /tmp/herd.png and /tmp/lead.png, made by bake.mjs, into assets/herd/herd.webp: above, the two side by side; below them, white where the blade can burn.
from PIL import Image
d='assets/herd/'; a=Image.open('/tmp/herd.png').convert('RGBA'); k=Image.open('/tmp/lead.png').convert('RGBA'); S=a.width
o=Image.new('RGBA',(S*2,S*2),(0,0,0,0))
for i,m in enumerate((a,k)):
    al=m.getchannel('A'); body=m.copy(); body.putalpha(al.point(lambda v:255 if v>20 else 0)); o.paste(body,(i*S,0))
    edge=al.point(lambda v:255 if 120<v<220 else 0); o.paste(Image.merge('RGBA',(edge,edge,edge,al.point(lambda v:255 if v>20 else 0))),(i*S,S))
o.save(d+'herd.webp',lossless=True,quality=100,method=6)
