import sys, glob, os
from PIL import Image
n=0
for f in sorted(glob.glob('png/*.png')):
    base=os.path.basename(f)[:-4]
    out=f"{base}.webp"
    Image.open(f).convert('RGB').save(out,'WEBP',quality=88,method=6)
    os.remove(f); n+=1
    print(f"{out} {os.path.getsize(out)//1024}KB")
print("converted",n)
