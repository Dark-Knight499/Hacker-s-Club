import bpy, math, random, sys, os
from mathutils import Vector, noise
random.seed(7); A=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else sys.argv[1:]
MODE=A[0]; W=int(A[1]); H=int(A[2]); SPP=int(A[3]); OUT=A[4]; ZOOM=float(A[5]) if len(A)>5 else 1
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; HERE="/home/claude/castle/"; pi=math.pi
# ---------------- materials
def mat(name,img=None,size=4,tint=(.4,.37,.33),dark=.35,bump=.5,rough=.85,grime=True,contrast=1.0):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; N=t.nodes; L=t.links; b=N["Principled BSDF"]; b.inputs["Roughness"].default_value=rough; b.inputs["Specular IOR Level"].default_value=.3
    if not img: b.inputs["Base Color"].default_value=(*tint,1); return m
    uv=N.new("ShaderNodeUVMap"); mp=N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value=(1/size,)*3; L.new(uv.outputs[0],mp.inputs[0])
    def tex(s):
        i=N.new("ShaderNodeTexImage"); i.image=bpy.data.images.load(HERE+img+s+".png",check_existing=True); i.image.colorspace_settings.name="Non-Color"; L.new(mp.outputs[0],i.inputs[0]); return i
    c,h=tex("_c"),tex("_h"); g=N.new("ShaderNodeNewGeometry")
    ramp=N.new("ShaderNodeMapRange"); ramp.inputs[1].default_value=.18; ramp.inputs[2].default_value=.75; ramp.inputs[3].default_value=dark; ramp.inputs[4].default_value=1.25*contrast; L.new(c.outputs[0],ramp.inputs[0])
    def mul(a,bv):
        x=N.new("ShaderNodeMath"); x.operation="MULTIPLY"; L.new(a,x.inputs[0]); L.new(bv,x.inputs[1]) if hasattr(bv,"links") else setattr(x.inputs[1],"default_value",bv); return x.outputs[0]
    v=ramp.outputs[0]
    if grime:
        big=N.new("ShaderNodeTexNoise"); big.inputs["Scale"].default_value=.16; big.inputs["Detail"].default_value=6; L.new(g.outputs["Position"],big.inputs["Vector"])
        r1=N.new("ShaderNodeMapRange"); r1.inputs[1].default_value=.32; r1.inputs[2].default_value=.68; r1.inputs[3].default_value=.5; r1.inputs[4].default_value=1.25; L.new(big.outputs[0],r1.inputs[0]); v=mul(v,r1.outputs[0])
        s=N.new("ShaderNodeMapping"); s.inputs["Scale"].default_value=(1.1,1.1,.07); L.new(g.outputs["Position"],s.inputs[0]); st=N.new("ShaderNodeTexNoise"); st.inputs["Scale"].default_value=1; st.inputs["Detail"].default_value=5; L.new(s.outputs[0],st.inputs["Vector"])
        r2=N.new("ShaderNodeMapRange"); r2.inputs[1].default_value=.38; r2.inputs[2].default_value=.62; r2.inputs[3].default_value=.6; r2.inputs[4].default_value=1.12; L.new(st.outputs[0],r2.inputs[0]); v=mul(v,r2.outputs[0])
        ao=N.new("ShaderNodeAmbientOcclusion"); ao.inputs["Distance"].default_value=1.6; ao.samples=6; r3=N.new("ShaderNodeMapRange"); r3.inputs[1].default_value=.25; r3.inputs[2].default_value=.95; r3.inputs[3].default_value=.35; L.new(ao.outputs["AO"],r3.inputs[0]); v=mul(v,r3.outputs[0])
    col=N.new("ShaderNodeMix"); col.data_type="RGBA"; col.blend_type="MULTIPLY"; col.inputs[0].default_value=1; col.inputs[6].default_value=(*tint,1); L.new(v,col.inputs[7]); out=col.outputs[2]
    if grime: # moss creeping up from the ground
        sep=N.new("ShaderNodeSeparateXYZ"); L.new(g.outputs["Position"],sep.inputs[0]); mz=N.new("ShaderNodeMapRange"); mz.inputs[1].default_value=14; mz.inputs[2].default_value=3; L.new(sep.outputs[2],mz.inputs[0]); mk=mul(mz.outputs[0],big.outputs[0]); mk=mul(mk,.9)
        mo=N.new("ShaderNodeMix"); mo.data_type="RGBA"; L.new(mk,mo.inputs[0]); L.new(out,mo.inputs[6]); mo.inputs[7].default_value=(.07,.1,.035,1); out=mo.outputs[2]
    L.new(out,b.inputs["Base Color"]); bp=N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value=bump; bp.inputs["Distance"].default_value=.42*size/4; mixh=N.new("ShaderNodeMath"); mixh.operation="ADD"; L.new(h.outputs[0],mixh.inputs[0]); L.new(mul(c.outputs[0],1.6),mixh.inputs[1]); L.new(mixh.outputs[0],bp.inputs["Height"]); L.new(bp.outputs[0],b.inputs["Normal"]); return m
def glow(name,col,power):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value=(0,0,0,1); b.inputs["Emission Color"].default_value=(*col,1); b.inputs["Emission Strength"].default_value=power if MODE=="base" else 0; return m
M={"stone":mat("stone","stone_blocks",6.4,(.50,.53,.60),dark=.12,contrast=1.25,bump=1),"trim":mat("trim","sandstone",3,(.60,.64,.72),bump=.5),"slate":mat("slate","slate_shingles",6,(.07,.12,.42),bump=.9,rough=.45),"rock":mat("rock","rock",11,(.22,.24,.3),bump=1,dark=.25),"pave":mat("pave","flagstone",3.4,(.78,.84,.62),bump=.8,grime=False),"black":mat("black","flagstone",3.4,(.008,.014,.07),bump=.8,rough=.4,grime=False),
 "dark":mat("dark",tint=(.012,.012,.016)),"wood":mat("wood",tint=(.06,.035,.02)),"gold":mat("gold",tint=(.75,.95,.2),rough=.25),"flag":mat("flag",tint=(.5,.95,.02),rough=.7),"w0":glow("w0",(.66,1,.10),2.6),"w1":glow("w1",(.82,1,.36),3.0),"w2":glow("w2",(.5,.9,.08),1.1),"lamp":glow("lamp",(.68,1,.05),5)}
M["gold"].node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value=1
B={k:([],[],[]) for k in M}
def add(m,vs,fs,uvs): # uvs: one per face corner
    V,F,U=B[m]; o=len(V); V.extend(vs); F.extend([tuple(i+o for i in f) for f in fs]); U.extend(uvs)
def lathe(m,x,y,prof,n=72,uo=None):
    vs=[];fs=[];us=[]; uo=random.random()*4 if uo is None else uo; d=[0]
    for a,b in zip(prof,prof[1:]): d.append(d[-1]+math.hypot(a[0]-b[0],a[1]-b[1]))
    for r,z in prof: vs+= [(x+r*math.cos(2*pi*i/n),y+r*math.sin(2*pi*i/n),z) for i in range(n)]
    R=max(r for r,_ in prof)
    for k in range(len(prof)-1):
        for i in range(n):
            j=(i+1)%n; fs.append((k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i)); a,b=i/n*2*pi*R+uo,(i+1)/n*2*pi*R+uo; us+=[(a,d[k]),(b,d[k]),(b,d[k+1]),(a,d[k+1])]
    add(m,vs,fs,us)
def box(m,cx,cy,cz,sx,sy,sz,rot=0,taper=1,lean=0):
    c,s=math.cos(rot),math.sin(rot); P=[]
    for z,k in ((-.5,1),(.5,taper)):
        for a,b in ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)): X,Y=a*sx*k,b*sy*k+(lean if z>0 else 0); P.append((cx+X*c-Y*s,cy+X*s+Y*c,cz+z*sz))
    u=random.random()*3; q=lambda w,h:[(u,cz-h/2),(u+w,cz-h/2),(u+w,cz+h/2),(u,cz+h/2)]
    add(m,P,[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7),(3,2,1,0)],q(sx,sz)+q(sy,sz)+q(sx,sz)+q(sy,sz)+[(u,0),(u+sx,0),(u+sx,sy),(u,sy)]*2)
def arch(cx,cy,cz,nx,ny,w,h,m,frame=.22,bars=True,pointed=True): # a window or door on a wall facing (nx,ny)
    tx,ty=-ny,nx; n=9; pts=[(-w/2,0),(w/2,0)]
    for i in range(n+1):
        a=i/n
        if pointed: # gothic
            if a<=.5: t=a*2; ang=t*pi/3; pts.append((-w/2+w*math.cos(ang),h+w*math.sin(ang)))
            else: t=(1-a)*2; ang=t*pi/3; pts.append((w/2-w*math.cos(ang),h+w*math.sin(ang)))
        else: pts.append((w/2*math.cos(a*pi),h+w/2*math.sin(a*pi)))
    P=lambda u,v,o:(cx+tx*u+nx*o,cy+ty*u+ny*o,cz+v)
    add(m,[P(u,v,.06) for u,v in pts],[tuple(range(len(pts)))],pts)
    cu,cv=0,(h+w*.4)/2; out=[(u*(1+2*frame/w), (v-cv)*(1+2*frame/(h+w*.8))+cv) for u,v in pts]; k=len(pts)
    vs=[P(u,v,.32) for u,v in pts]+[P(u,v,.32) for u,v in out]+[P(u,v,-.1) for u,v in out]+[P(u,v,.03) for u,v in pts]; fs=[];us=[]
    for i in range(k):
        j=(i+1)%k; fs+= [(i,j,k+j,k+i),(k+i,k+j,2*k+j,2*k+i),(3*k+i,3*k+j,j,i)]; us+=[(i*.3,0),(i*.3+.3,0),(i*.3+.3,.3),(i*.3,.3)]*3
    add("trim",vs,fs,us)
    a=math.atan2(ty,tx)
    if bars and w>.7:
        box("dark",cx+nx*.12,cy+ny*.12,cz+(h+w*.8)/2,.09,.09,h+w*.8,a)
        for q in range(1,int(h/ .9)+1): box("dark",cx+nx*.12,cy+ny*.12,cz+q*.9,w,.07,.07,a)
    box("trim",cx+nx*.2,cy+ny*.2,cz-.16,w+.8,.55,.28,a)
def slit(cx,cy,cz,nx,ny,h=1.7): a=math.atan2(nx,-ny); box("dark",cx+nx*.03,cy+ny*.03,cz,.26,.12,h,a); box("dark",cx+nx*.03,cy+ny*.03,cz+.15,.85,.12,.22,a)
def crown(x,y,r,z,over=.75,mh=1.5): # machicolations, walkway, battlements
    n=max(14,int(2*pi*r/1.05)); R=r+over
    for i in range(n):
        a=2*pi*i/n; c,s=math.cos(a),math.sin(a); box("trim",x+c*(r+over*.45),y+s*(r+over*.45),z-.55,over*1.1,.42,1.1,a); box("trim",x+c*(r+over*.2),y+s*(r+over*.2),z-1.45,over*.6,.4,.8,a)
    lathe("trim",x,y,[(r,z),(R+.12,z),(R+.12,z+.35),(R,z+.4)]); lathe("stone",x,y,[(R,z+.35),(R,z+1.7),(R-.55,z+1.7),(R-.55,z+.5),(0,z+.5)])
    n=max(8,int(2*pi*R/2.5))
    for i in range(n):
        a=2*pi*(i+.5)/n; w=2*pi*R/n*.56; box("stone",x+math.cos(a)*(R-.27),y+math.sin(a)*(R-.27),z+1.7+mh/2,w,.56,mh,a+pi/2); box("trim",x+math.cos(a)*(R-.27),y+math.sin(a)*(R-.27),z+1.7+mh+.1,w+.2,.78,.22,a+pi/2)
def cone(x,y,r,z,h,flag=False):
    lathe("trim",x,y,[(r-.7,z-.5),(r+.1,z-.2),(r+.1,z)]); lathe("slate",x,y,[(r+.55,z-.25),(r*.84,z+h*.14),(r*.6,z+h*.36),(r*.3,z+h*.68),(.12,z+h)],64); lathe("gold",x,y,[(.28,z+h-.5),(.2,z+h),(.5,z+h+.35),(.5,z+h+.7),(.12,z+h+1),(.06,z+h+3.4),(0,z+h+3.5)],16)
    for a in (-pi/2-.75,-pi/2+.75): # dormers
        rr=r*.72; X,Y=x+rr*math.cos(a),y+rr*math.sin(a); box("trim",X,Y,z+h*.2,1.5,1.6,2.1,a+pi/2); arch(X+.8*math.cos(a),Y+.8*math.sin(a),z+h*.2-.75,math.cos(a),math.sin(a),.75,.7,random.choice(["w0","w1"]),.12); add("slate",[(X+math.cos(a+pi/2)*1.1+math.cos(a)*1.1,Y+math.sin(a+pi/2)*1.1+math.sin(a)*1.1,z+h*.2+.95),(X-math.cos(a+pi/2)*1.1+math.cos(a)*1.1,Y-math.sin(a+pi/2)*1.1+math.sin(a)*1.1,z+h*.2+.95),(X+math.cos(a)*1.1,Y+math.sin(a)*1.1,z+h*.2+2.5),(X-math.cos(a)*1.4,Y-math.sin(a)*1.4,z+h*.2+2.5)],[(0,1,2),(0,2,3),(1,3,2)],[(0,0),(2,0),(1,1.5)]*3)
    if flag:
        k=14; vs=[];fs=[];us=[]; zz=z+h+3.3
        for i in range(k+1): u=i/k; Y=y+.45*math.sin(u*7)*u; vs+=[(x+u*5.2,Y,zz-u*.35),(x+u*5.2,Y+.05,zz-1.9+u*.55)]
        for i in range(k): fs.append((2*i,2*i+2,2*i+3,2*i+1)); us+=[(0,0)]*4
        add("flag",vs,fs,us)
def tower(x,y,r,z0,h,roof=0,rows=3,flag=False,lit=.62,wide=1.0,faces=(-.62,0,.62)):
    lathe("stone",x,y,[(r*1.32,z0-4),(r*1.24,z0),(r*1.08,z0+3.2),(r,z0+5.5),(r,h)],72); lathe("trim",x,y,[(r,z0+5.4),(r+.22,z0+5.55),(r+.22,z0+5.95),(r,z0+6.1)])
    for q in range(1,rows): zz=z0+6+(h-z0-7.5)*q/rows; lathe("trim",x,y,[(r,zz-.2),(r+.2,zz-.08),(r+.2,zz+.22),(r,zz+.34)])
    crown(x,y,r,h); 
    if roof: lathe("stone",x,y,[(r-.75,h+.4),(r-.75,h+4.2)]); cone(x,y,r-.75,h+4.2,roof,flag)
    if roof:
        for f in (-.9,-.3,.3,.9): a=-pi/2+f; arch(x+(r-.75)*math.cos(a),y+(r-.75)*math.sin(a),h+1.9,math.cos(a),math.sin(a),.6,1,"w1" if random.random()<.8 else "w2",.1,False)
    for q in range(rows):
        zz=z0+6+(h-z0-7.5)*(q+.42)/rows
        for f in faces:
            a=-pi/2+f+(random.random()-.5)*.1; nx,ny=math.cos(a),math.sin(a)
            if q==0 or random.random()>lit: slit(x+r*nx,y+r*ny,zz,nx,ny)
            else: arch(x+r*nx,y+r*ny,zz-1,nx,ny,wide,1.6,random.choice(["w0","w0","w1","w2"]),.2)
def wall(x1,y1,x2,y2,z0,h,t=2.2,walk=True):
    L=math.hypot(x2-x1,y2-y1); a=math.atan2(y2-y1,x2-x1); cx,cy=(x1+x2)/2,(y1+y2)/2; nx,ny=math.sin(a),-math.cos(a); box("stone",cx,cy,(z0-4+h)/2,L,t,h-z0+4,a); box("stone",cx+nx*.5,cy+ny*.5,z0+.2,L,t+.5,4.5,a,1)
    n=int(L/1.15)
    for i in range(n): u=-L/2+(i+.5)*L/n; box("trim",cx+math.cos(a)*u+nx*(t/2+.28),cy+math.sin(a)*u+ny*(t/2+.28),h-.5,.42,.75,1,a)
    box("trim",cx+nx*.4,cy+ny*.4,h+.18,L,t+.7,.36,a); box("stone",cx+nx*(t/2+.35),cy+ny*(t/2+.35),h+.9,L,.6,1.2,a); n=int(L/2.5)
    for i in range(n): u=-L/2+(i+.5)*L/n; X,Y=cx+math.cos(a)*u+nx*(t/2+.35),cy+math.sin(a)*u+ny*(t/2+.35); box("stone",X,Y,h+2.2,L/n*.56,.6,1.4,a); box("trim",X,Y,h+3,L/n*.56+.2,.8,.2,a); slit(X+nx*.3,Y+ny*.3,h+2.1,nx,ny,.8)
def hall(cx,cy,sx,sy,z0,h,rh,n=4):
    box("stone",cx,cy,(z0+h)/2,sx,sy,h-z0); box("trim",cx,cy,h+.1,sx+.8,sy+.8,.5); y0,y1=cy-sy/2-.7,cy+sy/2+.7; x0,x1=cx-sx/2-.4,cx+sx/2+.4
    add("slate",[(x0,y0,h+.3),(x1,y0,h+.3),(x1,cy,h+rh),(x0,cy,h+rh),(x0,y1,h+.3),(x1,y1,h+.3)],[(0,1,2,3),(5,4,3,2)],[(0,0),(sx,0),(sx,rh*1.4),(0,rh*1.4)]*2); add("stone",[(x0+.5,y0+.6,h),(x0+.5,y1-.6,h),(x0+.5,cy,h+rh-.3),(x1-.5,y0+.6,h),(x1-.5,y1-.6,h),(x1-.5,cy,h+rh-.3)],[(1,0,2),(3,4,5)],[(0,0),(sy,0),(sy/2,rh)]*2)
    for i in range(n):
        X=cx-sx/2+(i+.5)*sx/n; arch(X,cy-sy/2,h-8,0,-1,1.7,4.6,random.choice(["w0","w1"]),.28)
        if i: box("trim",cx-sx/2+i*sx/n,cy-sy/2-.7,(z0+h-2)/2,.9,1.5,h-2-z0,0,.8)
# ---------------- the castle
Z=4
for s in (-1,1):
    tower(s*45,-20,5.4,Z,21,0,2); tower(s*24,-24,4.9,Z,22,0,2,faces=(-.5,.5)); wall(*( (-45,-20,-24,-24) if s<0 else (24,-24,45,-20)),Z,14); wall(*((-24,-24,-8,-26) if s<0 else (8,-26,24,-24)),Z,14)
    tower(s*7.6,-27,4.3,Z,27,9,3,faces=(-.45,.45)); tower(s*31,-3,5.2,8,37,15,4,True); tower(s*15.5,3,4.5,8,48,16,5); tower(s*43,14,4.6,6,32,13,3); wall(*((-45,-20,-43,14) if s<0 else (43,14,45,-20)),Z,14)
wall(-31,-3,-15,-1,6,25); wall(15,-1,31,-3,6,25)
# gatehouse
box("stone",0,-26,12,11,7,20); box("trim",0,-29.6,22.3,10,.6,.6); arch(0,-29.5,3.6,0,-1,5.4,5.6,"w2",.7,False); 
for i in range(9): box("dark",-2.4+i*.6,-29.8,8.4,.13,.13,6.5)
for i in range(6): box("dark",0,-29.8,5.8+i*1.1,5.2,.12,.12)
for x in (-2.6,0,2.6): arch(x,-29.5,16,0,-1,1.1,2.4,"w1",.2)
for i in range(6): box("stone",-4+i*1.6,-29.2,23.4,.95,.7,1.6)
hall(-23,9,17,12,8,34,8,4); hall(23,9,17,12,8,34,8,4)
# keep
box("stone",0,10,28,22,18,44); box("trim",0,10,20,22.6,18.6,.6); box("trim",0,10,36,22.6,18.6,.6)
for i in range(18): box("trim",-10.6+i*1.25,.75,49.2,.45,.9,1.2)
box("trim",0,10,50,23.8,19.8,.5); 
for i in range(9): box("stone",-10.6+i*2.65,.5,51.9,1.5,.7,1.7); box("trim",-10.6+i*2.65,.5,52.85,1.7,.9,.2)
box("stone",0,.5,50.7,23,.7,1.2)
for x in (-6,6):
    for z in (23,30): arch(x,1,z,0,-1,1.9,3.4,"w1" if z>25 else "w0",.3)
arch(0,1,26,0,-1,4,7.5,"w1",.45); arch(0,1,40,0,-1,1.5,3,"w0",.25); arch(-6,1,40,0,-1,1.3,2.6,"w0",.25); arch(6,1,40,0,-1,1.3,2.6,"w2",.25)
for s in (-1,1): tower(s*11,1.5,2.5,30,56,10,3,faces=(-.4,.4),wide=.7)
tower(0,10,6.3,44,70,0,3,faces=(-.8,-.28,.28,.8)); lathe("stone",0,10,[(4.6,70),(4.6,77)]); crown(0,10,4.6,77,.6,1.2)
for f in (-.9,-.3,.3,.9): a=-pi/2+f; arch(4.6*math.cos(a),10+4.6*math.sin(a),72.6,math.cos(a),math.sin(a),1.1,2,"w1",.2)
cone(0,10,4.1,78.5,15); box("gold",0,10,98,.35,.35,3.4); box("gold",0,10,98.4,2,.35,.35)  # the king's cross
# island
n=150; vs=[];fs=[];us=[]
for j in range(n+1):
    for i in range(n+1):
        x=-75+150*i/n; y=-62+110*j/n; d=math.hypot(x/62,(y+2)/40); p=Vector((x*.09,y*.09,3)); k=max(0,1-d); z=min(1,k*3.4)*5.6+noise.turbulence(p,5,False)*5*min(1,max(0,1.12-d)*2.4)*(1 if d>.62 else .25)-2.4-max(0,d-1)*14
        if abs(x)<5.5 and y<-28: z=min(z,1.2)
        vs.append((x,y,z)); us_=(x,y)
for j in range(n):
    for i in range(n):
        a=j*(n+1)+i; f=(a,a+1,a+n+2,a+n+1); 
        if max(vs[q][2] for q in f)>-.4: fs.append(f); us+=[(vs[q][0]+vs[q][2]*.8,vs[q][1]+vs[q][2]) for q in f]
add("rock",vs,fs,us)
for _ in range(150):
    a=random.uniform(pi*1.0,pi*2.0); r=random.uniform(.9,1.04); x,y=62*r*math.cos(a),-2+40*r*math.sin(a); s=random.uniform(.7,3.2)
    if abs(x)>7: m=[(x+s*Vector((random.gauss(0,1),random.gauss(0,1),0)).normalized().x*0,y,0)]; box("rock",x,y,random.uniform(-.5,.9),s*1.5,s,s*1.3,random.random()*3,random.uniform(.5,.8))
# the causeway: chessboard stone, and pawns for lamps
Y0=-30; k=0; y=Y0
while y>-172:
    for i in range(6): box("pave" if (i+k)%2 else "black",-4.17+i*1.67,y-.835,3.4,1.64,1.64,.4)
    k+=1; y-=1.67
box("stone",0,-101,2.2,10.6,143,2.2)
for s in (-1,1):
    box("trim",s*5.35,-101,3.9,.75,143,1.1); box("trim",s*5.35,-101,4.55,1,143,.22)
    for i in range(6):
        y=-40-i*13; P=[(0,0),(1.05,0),(1.05,.35),(.9,.5),(.92,.75),(.55,1.05),(.38,1.7),(.32,2.3),(.62,2.45),(.62,2.62),(.3,2.72)]; f=.92; lathe("trim",s*5.35,y,[(r*f,4.6+z*f) for r,z in P],32); lathe("lamp",s*5.35,y,[(0.02+.62*f*math.sin(pi*q/14),4.6+(3.28-.62*math.cos(pi*q/14))*f) for q in range(15)],32)
for k,(V,F,U) in B.items():
    if not V: continue
    me=bpy.data.meshes.new(k); me.from_pydata(V,[],F); me.uv_layers.new(name="UVMap"); me.uv_layers[0].data.foreach_set("uv",[c for u in U for c in u]); me.materials.append(M[k]); me.validate(); o=bpy.data.objects.new(k,me); sc.collection.objects.link(o)
    if k=="rock" : me.polygons.foreach_set("use_smooth",[True]*len(me.polygons))
    elif k in("lamp","gold"): me.polygons.foreach_set("use_smooth",[True]*len(me.polygons))
# ---------------- light
def light(kind,loc,to,e,col,size=4,blend=.8,ang=60):
    l=bpy.data.lights.new("l",kind); l.energy=e; l.color=col
    if kind=="AREA": l.size=size
    elif kind=="SPOT": l.shadow_soft_size=size; l.spot_size=math.radians(ang); l.spot_blend=blend
    elif kind=="SUN": l.angle=math.radians(size)
    else: l.shadow_soft_size=size
    o=bpy.data.objects.new("l",l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat("-Z","Y").to_euler(); sc.collection.objects.link(o)
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes["Background"]; bg.inputs[0].default_value=(.05,.12,.6,1); bg.inputs[1].default_value=.32 if MODE=="base" else 0
if MODE=="base":
    light("SUN",(60,70,90),(0,0,20),2.2,(.42,.56,1),3); light("SUN",(-90,-60,60),(0,0,20),.5,(.45,.6,1),4)
    cool,lime=(.27,.42,1),(.6,1,.06)
    for x,e in ((-45,2.4e4),(-34,1.6e4),(-24,2.2e4),(-8,1.6e4),(8,1.6e4),(24,2.2e4),(34,1.6e4),(45,2.4e4)): light("SPOT",(x*1.02,-52,6.5),(x,-20,17),e,cool,.5,1,60)
    for x in (-38,-30,-16,16,30,38): light("SPOT",(x,-29,7),(x,-21,14),1.5e3,lime,.2,1,100)
    for x,y,z,tz,e,c in ((-31,-14,15.5,40,1.5e4,cool),(31,-14,15.5,40,1.5e4,cool),(-15,-13,15,45,2.2e4,cool),(15,-13,15,45,2.2e4,cool),(0,-16,24,48,3.4e4,cool),(-23,-6,15,34,6e3,lime),(23,-6,15,34,6e3,lime),(-43,2,15,34,8e3,cool),(43,2,15,34,8e3,cool)): light("SPOT",(x,y,z),(x*.97,6,tz),e,c,.5,1,95)
    for s in (-1,1): light("SPOT",(s*8,-8,52.5),(0,10,72),1.6e4,cool,.4,1,85); light("SPOT",(s*7,-34,6),(s*7.5,-26,24),3e3,lime,.3,1,80)
elif MODE=="L": light("POINT",(-85,-80,95),(0,0,30),1.5e6,(1,1,1),5)
elif MODE=="C": light("POINT",(0,-60,135),(0,0,30),1.5e6,(1,1,1),6)
elif MODE=="R": light("POINT",(85,-80,95),(0,0,30),1.5e6,(1,1,1),5)
# ---------------- camera: low over the water, verticals straight
cam=bpy.data.cameras.new("c"); co=bpy.data.objects.new("c",cam); sc.collection.objects.link(co); sc.camera=co; co.location=(0,-172,8.5); co.rotation_euler=(pi/2,0,0); cam.sensor_width=36; cam.lens=36*150/126; cam.shift_y=.262; cam.clip_end=1000
if ZOOM!=1: sc.render.use_border=True; sc.render.use_crop_to_border=True; f=.5/ZOOM; sc.render.border_min_x=.5-f; sc.render.border_max_x=.5+f; sc.render.border_min_y=.4-f; sc.render.border_max_y=.4+f
r=sc.render; r.engine="CYCLES"; sc.cycles.samples=SPP; sc.cycles.use_denoising=True; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.03; sc.cycles.max_bounces=4; sc.cycles.diffuse_bounces=2; sc.cycles.glossy_bounces=2; sc.cycles.sample_clamp_indirect=4; r.threads_mode="AUTO"
r.resolution_x=W; r.resolution_y=H; r.film_transparent=True; r.image_settings.file_format="PNG"; r.image_settings.color_mode="RGBA"; r.image_settings.color_depth="8"; sc.view_settings.view_transform="AgX"; sc.view_settings.look="AgX - Medium High Contrast" if MODE=="base" else "None"; sc.view_settings.exposure=.35 if MODE=="base" else 0
if MODE!="base": sc.view_settings.view_transform="Standard"; r.image_settings.color_mode="RGBA"
r.filepath=OUT; bpy.ops.render.render(write_still=True); print("DONE",sum(len(b[1]) for b in B.values()))
