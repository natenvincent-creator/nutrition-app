import sys;from PIL import Image
N=sys.argv[2].split(',');ks=[int(x) for x in sys.argv[3].split(',')];c=int(sys.argv[4]) if len(sys.argv)>4 else 4;T=[(n,k) for n in N for k in ks];r=-(-len(T)//c);w=500
S=Image.new('RGB',(c*w,r*w))
for i,(n,k) in enumerate(T):S.paste(Image.open(f'fr/{n}_4_{k:02d}.png').resize((w,w)),(i%c*w,i//c*w))
S.save(sys.argv[1],quality=88)
