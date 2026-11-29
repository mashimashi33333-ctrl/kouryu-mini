// iOS Shortcuts: Run JavaScript on Web Page. Reads only the currently visible DOM.
(function(){const send=value=>completion('https://mashimashi33333-ctrl.github.io/kouryu-mini/#import='+encodeURIComponent(JSON.stringify(value)));try{
 const owner='potemaru_appli',url=new URL(location.href),path=url.pathname.replace(/\/$/,''),checked=new Date().toISOString();
 if(url.hostname!=='note.com'||!path.startsWith('/'+owner))throw Error('自分のnoteのページをSafariで開いてください');
 const visible=e=>e&&e.getClientRects().length>0;
 const profile=a=>{try{let u=new URL(a.href);let m=u.pathname.match(/^\/([a-zA-Z0-9_-]+)\/?$/);return u.hostname==='note.com'&&m?m[1]:null}catch{return null}};
 const links=e=>[...e.querySelectorAll('a[href]')].filter(visible);
 const result={owner,checked};
 const art=path.match(new RegExp('^/'+owner+'/n/(n[0-9a-f]+)$'));
 if(art){
  let b=[...document.querySelectorAll('button')].find(x=>visible(x)&&/この記事にスキをつけたユーザーを見る/.test(x.getAttribute('aria-label')||''));
  let dialog=[...document.querySelectorAll('[role=dialog],dialog[open]')].find(visible);
  if(!b)throw Error('スキ数ボタンが見つかりません');
  let m=(b.innerText||'').match(/[\d,]+/),total=m?Number(m[0].replace(/,/g,'')):null;
  if(total!==0&&!dialog)throw Error('ハート横の数字を押してスキ一覧を開いてください');
  let ids=dialog?[...new Set(links(dialog).map(profile).filter(Boolean))]:[];
  let guestMatch=dialog?.innerText.match(/(?:非会員|ゲスト|非ログイン)(?:ユーザー)?(?:からのスキ)?[：:\s（(]*([\d,]+)/),guest=guestMatch?Number(guestMatch[1].replace(/,/g,'')):0;
  let more=dialog&&[...dialog.querySelectorAll('button')].some(x=>visible(x)&&/もっとみる|もっと見る|さらに表示/.test(x.innerText));
  let published=null;function walk(x){if(!x||typeof x!=='object')return null;if(x.datePublished)return x.datePublished;for(let v of Object.values(x)){let d=walk(v);if(d)return d}return null}for(let sc of document.querySelectorAll('script[type="application/ld+json"]')){try{published=walk(JSON.parse(sc.textContent));if(published)break}catch{}}
  Object.assign(result,{kind:'likes',id:art[1],title:document.querySelector('h1')?.innerText||'',published,ids,total,guest,complete:Number.isInteger(total)&&ids.length+guest===total&&!more});
 }else if(path==='/'+owner+'/followings'){
  let main=document.querySelector('main');if(!main)throw Error('フォロー一覧が見つかりません');let people=new Map();for(let li of main.querySelectorAll('li')){if(!visible(li))continue;let a=links(li).find(x=>profile(x));if(!a)continue;let id=profile(a);if(id===owner)continue;let txt=li.innerText.split('\n').map(s=>s.trim()).filter(Boolean);if(!txt.includes(id)&&!txt.includes('@'+id))continue;let name=txt.find(t=>t!==id&&t!=='@'+id)||id;people.set(id,{id,name})}if(!people.size||people.size>20)throw Error('フォロー一覧を確認できません');let page=Number(url.searchParams.get('page')||1);let pageLinks=links(document).map(a=>{try{let u=new URL(a.href);return u.pathname===path?Number(u.searchParams.get('page')||1):0}catch{return 0}});let last=!pageLinks.some(n=>n>page);Object.assign(result,{kind:'follow',page,last,people:[...people.values()]});
 }else if(path==='/'+owner){let main=document.querySelector('main');if(!main)throw Error('記事一覧が見つかりません');let articles=new Map();for(let a of links(main)){let u=new URL(a.href),m=u.pathname.match(new RegExp('^/'+owner+'/n/(n[0-9a-f]+)$'));if(!m)continue;let title=(a.querySelector('h2,h3')?.innerText||a.innerText||'').trim();let t=a.closest('article')?.querySelector('time[datetime]')||a.querySelector('time[datetime]');let old=articles.get(m[1]);articles.set(m[1],{id:m[1],title:title||old?.title||m[1],published:t?.dateTime||old?.published||null})}if(!articles.size)throw Error('記事リンクが見つかりません');Object.assign(result,{kind:'catalog',articles:[...articles.values()]});
 }else throw Error('自分の記事・記事一覧・フォロー一覧で実行してください');send(result);
}catch(e){send({error:e.message})}})();
