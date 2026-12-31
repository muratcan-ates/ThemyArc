// ThemyArc 01 • elde çevrilen masa maketi, yük taşımaz. Tüm ölçüler mm.
// OpenSCAD: parca ve delik değerlerini seç, F6 ile işle, STL olarak dışa aktar.
parca = "kol"; // [kol,numune]
delik = 3.30; // [3:0.05:3.60]
eksen_arasi = 100; // [80:1:120]
kalinlik = 4; // [3:0.5:5]
$fn = 128;

// İki ucun merkezleri (0,0) ve (uzunluk,0).
module kapsul(uzunluk, yaricap) {
    hull() for (x = [0,uzunluk]) translate([x,0]) circle(r=yaricap);
}
module baglanti() {
    difference() {
        kapsul(eksen_arasi,9);
        for(x=[0,eksen_arasi]) translate([x,0]) circle(d=delik);
        translate([18,0]) kapsul(eksen_arasi-36,3);
    }
}
module numune() {
    // Kesik köşe solda ve üstteyken soldan sağa çaplar 3,00 ... 3,60 mm.
    difference() {
        polygon([[0,0],[50,0],[50,14],[3,14],[0,11]]);
        for(i=[0:4]) translate([5+i*10,7]) circle(d=3+i*0.15);
    }
}
assert(eksen_arasi>36 && delik>0 && delik<10 && kalinlik>0);
assert(parca=="kol" || parca=="numune");
linear_extrude(height=kalinlik) {
    if(parca=="kol") baglanti();
    if(parca=="numune") numune();
}
