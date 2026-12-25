# Makes the small sounds for tricks, landings and the crowd out of sines and noise. No recordings.
#   python3 tricks.py OUTPUT_DIRECTORY [name ...]     writes <name>.wav, 44.1 kHz mono, 16 bit. Needs numpy.
# Tuned sounds stand on C6 (1046.5 Hz) or, the shimmer, on the key of B. audio.mjs retunes them to the music.
import numpy as np,wave,sys,pathlib
SR=44100;OUT=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.');C6=1046.502
tau=2*np.pi
def T(sec): return np.arange(int(sec*SR))/SR
def rng(seed): return np.random.default_rng(seed)
def shape(x,gain):
    """Filters x with gain(frequency)."""
    n=1<<int(np.ceil(np.log2(len(x)*1.5)));return np.fft.irfft(np.fft.rfft(x,n)*gain(np.fft.rfftfreq(n,1/SR)+1e-6),n)[:len(x)]
low=lambda fc,o=2:(lambda f:1/np.sqrt(1+(f/fc)**(2*o)))
high=lambda fc,o=2:(lambda f:1/np.sqrt(1+(fc/f)**(2*o)))
band=lambda fc,q:(lambda f:1/np.sqrt(1+(q*(f/fc-fc/f))**2))
both=lambda *g:(lambda f:np.prod([k(f) for k in g],axis=0))
def hit(t,at,attack,decay):
    """Rises within attack, then dies away. Starts from silence, so it never clicks."""
    u=t-at;return np.where(u<0,0,np.where(u<attack,.5-.5*np.cos(np.pi*np.clip(u/attack,0,1)),np.exp(-(u-attack)/decay)))
def sweep(f): return tau*np.cumsum(f)/SR
def slow(r,n,hz):
    """Smooth random curve between about -1 and 1."""
    k=int(n/SR*hz)+4;return np.interp(np.arange(n)/SR*hz,np.arange(k),r.uniform(-1,1,k))
def finish(name,x,peak,fade=.03):
    n=int(fade*SR);x=x-np.mean(x[-n:]);x[-n:]*=.5+.5*np.cos(np.pi*np.arange(n)/n);x[:24]*=np.arange(24)/24
    x=x/np.abs(x).max()*10**(peak/20);d=np.round(x*32767).astype('<i2');d[0]=d[-1]=0
    with wave.open(str(OUT/(name+'.wav')),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(d.tobytes())
    print(name.ljust(7),f'{len(x)/SR:.2f} s',f'{(len(d)*2+44)/1000:.0f} KB');return x

def wood():
    # A soft mallet on a wooden bar: the tone, its fourth and tenth harmonic, a touch of felt.
    t=T(.62);x=0
    for k,a,d in((1,1,.17),(2,.05,.09),(3.98,.26,.042),(9.7,.05,.011)):x=x+a*np.sin(tau*C6*k*t)*hit(t,0,.0016,d)
    felt=shape(rng(4).normal(size=len(t)),both(high(420),low(2600)))*hit(t,0,.0008,.006)
    return finish('wood',x+.32*felt,-3)
def glass():
    # A small celesta: rounder and longer, two strings a hair apart.
    t=T(.80);x=0
    for k,a,d in((1,.78,.24),(1.0016,.30,.27),(2.001,.17,.15),(3.004,.10,.08),(4.12,.045,.05),(6.3,.035,.022)):x=x+a*np.sin(tau*C6*k*t+k)*hit(t,0,.0026,d)
    return finish('glass',x,-3)
def shine():
    # Wind chimes running up two octaves of the pentatonic scale on B, over a breath of air.
    t=T(1.0);r=rng(12);x=np.zeros(len(t));B=1975.53;steps=[0,2,4,7,9,12,14,16,19,21,24]
    for i,s in enumerate(steps):
        for again in range(2):
            f=B*2**(s/12)*(1+r.uniform(-.0012,.0012));at=.010+i*.030+again*(.21+.09*r.random())+.012*r.random();a=(.95-.055*i)*(.42 if again else 1)
            x+=a*(np.sin(tau*f*t+r.random()*6)+.10*np.sin(tau*f*2.76*t))*hit(t,at,.003,.11+.07*r.random())
    air=shape(r.normal(size=len(t)),both(high(5200,3),low(9500,2)))*hit(t,0,.16,.20)
    return finish('shine',shape(x,low(6500,1))+.34*air,-4)
def thump():
    # Weight on two tires: a sinking low tone, its overtones for small speakers, a cushion of earth.
    t=T(.44);r=rng(7);f=58+74*np.exp(-t/.045);p=sweep(f)
    body=.86*np.sin(p)*hit(t,0,.004,.115)+.52*np.sin(2*p+.4)*hit(t,0,.003,.080)+.36*np.sin(3*p)*hit(t,0,.003,.060)+.22*np.sin(4*p+1)*hit(t,0,.003,.045)
    earth=shape(r.normal(size=len(t)),both(high(150),low(760,2)))*hit(t,.001,.004,.050)
    return finish('thump',np.tanh(1.25*(body+.55*earth)),-2)
def push():
    # The bike springs off the ground: a rising tone in the frame, a twang, tires letting go.
    t=T(.30);r=rng(21);f=105+165*(1-np.exp(-t/.060));p=sweep(f)
    x=np.sin(p)*hit(t,0,.010,.062)+.42*np.sin(2.01*p+.7)*hit(t,.004,.008,.050)+.16*np.sin(4.05*p)*hit(t,.006,.006,.030)
    lift=shape(r.normal(size=len(t)),both(high(500),low(2700,2)))*hit(t,0,.045,.050)
    return finish('push',x+.46*lift,-3)
def catch():
    # Hands back on the grips, feet back on the pedals.
    t=T(.10);r=rng(33);x=.9*np.sin(tau*262*t)*hit(t,0,.0015,.014)+.6*np.sin(tau*910*t)*hit(t,0,.001,.007)+.28*np.sin(tau*2150*t)*hit(t,0,.0008,.0035)
    return finish('catch',x+.5*shape(r.normal(size=len(t)),both(high(700),low(3800)))*hit(t,0,.001,.004),-4,.02)
def tumble():
    # A comic roll over grass: soft bumps that come closer together, a wobbling spring,
    # a wheel that ticks to a stop, and at last the little bell on the bars.
    t=T(1.28);n=len(t);r=rng(5);x=np.zeros(n)
    for i,at in enumerate((0,.185,.335,.450,.535)):
        a=.92*.70**i;f=70+18*i+62*np.exp(-np.clip(t-at,0,None)/.032);p=tau*np.cumsum(np.where(t<at,0,f))/SR
        x+=a*(np.sin(p)+.34*np.sin(2*p))*hit(t,at,.007,.070)
        x+=a*.62*shape(r.normal(size=n),both(high(170),low(950,2)))*hit(t,at,.012,.052)
    grass=shape(r.normal(size=n),both(high(900),low(3200,2)))*(.5+.5*slow(r,n,34))**2;x+=.17*grass*hit(t,.02,.05,.24)
    # The spring: a low twang whose pitch swings wide at first.
    u=np.clip(t-.055,0,None);f=(196+92*np.exp(-u/.16))*(1+.23*np.sin(tau*8.6*u+.5)*np.exp(-u/.34));p=tau*np.cumsum(np.where(t<.055,0,f))/SR
    open_=.5+.5*np.sin(tau*8.6*u+.5);spring=sum(np.sin(k*p)*(1/k**.8)*(.45+.55*open_ if k>2 else 1) for k in(1,2,3,4,5))
    x+=.25*spring*hit(t,.055,.012,.27)
    at=.50;gap=.040
    while at<1.02:
        x+=.10*(np.sin(tau*2350*t)+.6*np.sin(tau*3520*t))*hit(t,at,.0008,.0035);at+=gap;gap*=1.20
    for k,a,d in((1,.30,.10),(2.76,.10,.05),(5.4,.03,.02)):x+=a*np.sin(tau*2217.5*k*t)*hit(t,.93,.0014,d)
    return finish('tumble',x,-3,.05)

# The crowd. Every call is a sum of harmonics under moving formants, so it stays a
# round, open vowel: "woo", "yeah", "hey". No words, no screams.
VOWELS={'woo':((390,760,2350),(330,820,2350),(420,900,2400)),'yeah':((360,2050,2750),(640,1650,2550),(790,1250,2550)),'hey':((560,1750,2550),(480,1950,2650),(380,2150,2800)),'oh':((470,860,2500),(520,900,2500),(450,830,2450))}
def call(r,kind,f0,size,sec):
    n=int(sec*SR);u=np.linspace(0,1,n);rise,top,end={'woo':(.74,1.22,.92),'yeah':(1.0,1.20,.78),'hey':(1.04,1.12,.92),'oh':(.86,1.06,.84)}[kind]
    f=f0*np.interp(u,[0,.32,.62,1],[rise,top,top*.97,end]);f=f*(1+.022*slow(r,n,8)+.007*slow(r,n,48)+.008*np.sin(tau*(5.1+r.random())*u*sec+r.random()*6)*u)
    p=sweep(f)+r.random()*6;F=[np.interp(u,[0,.45,1],[v[k]*size for v in VOWELS[kind]]) for k in range(3)];x=np.zeros(n)
    for k in range(1,1+int(4200/f0)):
        h=k*f;g=sum(a/(1+((h-Fk)/(b*size/2))**2) for Fk,a,b in zip(F,(1,.85,.42),(150,200,320)))+.035
        x+=np.sin(k*p+r.random()*6)*g/k**.30
    # Shouting is rough: the voice flutters, and a good part of it is breath in the shape of the mouth.
    m=VOWELS[kind][1];breath=shape(r.normal(size=n),lambda f:sum(a/(1+((f-Fk*size)/(b*size))**2) for Fk,a,b in zip(m,(1,.9,.6),(170,260,420)))+.02);breath/=np.sqrt(np.mean(breath**2))
    env=np.interp(u,[0,.10,.55,1],[0,1,.86,0])**1.3*(1+.10*slow(r,n,12))
    return (x/np.sqrt(np.mean(x**2))*(1+.22*slow(r,n,55))+.42*breath)*env
def cheer():
    sec=2.6;t=T(sec);n=len(t);r=rng(1105);x=np.zeros(n)
    # Fourteen people: men, women, children, each with a pitch, a size and a temper of their own.
    people=[(165+85*r.random(),1.02) for _ in range(3)]+[(265+95*r.random(),1.16) for _ in range(5)]+[(350+140*r.random(),1.30) for _ in range(6)]
    for i,(f0,size) in enumerate(people):
        at=.01+.05*i*r.random()+.08*r.random()
        while at<1.75:
            kind=('woo','yeah','woo','oh','hey')[int(r.random()*5)];d={'woo':.62+.5*r.random(),'yeah':.50+.3*r.random(),'hey':.24+.10*r.random(),'oh':.6+.4*r.random()}[kind]
            v=call(r,kind,f0*(.94+.12*r.random()),size,d);a=int(at*SR);m=min(len(v),n-a);x[a:a+m]+=v[:m]*(.62+.38*r.random())*(1-.28*at)*(1.0 if f0<240 else .80)
            at+=d+.08+.45*r.random()
    voices=x/np.sqrt(np.mean(x**2));claps=np.zeros(n)
    # Eight pairs of hands, cupped and soft.
    for i in range(8):
        at=.12+.4*r.random();gap=1/(3.3+1.5*r.random());fc=780+620*r.random();a0=.5+.5*r.random();stop=1.7+.7*r.random()
        while at<stop:
            a=int(at*SR);m=int(.05*SR);
            if a+m<n:
                q=T(.05);claps[a:a+m]+=shape(r.normal(size=m),band(fc,1.5))*hit(q,0,.0012,.0085)*a0*(.7+.3*r.random())
            at+=gap*(1+.07*r.normal())
    claps/=np.sqrt(np.mean(claps**2));bells=np.zeros(n);at=.22
    # One cowbell, rung by hand.
    while at<1.9:
        for f,a in((622,1),(931,.62),(1480,.22),(2140,.10)):bells+=a*np.sin(tau*f*(1+.002*r.normal())*t)*hit(t,at,.0018,.060)*(.55+.45*r.random())
        at+=.118+.03*r.random() if int(at*4)%3 else .24
    bells/=np.sqrt(np.mean(bells**2));mixed=voices+.34*claps+.20*bells
    dry=shape(mixed,both(low(4000,2),high(260,2)));wet=np.zeros(n)
    for ms,g in((19,.30),(34,.24),(53,.19),(81,.14),(117,.10),(163,.07)):k=int(ms*SR/1000);wet[k:]+=g*dry[:-k]
    y=dry+shape(wet,low(2300,1));y*=np.interp(t,[0,.09,1.15,1.9,sec],[0,1,.92,.45,0])**1.15
    return finish('cheer',np.tanh(y/np.sqrt(np.mean(y**2))*.42),-3,.12)
ALL=[wood,glass,shine,thump,push,catch,tumble,cheer]
if __name__=='__main__':
    for f in ALL:
        if len(sys.argv)<3 or f.__name__ in sys.argv[2:]:f()
    print('new files together',round(sum((OUT/(f.__name__+'.wav')).stat().st_size for f in ALL if (OUT/(f.__name__+'.wav')).exists())/1000),'KB')
