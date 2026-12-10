from PIL import Image
from pathlib import Path
out=Path('art-review')
out.mkdir(exist_ok=True)
for name in ['blob','mush','robot']:
    src=Image.open(Path('public/dances-v2')/(name+'.webp')).convert('RGBA')
    frames=[]
    for i in range(96):
        x=(i%12)*192;y=(i//12)*192
        frame=src.crop((x,y,x+192,y+192))
        base=Image.new('RGBA',(192,192),(43,29,64,255))
        base.alpha_composite(frame)
        frames.append(base.convert('RGB'))
    frames[0].save(out/(name+'-signature.gif'),save_all=True,append_images=frames[1:],duration=70,loop=0,disposal=2)
