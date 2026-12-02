(() => {
const section = { title:'Pola komunikasi', code:'CPQ-SF', art:2, intro:'Pikirkan bagaimana Anda dan pasangan biasanya menghadapi persoalan. Pilih angka yang menggambarkan seberapa mungkin setiap perilaku terjadi.', questions:[
'Kedua pasangan sama-sama menghindari pembahasan masalah tersebut.','Kedua pasangan sama-sama berusaha mendiskusikan masalah tersebut.','Saya berusaha memulai diskusi, sementara pasangan saya berusaha menghindari diskusi tersebut.','Pasangan saya berusaha memulai diskusi, sementara saya berusaha menghindari diskusi tersebut.','Kedua pasangan saling mengungkapkan perasaan satu sama lain.','Kedua pasangan saling menyalahkan, menuduh, atau mengkritik satu sama lain.','Kedua pasangan saling mengusulkan kemungkinan solusi dan jalan tengah (kompromi).','Saya menekan, mengomel, atau menuntut, sementara pasangan saya menarik diri, terdiam, atau menolak membahas masalah itu lebih lanjut.','Pasangan saya menekan, mengomel, atau menuntut, sementara saya menarik diri, terdiam, atau menolak membahas masalah itu lebih lanjut.','Saya melontarkan kritik, sementara pasangan saya membela diri.','Pasangan saya melontarkan kritik, sementara saya membela diri.']};
let state;
const fresh=()=>({id:crypto.randomUUID(),i:0, answers:Array(section.questions.length).fill(null), profile:{}, eligible:{},consent:false,reviewing:false});
const mount=()=>document.getElementById('main');
// A single canvas stays mounted throughout the questionnaire. The pigment
// changes in irregular bands while a slow wave continues across each print.
let paintStage;
function preparePaint(canvas) {
 const ctx = canvas.getContext('2d');
 const motion = matchMedia('(prefers-reduced-motion: reduce)');
 const cache = new Map();
 let frameId = 0, previous = null, incoming = null, begun = 0, requested = -1;
 function pigment(index) {
   if (!cache.has(index)) {
     const image = new Image();
     image.src = 'items/' + String(index + 1).padStart(2,'0') + '.webp';
     cache.set(index, image.decode().then(()=>image).catch(()=>null));
   }
   return cache.get(index);
 }
 function paint(time) {
   cancelAnimationFrame(frameId);
   if (!incoming || !canvas.isConnected) return;
   if (!ctx) { canvas.style.backgroundImage = 'url('+incoming.src+')'; return; }
   const size=canvas.width;
   const still=motion.matches;
   const progress=still?1:Math.min(1,(time-begun)/1200);
   ctx.clearRect(0,0,size,size);
   if (still) {ctx.drawImage(incoming,0,0,size,size);return;}
   for(let y=0;y<size;y+=6) {
     const v=y/size;
     const phase=time/3800;
     const wave=Math.sin(v*7+phase)*2.2+Math.sin(v*13-phase*.7)*.8;
     const drift=Math.sin(phase*.7+v*4)*1.3;
     const height=Math.min(6,size-y);
     const stripe=(img,alpha,shift)=>{
       if(!img||alpha<=0)return;
       ctx.globalAlpha=alpha;
       ctx.drawImage(img,0,Math.max(0,Math.min(img.height-1,v*img.height+drift)),img.width,Math.max(1,height*img.height/size),wave+shift-5,y,size+10,height);
     };
     const mix=Math.min(1,Math.max(0,progress*1.65-v*.45-.10*(1+Math.sin(v*8))));
     const ease=mix*mix*(3-2*mix);
     if(previous && progress<1)stripe(previous,1,-ease*1.5);
     stripe(incoming,previous && progress<1?ease:1,(1-ease)*1.5);
   }
   ctx.globalAlpha=1;
   if(progress>=1)previous=null;
   if(!document.hidden)frameId=requestAnimationFrame(paint);
 }
 const refresh=()=>paint(performance.now());
 motion.addEventListener('change',refresh);
 document.addEventListener('visibilitychange',refresh);
 return {
   async show(index) {
     requested=index;
     const image=await pigment(index);
     if(index!==requested||!canvas.isConnected||!image)return;
     previous=incoming;incoming=image;begun=performance.now();refresh();
     if(index<28)void pigment(index+1);
   },
   dispose() { requested=-1;cancelAnimationFrame(frameId);motion.removeEventListener('change',refresh);document.removeEventListener('visibilitychange',refresh); }
 };
}
function frame(label,title,body,art=2,questionIndex=null) {
 document.body.dataset.chapter=String(art);
 const main=mount(),question=questionIndex!==null;
 let page=main.querySelector('.survey-page');
 if(!page){
   main.innerHTML='<section class="survey-page"><div class="survey-art" aria-hidden="true"><canvas width="480" height="480"></canvas></div><div class="survey-shell"><div class="survey-sheet"></div></div></section>';
   page=main.querySelector('.survey-page');
 }
 page.style.setProperty('--chapter','url(chapter'+art+'.webp)');
 page.classList.toggle('question-spread',question);
 if(question){
   if(!paintStage)paintStage=preparePaint(page.querySelector('canvas'));
   paintStage.show(questionIndex);
 } else if(paintStage){
   paintStage.dispose();paintStage=null;
   const canvas=page.querySelector('canvas');
   canvas.getContext('2d')?.clearRect(0,0,canvas.width,canvas.height);
 }
 page.querySelector('.survey-sheet').innerHTML='<p class="survey-label">'+label+'</p><h1 tabindex="-1">'+title+'</h1>'+body;
 window.scrollTo(0,0);page.querySelector('h1').focus({preventScroll:true});
}
const actions=(next='Lanjut',back='Kembali')=>'<div class="survey-actions"><button type="button" class="survey-back">'+back+'</button><button class="survey-next" type="submit">'+next+'</button></div>';
function bind(next,back){
 const form=mount().querySelector('form');
 form.onsubmit=e=>{e.preventDefault();next(form)};
 form.querySelector('.survey-back').onclick=back;
}
const home=()=>location.reload();
function eligibility(){
 const choices=(name,label)=>'<fieldset><legend>'+label+'</legend><div class="survey-choices">'+['Ya','Tidak'].map(val=>'<label><input required type="radio" name="'+name+'" value="'+val+'" '+(state.eligible[name]===val?'checked':'')+'>'+val+'</label>').join('')+'</div></fieldset>';
 frame('Sebelum mulai','Apakah survei ini sesuai untuk Anda?','<form>'+choices('adult','Apakah Anda berusia 18 tahun atau lebih?')+choices('married','Apakah Anda saat ini menikah?')+choices('ethnic','Apakah Anda dan pasangan memiliki latar belakang etnis yang berbeda?')+actions()+'</form>');
 bind(f=>{state.eligible=Object.fromEntries(new FormData(f)); if(Object.values(state.eligible).every(v=>v==='Ya'))consent();else end('Terima kasih atas minat Anda.','Survei ini ditujukan untuk peserta dewasa yang menikah dengan pasangan berlatar belakang etnis berbeda.')},home);
}
function consent(){
 const cards=[['Tujuan penelitian','Memahami pola komunikasi pasangan lintas etnis ketika persoalan muncul dan selama persoalan dibicarakan.'],['Pengalaman Anda','Ada 11 pertanyaan tentang cara Anda dan pasangan biasanya menghadapi persoalan. Jawablah sendiri, terpisah dari pasangan Anda.'],['Nama dan privasi','Dalam penelitian, nama lengkap Anda dan pasangan digunakan untuk memasangkan jawaban. Jawaban dapat dikaitkan dengan nama dan tidak ditampilkan kepada pasangan.'],['Pilihan Anda','Partisipasi bersifat sukarela. Anda dapat berhenti kapan saja sebelum mengirim jawaban.'],['Tentang pratinjau ini','Gunakan nama rekaan. Isian hanya berada di halaman ini dan tidak dikirim. Kontak peneliti, akses data, masa simpan, dan ketentuan penarikan akan dilengkapi sebelum penelitian dibuka.']];
 if (window.cpqCollector.enabled) cards[cards.length-1]=['Penyimpanan data','Setelah Anda memilih Kirim jawaban, 11 jawaban dan data pasangan akan disimpan di Google Sheets peneliti. Nama dan jawaban dihubungkan melalui ID respons.'];
 frame('Persetujuan partisipasi','Sebelum kita mulai',cards.map(([h,p])=>'<div class="survey-note"><h2>'+h+'</h2><p>'+p+'</p></div>').join('')+'<form><label class="survey-check"><input id="agree" required type="checkbox" '+(state.consent?'checked':'')+'>Saya telah membaca informasi di atas dan bersedia berpartisipasi.</label>'+actions('Saya setuju, lanjutkan','Saya tidak bersedia')+'</form>');
 const agree=mount().querySelector('#agree'),btn=mount().querySelector('.survey-next');btn.disabled=!agree.checked;agree.onchange=()=>btn.disabled=!agree.checked;
 bind(()=>{state.consent=true;profile()},()=>end('Terima kasih.','Anda telah memilih untuk tidak berpartisipasi. Tidak ada jawaban yang dikirim.'));
}
function profile(){
 const fields=[['self','Nama lengkap Anda'],['partner','Nama lengkap pasangan Anda'],['ethnicity','Etnis Anda'],['partnerEthnicity','Etnis pasangan Anda']];
 frame('Tentang Anda','Tentang Anda dan pasangan','<p>'+(window.cpqCollector.enabled?'':'Untuk pratinjau, gunakan nama rekaan. ')+'Anda dapat menyebutkan lebih dari satu etnis.</p><form>'+fields.map(([key,label])=>'<label class="survey-field">'+label+'<input required maxlength="120" autocomplete="off" name="'+key+'"></label>').join('')+actions()+'</form>');
 for(const [key] of fields)mount().querySelector('[name="'+key+'"]').value=state.profile[key]||'';
 bind(f=>{for(const field of f.querySelectorAll('input')){if(!field.value.trim()){field.value='';field.reportValidity();return}}state.profile=Object.fromEntries(new FormData(f));intro()},consent);
}
function intro(){
 frame(section.code,section.title,'<p>'+section.intro+'</p><p>Empat pertanyaan pertama membahas saat persoalan muncul. Tujuh berikutnya membahas saat persoalan sedang dibicarakan.</p><form>'+actions('Mulai 11 pertanyaan')+'</form>',section.art);
 bind(()=>{state.i=0;question()},profile);
}
function question(){
 const i=state.i, number=i+1;
 const context=i<4?'Ketika suatu masalah atau persoalan muncul dalam hubungan, seberapa besar kemungkinan…':'Selama diskusi mengenai masalah atau persoalan tersebut berlangsung, seberapa besar kemungkinan…';
 const options=Array.from({length:9},(_,j)=>'<label><input required type="radio" name="answer" value="'+(j+1)+'" '+(state.answers[i]===j+1?'checked':'')+'><span>'+(j+1)+'</span></label>').join('');
 frame('Pola komunikasi · '+number+' / 11',section.questions[i],'<progress max="11" value="'+number+'" aria-label="Pertanyaan '+number+' dari 11"></progress><p>'+context+'</p><form><fieldset><legend>Pilih satu jawaban</legend><div class="survey-scale">'+options+'</div><div class="survey-cues"><span>1 · Sangat tidak mungkin</span><span>5 · Cukup mungkin / Netral</span><span>9 · Sangat mungkin</span></div></fieldset>'+actions(state.reviewing?'Kembali ke ringkasan':'Lanjut')+'</form>',section.art,i+18);
 const form=mount().querySelector('form');
 form.onchange=()=>state.answers[i]=Number(form.elements.answer.value);
 bind(()=>{
   if(state.reviewing || number===section.questions.length){state.reviewing=false;review()}
   else{state.i++;question()}
 },()=>{
   if(state.reviewing){state.reviewing=false;review()}
   else if(i===0)intro();
   else{state.i--;question()}
 });
}
function review(){
 const edits=section.questions.map((_,i)=>'<button type="button" data-index="'+i+'" aria-label="Tinjau pertanyaan '+(i+1)+'">'+(i+1)+'</button>').join('');
 frame('Ringkasan','Tinjau jawaban Anda','<p>Pilih nomor untuk memeriksa atau mengubah jawaban Anda.</p><details open class="survey-note"><summary>Pola komunikasi · '+state.answers.filter(Number.isInteger).length+'/11 terisi</summary><div class="survey-edit">'+edits+'</div></details><form>'+actions('Kirim jawaban')+'<p role="status" aria-live="polite" id="send-status"></p></form>',section.art);
 mount().querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>{state.i=Number(b.dataset.index);state.reviewing=true;question()});
 let sending=false;
 bind(async form=>{
   if(sending) return;
   sending=true;
   const buttons=[...mount().querySelectorAll('button')];
   buttons.forEach(b=>b.disabled=true);
   const status=form.querySelector('#send-status');
   status.textContent='Sedang menyimpan jawaban Anda…';
   try {
     await window.cpqCollector.send(state.id,state.answers,state.profile,state.consent);
   } catch {
     sending=false;
     buttons.forEach(b=>b.disabled=false);
     status.textContent='Penyimpanan belum terkonfirmasi. Jawaban Anda masih ada di sini. Periksa koneksi, lalu pilih Kirim jawaban untuk mencoba lagi.';
     return;
   }
   document.body.classList.add('confirmed');
   end('Terima kasih sudah berbagi.','Jawaban Anda sudah tersimpan. Terima kasih telah meluangkan waktu untuk menceritakan pengalaman Anda. Anda dapat menutup halaman ini.');
 },()=>{state.i=section.questions.length-1;question()});
}
function end(title,p){state=fresh();frame('Penelitian pasangan',title,'<p>'+p+'</p><button class="survey-next" id="survey-home">Kembali ke beranda</button>');mount().querySelector('#survey-home').onclick=home}
function meetResearcher(){
 state=fresh();
 frame('Perkenalan peneliti','Salam kenal, saya Noviani.', '<p>Saya Noviani Sujarwo, mahasiswa Magister Psikologi Unika Atma Jaya. Saya meneliti pengalaman pasangan suami istri yang berasal dari latar belakang etnis berbeda.</p><p>Saya ingin memahami cara pasangan berkomunikasi ketika persoalan muncul dan saat mereka membicarakannya. Anda dan pasangan akan mengisi survei ini secara terpisah, masing-masing dari sudut pandang sendiri.</p><p>Silakan luangkan waktu untuk membaca informasi penelitian sebelum memilih untuk ikut serta.</p><form>'+actions('Lanjut ke survei','Kembali ke beranda')+'</form>');
 bind(eligibility,home);
}
window.meetResearcher=meetResearcher;
window.startSurvey=meetResearcher;
})();
