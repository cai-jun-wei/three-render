import sys
from PIL import Image
fs=sys.argv[2:]; ims=[Image.open(f).resize((360,640)) for f in fs]
n=len(ims); W=Image.new('RGB',(360*n,640),'white')
for i,im in enumerate(ims): W.paste(im,(360*i,0))
W.save(sys.argv[1],quality=85)
