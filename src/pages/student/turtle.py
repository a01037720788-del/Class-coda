# Browser turtle subset: emits drawing commands to the playground canvas.
import math
import json
from js import codaTurtle

def _emit(kind, **kw):
    codaTurtle(json.dumps(dict(kind=kind, **kw)))

def _color(*args):
    if len(args)==1 and isinstance(args[0], str): return args[0]
    if len(args)==1: args=args[0]
    return '#%02x%02x%02x' % tuple(max(0,min(255,round(v*(255 if _mode==1 else 1)))) for v in args)

_mode=1
class Turtle:
    def __init__(self, *args, **kwargs):
        self.x=self.y=self.angle=0.; self._down=True; self.pc='black'; self.fc='black'; self._width=1; self.path=None
    def goto(self,x,y=None):
        if y is None: x,y=x
        x,y=float(x),float(y)
        if self._down: _emit('line',x1=self.x,y1=self.y,x2=x,y2=y,color=self.pc,width=self._width)
        self.x,self.y=x,y
        if self.path is not None: self.path.append([x,y])
    setpos=setposition=goto
    def forward(self,d):
        a=math.radians(self.angle); self.goto(self.x+d*math.cos(a),self.y+d*math.sin(a))
    fd=forward
    def backward(self,d): self.forward(-d)
    back=bk=backward
    def left(self,a): self.angle=(self.angle+a)%360
    lt=left
    def right(self,a): self.left(-a)
    rt=right
    def setheading(self,a): self.angle=a%360
    seth=setheading
    def heading(self): return self.angle
    def position(self): return self.x,self.y
    pos=position
    def xcor(self): return self.x
    def ycor(self): return self.y
    def setx(self,x): self.goto(x,self.y)
    def sety(self,y): self.goto(self.x,y)
    def home(self): self.goto(0,0); self.angle=0
    def penup(self): self._down=False
    pu=up=penup
    def pendown(self): self._down=True
    pd=down=pendown
    def isdown(self): return self._down
    def pencolor(self,*a):
        if not a:return self.pc
        self.pc=_color(*a)
    def fillcolor(self,*a):
        if not a:return self.fc
        self.fc=_color(*a)
    def color(self,*a):
        if not a:return self.pc,self.fc
        if len(a)==2:self.pencolor(a[0]);self.fillcolor(a[1])
        else:self.pencolor(*a);self.fillcolor(*a)
    def pensize(self,w=None):
        if w is None:return self._width
        self._width=float(w)
    width= pensize
    def begin_fill(self): self.path=[[self.x,self.y]]
    def end_fill(self):
        if self.path is not None:_emit('fill',points=self.path,color=self.fc,stroke=self.pc,width=self._width);self.path=None
    def circle(self,radius,extent=None,steps=None):
        extent=360 if extent is None else extent
        steps=steps or max(1,math.ceil(abs(extent)/5)); turn=extent/steps*(1 if radius>=0 else -1)
        self.left(turn/2)
        for _ in range(steps):self.forward(2*abs(radius)*math.sin(math.radians(extent/steps)/2));self.left(turn)
        self.right(turn/2)
    def dot(self,size=None,*color):_emit('dot',x=self.x,y=self.y,r=(size or max(self._width+4,self._width*2))/2,color=_color(*color) if color else self.pc)
    def write(self,arg,move=False,align='left',font=('Arial',12,'normal')):_emit('text',x=self.x,y=self.y,text=str(arg),align=align,font=list(font),color=self.pc)
    def clear(self):_emit('clear')
    def reset(self):self.clear();self.__init__()
    def speed(self,value=None):
        if value is None:return getattr(self,"_speed",3)
        names={"fastest":0,"fast":10,"normal":6,"slow":3,"slowest":1}
        self._speed=max(0,min(10,int(names.get(value,value))))
        _emit("speed",value=self._speed)
    def hideturtle(self):pass
    ht=hideturtle
    def showturtle(self):pass
    st=showturtle
    def shape(self,*a):return 'classic'
    def distance(self,x,y=None):
        if y is None:x,y=x
        return math.hypot(x-self.x,y-self.y)
    def towards(self,x,y=None):
        if y is None:x,y=x
        return math.degrees(math.atan2(y-self.y,x-self.x))%360
class _Screen:
    def bgcolor(self,*a):_emit('background',color=_color(*a))
    def setup(self,width=600,height=400,*a,**kw):_emit('setup',width=width,height=height)
    def title(self,t):_emit('title',text=str(t))
    def tracer(self,*a):pass
    def update(self):pass
    def mainloop(self):pass
    def exitonclick(self):pass
    def bye(self):pass
    def colormode(self,m=None):
        global _mode
        if m is None:return _mode
        _mode=m
_screen=_Screen()
def Screen():return _screen
_default=Turtle()
for _name in dir(Turtle):
    if not _name.startswith('_') and callable(getattr(Turtle,_name)):globals()[_name]=getattr(_default,_name)
for _name in dir(_Screen):
    if not _name.startswith('_'):globals()[_name]=getattr(_screen,_name)
done=mainloop
