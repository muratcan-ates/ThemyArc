from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.units import mm
import math as M
from pathlib import Path
from os import environ
fontdir=Path(environ.get("THEMYARC_FONTS","/usr/share/fonts/truetype/artifacts"))
for f,n in [('I','inter/Inter_400Regular'),('B','inter/Inter_700Bold'),('G','space-grotesk/SpaceGrotesk_700Bold')]:
 fm.registerFont(TTFont(f,str(fontdir/(n+'.ttf'))))
fm.registerFont(TTFont('M',environ.get('THEMYARC_MONO','/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf')))
ink='#102839';slate='#405B68';teal='#00796E';amber='#A24F15'; pale='#E8F5F2';fog='#F0F4F5';grid='#C8D8DB';white='#FFFFFF';warm='#FFF2E4';gold='#F6B968';mint='#71DDD1'
c=canvas.Canvas(str(Path(__file__).resolve().parents[1]/'docs'/'ThemyArc-01.pdf'),pagesize=A4)
c.setTitle('ThemyArc | ARC-01 • Tek bacak deney kılavuzu ve A4 kesim şablonu')
c.setAuthor('ThemyArc | Robotik prototip çalışması')
def X(x):return x*mm
def Y(y):return A4[1]-y*mm
def txt(x,y,s,sz=10,col=ink,f='I',a='left',lim=None):
 s=str(s)
 c.setFillColor(HexColor(col));c.setFont(f,sz)
 w=fm.stringWidth(s,f,sz)/mm
 if lim and w>lim+.1:print('WIDE',x,y,w,lim,s)
 pos={'left':x,'center':x-w/2,'right':x-w}[a]
 if pos<5 or pos+w>205:print('OUT',x,y,w,s)
 c.drawString(X(pos),Y(y),s)
 return w
def para(x,y,w,s,sz=10,col=ink,f='I',lead=5):
 line=''
 for a in s.split():
  z=(line+' '+a).strip()
  if fm.stringWidth(z,f,sz)/mm>w and line:
   txt(x,y,line,sz,col,f);line=a;y+=lead
  else:line=z
 txt(x,y,line,sz,col,f);return y
def box(x,y,w,h,fill=white,edge=None,r=0,sw=.28):
 c.setLineWidth(sw*mm)
 if edge:c.setStrokeColor(HexColor(edge))
 if fill:c.setFillColor(HexColor(fill))
 c.roundRect(X(x),Y(y+h),X(w),X(h),r*mm,fill=bool(fill),stroke=bool(edge))
def ln(x,y,u,v,col=grid,w=.3,dash=()):
 c.setStrokeColor(HexColor(col));c.setLineWidth(w*mm);c.setDash([t*mm for t in dash]);c.line(X(x),Y(y),X(u),Y(v));c.setDash([])
def circ(x,y,r,fi=white,st=ink,l=.35):
 if fi:c.setFillColor(HexColor(fi))
 if st:c.setStrokeColor(HexColor(st))
 c.setLineWidth(l*mm)
 c.circle(X(x),Y(y),r*mm,fill=bool(fi),stroke=bool(st))
def path(ps,col,w=.4,fill=None,closed=False):
 p=c.beginPath();p.moveTo(X(ps[0][0]),Y(ps[0][1]))
 for x,y in ps[1:]:p.lineTo(X(x),Y(y))
 if closed:p.close()
 if fill:c.setFillColor(HexColor(fill))
 c.setStrokeColor(HexColor(col));c.setLineWidth(w*mm);c.drawPath(p,stroke=1,fill=bool(fill))
def link(x,y,name,ref,sz=8.7):
 w=txt(x,y,name,sz,teal,'B')
 ln(x,y+.9,x+w,y+.9,teal,.16)
 c.linkURL(ref,(X(x),Y(y+1.3),X(x+w),Y(y-3.7)),relative=0,thickness=0)
 return x+w
def sources(lst,y=271):
 x=15
 for t,u in lst:
  x=link(x,y,t,u)+6
 if x>202:print('sources over',x)
def head(pg,topic):
 c.bookmarkPage('p'+str(pg));c.addOutlineEntry(topic,'p'+str(pg),0,False)
 path([(15,17),(20,10.6),(25,17)],teal,.8)
 path([(15,17),(17.2,15.7),(22.8,15.7),(25,17)],amber,.45)
 ln(20,9.8,20,18.4,teal,.5)
 txt(28,16.5,'ThemyArc',15,ink,'G')
 txt(195,16,topic,9.8,slate,'B','right')
 ln(15,21,195,21,ink,.35)
 ln(15,279,195,279)
 txt(15,285.1,'ARC-01   /   TEK BACAK DENEYİ',8,slate,'M')
 txt(195,285.1,f'{pg:02}   /   05',8,slate,'M','right')
def title(name,lead):
 txt(15,35,name,23,ink,'G',lim=180)
 end=para(15,43.5,180,lead,10.7,slate,lead=5.25)
 if end>50:print('LONG title',end)
def sub(x,y,s):txt(x,y,s,13,ink,'B')
def badge(x,y,s,fill=teal):
 circ(x,y,3.8,fill,None);txt(x,y+1.15,s,9,white,'B','center')
def item(n,y,name,body):
 badge(19,y-1.3,n);txt(27,y,name,11,ink,'B')
 e=para(27,y+5.6,167,body,9.85,slate,lead=4.7)
 print('end',name,e)
def table(y,xs,headers,rows,hh=10,rh=10,sz=9.1):
 box(15,y,180,hh,ink)
 for x,s in zip(xs,headers): txt(x,y+hh*.66,s,8.6,white,'B')
 y+=hh
 for i,row in enumerate(rows):
  if i%2==0:box(15,y,180,rh,fog)
  for j,(x,s) in enumerate(zip(xs,row)):
   txt(x,y+rh*.63,s,sz,ink if j==0 else slate,'B' if j==0 else 'I',lim=(xs+[195])[j+1]-x-1)
  y+=rh
 ln(15,y,195,y)
 return y
def arcpath(x,y,scale=1,color=teal,w=.58):
 ps=[]
 for i in range(101):
  u=i/100
  ps.append((x+scale*(-30+60*(3*u**2-2*u**3)),y-scale*30*M.sin(M.pi*u)**2))
 path(ps,color,w)
def limb(p,q,fg,bg):
 c.setLineCap(1)
 ln(*p,*q,bg,9);ln(*p,*q,fg,7.5)
 u=tuple(a*.72+b*.28 for a,b in zip(p,q));v=tuple(a*.28+b*.72 for a,b in zip(p,q))
 ln(*u,*v,bg,2.1);c.setLineCap(0)
 for x,y in (p,q):
  circ(x,y,4.8,fg,bg,.65);circ(x,y,2,bg,None)
odri='https://github.com/open-dynamic-robot-initiative/open_robot_actuator_hardware/blob/master/mechanics/leg_2dof_v1/README.md'
pup='https://pupper.readthedocs.io/en/latest/guide/assembly.html'
dc='https://www.dc.com/characters/wonder-woman'
demo='https://www.youtube.com/watch?v=50mIKB-NACU'
talk='https://www.guerrilla-games.com/read/beyond-killzone-creating-new-ai-systems-for-horizon-zero-dawn'
decima='https://www.guerrilla-games.com/read/decima-engine-advances-in-lighting-and-aa'
game='https://blog.playstation.com/?p=205432'
ik='https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html'
gizmos='https://docs.unity3d.com/6000.0/Documentation/ScriptReference/MonoBehaviour.OnDrawGizmos.html'
body='https://docs.unity3d.com/6000.0/Documentation/Manual/class-ArticulationBody.html'
prusa='https://help.prusa3d.com/article/modeling-with-3d-printing-in-mind_164135'
printnote='https://github.com/open-dynamic-robot-initiative/open_robot_actuator_hardware/blob/master/mechanics/actuator_module_v1/details/details_3d_printed_parts.md'
torque='https://modernrobotics.northwestern.edu/nu-gm-book-resource/11-5-force-control/'
guide='https://emanual.robotis.com/docs/en/reference/dxl-selection-guide/'
safe='https://emanual.robotis.com/docs/en/platform/openmanipulator_p/getting_started/'
head(1,'01    /    Proje fikri')
title('Tek bacakla ilk adım','Kalçayı sabitle. Ayak ucunu bir yay boyunca kaldır, ileri al ve indir. İlk deneyde amaç, bu yolu iki eklemle kesintisiz izleyip izleyemediğimizi görmek.')
box(15,56,180,87,ink,None,3)
for i in range(8):ln(22,64+i*10,107,64+i*10,'#223F4C',.18)
for i in range(9):ln(25+i*10,63,25+i*10,135,'#223F4C',.18)
ln(72,69,72,129,'#ABC3C7',.25,(1,1.6))
ln(22,129,107,129,'#ABC3C7',.25)
arcpath(72,129,.375,mint,.75)
ln(60.75,129,83.25,129,gold,1)
limb((72,69),(49.5,99),gold,ink);limb((49.5,99),(72,129),mint,ink)
circ(49.5,99,2.8,ink,white,.3)
for x,y,s in [(80,70,'Kalça'),(27,100,'Diz'),(85,125,'Ayak')]:txt(x,y,s,9.4,white,'B')
txt(23,139,'YAN GÖRÜNÜŞ   /   %30 FAZ',8,mint,'M')
txt(116,69.2,'İlk deneyin ölçüleri',12,white,'B')
for i,(a,b) in enumerate([('Üst ve alt kol','100 + 100 mm'),('Kalça yüksekliği','160 mm'),('Yatay hareket','60 mm'),('Ayak kaldırma','30 mm'),('Tam çevrim','4 saniye')]):
 y=81+i*11.4;txt(116,y,a,9.2,'#D9E8EA');txt(187,y,b,9.4,white,'B','right')
 if i!=4:ln(116,y+3.6,187,y+3.6,'#355364',.25)
sub(15,156,'Neden ThemyArc?')
para(15,163,179,'Themy, Diana’nın yetiştiği Themyscira adasını çağrıştırıyor. Arc hem Amazon okçularının yayına hem de ayağın havada çizdiği eğriye gönderme yapıyor. ARC-01 ilk bacak modülünün çalışma adı.',10,slate,lead=4.9)
sub(15,185,'Üç adımda ilk deneme')
item('1',195,'Hareketi ekranda incele','ThemyArc.html dosyasını tarayıcıda aç. Tek bacak sekmesinde fazı %30 ve %80’e getir. Ayak tam ortadayken dizin nasıl katlandığını karşılaştır. Unity için 2. sayfayı kullan.')
item('2',215,'Aynı hareketi elle tekrarla','Son sayfayı gerçek boyutta bas. Kesilen iki parçayı birleştirip ayak merkezini sırayla dört işarete getir. 3B yazıcın varsa 3. sayfadaki delik numunesiyle başla.')
item('3',235,'Motor seçimi için gerekenleri ölç','Kol kütlelerini, eksen aralıklarını ve bacağın taşıyacağı yükü kaydet. Motorlu deney için ayrı bir bağlantı tasarımı ve sabit sehpa gerekir. Karar ölçütleri 4. sayfada.')
box(15,251,180,12,pale,None,1.6)
txt(19,258.5,'Ölçüler bir tasarım önerisidir. Oyun görüntüsünden veya gerçek bir robottan alınmadı.',9.25,teal,'B')
sources([('DC  /  Themyscira',dc),('ODRI  /  Tek bacak düzeneği',odri),('Stanford  /  Pupper montajı',pup)])
c.showPage()
head(2,'02    /    Hareket yazılımı')
title('Oyundaki hareketi nasıl inceleriz?','Horizon Zero Dawn, Decima motorunu kullanıyor. Unity’de kendi geometrimizi kurup gözlediğimiz hareketi ölçülerle karşılaştıracağız. Bu örnekte oyunun kaynak kodu veya modeli yok.')
sub(15,61,'Önce tek bir ayağı takip et')
para(15,68,180,'Guerrilla, The Frozen Wilds’taki Fireclaw’ın yürüyüşünde kutup ayılarını incelemiş. Biz de yan görünüşte, kamera açısı değişmeyen ve aynı ayağın iki kere yere bastığı kısa bir yürüyüş seçelim.',10,slate,lead=5)
box(15,84,180,28,pale,None,2)
txt(20,92,'Örnek ölçüm',10.1,teal,'B')
para(20,98,169,'İlk temas 10. karede, yerden ayrılma 28. karede, sonraki temas 40. karedeyse basış oranı (28 − 10) / (40 − 10) = %60 olur. Bu sayılar yöntemi göstermek için seçildi. Yükseklik için ayak ile zemin arasındaki en büyük piksel farkını kalça yüksekliğine böl.',9.35,ink,lead=4.85)
sub(15,124,'Unity’de aynı dört konumu kontrol et')
para(15,131,179,'Paketteki Unity projesini aç. Boş bir sahnede boş bir GameObject oluştur. Üzerine ThemyArcLeg bileşenini ekle. Scene penceresinde 2D ve Gizmos’u aç. Nesneyi seçip F tuşuna bas ve yaklaştır. Inspector’da bileşeni açık tutup Phase değerini değiştir.',9.9,slate,lead=4.9)
table(149,[19,42,85,129,163],['Faz','Konum','Ayak (x, y) mm','Kalça','Diz'],[
 ('0,00','1   Ön temas','(+30, −160)','−24,9°','71,0°'),
 ('0,30','2   Orta basış','(0, −160)','−36,9°','73,7°'),
 ('0,60','3   Arka uç','(−30, −160)','−46,1°','71,0°'),
 ('0,80','4   En yüksek','(0, −130)','−49,5°','98,9°')],9.5,9.4,9.4)
para(15,203,180,'Kalça, tek bacak çiziminde başlangıç noktasıdır. +x ileri, +y yukarı yönü gösterir. Kalça açısının sıfırı düşey aşağıdır. Diz açısı, alt kolun üst kola göre dönüşüdür. Düz bacakta 0° olur. Tabloda diz arkaya bakar.',9.35,slate,lead=4.7)
sub(15,222,'Erişim sınırını dene')
para(15,229,180,'Ters kinematik, istenen ayak konumundan eklem açılarını hesaplar. Kalça yüksekliğini 200 mm yap. Uçlarda gereken mesafe yaklaşık 202,2 mm olur ve iki kolun toplamını aşar. Kırmızı uyarıyı gördükten sonra 160 mm’ye dön. Play’e basıp Scene görünümüne geri geç.',9.8,slate,lead=4.85)
txt(15,249,'Bu deney yalnızca geometriyi gösterir. Denge, sürtünme ve temas kuvvetleri ayrıca incelenir.',9.15,teal,'B',lim=180)
sources([('GDC  /  Makine animasyonu',demo),('Guerrilla  /  Decima',decima),('Fireclaw örneği',game),('Hareket ve yapay zekâ',talk)],261)
sources([('Unity  /  Gizmos',gizmos),('Unity  /  Articulation Body',body),('Illinois  /  Ters kinematik',ik)])
c.showPage()
head(3,'03    /    Parça üretimi')
title('Önce pimi dene, sonra kolu bas','Bu tasarım elle hareket ettirilen bir maket. Bir kolu iki kez basarak kalça ve diz hareketini incelersin. Eksenler arasındaki uzaklık 100 mm, parçanın toplam boyu 118 mm.')
box(15,56,180,62,fog,None,2)
box(30,70,118,18,white,ink,9,.38)
box(54,76,70,6,fog,ink,3,.32)
for x in (39,139):
 circ(x,79,1.65,fog,ink,.4)
 ln(x-4,79,x+4,79,teal,.2)
 ln(x,61,x,83,teal,.2)
ln(39,64,139,64,teal,.25)
box(73,60,32,7,fog)
txt(89,65.5,'100 mm',9,teal,'B','center')
txt(154,76,'Bir kol',9.6,ink,'B')
txt(154,82,'118 × 18 × 4 mm',9,slate,'I')
txt(154,88,'2 adet bas',9,slate,'I')
path([(30,97),(33,94),(80,94),(80,108),(30,108)],ink,.34,white,True)
for i,dim in enumerate(['3,00','3,15','3,30','3,45','3,60']):
 x=35+10*i
 circ(x,101,1.5+.075*i,fog,ink,.28)
 txt(x,113,dim,7.7,slate,'M','center')
txt(89,99.5,'Delik numunesi   /   50 × 14 × 4 mm',9.5,ink,'B')
para(89,105.2,100,'Kesik köşe sol üstteyken delik çapları soldan sağa 0,15 mm artar. Ölçüler milimetredir.',9.25,slate,lead=4.6)
item('1',129,'Bir numune bas','CAD klasöründeki Numune.stl dosyasını düz yüzeyi tablada olacak şekilde, gerçek boyutta bas. Dilimleyicide 50 × 14 × 4 mm görmelisin. İlk geçme deneyi için PLA kullanabilirsin.')
item('2',150,'Pime uygun deliği bul','Düz, yaklaşık 3 mm çaplı bir pimi ölç. Zorlamadan dönen ve yana en az oynayan deliği seç. Hiçbiri uymuyorsa önce yazıcı ayarlarını kontrol et. Deliği zorla genişletme.')
item('3',171,'Tek bir çap seçip iki aynı parça üret','Örneğin 3,30 mm uyduysa Kol_3.30mm.stl dosyasından iki tane bas. Numuneyle aynı malzemeyi, yönü ve ayarları koru. STEP dosyası düzenleme, SCAD dosyası ölçü değiştirme içindir.')
item('4',192,'Kalçayı sabitle ve dizi serbest bırak','İki kolu dizde düz pim ve araya ince pul koyarak bağla. Pimi uygun tutucuyla emniyete al. Üst kolun diğer ucunu sabit bir plakada dönebilecek şekilde yatakla. Alt uç deliği ayak merkezidir.')
box(15,212,180,33,warm,None,2)
txt(20,220,'Geçme kontrolü',10.8,amber,'B')
para(20,226,169,'Dizi elle 10 kez yavaşça açıp kapat. Sıkışma, çatlak veya belirgin yan boşluk varsa dur. Sürtünmenin puldan mı, eğik eksenden mi, delik çapından mı geldiğini ayrı ayrı kontrol et. Parça soğuduktan sonra delik merkezleri arasını ölç ve kaydet.',9.8,ink,lead=4.95)
para(15,254,180,'Neden numune? Baskı yönü, malzeme ve kalibrasyon delik çapını etkiler. ODRI özellikle rulman yuvalarını kritik görüyor. Bu maketteki pim boşluğunu rulman geçmesine uygulama.',9.45,slate,lead=4.8)
sources([('Prusa  /  Tolerans ve yön',prusa),('ODRI  /  Baskı notları',printnote),('Pupper  /  Örnek eklem montajı',pup)])
c.showPage()
head(4,'04    /    Motorlu deney')
title('Motoru seçmeden önce','İki eklemin de dönmesi için gereken tork, yükün büyüklüğüne ve hangi noktadan etki ettiğine bağlı. Önce yükü ve kol kütlelerini ölç. Motoru daha sonra seç.')
sub(15,61,'Aynı kuvvet iki eklemi farklı etkiler')
box(15,67,180,53,pale,None,2)
ln(54,74,54,112,slate,.25,(1,1))
ln(39,92,54,92,teal,.32,(.8,.7))
ln(39,92,39,112,teal,.28,(.8,.7))
ln(39,109,54,109,teal,.35)
ln(54,74,39,92,slate,1.8);ln(39,92,54,110,teal,1.8)
for x,y in [(54,74),(39,92),(54,110)]:circ(x,y,1.9,white,ink,.55)
path([(54,107),(54,94),(52.5,97),(54,94),(55.5,97)],amber,.65)
txt(58,75,'Kalça',8.6,ink,'B');txt(26,93,'Diz',8.6,ink,'B')
txt(58,99,'5 N',9.2,amber,'B');txt(46.5,115,'60 mm',8.3,teal,'B','center')
txt(78,76,'Orta basışta örnek hesap',10.5,teal,'B')
para(78,82.2,111,'Ayağa yukarı doğru 5 N uygulandığını varsay. Ayak kalçanın tam altında, diz ise 60 mm geride. Torku kuvvet ile yatay uzaklığı çarparak bul.',9.5,slate,lead=4.8)
txt(78,102,'Diz       5 N × 0,060 m = 0,30 N·m',10,ink,'B')
txt(78,109,'Kalça   5 N × 0,000 m = 0,00 N·m',10,ink,'B')
para(15,128,180,'Bu sonuç yalnızca düşey kuvvetin etkisini verir. Kalça motoru ayrıca kolların ve diz motorunun ağırlığını taşır. Gerçek hesapta ivme, sürtünme, darbe ve yatay kuvvetler de hesaba katılır.',9.7,slate,lead=4.9)
sub(15,147,'Hangi parçaları yapacağız?')
table(153,[19,63,114],['Parça','Karar','Seçim ölçütü'],[
 ('Üst ve alt kol','Yeniden tasarla','Motor flanşı ve eksen aralığı'),
 ('Yatak ve sehpa','Üret, rijit tabana sabitle','Eş eksenlilik ve kablo boşluğu'),
 ('Pim, rulman, pul','Standart parça kullan','Mil çapı ve beklenen yük'),
 ('2 akıllı servo','Yük hesabından sonra','Sürekli tork, hız ve geri bildirim'),
 ('Kontrol ve besleme','Servoyla eşleştir','Arayüz, gerilim ve akım sınırı')],9.2,9.2,9.05)
para(15,216,180,'Servonun kilitlenme torku sürekli çalışma kapasitesi değildir. Hız ve tork eğrisini, çalışma süresini ve ısınmayı kontrol et. Baskı maketini motor miline doğrudan takma.',9.6,slate,lead=4.9)
box(15,231,180,31,warm,None,2)
txt(20,239,'İlk enerjili deneme',10.7,amber,'B')
para(20,245,169,'Sehpayı sabitle. Güç kapalıyken kabloları ve eklem sınırlarını kontrol et. Güç kesme anahtarı erişilebilir olsun. Yüksüz, düşük hızda ve birer eklemle başla. Elini hareket alanından uzak tut. Beklenmeyen harekette gücü kes.',9.6,ink,lead=4.9)
sources([('Northwestern  /  Kuvvet',torque),('ROBOTIS  /  Motor seçimi',guide),('ROBOTIS  /  Test güvenliği',safe)])
c.showPage()
head(5,'05    /    A4 kesim şablonu')
title('Karton bacak  /  Bire bir ölçek','A4 kâğıda tek yüz, %100 ölçekte bas. “Sayfaya sığdır” kapalı olsun. Aşağıdaki çizgiyi cetvelle ölç. Tam 50 mm ise sağdaki iki şeridi kartona yapıştırıp dış çizgilerden kes.')
ln(15,56,65,56,ink,.48)
for i in range(6):ln(15+10*i,54.7,15+10*i,57.3,ink,.35)
txt(69,57,'50 mm',8.9,slate,'M')
txt(195,57,'2 şerit   /   2 kâğıt perçini',9,ink,'B','right')
for i in range(13):ln(15+10*i,66,15+10*i,246,('#C1D3D7' if i%5==0 else '#E1E9EB'),.16)
for i in range(19):ln(15,66+i*10,135,66+i*10,('#C1D3D7' if i%5==0 else '#E1E9EB'),.16)
def cross(x,y,rad=2.9,hole=False):
 if hole:circ(x,y,1.65,white,ink,.25)
 ln(x-rad,y,x+rad,y,ink,.22);ln(x,y-rad,x,y+rad,ink,.22)
ln(105,76,105,236,slate,.25,(1.15,1.3))
ln(105,76,45,156,slate,.32,(1.15,1.3));ln(45,156,105,236,slate,.32,(1.15,1.3))
circ(105,76,4,white,ink,.4);cross(105,76,2.7,True)
txt(112,77,'Kalça',9.5,ink,'B')
circ(45,156,2.5,white,slate,.35);cross(45,156,1.7)
txt(18,164,'Diz  /  %30',8.4,slate,'B')
box(19,71,42,27,white,grid,1.5)
txt(22,78,'Kareler 10 mm',9,teal,'B')
txt(22,84,'Kalçayı işarete',8.8,slate)
txt(22,89,'sabitle. Diz sola',8.8,slate)
txt(22,94,'doğru kıvrılsın.',8.8,slate)
ln(75,236,135,236,amber,.7)
arcpath(105,236,1,teal,.77)
for i,(x,y) in enumerate([(135,236),(105,236),(75,236),(105,206)]):
 circ(x,y,2.4,white,ink,.35);cross(x,y,1.7)
 txt(x,y+8 if i<3 else y-4.8,str(i+1),10.8,amber if i<3 else teal,'B','center')
txt(18,223,'Zemin',9,slate,'B')
ln(15,236,75,236,slate,.28,(1.3,1.1))
txt(18,230,'60 mm yatay',8.6,slate)
ln(142,65,142,247,slate,.3,(2,2))
for x,n,label,labels in [(157,'A','Üst kol',('Kalça','Diz')),(185,'B','Alt kol',('Diz','Ayak'))]:
 txt(x,74,label,9.6,ink,'B','center')
 box(x-9,80,18,118,white,ink,9,.35)
 for y,v in [(89,labels[0]),(189,labels[1])]:
  cross(x,y,3.2,True)
  txt(x,y+(10 if y==89 else -8),v,8.1,ink,'B','center')
 circ(x,120,4.5,pale,teal,.4)
 txt(x,121.3,n,10.2,teal,'B','center')
 ln(x,130,x,151,slate,.3,(1,1.3))
 txt(x,160,'100',9.3,ink,'M','center')
 txt(x,165,'mm',8,slate,'M','center')
txt(147,209,'Birleştirme',9.6,ink,'B')
para(147,215,48,'A ve B’nin dizlerini bir perçinle birleştir. A’nın kalçasını soldaki kalça noktasına ikinci perçinle tuttur. Ayak deliği açık kalsın.',8.9,slate,lead=4.35)
box(15,252,180,20,pale,None,1.7)
txt(19,260,'Ayak deliğinin merkezini 1, 2, 3, 4 ve tekrar 1 üzerinden geçir.',10.1,teal,'B')
txt(19,266.5,'2. konumda diz soldaki küçük artıya denk gelmeli. Gelmiyorsa delik merkezlerini kontrol et.',9.1,ink)
c.showPage()
c.save()
