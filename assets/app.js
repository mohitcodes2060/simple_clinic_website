
const EMAILJS_CONFIG = {
  PUBLIC_KEY:  'tyOIU3bWEBXpteyOX',   // EmailJS Public Key
  SERVICE_ID:  'service_lfhy06l',      // Service ID 
  TEMPLATE_ID: 'template_4niyepq'      // template 
};

/* Initialize EmailJS when the library is present */
(function initEmailJS(){
  if (typeof window !== 'undefined' && window.emailjs && EMAILJS_CONFIG.PUBLIC_KEY) {
    try { emailjs.init(EMAILJS_CONFIG.PUBLIC_KEY); }
    catch (e) { console.warn('EmailJS init failed:', e); }
  }
})();

/* ---------------- Mobile nav ---------------- */
const burger = document.querySelector('.burger');
const menu = document.querySelector('.menu');
if (burger && menu) burger.addEventListener('click', ()=> menu.classList.toggle('open'));

/* ---------------- Scroll reveal ------------- */
const observer = new IntersectionObserver((entries)=>{
  entries.forEach(e=>{ if(e.isIntersecting) e.target.classList.add('in-view'); });
},{threshold:0.25});
document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));

/* ---------------- Helpers ------------------- */
function showMsg(sel, html, type){
  const el = document.querySelector(sel);
  if (!el) return;
  el.className = `notice ${type||''}`;
  el.innerHTML = html || '';
}

/* Auto-hide message with a shrinking progress bar */
function showTimedMsg(sel, html, type, ms=5000){
  showMsg(sel, html, type);
  const box = document.querySelector(sel);
  if (!box) return;
  const old = box.querySelector('.timer'); if (old) old.remove();
  const bar = document.createElement('span');
  bar.className = 'timer';
  bar.style.setProperty('--dur', `${ms}ms`);
  box.appendChild(bar);
  setTimeout(()=> showMsg(sel, ''), ms);
}

/* Robust-ish email check (client-side only) */
function validEmail(email){
  if (!email) return false;
  const v = String(email).trim();
  const basic = /^(?!.*\.\.)[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,24}$/i;
  if (!basic.test(v)) return false;
  const [, domain] = v.split('@');
  if (!domain || domain.startsWith('.') || domain.endsWith('-') || domain.endsWith('.')) return false;
  if (!domain.includes('.')) return false;
  return true;
}

/*BMI (bmi.html) */
const bmiForm = document.getElementById('bmi-form');
if (bmiForm){
  bmiForm.addEventListener('submit', (e)=>{
    e.preventDefault();
    const weight = parseFloat(document.getElementById('weight').value);
    const heightVal = parseFloat(document.getElementById('height').value);
    const unit = document.getElementById('heightUnit').value; // 'cm' or 'm'
    if (isNaN(weight) || isNaN(heightVal) || weight<=0 || heightVal<=0){
      showMsg('#bmi-msg','Please enter valid positive numbers.','error'); return;
    }
    const heightM = unit === 'cm' ? heightVal/100 : heightVal;
    const bmi = +(weight/(heightM*heightM)).toFixed(1);
    let cat=''; if(bmi<18.5) cat='Underweight'; else if(bmi<25) cat='Normal'; else if(bmi<30) cat='Overweight'; else cat='Obese';
    showMsg('#bmi-msg',`Your BMI is <strong>${bmi}</strong> — <strong>${cat}</strong>`,'success');
  });
}

/* ------------- Appointment form ------------- */

const apptForm = document.getElementById('appt-form');
if (apptForm){
  apptForm.addEventListener('submit', async (e)=>{
    e.preventDefault();

    const data = Object.fromEntries(new FormData(apptForm).entries());
    if(!validEmail(data.email)){
      showMsg('#appt-msg','Enter a valid email.','error'); return;
    }
    if(!/^[0-9+\-\s]{7,}$/.test(data.phone)){
      showMsg('#appt-msg','Enter a valid phone number.','error'); return;
    }

    const message =
`APPOINTMENT REQUEST
Name: ${data.name}
Email: ${data.email}
Phone: ${data.phone}
Preferred Date: ${data.date || '-'}
Notes: ${data.message || '-'}`;

    const canEmailJS = (typeof window !== 'undefined' && window.emailjs &&
      EMAILJS_CONFIG.PUBLIC_KEY && EMAILJS_CONFIG.SERVICE_ID && EMAILJS_CONFIG.TEMPLATE_ID);

    if (!canEmailJS){

      showTimedMsg('#appt-msg','Request sent (local). We will confirm shortly.','success', 5000);
      apptForm.reset();
      return;
    }

    try{
      const btn = apptForm.querySelector('button[type="submit"]');
      if (btn){ btn.disabled = true; btn.textContent = 'Sending…'; }


      await emailjs.send(EMAILJS_CONFIG.SERVICE_ID, EMAILJS_CONFIG.TEMPLATE_ID, {
        name:    data.name,
        email:   data.email,  
        message  // maps to {{message}}
      });

      showTimedMsg('#appt-msg','Request sent. Please check your inbox for confirmation.','success', 5000);
      apptForm.reset();
    }catch(err){
      console.error('Appointment send error:', err);
      showMsg('#appt-msg','Could not send right now. Please try again.','error');
    }finally{
      const btn = apptForm.querySelector('button[type="submit"]');
      if (btn){ btn.disabled = false; btn.textContent = 'Send Request'; }
    }
  });
}

/* -------- Contact form -------- */
const contactForm = document.getElementById('contact-form');


(function showContactSuccessAfterReload(){
  if (!contactForm) return;
  const successFlag = localStorage.getItem('contact_success');
  if (successFlag === '1') {
    try { contactForm.reset(); } catch (_) {}
    showTimedMsg('#contact-msg','Message sent. We will reply soon.','success', 5000);
    localStorage.removeItem('contact_success');
  }
})();

if (contactForm){
  const sendBtn = contactForm.querySelector('button[type="submit"]');
  const emailInput = document.getElementById('cemail');

  if (emailInput){
    emailInput.addEventListener('input', ()=>{
      const ok = validEmail(emailInput.value);
      if (!ok) showMsg('#contact-msg','Please enter a valid email address (e.g., name@example.com).','error');
      else     showMsg('#contact-msg','');
    });
  }

  contactForm.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const data = Object.fromEntries(new FormData(contactForm).entries());

    if (!validEmail(data.email)){
      showMsg('#contact-msg','Please enter a valid email address (e.g., name@example.com).','error');
      if (emailInput) emailInput.focus();
      return;
    }

    const canEmailJS =
      typeof window !== 'undefined' &&
      window.emailjs &&
      EMAILJS_CONFIG.PUBLIC_KEY &&
      EMAILJS_CONFIG.SERVICE_ID &&
      EMAILJS_CONFIG.TEMPLATE_ID;

    if (sendBtn){ sendBtn.disabled = true; sendBtn.textContent = 'Sending…'; }

    if (canEmailJS){
      try{
        await emailjs.send(EMAILJS_CONFIG.SERVICE_ID, EMAILJS_CONFIG.TEMPLATE_ID, {
          name:    data.name,
          email:   data.email,
          message: data.message
        });
        localStorage.setItem('contact_success', '1');
        window.location.reload();
        return;
      } catch (err){
        console.error('EmailJS send error:', err);
        const reason = err?.text || err?.message || 'Unknown error';
        showMsg('#contact-msg','Could not send right now. ' + reason + ' (check origins, Gmail connect & keys).','error');
      } finally {
        if (sendBtn){ sendBtn.disabled = false; sendBtn.textContent = 'Send'; }
      }
    } else {
      const body = encodeURIComponent(`Name: ${data.name}\nEmail: ${data.email}\nMessage:\n${data.message}`);
      window.location.href = `mailto:hello@wellspringclinic.example?subject=Website%20Message&body=${body}`;
      showMsg('#contact-msg','Opening your mail app…','notice');
      if (sendBtn){ sendBtn.disabled = false; sendBtn.textContent = 'Send'; }
    }
  });
}

/* -------------- Footer year ----------------- */
const y=document.getElementById('y'); if(y) y.textContent=new Date().getFullYear();

/* ========================= Shop cart (localStorage) ========================= */
(function shopInit(){
  const root = document.getElementById('shop-page');
  if (!root) return; 

  const CART_KEY = 'ws_cart_v1';
  const listEl   = document.getElementById('cart-list');
  const totalEl  = document.getElementById('cart-total');
  const emptyEl  = document.getElementById('cart-empty');
  const clearBtn = document.getElementById('clear-cart');
  const form     = document.getElementById('cart-form');
  const msgSel   = '#cart-msg';

  function loadCart(){
    try{ return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
    catch{ return []; }
  }
  function saveCart(items){ localStorage.setItem(CART_KEY, JSON.stringify(items)); }
  function money(n){ return `$${(+n).toFixed(2)}`; }

  function addItem(id, name, price){
    const items = loadCart();
    const found = items.find(x => x.id===id);
    if (found) found.qty++;
    else items.push({id, name, price:+price, qty:1});
    saveCart(items);
    render();
  }
  function changeQty(id, delta){
    const items = loadCart();
    const it = items.find(x=>x.id===id); if(!it) return;
    it.qty += delta;
    if (it.qty <= 0) items.splice(items.indexOf(it),1);
    saveCart(items);
    render();
  }
  function removeItem(id){
    const items = loadCart().filter(x=>x.id!==id);
    saveCart(items); render();
  }
  function clearCart(){
    saveCart([]); render();
  }

  function render(){
    const items = loadCart();
    listEl.innerHTML = '';
    if (items.length === 0){
      emptyEl.style.display = 'block';
      totalEl.textContent = '$0.00';
    } else {
      emptyEl.style.display = 'none';
      let total = 0;
      items.forEach(it=>{
        const li = document.createElement('li');
        li.className = 'cart-item';
        const left = document.createElement('div');
        left.innerHTML = `<div class="name">${it.name}</div>
                          <div class="muted">${money(it.price)} × ${it.qty}</div>`;
        const right = document.createElement('div');
        right.className = 'cart-controls';
        right.innerHTML = `
          <button class="qtybtn" data-act="dec" data-id="${it.id}">–</button>
          <button class="qtybtn" data-act="inc" data-id="${it.id}">+</button>
          <button class="remove" data-act="rm" data-id="${it.id}">Remove</button>
          <span class="subtotal">${money(it.price * it.qty)}</span>
        `;
        li.append(left, right);
        listEl.appendChild(li);
        total += it.price * it.qty;
      });
      totalEl.textContent = money(total);
    }
  }

  // Wire product buttons
  document.querySelectorAll('.product .add-cart').forEach(btn=>{
    btn.addEventListener('click', (e)=>{
      const card = e.currentTarget.closest('.product');
      addItem(card.dataset.id, card.dataset.name, card.dataset.price);
      showTimedMsg(msgSel, 'Added to cart.', 'success', 2000);
    });
  });

  // Qty/remove in cart
  listEl.addEventListener('click', (e)=>{
    const t = e.target;
    const id = t.dataset.id;
    if (!id) return;
    if (t.dataset.act === 'inc') changeQty(id, +1);
    if (t.dataset.act === 'dec') changeQty(id, -1);
    if (t.dataset.act === 'rm')  removeItem(id);
  });

  // Clear cart
  clearBtn.addEventListener('click', ()=>{ clearCart(); showTimedMsg(msgSel, 'Cart cleared.', 'notice', 2000); });

  // Checkout form 
  form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const items = loadCart();
    if (items.length === 0){ showTimedMsg(msgSel,'Your cart is empty.','error'); return; }

    const data = Object.fromEntries(new FormData(form).entries());
    if (!validEmail(data.email)){ showTimedMsg(msgSel,'Enter a valid email.','error'); return; }
    if (!/^[0-9+\-\s]{7,}$/.test(data.phone)){ showTimedMsg(msgSel,'Enter a valid phone.','error'); return; }

    const lines = items.map(it => `- ${it.name} x${it.qty} @ $${it.price.toFixed(2)} = $${(it.price*it.qty).toFixed(2)}`).join('\n');
    const total = items.reduce((s,it)=> s + it.price*it.qty, 0);
    const message =
`SHOP ENQUIRY (Click & Collect)
Name: ${data.name}
Email: ${data.email}
Phone: ${data.phone}
Note: ${data.note || '-'}

Items:
${lines}

Total: $${total.toFixed(2)}`;

    try{
      const btn = document.getElementById('order-submit');
      if (btn){ btn.disabled = true; btn.textContent = 'Sending…'; }

      await emailjs.send(EMAILJS_CONFIG.SERVICE_ID, EMAILJS_CONFIG.TEMPLATE_ID, {
        name:    data.name,
        email:   data.email,
        message
      });

      saveCart([]); form.reset(); render();
      showTimedMsg(msgSel,'Enquiry sent. We will confirm stock & pickup.','success', 5000);
    }catch(err){
      console.error('Shop enquiry error:', err);
      showTimedMsg(msgSel,'Could not send now. Please try again later.','error', 5000);
    }finally{
      const btn = document.getElementById('order-submit');
      if (btn){ btn.disabled = false; btn.textContent = 'Send Enquiry'; }
    }
  });

  // Initial render
  render();
})();
