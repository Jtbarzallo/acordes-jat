# Crea romanza_tab.musicxml a partir de la tablatura del PDF de Flat que mandó Jorge (Romanza, 3/4, negra = 60).
# Cada compás: 3 grupos de tresillo [nota de arriba (+ bajo en el 1.er tiempo), 2.ª, 3.ª]. Cuerdas: 1 = mi agudo … 6 = Mi grave.
AB = {1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40}
def comp(m1, m2, m3, bajo, s2=2, f2=0, s3=3, f3=0, bajos_extra=None, primeras=None):
    # primeras: cuerda de la 1.ª nota de cada tiempo (por defecto la 1); bajos_extra: {tiempo: (cuerda, traste)}
    prim = primeras or [1, 1, 1]
    T = []
    for k, (m, cu) in enumerate(zip([m1, m2, m3], prim)):
        g = [[(cu, m)], [(s2, f2)], [(s3, f3)]]
        if k == 0 and bajo: g[0].append(bajo)
        if bajos_extra and k in bajos_extra: g[0] = [bajos_extra[k]] + ([] if m is None else [(cu, m)])
        T.append(g)
    return T
C = []
C.append(comp(7, 7, 7, (6, 0)))
C.append(comp(7, 5, 3, (6, 0)))
C.append(comp(3, 2, 0, (6, 0)))
C.append(comp(0, 3, 7, (6, 0)))
C.append(comp(12, 12, 12, (6, 0)))
C.append(comp(12, 10, 8, (6, 0)))
C.append(comp(8, 7, 5, (5, 0), 2, 5, 3, 5))
C.append(comp(5, 7, 8, (5, 0), 2, 5, 3, 5))
C.append(comp(7, 8, 7, (6, 7), 2, 7, 3, 8))
C.append(comp(11, 8, 7, (6, 7), 2, 7, 3, 8))
C.append(comp(7, 5, 3, (6, 0)))
C.append(comp(3, 2, 0, (6, 0)))
C.append(comp(2, 2, 2, (5, 2), 2, 0, 3, 2))
C.append(comp(2, 3, 2, (5, 2), 2, 0, 3, 2))
# compás 15: e0 + Mi grave; 2.º tiempo empieza con La2 (cuerda 5 traste 2); 3.º con Re (cuerda 4 traste 2)
C.append([[[(1, 0), (6, 0)], [(2, 0)], [(3, 0)]], [[(5, 2)], [(2, 0)], [(3, 0)]], [[(4, 2)], [(2, 0)], [(3, 0)]]])
ACORDE = [(6, 0), (5, 2), (4, 2), (3, 0), (2, 0), (1, 0)]
DIV = 3  # divisiones por negra (tresillo de corchea = 1)
NOM = ['C', 'C', 'D', 'D', 'E', 'F', 'F', 'G', 'G', 'A', 'A', 'B']; ALT = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0]
def nota(cu, tr, dur, chord=False, tipo='eighth', tres=True, tie=None):
    m = AB[cu] + tr + 12  # escrita una octava arriba (clave de sol 8 abajo)
    st, oc = NOM[m % 12], m // 12 - 1
    x = '<note>' + ('<chord/>' if chord else '') + f'<pitch><step>{st}</step>' + (f'<alter>{ALT[m % 12]}</alter>' if ALT[m % 12] else '') + f'<octave>{oc}</octave></pitch>'
    x += f'<duration>{dur}</duration>' + (f'<tie type="{tie}"/>' if tie else '') + '<voice>1</voice>' + f'<type>{tipo}</type>'
    if tipo == 'half': x += '<dot/>'
    if tres: x += '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>'
    x += '<notations>' + (f'<tied type="{tie}"/>' if tie else '') + f'<technical><string>{cu}</string><fret>{tr}</fret></technical></notations></note>'
    return x
out = ['<?xml version="1.0" encoding="UTF-8"?>', '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">',
       '<score-partwise version="4.0"><work><work-title>Romanza</work-title></work>',
       '<part-list><score-part id="P1"><part-name>Classical Guitar</part-name></score-part></part-list><part id="P1">']
for i, T in enumerate(C, 1):
    out.append(f'<measure number="{i}">')
    if i == 1:
        out.append(f'<attributes><divisions>{DIV}</divisions><key><fifths>1</fifths></key><time><beats>3</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line><clef-octave-change>-1</clef-octave-change></clef><transpose><diatonic>0</diatonic><chromatic>0</chromatic><octave-change>-1</octave-change></transpose></attributes>')
        out.append('<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>60</per-minute></metronome></direction-type><sound tempo="60"/></direction>')
    for g in T:
        for n in g:
            for j, (cu, tr) in enumerate(n): out.append(nota(cu, tr, 1, chord=j > 0))
    out.append('</measure>')
for i, tie in [(16, 'start'), (17, 'stop')]:
    out.append(f'<measure number="{i}">')
    for j, (cu, tr) in enumerate(ACORDE): out.append(nota(cu, tr, 9, chord=j > 0, tipo='half', tres=False, tie=tie))
    out.append('</measure>')
out.append('</part></score-partwise>')
open('romanza_tab.musicxml', 'w').write('\n'.join(out))
print('compases', 17)
