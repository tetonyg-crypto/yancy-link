// Options are local preview candidates. Only curated, known filenames are resolved.
export const sets={
 kick:['Kick',
   ['Studio cut','kick-tight','50% 50%','loop'],
   ['Reel cut','kick-reel','50% 50%','loop']],
 tiktok:['TikTok',
   ['Red wall','p3392','50% 50%'],
   ['Low angle','p8715','60% 52%'],
   ['Blue lights','flash','50% 32%','original']],
 x:['X',
   ['Restaurant','p8074','52% 48%'],
   ['Black tee','p8907','46% 40%'],
   ['At the wheel','drive','48% 36%','original']],
 lounge:['The Clip Lounge',
   ['Montage','lounge','50% 50%','loop'],
   ['In conversation','conversation','50% 50%'],
   ['The reaction','smile','50% 50%'],
   ['Wide shot','roundtable','50% 58%']],
 sa:['Social Automatic',
   ['Studio reel','studio','50% 50%','loop'],
   ['Social edits','social','50% 50%','loop']],
 school:['Online school',
   ['Talking','school','50% 50%','loop']],
 lab:['The Open Lab',
   ['The lab','open-lab','52% 55%','original'],
   ['At the desk','B03','50% 52%'],
   ['Working live','B01','50% 44%'],
   ['On stream','C01','50% 52%']]
};
export function getOption(key,value){
 const [, ...rows]=sets[key];
 const [name,id,pos,kind]=rows.find(row=>row[1]===value)||rows[0];
 const file=(kind==='original'?'media/':'cuts/')+id;
 return {name,id,pos,src:file+(/^p\d+$/.test(id)?'.webp':'.jpg'),video:kind==='loop'?file+'.mp4':''};
}
