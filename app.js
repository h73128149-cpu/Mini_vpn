(() => {
 const cfg=window.HESVPN_CONFIG||{};
 const ready=cfg.SUPABASE_URL?.startsWith('https://')&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.includes('YOUR_');
 const sb=ready?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
 const $=id=>document.getElementById(id);let selected=null;
 $('supportLink').href=cfg.SUPPORT_URL||'#';
 const toast=m=>{const e=$('toast');e.textContent=m;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2600)};
 const money=n=>Number(n).toLocaleString('fa-IR')+' تومان';
 function showSetup(){ $('plansGrid').innerHTML='<div class="loading">برای فعال‌سازی فروشگاه، آدرس و کلید عمومی Supabase را در فایل config.js وارد کنید.</div>'; }
 async function loadPlans(){
  if(!sb)return showSetup();
  const {data,error}=await sb.from('plans').select('id,name,description,price,volume,duration_days,featured,active').eq('active',true).order('sort_order');
  if(error){$('plansGrid').innerHTML='<div class="loading">دریافت پلن‌ها ناموفق بود. تنظیمات Supabase را بررسی کنید.</div>';return;}
  if(!data?.length){$('plansGrid').innerHTML='<div class="loading">فعلاً پلنی برای فروش فعال نیست.</div>';return;}
  $('plansGrid').innerHTML=data.map(p=>`<article class="plan ${p.featured?'featured':''}"><div class="tag">${p.featured?'✦ پیشنهاد ویژه':'HESVPN PLAN'}</div><h3>${esc(p.name)}</h3><p>${esc(p.description||'اشتراک اختصاصی HESVPN')}</p><div class="price">${money(p.price)}</div><div class="meta"><span>حجم</span><b>${esc(p.volume||'—')}</b></div><div class="meta"><span>اعتبار</span><b>${p.duration_days} روز</b></div><button class="buy" data-plan="${p.id}">خرید این پلن ←</button></article>`).join('');
  document.querySelectorAll('[data-plan]').forEach(b=>b.onclick=()=>openCheckout(data.find(p=>p.id===b.dataset.plan)));
 }
 function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 function openCheckout(p){selected=p;$('chosenPlan').textContent=p.name;$('chosenPrice').textContent=money(p.price);$('cardNumber').textContent=cfg.CARD_NUMBER||'شماره کارت تنظیم نشده';$('cardHolder').textContent='به نام: '+(cfg.CARD_HOLDER||'—');$('checkout').hidden=false;$('orderResult').textContent='';}
 $('closeModal').onclick=()=>$('checkout').hidden=true;
 $('copyCard').onclick=async()=>{try{await navigator.clipboard.writeText(cfg.CARD_NUMBER||'');toast('شماره کارت کپی شد.')}catch{toast('کپی خودکار ممکن نیست؛ شماره کارت را دستی کپی کن.')}};
 $('receipt').onchange=()=>{const f=$('receipt').files[0];$('receiptPreview').innerHTML=f?`<span class="hint">فایل انتخاب‌شده: ${esc(f.name)}</span>`:'';};
 $('orderForm').onsubmit=async e=>{
  e.preventDefault();if(!sb||!selected)return;
  const file=$('receipt').files[0],phone=$('customerPhone').value.trim(),name=$('customerName').value.trim();
  if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){$('orderResult').textContent='تصویر معتبر تا حجم ۵ مگابایت انتخاب کن.';$('orderResult').className='result error';return;}
  const btn=$('submitOrder');btn.disabled=true;btn.textContent='در حال ثبت سفارش…';
  try{
   const orderId=crypto.randomUUID(),telegramToken=crypto.randomUUID().replaceAll('-',''),tokenHash=await sha256(telegramToken),code='HES-'+orderId.replaceAll('-','').slice(0,10).toUpperCase(),path=`${orderId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;
   const row={id:orderId,order_code:code,source:'web',plan_id:selected.id,plan_name:selected.name,amount:selected.price,customer_name:name,phone,receipt_path:path,status:'under_review',telegram_link_token_hash:tokenHash,telegram_link_expires_at:new Date(Date.now()+15*60*1000).toISOString()};
   const up=await sb.storage.from('payment-receipts').upload(path,file,{contentType:file.type,upsert:false});if(up.error)throw up.error;
   const ins=await sb.from('orders').insert(row);if(ins.error)throw ins.error;
   $('orderResult').className='result';const botLink=`https://t.me/${encodeURIComponent((cfg.BOT_USERNAME||'Hesamm_vpnbot').replace(/^@/,''))}?start=link_${telegramToken}`;$('orderResult').innerHTML=`سفارش با موفقیت ثبت شد.<br>کد پیگیری: <b>${code}</b><br><b>لینک اتصال تلگرام تا ۱۵ دقیقه معتبر و فقط یک‌بار قابل استفاده است:</b><br><a class="telegram-connect" href="${botLink}" target="_blank" rel="noopener">اتصال تلگرام و فعال‌سازی دریافت لینک‌ها ↗</a><br>حتماً روی لینک بزن و در ربات Start را انتخاب کن.`;
   $('orderForm').reset();$('receiptPreview').innerHTML='';
  }catch(err){console.error(err);$('orderResult').className='result error';$('orderResult').textContent='ثبت سفارش انجام نشد. تنظیمات و دسترسی Supabase را بررسی کن.';}
  finally{btn.disabled=false;btn.textContent='ثبت سفارش و ارسال رسید';}
 };
 $('trackForm').onsubmit=async e=>{e.preventDefault();if(!sb)return;const code=$('trackCode').value.trim(),phone=$('trackPhone').value.trim();$('trackResult').textContent='در حال بررسی…';const {data,error}=await sb.rpc('track_order',{p_order_code:code,p_phone:phone});if(error||!data?.length){$('trackResult').className='result error';$('trackResult').textContent='سفارشی با این مشخصات پیدا نشد.';return;}const o=data[0];$('trackResult').className='result';$('trackResult').innerHTML=`وضعیت: <b>${esc(statusLabel(o.status))}</b>${o.subscription_url?`<br><a class="result-action" href="${esc(o.subscription_url)}" target="_blank" rel="noopener">🔗 دریافت لینک اشتراک ↗</a>`:''}${o.usage_url?`<br><a class="result-action" href="${esc(o.usage_url)}" target="_blank" rel="noopener">📊 مشاهده حجم و مصرف ↗</a>`:''}${o.admin_note?`<br>${esc(o.admin_note)}`:''}`;};
 async function sha256(value){const bytes=new TextEncoder().encode(value);const digest=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');}
 function statusLabel(s){return ({under_review:'در انتظار بررسی رسید',approved:'پرداخت تأیید شد',rejected:'پرداخت رد شد',delivered:'اشتراک تحویل داده شد'})[s]||s;}
 loadPlans();
})();