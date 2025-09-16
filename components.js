// Vanilla JS accessible components: Modal, Tabs, Carousel
(function(){
  /* ---------- Utilities ---------- */
  const qs = (s, root=document) => root.querySelector(s);
  const qsa = (s, root=document) => Array.from(root.querySelectorAll(s));
  function trapFocus(container){
    const focusable = qsa('a[href],button,textarea,input,select,[tabindex]:not([tabindex="-1"])', container).filter(el => !el.hasAttribute('disabled'));
    if(!focusable.length) return ()=>{};
    const first = focusable[0], last = focusable[focusable.length-1];
    function keyHandler(e){
      if(e.key !== 'Tab') return;
      if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
    }
    container.addEventListener('keydown', keyHandler);
    return ()=> container.removeEventListener('keydown', keyHandler);
  }

  /* ---------- Modal ---------- */
  const modal = qs('#modal');
  const openBtn = qs('#open-modal');
  const closeBtn = qs('#close-modal');
  let restoreFocus = null, removeTrap = null;

  function openModal(){
    modal.setAttribute('aria-hidden','false');
    document.body.style.overflow = 'hidden';
    restoreFocus = document.activeElement;
    // focus first focusable inside
    const focusable = qsa('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal).filter(el=>!el.disabled);
    if(focusable.length) focusable[0].focus();
    removeTrap = trapFocus(modal);
    // key handler
    modal.__esc = (e)=>{ if(e.key==='Escape') closeModal(); };
    document.addEventListener('keydown', modal.__esc);
  }
  function closeModal(){
    modal.setAttribute('aria-hidden','true');
    document.body.style.overflow = '';
    if(restoreFocus && restoreFocus.focus) restoreFocus.focus();
    if(removeTrap) removeTrap();
    document.removeEventListener('keydown', modal.__esc);
  }
  openBtn.addEventListener('click', openModal);
  closeBtn.addEventListener('click', closeModal);
  // click overlay to close
  qs('[data-modal-overlay]').addEventListener('click', closeModal);

  /* ---------- Tabs (WAI-ARIA Authoring Practices) ---------- */
  qsa('[data-tabs]').forEach(root=>{
    const tabs = qsa('[role="tab"]', root);
    const panels = qsa('[role="tabpanel"]', root);
    tabs.forEach((tab, idx)=>{
      tab.addEventListener('click', ()=> activate(idx));
      tab.addEventListener('keydown', (e)=>{
        if(e.key==='ArrowRight' || e.key==='ArrowLeft' || e.key==='Home' || e.key==='End'){
          e.preventDefault();
          let next;
          if(e.key==='ArrowRight') next=(idx+1)%tabs.length;
          else if(e.key==='ArrowLeft') next=(idx-1+tabs.length)%tabs.length;
          else if(e.key==='Home') next=0;
          else next=tabs.length-1;
          tabs[next].focus();
          activate(next);
        }
      });
    });
    function activate(i){
      tabs.forEach((t,ii)=>{
        const sel = ii===i;
        t.setAttribute('aria-selected', sel);
        panels[ii].hidden = !sel;
      });
      tabs[i].focus();
    }
  });

  /* ---------- Carousel (simple, keyboard & button accessible) ---------- */
  qsa('[data-carousel]').forEach(root=>{
    const track = qs('.carousel__track', root);
    const slides = qsa('.carousel__slide', track);
    const prev = qs('.prev', root);
    const next = qs('.next', root);
    const dotsContainer = qs('.carousel__dots', root);

    let index = 0;
    // build dots
    slides.forEach((s,i)=>{
      const btn = document.createElement('button');
      btn.className = 'carousel__dot';
      btn.setAttribute('role','tab');
      btn.setAttribute('aria-selected', i===0 ? 'true' : 'false');
      btn.setAttribute('aria-controls','slide-'+i);
      btn.addEventListener('click', ()=> goTo(i));
      dotsContainer.appendChild(btn);
      s.id = 'slide-'+i;
      // make slides focusable
      s.setAttribute('tabindex', '0');
    });

    function update(){
      track.style.transform = `translateX(${ -index * 100 }%)`;
      const dots = qsa('.carousel__dot', dotsContainer);
      dots.forEach((d,i)=> d.setAttribute('aria-selected', i===index ? 'true' : 'false'));
      // announce visible slide in aria-live region by focusing it briefly
      slides[index].focus();
    }
    function goTo(i){
      index = Math.max(0, Math.min(i, slides.length-1));
      update();
    }
    prev.addEventListener('click', ()=> goTo(index-1));
    next.addEventListener('click', ()=> goTo(index+1));
    // keyboard nav
    root.addEventListener('keydown', (e)=>{
      if(e.key==='ArrowLeft') goTo(index-1);
      if(e.key==='ArrowRight') goTo(index+1);
      if(e.key==='Home') goTo(0);
      if(e.key==='End') goTo(slides.length-1);
    });
    // touch swipe (basic)
    let startX = 0;
    track.addEventListener('touchstart', (e)=> startX = e.touches[0].clientX);
    track.addEventListener('touchend', (e)=>{
      const dx = (e.changedTouches[0].clientX - startX);
      if(Math.abs(dx) > 50) dx < 0 ? goTo(index+1) : goTo(index-1);
    });

    update();
  });

})();