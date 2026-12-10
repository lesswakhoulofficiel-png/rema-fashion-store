import http from 'node:http';
const PORT = Number(process.env.PORT || 3000);
const API_KEY = process.env.GEMINI_API_KEY;
const ALLOWED_ORIGIN = 'https://rema-fashion-store.onrender.com';
const MODEL = 'gemini-2.5-flash';
const WINDOW_MS = 60000, MAX_REQUESTS = 12, requests = new Map();
function send(res,status,payload,origin=''){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Access-Control-Allow-Origin':origin===ALLOWED_ORIGIN?origin:ALLOWED_ORIGIN,'Vary':'Origin'});res.end(JSON.stringify(payload));}
const server = http.createServer(async (req,res)=>{
 const origin=req.headers.origin||'';
 if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Origin':ALLOWED_ORIGIN,'Access-Control-Allow-Methods':'POST, GET, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'});return res.end();}
 if(req.url==='/health'&&req.method==='GET')return send(res,200,{ok:true},origin);
 if(req.url!=='/api/describe'||req.method!=='POST')return send(res,404,{error:'Route introuvable.'},origin);
 if(origin&&origin!==ALLOWED_ORIGIN)return send(res,403,{error:'Origine non autorisée.'},origin);
 if(!API_KEY)return send(res,503,{error:'La clé Gemini doit être configurée sur le serveur.'},origin);
 const ip=req.headers['x-forwarded-for']?.split(',')[0]?.trim()||req.socket.remoteAddress||'unknown';
 const now=Date.now(),recent=(requests.get(ip)||[]).filter(t=>now-t<WINDOW_MS);
 if(recent.length>=MAX_REQUESTS)return send(res,429,{error:'Trop de demandes. Réessaie dans une minute.'},origin);
 recent.push(now);requests.set(ip,recent);
 try{
  let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>5500000){req.destroy();return;}}
  const body=JSON.parse(raw||'{}'),name=String(body.name||'').trim().slice(0,100),category=String(body.category||'').trim().slice(0,40),mimeType=String(body.mimeType||''),image=String(body.image||'');
  if(!name||!image||!['image/jpeg','image/png','image/webp'].includes(mimeType))return send(res,400,{error:'Nom du produit et photo JPEG, PNG ou WebP obligatoires.'},origin);
  const match=image.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if(!match||match[1]!==mimeType||match[2].length>5000000)return send(res,400,{error:'Photo invalide ou trop volumineuse.'},origin);
  const prompt='Tu es le rédacteur commercial de REMA FASHION STORE, boutique de mode à Dakar au Sénégal. Rédige en français une description commerciale élégante, naturelle et honnête, en 2 à 4 phrases, pour une fiche produit. Nom fourni : '+name+'. Catégorie : '+category+'. Observe la photo et ne mentionne que les caractéristiques réellement visibles. N’invente jamais la matière, la marque, l’origine, la qualité, les tailles ou les fonctionnalités. Si un détail est incertain, ne l’affirme pas. Pas de prix, pas de hashtags, pas de titre, pas de promesse exagérée. Retourne uniquement la description.';
  const upstream=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+MODEL+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':API_KEY},body:JSON.stringify({contents:[{parts:[{text:prompt},{inline_data:{mime_type:mimeType,data:match[2]}}]}],generationConfig:{temperature:0.6,maxOutputTokens:180}})});
  const result=await upstream.json();if(!upstream.ok)return send(res,502,{error:String(result?.error?.message||'Erreur du service Gemini.').slice(0,240)},origin);
  const description=result?.candidates?.[0]?.content?.parts?.map(part=>part.text||'').join('').trim();
  if(!description)return send(res,502,{error:'Gemini n’a pas retourné de description. Réessaie.'},origin);
  return send(res,200,{description},origin);
 }catch(error){return send(res,400,{error:'Impossible de traiter la demande. Vérifie la photo et réessaie.'},origin);}
});
server.listen(PORT,'0.0.0.0',()=>console.log('REMA Fashion AI API listening on port '+PORT));
