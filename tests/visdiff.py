import sys,os
from PIL import Image, ImageChops
a,b=sys.argv[1],sys.argv[2]; bad=0
for f in sorted(os.listdir(a)):
    A=Image.open(os.path.join(a,f)).convert('RGB'); B=Image.open(os.path.join(b,f)).convert('RGB')
    if A.size!=B.size: print(f,'TAILLE',A.size,B.size); bad+=1; continue
    d=ImageChops.difference(A,B); bb=d.getbbox()
    n=sum(1 for px in (d.get_flattened_data() if hasattr(d,'get_flattened_data') else d.getdata()) if max(px)>24) if bb else 0
    if n>30: print(f,'diff',n,'px',bb); bad+=1
print('écarts:',bad)
