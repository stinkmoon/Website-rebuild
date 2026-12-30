import glyphsLib,sys
f=glyphsLib.GSFont(sys.argv[1])
ds=glyphsLib.to_designspace(f,minimal=False)
for s in ds.sources:
    print(s.styleName,s.location,s.layerName,len(s.font),s.font.info.capHeight,s.font.info.xHeight,s.font.info.ascender,s.font.info.descender,len(s.font.kerning),len(s.font.groups))
    if s.layerName is None and s.location.get('Width')==100 and s.location.get('Italic')==0:
        s.font.save(f"build/src-{int(s.location['Weight'])}.ufo",overwrite=True)
