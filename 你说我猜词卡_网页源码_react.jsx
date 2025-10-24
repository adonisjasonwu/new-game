<!DOCTYPE html>
<html lang="zh">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>你说我猜词卡</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { -webkit-user-select: none; user-select: none; }
  </style>
</head>
<body class="bg-gray-50 text-gray-900">
  <div id="app"></div>

  <script>
    // 简易“你说我猜词卡”单文件版
    const app = document.getElementById('app');

    function encodeWords(list) {
      const joined = list.join('\n');
      return encodeURIComponent(btoa(unescape(encodeURIComponent(joined))));
    }

    function decodeWords(dataParam) {
      try {
        const decoded = decodeURIComponent(dataParam);
        const joined = decodeURIComponent(escape(atob(decoded)));
        return joined.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      } catch (e) {
        try {
          const joined = atob(dataParam);
          return joined.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
        } catch (err) {
          return [];
        }
      }
    }

    const url = new URL(window.location.href);
    const data = url.searchParams.get('data') || (window.location.hash.startsWith('#room=') ? window.location.hash.slice(6) : null);

    if (data) {
      renderPlayer(decodeWords(data));
    } else {
      renderOrganizer();
    }

    function renderOrganizer() {
      const savedRaw = localStorage.getItem('ysig_words_raw') || '';
      const savedLists = JSON.parse(localStorage.getItem('ysig_saved_lists') || '[]');

      app.innerHTML = `
        <div class="max-w-3xl mx-auto p-6">
          <h1 class="text-3xl font-bold mb-4">你说我猜词卡 — 组织者</h1>
          <p class="mb-4">说明：每行输入一个词。保存后可生成分享链接（无需服务器）。</p>

          <label class="block mb-2 font-medium">词库（每行一个词）</label>
          <textarea id="wordInput" class="w-full h-48 p-3 border rounded mb-3" placeholder="输入词语，每行一个。例如：\n苹果\n桌子\n飞机">${savedRaw}</textarea>

          <div class="flex gap-2 mb-4">
            <input id="listName" class="flex-1 p-2 border rounded" placeholder="保存的词库名称（可选）" />
            <button id="saveBtn" class="px-4 py-2 rounded bg-blue-600 text-white">保存</button>
            <button id="genBtn" class="px-4 py-2 rounded bg-green-600 text-white">生成链接</button>
          </div>

          <div id="roomLinkWrap" class="mb-4 hidden">
            <label class="block font-medium mb-1">房间链接</label>
            <input id="roomLink" class="w-full p-2 border rounded" readonly />
            <p class="mt-2 text-sm text-gray-600">复制并发送给玩家，玩家打开后即可通过翻转手机切换词。</p>
          </div>

          <hr class="my-6" />
          <h2 class="text-xl font-semibold mb-3">已保存的词库</h2>
          <div id="savedLists"></div>
        </div>
      `;

      const wordInput = document.getElementById('wordInput');
      const listName = document.getElementById('listName');
      const saveBtn = document.getElementById('saveBtn');
      const genBtn = document.getElementById('genBtn');
      const savedDiv = document.getElementById('savedLists');

      wordInput.addEventListener('input', () => {
        localStorage.setItem('ysig_words_raw', wordInput.value);
      });

      saveBtn.onclick = () => {
        const list = wordInput.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
        if (list.length===0) return alert('词库为空');
        const name = listName.value.trim() || `词库 ${new Date().toLocaleString()}`;
        savedLists.unshift({name, words:list});
        localStorage.setItem('ysig_saved_lists', JSON.stringify(savedLists));
        listName.value='';
        renderSaved();
        alert('已保存：'+name);
      };

      genBtn.onclick = () => {
        const list = wordInput.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
        if (list.length===0) return alert('请先输入词语');
        const enc = encodeWords(list);
        const link = `${location.origin}${location.pathname}?data=${enc}`;
        const roomWrap = document.getElementById('roomLinkWrap');
        roomWrap.classList.remove('hidden');
        const input = document.getElementById('roomLink');
        input.value = link;
        input.select();
      };

      function renderSaved(){
        savedDiv.innerHTML = savedLists.map((it,idx)=>`
          <div class="p-3 border rounded bg-white flex items-start justify-between mb-3">
            <div><div class="font-medium">${it.name}</div><div class="text-sm text-gray-600">${it.words.length} 个词</div></div>
            <div class="flex gap-2">
              <button class="px-3 py-1 border rounded" data-load="${idx}">加载</button>
              <button class="px-3 py-1 border rounded" data-link="${idx}">生成链接</button>
              <button class="px-3 py-1 border rounded text-red-600" data-del="${idx}">删除</button>
            </div>
          </div>`).join('');

        savedDiv.querySelectorAll('[data-load]').forEach(btn=>{
          btn.onclick=()=>{
            const i=btn.getAttribute('data-load');
            wordInput.value=savedLists[i].words.join('\n');
          };
        });
        savedDiv.querySelectorAll('[data-link]').forEach(btn=>{
          btn.onclick=()=>{
            const i=btn.getAttribute('data-link');
            const enc=encodeWords(savedLists[i].words);
            const link=`${location.origin}${location.pathname}?data=${enc}`;
            document.getElementById('roomLinkWrap').classList.remove('hidden');
            document.getElementById('roomLink').value=link;
          };
        });
        savedDiv.querySelectorAll('[data-del]').forEach(btn=>{
          btn.onclick=()=>{
            const i=btn.getAttribute('data-del');
            if(confirm('确定删除该词库？')){
              savedLists.splice(i,1);
              localStorage.setItem('ysig_saved_lists',JSON.stringify(savedLists));
              renderSaved();
            }
          };
        });
      }

      renderSaved();
    }

    function renderPlayer(words){
      app.innerHTML=`
        <div class="min-h-screen p-6 flex items-center justify-center bg-gradient-to-br from-indigo-50 to-pink-50">
          <div class="max-w-xl w-full text-center">
            <h1 class="text-2xl font-bold mb-4">你说我猜词卡 — 玩家</h1>
            ${words.length===0 ? '<div class="p-6 bg-white rounded shadow">无词库数据</div>' : `
            <div class="p-6 bg-white rounded shadow">
              <div class="mb-4 text-sm text-gray-600">向下翻转手机（正面→背面）切换词</div>
              <div class="rounded-2xl border p-8 min-h-[120px] flex items-center justify-center">
                <div id="wordDisplay" class="text-4xl font-semibold break-words">${words[0]}</div>
              </div>
              <div class="mt-4 flex justify-center gap-3">
                <button id="prevBtn" class="px-4 py-2 border rounded">上一个</button>
                <button id="nextBtn" class="px-4 py-2 border rounded">下一个</button>
              </div>
            </div>`}
            <div class="mt-6 text-sm"><a href="/" class="underline">返回组织者页面</a></div>
          </div>
        </div>`;

      if(words.length===0) return;
      let index=0;
      const wordDisplay=document.getElementById('wordDisplay');
      const prevBtn=document.getElementById('prevBtn');
      const nextBtn=document.getElementById('nextBtn');

      prevBtn.onclick=()=>{index=(index-1+words.length)%words.length;wordDisplay.textContent=words[index];};
      nextBtn.onclick=()=>{index=(index+1)%words.length;wordDisplay.textContent=words[index];};

      let lastZNegative=null, switching=false;
      window.addEventListener('devicemotion',e=>{
        const z=e.accelerationIncludingGravity?e.accelerationIncludingGravity.z:null;
        if(z==null) return;
        const neg=z<-6, pos=z>6;
        if(lastZNegative===null){lastZNegative=neg;return;}
        if(lastZNegative && pos && !switching){
          switching=true;
          index=(index+1)%words.length;
          wordDisplay.textContent=words[index];
          setTimeout(()=>switching=false,700);
        }
        lastZNegative=neg;
      },true);
    }
  </script>
</body>
</html>
