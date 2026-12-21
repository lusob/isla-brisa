"""Fanfarria de las tres islas. 10 compases."""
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
event(0,255,81,3,*int(60000000/126).to_bytes(3,'big'))
for ch,(instrument,volume,pan) in enumerate([(48,86,32),(49,86,91),(60,101,56),(42,92,44),(46,86,95),(47,112,64),(56,73,71),(52,72,65),(40,76,88),(0,91,64),(73,78,48)]):
    event(0,192+ch,instrument)
    for cc,value in [(7,volume),(10,pan),(91,58)]:event(0,176+ch,cc,value)

chords=[(38,54,57,62),(31,55,59,62),(33,52,57,61),(38,54,57,62),
(35,54,59,62),(31,55,59,62),(33,57,61,64),(31,55,59,62),(33,57,61,64),(38,54,57,62)]
melody=[[62,69,69,66],[67,71,74,71],[73,69,76,73],[74,78,81,78],
[83,81,78,74],[79,78,74,71],[76,81,73,76],[79,83,86,83],
[81,76,78,81],[86]]
for i,(bass,*triad) in enumerate(chords):
    t=i*4
    note(3,t,bass,3.98,112)
    for n in triad:
        note(1,t,n,3.9,92)
        note(7,t,n+12,3.9,74)
    for j in range(8):
        note(4,t+j/2,triad[[0,1,2,1][j%4]]+12,.65,75)
        if i!=9:note(0,t+j/2,bass+12,.33,82)
    for j,n in enumerate(melody[i]):
        for ch,d in [(2,-12),(6,0),(8,0)]:
            note(ch,t+j,n+d,3.85 if i==9 else .91,108 if ch==2 else 88)
    for j in ([0] if i==9 else [0,1.5,2,3.5]):
        note(9,t+j,36,.31,111)
        note(5,t+j,bass+12,.45,113)
    if i in (0,3,7,9):note(9,t,49,2,96)
    if i in (2,8):
        for j in range(8):note(9,t+2+j/4,38,.22,55+j*8)
track=bytearray()
last=0
for tick,data in sorted(events,key=lambda e:e[0]):
    track.extend(vlq(tick-last)+data)
    last=tick
track.extend(b'\x00\xff\x2f\x00')
open('copa.mid','wb').write(b'MThd'+struct.pack('>IHHH',6,0,1,480)+b'MTrk'+struct.pack('>I',len(track))+track)
