// 12/13 아스트라: 분홍 디카 앨범의 사진 형식에 다시 꾸밀 수 있는 케이스 상태를 함께 보관한다.
window.PhonecaseAlbum = (() => {
  let opening;
  function open(){
    if(!opening)opening=new Promise((resolve,reject)=>{
      const r=indexedDB.open('slime-pinkcam',1);
      r.onupgradeneeded=()=>r.result.createObjectStore('p',{keyPath:'id'});
      r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>{db.close();opening=null;};resolve(db);};
      r.onerror=()=>{opening=null;reject(r.error);};
    });
    return opening;
  }
  async function transact(mode,run){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('p',mode), req=run(tx.objectStore('p'));
      tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.failed||tx.error||Error('album'));
    });
  }
  // Some WebViews draw the canvas correctly but return null from their JPEG encoder.
  async function imageBlob(canvas,quality){
    const jpg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
    if(jpg)return jpg;
    const {width,height}=canvas;
    const rgba=canvas.getContext('2d').getImageData(0,0,width,height).data;
    const stride=1+width*4,scanlines=new Uint8Array(height*stride);
    for(let y=0;y<height;y++)scanlines.set(rgba.subarray(y*width*4,(y+1)*width*4),y*stride+1);
    function word(n){return Uint8Array.of(n>>>24,n>>>16,n>>>8,n);}
    // Stored DEFLATE blocks also work in WebViews without CompressionStream.
    const blocks=[Uint8Array.of(120,1)];
    let sum=1,weighted=0;
    for(let offset=0;offset<scanlines.length;offset+=65535){
      const part=scanlines.subarray(offset,offset+65535),len=part.length;
      blocks.push(Uint8Array.of(offset+len===scanlines.length?1:0,len,len>>>8,~len,(~len)>>>8),part);
      for(const byte of part){sum=(sum+byte)%65521;weighted=(weighted+sum)%65521;}
    }
    blocks.push(word(weighted*65536+sum));
    const compressed=new Uint8Array(await new Blob(blocks).arrayBuffer());
    function chunk(name,data){
      const type=new TextEncoder().encode(name);
      let crc=-1;
      for(const bytes of [type,data])for(const byte of bytes){
        crc^=byte;
        for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
      }
      return new Blob([word(data.length),type,data,word(~crc)]);
    }
    const header=Uint8Array.of(...word(width),...word(height),8,6,0,0,0);
    return new Blob([Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',header),
      chunk('IDAT',compressed),chunk('IEND',new Uint8Array())],{type:'image/png'});
  }
  async function thumbnail(canvas){
    const url=canvas.toDataURL('image/jpeg',.82);
    if(url.startsWith('data:image/'))return url;
    const blob=await imageBlob(canvas,.82);
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);
    });
  }
  function readPhoto(record){
    if(record?.photoBytes){
      record.blob=new Blob([record.photoBytes],{type:record.photoType});
      delete record.photoBytes;
    }
    return record;
  }
  function insert(record){
    return transact('readwrite',store=>{
      const count=store.count();
      count.onsuccess=()=>{
        if(count.result>=30)store.transaction.abort();
        else try{store.add(record);}catch(e){store.transaction.failed=e;store.transaction.abort();} // 바로 던진 DataCloneError를 save()가 알아보게
      };
      return count;
    });
  }
  return {
    imageBlob,thumbnail,readPhoto,
    async list(){return (await transact('readonly',s=>s.getAll())).filter(r=>r.caseDesign).map(readPhoto).sort((a,b)=>b.t-a.t);},
    async get(id){return readPhoto(await transact('readonly',s=>s.get(id)));},
    remove:id=>transact('readwrite',s=>s.delete(id)),
    async save(record){
      try{await insert(record);}
      catch(error){
        if(!['UnknownError','DataCloneError'].includes(error.name))throw error;
        const {blob,...rest}=record;
        await insert({...rest,photoBytes:await blob.arrayBuffer(),photoType:blob.type});
      }
    }
  };
})();
