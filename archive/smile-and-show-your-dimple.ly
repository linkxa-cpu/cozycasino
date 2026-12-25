\version "2.24.0"
\header { title = "Smile and Show Your Dimple" composer = "Irving Berlin, 1917" tagline = ##f }
% copied from the 1917 printing, Waterson, Berlin & Snyder, plate 716-2
walkR = { <c' es'>4 <es' f'> <es' a'> <es' c''> }
walkL = { <a, a>4 <f a> <f, f> <f a> }
smileR = { <f' d''>4. <e' cis''>8 <f' d''>4. <es' c''>8 }
dimpR = { <d' bes'>4 <f' d''>2 <fis' c''>4 }
dimpL = { bes,4 <f bes> <d, d> <d fis c'> }
holdR = { <d' bes'>2~ <d' bes'>4 <d' f'>8 <cis' e'> }
holdL = { bes,4 <f bes> <f, f> <g, g> }
RH = { \key bes \major \time 2/2 \clef treble
 \smileR | \dimpR | <g' bes'>4 <es' g'> <es' g'> <es' f'> | <d' f' bes'>2 <bes' d'' f'' bes''>4 <d' f'>8 <cis' e'> |
 \walkR | <e' cis''>8 <f' d''>4 <d' bes'>8~ <d' bes'>4 <d' f'>8 <cis' e'> | \break
 \walkR | \holdR | \walkR | <d' bes'>4 <d' c''> <f' bes'> <e' g'> | \break
 << { bes'2 a' } \\ { r4 <es' g'> r <es' f'> } >> | r4 <es' c''> <es' g'> <es' a'> | <d' f'>2 <d' f' d''>~ | <d' f' d''>4 <d' f' c''>8 bes' <d' f'>4 <d' f'>8 <cis' e'> | \break
 \walkR | \holdR | \walkR | <d' bes'>4 <d' bes'>8 a' <d' g' bes'>4 <d' g' b'> | \break
 << { <c' c''>2 g' } \\ { r4 <g' bes'> r <bes e'> } >> | r4 <e' a'> <e' bes'> <e' b'> | <f' d''> <es' c''> <es' f' c''> <d' f' b'> | <es' f' c''> r <a' es'' f''> r | \break
 \repeat unfold 2 {
 \smileR | \dimpR | <g' bes'>4. <fis' a'>8 <g' bes'>4. <f' a'>8 | <es' g'>4 <g' bes'>2 <f' a'>8 <es' g'> | \break
 <d' f'>4 <d' f'> <d' f'> <c' es'> | <bes d'>8 <c' es'> <d' f'>2 <d' g'>8 f' | e'4 <e' g'> <e' bes'> <e' bes' d''> | << { c''2~ c''4 r } \\ { <es' a'>4 <es' g'> <es' f'> s } >> | \break
 <g' es''>4. <f' d''>8 <g' es''>4. <f' d''>8 | <es' c''>4 <es' g'>2. | \smileR | <d' bes'>4 <d' f'> <d' g'> <d' f'> | \break
 e'4 <e' bes' d''> r <e' bes' c''> | <es' f'> <es' c''> r <f' d''> | <d' bes'>4 <d' d''>8. bes'16 <es' c''>8. bes'16 <es' g'>8. f'16 | }
 \alternative { { <d' bes'>4 <f' a' f''> <f' bes' f''> <f' c'' es''> | \break } { <d' bes'>4 r <bes' d'' f'' bes''>2 | } } \bar "|." }
LH = { \key bes \major \clef bass
 bes,4 <f bes> <f, f> <f a> | \dimpL | <es, es>4 <es g bes> <c bes> <f a> | <bes, bes> <f, f> <bes,, bes,> r |
 \walkL | \holdL |
 \walkL | \holdL | \walkL | bes,4 <f bes> <d, d> <des, des> |
 <c, c>4 r f, r | a, <f a> f, <f a> | << { r4 f g a } \\ { bes,1~ } >> | << { bes4 } \\ { bes, } >> r4 <f, f> <g, g> |
 \walkL | \holdL | \walkL | bes,4 <f bes> <g, g> <f, f> |
 <e, e>4 r <c, c> r | << { bes4 fis g gis } \\ { c1 } >> | <f a>2 <a, a>4 <gis, gis> | <a, a> r <f, f> r |
 \repeat unfold 2 {
 bes,4 <f bes> f, <f a> | \dimpL | <es, es>4 <es g bes> bes, <es g bes> | <es, es> <es g bes> <es, es> <es g bes> |
 bes,4 <f bes> f, <f a> | bes, <f bes> g, <g b> | <c, c> <g bes c'> <c, c> <g bes c'> | << { r4 bes a aes } \\ { <f, f>2~ <f, f>4 r } >> |
 <c g>4 <g c'> <g, g> <g b> | <c, c> <g c'> <c c'> <bes, bes> | \walkL | bes,4 <f bes> g, <g b> |
 <c, c>4 <g bes c'> <c, c> <g bes c'> | <f, f> <f a> <f, f> <f a> | << { r4 fis g <f a> } \\ { bes,2~ bes,4 s } >> | }
 \alternative { { <bes, bes>4 <f, f> <g, g> <a, a> | } { <bes, bes>4 <f, f> <bes,, bes,>2 | } } }
\score { \new PianoStaff << \new Staff \RH \new Staff \LH >> \layout { indent = 0 } }
\score { \unfoldRepeats << \new Staff \RH \new Staff \LH >> \midi { \tempo 4 = 116 } }
