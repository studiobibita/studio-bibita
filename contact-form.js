/* Studio bibita contact form (Web3Forms) */
(function(){
  var PRESELECT={
    '/services/sns-video/':'SNS映像・広告制作事業',
    '/services/recruiting-video/':'SNS映像・広告制作事業',
    '/services/video-editing/':'動画編集事業',
    '/services/tourism-movie/':'観光思い出記録ムービー事業',
    '/services/wedding/':'ウェディング事業',
    '/services/music-video/':'ミュージックビデオ制作事業',
    '/services/photo/':'写真事業部',
    '/tanemaki/':'フォーム営業代行',
    '/lp/form-sales/':'フォーム営業代行'
  };
  document.querySelectorAll('[data-contact-form]').forEach(function(form){
    var sel=form.querySelector('[data-biz-select]');
    if(sel&&PRESELECT[location.pathname])sel.value=PRESELECT[location.pathname];
    form.addEventListener('submit',function(e){
      e.preventDefault();
      var status=form.querySelector('[data-form-status]');
      var btn=form.querySelector('.contact-form-submit');
      if(!form.checkValidity()){form.reportValidity();return;}
      var data={};
      new FormData(form).forEach(function(v,k){data[k]=v;});
      data['送信元ページ']=location.href;
      btn.disabled=true;btn.dataset.label=btn.innerHTML;btn.textContent='送信中…';
      status.className='contact-form-status';status.textContent='';
      fetch('https://api.web3forms.com/submit',{
        method:'POST',
        headers:{'Content-Type':'application/json','Accept':'application/json'},
        body:JSON.stringify(data)
      }).then(function(r){return r.json();}).then(function(res){
        if(res.success){
          form.reset();
          if(sel&&PRESELECT[location.pathname])sel.value=PRESELECT[location.pathname];
          status.className='contact-form-status is-success';
          status.textContent='送信ありがとうございました。内容を確認のうえ、通常2営業日以内にご返信いたします。';
        }else{throw new Error(res.message||'error');}
      }).catch(function(){
        status.className='contact-form-status is-error';
        status.textContent='送信に失敗しました。お手数ですが、下のメールボタンからご連絡ください。';
      }).finally(function(){
        btn.disabled=false;btn.innerHTML=btn.dataset.label;
      });
    });
  });
})();
