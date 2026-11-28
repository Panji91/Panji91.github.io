import hashlib,json,pathlib,urllib.request,zipfile,io
ROOT=pathlib.Path("assets/pankigame/v820/textures")
ROOT.mkdir(parents=True,exist_ok=True)
LIMIT=25_000_000
records=[]
def fetch(url,limit):
    req=urllib.request.Request(url,headers={"User-Agent":"AshenOathAssetBuilder/8.20"})
    with urllib.request.urlopen(req,timeout=120) as r:
        data=r.read(limit+1)
    if len(data)>limit: raise ValueError("size limit: "+url)
    return data
for asset in ["PavingStones147","PavingStones069","PavingStones143"]:
    url="https://ambientcg.com/get?file="+asset+"_1K-JPG.zip"
    data=fetch(url,30_000_000)
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        selected=[i for i in z.infolist() if i.filename.lower().endswith((".jpg",".png")) and any(k in i.filename.lower() for k in ["color","normalgl","roughness","ambientocclusion"])]
        if not any("color" in i.filename.lower() for i in selected): raise ValueError("missing color: "+asset)
        for i in selected:
            if i.file_size>LIMIT: raise ValueError("oversize")
            name=pathlib.PurePosixPath(i.filename).name
            if not name.startswith(asset+"_"): raise ValueError("unexpected name")
            content=z.read(i)
            p=ROOT/name
            p.write_bytes(content)
            records.append({"path":name,"sha256":hashlib.sha256(content).hexdigest(),"bytes":len(content),"source":url,"license":"CC0-1.0"})
(ROOT/"manifest.json").write_text(json.dumps(records,indent=2)+"\n")
print("Validated",len(records),"texture files")
