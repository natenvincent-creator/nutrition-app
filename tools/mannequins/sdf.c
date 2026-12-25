// gcc -O3 -march=native -ffast-math -fopenmp sdf.c -lm -o sdf ; lit scene binaire, ecrit G-buffer
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V;
static inline V v(float a,float b,float c){V r={a,b,c};return r;}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}
static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float k){return v(a.x*k,a.y*k,a.z*k);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline float len(V a){return sqrtf(dot(a,a));}
static inline V nrm(V a){return mul(a,1.f/(len(a)+1e-9f));}
// 24 floats: type,id,k, a3,b3, r0,bulge,r1,skew, n3,flat, bow3, pad..
typedef struct{int type,id;float k;V a,b;float r0,m,r1,s;V n;float f;V w;V c;float R;V ab;float iab;}P;
static inline float prim(const P*p,V x){
 if(p->type==0){V q=sub(x,p->a);float t=dot(q,p->ab)*p->iab;t=t<0?0:t>1?1:t;
  float u=p->s==1?t:powf(t,p->s);float b=4*u*(1-u);b=b*(1.6f-.6f*b);
  float r=p->r0+(p->r1-p->r0)*t+p->m*b;
  q=sub(sub(q,mul(p->ab,t)),mul(p->w,4*t*(1-t)));
  if(p->f==1)return len(q)-r;
  float h=dot(q,p->n);V pp=sub(q,mul(p->n,h));float g=h/p->f,l2=dot(pp,pp);
  float L=sqrtf(l2+g*g)+1e-6f,G=sqrtf(l2+g*g/(p->f*p->f))+1e-6f;
  return (L-r)*L/G;}
 if(p->type==1){V q=sub(x,p->a);float L=1.f/sqrtf(p->iab);V d=mul(p->ab,1/L);float h=dot(q,d);V pp=sub(q,mul(d,h));
  float dx=len(pp)-p->r0+p->r1,dy=fabsf(h-L*.5f)-L*.5f+p->r1;float mx=dx>dy?dx:dy;dx=dx>0?dx:0;dy=dy>0?dy:0;return (mx<0?mx:0)+sqrtf(dx*dx+dy*dy)-p->r1;}
 {V q=sub(x,p->a);V ux=p->b,uy=p->n;V uz=v(ux.y*uy.z-ux.z*uy.y,ux.z*uy.x-ux.x*uy.z,ux.x*uy.y-ux.y*uy.x);
  float X=fabsf(dot(q,ux))-p->w.x+p->r1,Y=fabsf(dot(q,uy))-p->w.y+p->r1,Z=fabsf(dot(q,uz))-p->w.z+p->r1;
  float mx=X>Y?X:Y;mx=mx>Z?mx:Z;X=X>0?X:0;Y=Y>0?Y:0;Z=Z>0?Z:0;return (mx<0?mx:0)+sqrtf(X*X+Y*Y+Z*Z)-p->r1;}
}
static float map(P**L,int n,V x,int*id,float*gap){float body=1e9,gear=1e9,b1=1e9,b2=1e9;int bi=-1,gi=-1;
 for(int i=0;i<n;i++){const P*p=L[i];
  float bd=len(sub(x,p->c))-p->R; if(bd>6&&bd>(body<gear?body:gear)+3)continue;
  float d=prim(p,x);
  if(p->id>=100){if(d<gear){gear=d;gi=p->id;}}
  else{float k=p->k;float h=k-fabsf(body-d);h=h>0?h/k:0;float mn=body<d?body:d;body=mn-h*h*k*.25f;
   if(d<b1){if(p->id!=bi)b2=b1;b1=d;bi=p->id;}else if(d<b2&&p->id!=bi)b2=d;}}
 if(id)*id=body<gear?bi:gi;if(gap)*gap=body<gear?b2-b1:9;return body<gear?body:gear;}
int main(int c,char**a){ // scene out
 FILE*f=fopen(a[1],"rb");int hd[3];if(fread(hd,4,3,f)!=3)return 1;int W=hd[0],H=hd[1],F=hd[2];FILE*o=fopen(a[2],"wb");
 for(int fr=0;fr<F;fr++){int N;float cam[13];if(fread(&N,4,1,f)!=1)return 1;if(fread(cam,4,13,f)!=13)return 1;P*ps=calloc(N,sizeof(P));
  for(int i=0;i<N;i++){float q[24];if(fread(q,4,24,f)!=24)return 1;P*p=ps+i;p->type=q[0];p->id=q[1];p->k=q[2];p->a=v(q[3],q[4],q[5]);p->b=v(q[6],q[7],q[8]);p->r0=q[9];p->m=q[10];p->r1=q[11];p->s=q[12];p->n=v(q[13],q[14],q[15]);p->f=q[16];p->w=v(q[17],q[18],q[19]);
   if(p->type<2){p->ab=sub(p->b,p->a);p->iab=1/(dot(p->ab,p->ab)+1e-9f);p->c=mul(add(p->a,p->b),.5f);p->R=len(p->ab)*.5f+(p->type?p->r0:fmaxf(p->r0,p->r1)+p->m+len(p->w));}
   else{p->c=p->a;p->R=len(p->w);}}
  V e=v(cam[0],cam[1],cam[2]),R=v(cam[3],cam[4],cam[5]),U=v(cam[6],cam[7],cam[8]),D=v(cam[9],cam[10],cam[11]);float fv=cam[12];
  float*G=calloc(W*H*6,4); // nx ny nz(cam) id gap/ao depth
  #pragma omp parallel for schedule(dynamic)
  for(int ty=0;ty<H;ty+=12){P**L=malloc(N*sizeof(P*));for(int tx=0;tx<W;tx+=12){
   #define RAY(X,Y) nrm(add(D,add(mul(R,fv*(2*(X)-W)/H),mul(U,fv*(H-2*(Y))/H))))
   V rc=RAY(tx+6.f,ty+6.f);int n=0;float tn=1e9,tf=0;for(int i=0;i<N;i++){V q=sub(ps[i].c,e);float t=dot(q,rc);
     // distance rayon-boite: echantillonne le segment
     float dd=1e9;if(ps[i].type<2&&ps[i].R>12){for(int s=0;s<=8;s++){V y=sub(add(ps[i].a,mul(ps[i].ab,s/8.f)),e);float tt=dot(y,rc),z=len(sub(y,mul(rc,tt)));if(z<dd)dd=z;}dd-=(ps[i].type?ps[i].r0:fmaxf(ps[i].r0,ps[i].r1)+ps[i].m+len(ps[i].w))+len(ps[i].ab)/16;}
     else dd=len(sub(q,mul(rc,t)))-ps[i].R;
     if(dd<5+t*fv*18.f/H){L[n++]=ps+i;if(t-ps[i].R<tn)tn=t-ps[i].R;if(t+ps[i].R>tf)tf=t+ps[i].R;}}
   if(!n)continue;
   for(int y=ty;y<ty+12&&y<H;y++)for(int x=tx;x<tx+12&&x<W;x++){V rd=RAY(x+.5f,y+.5f);float t=tn>1?tn:1;int hit=0;for(int s=0;s<140&&t<tf;s++){float d=map(L,n,add(e,mul(rd,t)),0,0);if(d<.02f){hit=1;break;}t+=d*.8f;}
    if(!hit)continue;V p=add(e,mul(rd,t));int id;float gap;map(L,n,p,&id,&gap);float h=.06f;
    float m0=map(L,n,p,0,0);V nn=nrm(v(map(L,n,add(p,v(h,0,0)),0,0)-m0,map(L,n,add(p,v(0,h,0)),0,0)-m0,map(L,n,add(p,v(0,0,h)),0,0)-m0));
    float ao=0,w=1;for(int s=1;s<=4;s++){float q=s*1.4f;float d=map(L,n,add(p,mul(nn,q)),0,0);ao+=w*(q-d)/q;w*=.75f;}ao=1-ao/2.73f;if(ao<0)ao=0;if(ao>1)ao=1;
    float*g=G+(y*W+x)*6;g[0]=dot(nn,R);g[1]=dot(nn,U);g[2]=-dot(nn,D);g[3]=id+1;g[4]=(gap>9?9:gap)+10*floorf(ao*100);g[5]=t*dot(rd,D);}
  }free(L);}
  // ---- traits a la plume : largeur selon l'orientation du contour (bec incline), effilee selon le creux
  float*Q=calloc((size_t)W*H*3,4);float*WF=malloc((size_t)W*H*3*4);for(size_t i=0;i<(size_t)W*H*3;i++)WF[i]=-1;float pxw=2*fv/H;float u=H/720.f;
  #define AT(x,y) (G+((y)*W+(x))*6)
  #define SM(a,b,x) ({float _t=((x)-(a))/((b)-(a));_t=_t<0?0:_t>1?1:_t;_t*_t*(3-2*_t);})
  int off=(int)(3.0f*u);
  for(int y=off;y<H-off-1;y++)for(int x=off;x<W-off-1;x++){float*g=AT(x,y);for(int dir=0;dir<2;dir++){
    float*h=dir?AT(x,y+1):AT(x+1,y);int a=(int)g[3]-1,b=(int)h[3]-1;if(a<0&&b<0)continue;
    float da=a<0?1e5:g[5],db=b<0?1e5:h[5];float*nr=da<db?g:h;int id=da<db?a:b;float jump=fabsf(da-db);int body=id<100,ch,px=x+(nr==h&&!dir),py=y+(nr==h&&dir);float w=0;
    float slope=fmaxf(.25f,nr[2]);
    if(jump>.55f+2.2f*pxw*fminf(da,db)/slope){float l=sqrtf(nr[0]*nr[0]+nr[1]*nr[1])+1e-6f;float nib=fabsf(nr[0]*.80f+nr[1]*.60f)/l; // bec a ~37 deg
      if(body){w=(.75f+2.5f*powf(nib,1.6f))*SM(.6f,4.0f,jump);ch=0;}else{w=(.7f+.5f*nib)*SM(.8f,3.f,jump);ch=2;}}
    else if(a!=b&&a>=0&&b>=0){
      float*p=dir?AT(x,y-off):AT(x-off,y),*q=dir?AT(x,y+off+1):AT(x+off+1,y);if(p[3]<1||q[3]<1)continue;
      float vx=p[0]-q[0],vy=p[1]-q[1],vz=p[2]-q[2];float c=sqrtf(vx*vx+vy*vy+vz*vz);float l=sqrtf(vx*vx+vy*vy)+1e-6f;float nib=fabsf(vx*.80f+vy*.60f)/l;
      if(a<100&&b<100){if((a==19&&(b==0||b==6))||(b==19&&(a==0||a==6)))continue;float hem=(a==23||b==23||a==21||b==21||a==31||b==31||a==32||b==32)?.45f:0;w=(.5f+1.3f*nib)*fmaxf(hem,SM(.10f,.62f,c));ch=1;}
      else if(a>=100&&b>=100){w=.7f*SM(.1f,.5f,c)+.25f;ch=2;}else{w=1.0f;ch=1;}}
    else continue;
    float*z=WF+((size_t)py*W+px)*3+ch;if(w>*z)*z=w;
  }}
  int B=(int)(4.5f*u);
  for(int y=0;y<H;y++)for(int x=0;x<W;x++)for(int ch=0;ch<3;ch++){if(WF[((size_t)y*W+x)*3+ch]<0)continue;float sw=0,sn=0;
    for(int j=-B;j<=B;j++)for(int i=-B;i<=B;i++){int X=x+i,Y=y+j;if(X<0||Y<0||X>=W||Y>=H||i*i+j*j>B*B)continue;float z=WF[((size_t)Y*W+X)*3+ch];if(z>=0){sw+=z;sn++;}}
    float w=sw/sn*fminf(1.f,sn/(1.6f*B));if(w<.10f)continue;float r=w*u*.5f,k=r<.5f?2*r:1,rr=r<.5f?.5f:r;int R=(int)(rr+1.5f);
    for(int j=-R;j<=R;j++)for(int i=-R;i<=R;i++){int X=x+i,Y=y+j;if(X<0||Y<0||X>=W||Y>=H)continue;float cv=rr+.5f-sqrtf(i*i+j*j);cv=cv<0?0:cv>1?1:cv;cv*=k;float*t=Q+((size_t)Y*W+X)*3+ch;if(cv>*t)*t=cv;}
  }
  free(WF);
  fwrite(G,4,(size_t)W*H*6,o);fwrite(Q,4,(size_t)W*H*3,o);free(Q);free(G);free(ps);}
 fclose(o);return 0;}
