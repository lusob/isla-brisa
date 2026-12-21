"""Brisa al amanecer. Original 48-bar orchestral loop, 112 bpm."""
import struct
events=[]
def event(t,*data):
    events.append((round(t*480),bytes(data)))
def note(ch,start,n,d,v):
    event(start,144+ch,n,v)
    event(start+d,128+ch,n,0)
def vlq(n):
    v=[n%128]
    while n>127:
        n>>=7
        v.insert(0,128+n%128)
    return bytes(v)
event(0,255,81,3,*int(60000000/112).to_bytes(3,'big'))
for ch,(instrument,volume,pan) in enumerate([(48,86,32),(49,86,91),(60,101,56),(42,92,44),(46,86,95),(47,112,64),(56,73,71),(52,72,65),(40,76,88),(0,91,64),(73,78,48)]):
    event(0,192+ch,instrument)
    for cc,value in [(7,volume),(10,pan),(91,58)]:event(0,176+ch,cc,value)
chords=[(38,53,57,62),(34,53,58,62),(41,53,57,60),(36,52,55,60),
 (38,53,57,62),(34,53,58,62),(31,50,55,58),(33,52,57,61)]
theme=[[(69,1.5),(72,.5),(74,2)],[(77,1),(76,.5),(74,.5),(72,1),(70,1)],
 [(69,2),(65,.75),(67,.75),(69,.5)],[(67,3),(64,1)],[(65,1),(69,1),(74,1.5),(76,.5)],
 [(77,2),(74,1),(70,1)],[(67,1.5),(70,.5),(74,1),(76,1)],[(73,2),(69,1),(67,.5),(64,.5)]]
for bar in range(48):
    t=bar*4
    i=bar%8
    phase=bar//8
    bass,*triad=chords[i]
    intense=phase in (2,4,5)
    quiet=phase in (0,3)
    for pitch in triad:
        note(1,t,pitch,3.94,58 if quiet else 74)
        if intense:note(7,t,pitch+12,3.86,60)
    note(3,t,bass,3.85 if quiet else 1.64,95)
    if not quiet:note(3,t+2,bass,1.79,96)
    for j,k in enumerate([0,2,1,2,0,1,2,1]):
        note(4,t+j/2,triad[k]+12,.8,62 if quiet else 51)
        if not quiet:
            note(0,t+j/2,triad[k],.33,91 if j%3==0 else 69)
            if intense:note(0,t+j/2,bass+12,.28,84)
    if phase!=0 or i>=4:
        pos=t
        for n,d in theme[i]:
            note(10 if quiet else 2,pos,n if quiet else n-12,d*.94,78 if quiet else 103)
            if intense:note(8,pos,n,d*.94,92)
            if phase==5:note(6,pos,n,d*.92,79)
            pos+=d
    if not quiet or i>=6:
        for j in ([0,1.5,2,3.5] if intense else [0,2.5]):
            note(5,t+j,bass if bass>=36 else bass+12,.49,109 if j==0 else 87)
            note(9,t+j,36,.25,102 if j==0 else 78)
        if intense:
            for j in (1,3,3.75):note(9,t+j,41 if j==3 else 45,.2,80)
        if i in (0,4):note(9,t,49,2,83)
        if i==7:
            for j in range(6):note(9,t+2.5+j*.25,38,.16,48+9*j)
track=bytearray()
last=0
for tick,data in sorted(events,key=lambda e:e[0]):
    track.extend(vlq(tick-last)+data)
    last=tick
track.extend(b'\x00\xff\x2f\x00')
open('brisa.mid','wb').write(b'MThd'+struct.pack('>IHHH',6,0,1,480)+b'MTrk'+struct.pack('>I',len(track))+track)
