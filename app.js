document.querySelectorAll('[data-open]').forEach(button => {
  button.addEventListener('click', () => {
    if (button.dataset.open === 'journal') renderJournalEntries();
    document.getElementById(button.dataset.open).showModal();
  });
});

const $ = selector => document.querySelector(selector);
const sections = [...document.querySelectorAll('.spread')];
const navigation = [...document.querySelectorAll('nav a')];
let jumpTimer;

// Keep internal links aligned to the section top after images and fonts settle.
// Native hash scrolling can run before the final section heights are known.
function jumpToSection(id, updateHash = true) {
  const target = document.getElementById(id);
  if (!target) return false;
  document.documentElement.classList.add('jumping');
  window.scrollTo({top: Math.round(target.getBoundingClientRect().top + window.scrollY), behavior:'auto'});
  if (updateHash && window.location.hash !== '#'+id) history.pushState(null, '', '#'+id);
  clearTimeout(jumpTimer);
  jumpTimer = setTimeout(() => document.documentElement.classList.remove('jumping'), 120);
  return true;
}

document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', event => {
    const id = link.getAttribute('href').slice(1);
    if (!id || $('dialog[open]') || !jumpToSection(id)) return;
    event.preventDefault();
  });
});

function syncHashPosition() {
  const id = decodeURIComponent(window.location.hash.slice(1));
  if (!id) return;
  requestAnimationFrame(() => requestAnimationFrame(() => jumpToSection(id, false)));
}
window.addEventListener('hashchange', syncHashPosition);
function settleInitialHash() {
  syncHashPosition();
  [180, 500, 900].forEach(delay => setTimeout(syncHashPosition, delay));
}
window.addEventListener('DOMContentLoaded', settleInitialHash, {once:true});
window.addEventListener('load', settleInitialHash, {once:true});
window.addEventListener('pageshow', settleInitialHash, {once:true});
let current = -1;
function trackChapter() {
  const middle = window.innerHeight * .5;
  const index = sections.findIndex(section => section.getBoundingClientRect().bottom > middle);
  if (index < 0 || index === current) return;
  current = index;
  navigation.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  $('.progress b').textContent = String(index + 1).padStart(2, '0');
  $('.progress').style.setProperty('--amount', ((index + 1) * 100 / sections.length) + '%');
}
trackChapter();
let updating = false;
window.addEventListener('scroll', () => {
  if (updating) return;
  updating = true;
  requestAnimationFrame(() => {
    trackChapter();
    updating = false;
  });
}, {passive:true});
window.addEventListener('resize', trackChapter);
document.addEventListener('keydown', event => {
  if ($('dialog[open]') || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
  const direction = {ArrowDown:1, ArrowUp:-1, PageDown:1, PageUp:-1}[event.key];
  if (!direction || !sections[current+direction]) return;
  const bounds = sections[current].getBoundingClientRect();
  if (direction > 0 ? bounds.bottom > innerHeight+2 : bounds.top < -2) return;
  event.preventDefault();
  sections[current+direction].scrollIntoView();
});

// Positions and widths are percentages of the canvas, so layouts survive resizing.
const furniture = [
  ['art','挂画',46,23,17], ['plant','绿植',6,38,23],
  ['lamp','落地灯',74,31,18], ['sofa','沙发',19,44,58],
  ['chair','单椅',66,53,33], ['table','茶几',26,69,40]
];
const room = $('#room');
const shelf = $('.shelf');
const hint = $('#room-hint');
const clamp = (value, max) => Math.max(0, Math.min(value,max));
let layer = furniture.length;
const resetPieces = furniture.map(([file,name,x,y,width],i) => {
  const piece = document.createElement('button');
  piece.className = 'piece';
  piece.setAttribute('aria-label',name+'，可拖动或用方向键移动');
  piece.style.width = width+'%';
  const image = new Image();
  image.loading = 'lazy';
  image.decoding = 'async';
  image.src = 'assets/'+file+'.png';
  image.alt = '';
  image.draggable = false;
  piece.append(image);
  room.append(piece);
  const toggle = document.createElement('button');
  toggle.append(image.cloneNode());
  shelf.append(toggle);
  function visibility(visible) {
    piece.hidden = !visible;
    toggle.setAttribute('aria-pressed',String(visible));
    toggle.title = (visible ? '移除' : '添加') + name;
    toggle.setAttribute('aria-label',toggle.title);
  }
  function reset() {
    piece.style.left = x+'%';
    piece.style.top = y+'%';
    piece.style.zIndex = i+1;
    visibility(true);
  }
  reset();
  toggle.addEventListener('click', () => {
    visibility(piece.hidden);
    hint.textContent = (piece.hidden ? '已移除' : '已添加')+name;
  });
  function move(left,top) {
    piece.style.left = clamp(left,room.clientWidth-piece.offsetWidth)/room.clientWidth*100+'%';
    piece.style.top = clamp(top,room.clientHeight-piece.offsetHeight)/room.clientHeight*100+'%';
  }
  let drag;
  piece.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return;
    piece.setPointerCapture(event.pointerId);
    drag = {id:event.pointerId,x:event.clientX-piece.offsetLeft,y:event.clientY-piece.offsetTop};
    piece.style.zIndex = ++layer;
    piece.classList.add('dragging');
    hint.textContent = '正在摆放'+name;
  });
  piece.addEventListener('pointermove', event => {
    if (drag && drag.id === event.pointerId) move(event.clientX-drag.x,event.clientY-drag.y);
  });
  piece.addEventListener('lostpointercapture', () => {
    drag = null;
    piece.classList.remove('dragging');
    hint.textContent = '拖动家具试摆';
  });
  piece.addEventListener('keydown', event => {
    const delta = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
    if (!delta) return;
    event.preventDefault();
    piece.style.zIndex = ++layer;
    move(piece.offsetLeft + delta[0]*7,piece.offsetTop + delta[1]*7);
  });
  piece.addEventListener('click', event => {
    if (event.detail === 0) {
      piece.style.zIndex = ++layer;
      hint.textContent = '用方向键移动'+name;
    }
  });
  return reset;
});
$('#reset').addEventListener('click',() => {
  resetPieces.forEach(reset => reset());
  hint.textContent = '拖动家具试摆';
});

const trees = [
  ['bombax_ceiba','木棉','Bombax ceiba','花比叶子先到','早春抬头看，橙红色的大花先开满枝头，叶子稍后才长出来。'],
  ['ficus_microcarpa','榕树','Ficus microcarpa','树枝垂下的胡须','站在浓密的树冠下找一找。从枝条上垂下来的细长“胡须”，是榕树的气生根。'],
  ['delonix_regia','凤凰木','Delonix regia','红花下的羽毛','夏天，鲜红的花开在大伞一样的树冠上。凑近看看，细小的叶片排成了羽毛的样子。']
];
let treeIndex = 0;
let saved = new Set();
try {
  const existing = JSON.parse(localStorage.getItem('shiye-journal') || '[]');
  saved = new Set(trees.filter(([key]) => existing.includes(key)).map(([key]) => key));
} catch { /* Storage can be unavailable in private browsing. */ }
const card = $('#tree');
const notebook = $('.notebook');
const finder = $('#finder');
const action = $('#walk-action');
const book = $('#journal');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const locations = [
  ['骑楼下','抬头看，枝头只见花，不见叶。'],
  ['珠江边','树枝上垂下来的，是胡须吗？'],
  ['老街口','红花底下，藏着羽毛似的叶子。']
];
let scanTimer;
function announce(text) {
  $('#walk-status').textContent = text;
}
function setAction(icon, label) {
  $('#walk-action use').setAttribute('href','#'+icon);
  $('#walk-action span').textContent = label;
}
function flip(back) {
  card.setAttribute('aria-pressed',String(back));
  $('.face').setAttribute('aria-hidden', String(back));
  $('.reverse').setAttribute('aria-hidden',String(!back));
  card.setAttribute('aria-label', trees[treeIndex][1]+'，'+(back ? trees[treeIndex][4]+' 点击翻回正面' : '点击翻看观察提示'));
}
function persistJournal() {
  try { localStorage.setItem('shiye-journal',JSON.stringify([...saved])); } catch {}
  updateCollection();
}
function renderJournalEntries() {
  const entries = $('#entries');
  entries.replaceChildren();
  const walkThumb = matchMedia('(max-width: 820px)').matches ? 'walk-sm.jpg' : 'walk.jpg';
  trees.forEach(([id,name],i) => {
    const entry = document.createElement('button');
    const has = saved.has(id);
    const picture = new Image();
    picture.loading = 'lazy';
    picture.decoding = 'async';
    picture.src = 'assets/'+(has ? id+'.webp' : walkThumb);
    picture.alt = '';
    if (!has) picture.style.objectPosition = i*50+'% center';
    entry.append(picture,has ? name : '去'+locations[i][0]);
    entry.addEventListener('click',() => {
      book.close();
      encounter(i);
      if (has) reveal(true);
      else finder.focus({preventScroll:true});
    });
    const page = document.createElement('div');
    page.append(entry);
    if (has) {
      const remove = document.createElement('button');
      remove.className = 'remove';
      remove.textContent = '移出手记';
      remove.setAttribute('aria-label','移出手记 · '+name);
      remove.addEventListener('click',() => {
        saved.delete(id);
        persistJournal();
        if (notebook.dataset.phase === 'complete' || (treeIndex === i && notebook.dataset.phase === 'saved')) reveal(false);
        entries.children[i].querySelector('button').focus({preventScroll:true});
      });
      page.append(remove);
    }
    entries.append(page);
  });
}
function updateCollection() {
  $('#count').textContent = saved.size+' / '+trees.length;
  $('#open-book').setAttribute('aria-label','打开自然手记，已收集 '+saved.size+' 张树卡');
  $('#book-note').textContent = saved.size === trees.length ? '三棵树都遇见了。点开树卡，重温这次散步。' :
    saved.size ? '点开已收集的树卡，或去下一站寻找新树。' : '散步时拍一棵树，认出它，再把树卡收进来。';
  if (book.open) renderJournalEntries();
}
function loadPlate(id) {
  const plate = $('#plate');
  const nextSrc = 'assets/'+id+'.webp';
  if (plate.getAttribute('src') !== nextSrc) plate.src = nextSrc;
}
function encounter(index) {
  clearTimeout(scanTimer);
  treeIndex = (index + trees.length) % trees.length;
  const [place, hint] = locations[treeIndex];
  const [id,name,latin,title,clue] = trees[treeIndex];
  const refocus = document.activeElement === card;
  notebook.dataset.phase = 'walk';
  card.hidden = true;
  finder.hidden = false;
  finder.removeAttribute('aria-busy');
  action.removeAttribute('aria-disabled');
  $('#scene-name').textContent = '第'+['一','二','三'][treeIndex]+'站 · '+place;
  $('#scene-hint').textContent = hint;
  $('#finder img').style.transform = 'translateX(-'+treeIndex*100/3+'%)';
  finder.setAttribute('aria-label', place+'，'+hint+' 点击拍照识别');
  $('#plate').dataset.src = 'assets/'+id+'.webp';
  $('#common').textContent = name;
  $('#latin').textContent = latin;
  $('#observation').textContent = title;
  $('#clue').textContent = clue;
  flip(false);
  setAction('camera','拍照识别');
  announce(place+'，'+hint);
  if (refocus) finder.focus({preventScroll:true});
}
function identify() {
  if (notebook.dataset.phase !== 'walk') return;
  loadPlate(trees[treeIndex][0]);
  notebook.dataset.phase = 'scan';
  finder.setAttribute('aria-busy','true');
  action.setAttribute('aria-disabled','true');
  setAction('leaf','识别中…');
  $('#scene-hint').textContent = '正在辨认这棵树…';
  announce('正在辨认这棵树');
  scanTimer = setTimeout(() => reveal(false),reduceMotion.matches ? 150 : 950);
}
function reveal(fromBook) {
  const [id,name] = trees[treeIndex];
  loadPlate(id);
  const has = saved.has(id);
  const refocus = document.activeElement === finder;
  notebook.dataset.phase = has ? 'saved' : 'card';
  finder.hidden = true;
  finder.removeAttribute('aria-busy');
  action.removeAttribute('aria-disabled');
  card.hidden = false;
  $('#scene-name').textContent = has ? '已收进手记 ✓' : '认出来了，是'+name+'！';
  if (has) setAction('arrow','继续散步');
  else setAction('book','收入手记');
  announce($('#scene-name').textContent+' '+name+'，点击树卡可以翻面。');
  if (refocus || fromBook) card.focus({preventScroll:true});
}
function keepCard() {
  const [id,name] = trees[treeIndex];
  saved.add(id);
  persistJournal();
  notebook.dataset.phase = 'saved';
  const complete = saved.size === trees.length;
  if (complete) notebook.dataset.phase = 'complete';
  $('#scene-name').textContent = complete ? '三张树卡集齐了！' : '已收进手记 ✓';
  announce(name+'已收进手记，已收集 '+saved.size+' 张。');
  setAction(complete ? 'book' : 'arrow',complete ? '翻看手记' : '继续散步');
  if (!reduceMotion.matches) {
    const source = card.getBoundingClientRect();
    const target = $('#open-book').getBoundingClientRect();
    const dx = target.left + target.width/2 - source.left - source.width/2;
    const dy = target.top + target.height/2 - source.top - source.height/2;
    const slip = $('#plate').cloneNode();
    slip.removeAttribute('id');
    slip.className = 'slip';
    $('.stack').append(slip);
    slip.animate([{transform:'scale(.98)'},{transform:'translateY(-8px) rotate(-6deg) scale(.85)'},{transform:'translate('+dx+'px,'+dy+'px) rotate(12deg) scale(.08)',opacity:0}],{duration:580,easing:'ease-in-out'}).onfinish = () => slip.remove();
  }
}
action.addEventListener('click',() => {
  switch (notebook.dataset.phase) {
    case 'walk': identify(); break;
    case 'card': keepCard(); break;
    case 'complete': renderJournalEntries(); book.showModal(); break;
    case 'saved': {
        let next = treeIndex+1;
        if (saved.size < trees.length) {
          while (saved.has(trees[next%trees.length][0])) next++;
        }
        encounter(next);
      break;
    }
  }
});
$('#prev').addEventListener('click',() => encounter(treeIndex-1));
$('#next-tree').addEventListener('click',() => encounter(treeIndex+1));
$('.notebook').addEventListener('keydown',event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    encounter(treeIndex + (event.key === 'ArrowLeft' ? -1 : 1));
  }
});
// A horizontal swipe moves along the promenade. Leave vertical gestures to the browser.
for (const surface of [finder,card]) {
  let swipe;
  let swiped = false;
  surface.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    swiped = false;
    swipe = {id:event.pointerId, x:event.clientX, y:event.clientY};
    surface.setPointerCapture(event.pointerId);
  });
  surface.addEventListener('pointerup', event => {
    if (!swipe || swipe.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swiped = Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)*1.3;
    if (swiped) encounter(treeIndex + (dx < 0 ? 1 : -1));
    swipe = null;
  });
  surface.addEventListener('pointercancel',() => { swipe = null; });
  surface.addEventListener('click', event => {
    if (swiped && event.detail !== 0) return;
    if (surface === finder) identify();
    else flip(card.getAttribute('aria-pressed') !== 'true');
  });
}
updateCollection();
encounter(0);

async function copyPhone() {
  const phone = $('#phone');
  try {
    await navigator.clipboard.writeText(phone.textContent);
    $('.address [role=status]').textContent = '已复制';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(phone);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    $('.address [role=status]').textContent = '请手动复制';
  }
  setTimeout(() => { $('.address [role=status]').textContent = ''; }, 2000);
}
$('#copy').addEventListener('click', copyPhone);
$('#copy-invitation').addEventListener('click', copyPhone);

const jobs = [...document.querySelectorAll('.timeline details')];
let jobState;
window.addEventListener('beforeprint',() => {
  jobState = jobs.map(job => job.open);
  jobs.forEach(job => { job.removeAttribute('name'); job.open = true; });
});
window.addEventListener('afterprint',() => {
  jobs.forEach((job,i) => { job.open = jobState[i]; });
  jobs.forEach(job => job.setAttribute('name','jobs'));
});
