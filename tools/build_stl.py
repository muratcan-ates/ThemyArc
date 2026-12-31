"""OpenSCAD CLI ile yalnızca pasif maket parçalarını yeniden oluşturur."""
from pathlib import Path
from subprocess import run
folder=Path(__file__).resolve().parents[1]/'CAD'
def export(name,param):
    run(['openscad','--export-format','binstl','-o',name,'-D',param,'ThemyArc.scad'],cwd=folder,check=True)
export('Numune.stl','parca="numune"')
for size in (3,3.15,3.30,3.45,3.60):
    export(f'Kol_{size:.2f}mm.stl',f'delik={size:.2f}')
