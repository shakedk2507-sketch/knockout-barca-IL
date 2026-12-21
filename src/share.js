export async function share(a,b,story){
  const url=location.origin,text=`${a.name} נגד ${b.name}. מי עולה? הצביעו בנוקאאוט 433`
  if(!story)return window.open('https://wa.me/?text='+encodeURIComponent(text+'\n'+url),'_blank')
  const c=document.createElement('canvas');c.width=1080;c.height=1920
  const x=c.getContext('2d');x.fillStyle='#0c1a3a';x.fillRect(0,0,1080,1920)
  x.direction='rtl';x.textAlign='center'
  const line=(t,y,size,color='#fff')=>{x.fillStyle=color;x.font=`900 ${size}px Heebo, sans-serif`;x.fillText(t,540,y,980)}
  line('נוקאאוט 433',300,90,'#e9bd4a');line(a.name,800,120);line('נגד',980,70,'#e9bd4a')
  line(b.name,1180,120);line('מי עולה? הצביעו',1550,70);line(location.host,1660,45,'#e9bd4a')
  const blob=await new Promise(r=>c.toBlob(r,'image/png'))
  const file=new File([blob],'battle.png',{type:'image/png'})
  if(navigator.canShare?.({files:[file]}))return navigator.share({files:[file],text}).catch(()=>{})
  const l=document.createElement('a');l.href=URL.createObjectURL(blob);l.download=file.name;l.click()
}
