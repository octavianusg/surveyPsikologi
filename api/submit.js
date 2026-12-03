const collector = 'https://script.google.com/macros/s/AKfycbyE6-Bim4WMIlmMLQkTf7Y6TZeDYeYVm0LQJx1faOTGBO76VCEvYmE68TF3bip2tYxkSg/exec';
function json(status, saved) {
  return Response.json({saved}, {status, headers:{'Cache-Control':'no-store'}});
}
function valid(p) {
  return p && typeof p.id === 'string' && /^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(p.id)
    && p.consent === true && p.version === 'CPQ-ID-1' && Array.isArray(p.answers)
    && p.answers.length === 11 && p.answers.every(n=>Number.isInteger(n) && n>=1 && n<=9)
    && ['self','partner','ethnicity','partnerEthnicity'].every(k=>typeof p.profile?.[k]==='string' && p.profile[k].trim() && p.profile[k].length<=120)
    && ['Laki-laki','Perempuan'].includes(p.profile.gender)
    && int(p.profile.relYears,0,80);
}
function int(n,min,max) {
  return Number.isInteger(n) && n>=min && n<=max;
}
async function submit(req) {
  if(req.method!=='POST') return json(405,false);
  if(req.headers.get('Origin')!==new URL(req.url).origin) return json(403,false);
  if(!req.headers.get('Content-Type')?.startsWith('application/json')) return json(415,false);
  const body=await req.text();
  if(body.length>5000) return json(413,false);
  let p;
  try {p=JSON.parse(body)} catch {return json(400,false)}
  if(!valid(p)) return json(400,false);
  try {
    const res=await fetch(collector,{method:'POST',body:new URLSearchParams({payload:JSON.stringify(p)}),redirect:'follow',signal:AbortSignal.timeout(50000)});
    const receipt=res.ok && await res.text();
    const saved=typeof receipt==='string' && receipt.includes('Jawaban Anda sudah tersimpan');
    return json(saved?200:502,saved);
  } catch {return json(503,false)}
}
export default { fetch: submit };
