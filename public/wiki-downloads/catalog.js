// Shared by the static portfolio and the repository's /wiki page.
// The canonical service is fixed. Never derive the password destination from page data or a query.
(() => {
  "use strict";
  if (customElements.get("cm-wiki-downloads")) return;
  const origin = "https://chenmuqingtongyan.vercel.app";
  const endpoint = origin + "/api/wiki/downloads";
  const subjects = [
    ["eng","English","英语"], ["other","Student guides","学业指南"],
    ["macro","Macroeconomics","宏观经济学"], ["micro","Microeconomics","微观经济学"],
    ["pe","Political economics","政治经济学"], ["calculus","Calculus","微积分"],
  ];
  const labels = {
    "nju-guides":"入学与学习指南","eng-listening":"英语听说","eng-vocab":"英语词汇",
    "micro-hw":"课后作业","micro-review":"复习资料","micro-exam-type":"期末题型",
    "micro-exam":"习题教辅","macro-notes":"课程笔记","macro-problems":"习题与解析",
    "pe-web":"补充资料","pe-review":"复习资料","pe-exam":"考试参考",
    "calculus-resources":"学习资料","calculus-1-notes":"微积分 I","calculus-2-notes":"微积分 II",
  };
  function label(section) {
    return labels[section] || (section.endsWith("-readme") ? "学科指南" : section.endsWith("-ppt") ? "课程讲义" : section.endsWith("-textbook") ? "教材" : section || "其他资料");
  }
  function node(tag,cls,txt) {
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(txt)n.textContent=txt;
    return n;
  }
  function button(txt,cls) {
    const n=node("button",cls,txt); n.type="button"; return n;
  }
  // Build file URLs only from the verified subject folder and the exact returned filename.
  // Database-only notes retain the authenticated download. Tickets never reach GitHub.
  const folders = new Set(["calculus-1-notes", "calculus-2-notes", "eng-listening", "eng-vocab", "macro-notes", "macro-problems", "micro-exam", "micro-exam-type", "micro-hw", "micro-ppt", "micro-review", "micro-textbook", "pe-exam", "pe-ppt", "pe-review", "pe-textbook", "pe-web"]);
  const publicCatalogue = [{"id":"p_freshman-experience-summary","title":"南京大学软工商业创新班大一学年总结","subject":"other","section":"nju-guides","format":"MD","url":"https://chenmuqingtongyan.vercel.app/api/wiki/downloads/item?id=p_freshman-experience-summary"},{"id":"f_2f8b5ce2cc440041ed63855a","title":"B1英语听说学习资料_Session1.1_2.4.pdf","subject":"eng","section":"eng-listening","format":"PDF","bytes":603775,"url":"https://chenmuqingtongyan.vercel.app/api/wiki/downloads/item?id=f_2f8b5ce2cc440041ed63855a"},{"id":"f_ddab46db822d4739d31d63e4","title":"B2英语听说学习资料_Session2.1-3.4.pdf","subject":"eng","section":"eng-listening","format":"PDF","bytes":468706,"url":"https://chenmuqingtongyan.vercel.app/api/wiki/downloads/item?id=f_ddab46db822d4739d31d63e4"}];
  const subdirectories={"f_22d1aa2cc1141479e01fea9e": "网络资源", "f_51041fb5e9e3543ed4fc1f90": "网络资源", "f_a42f16d73c55321b5ceaae77": "网络资源", "f_5d9f8db127b426ee7a5728ef": "网络资源"};
  function filePage(item) {
    const repo="https://github.com/zsy0222/portfolio/blob/main/";
    if(item.id==="p_freshman-experience-summary")return repo+"scripts/freshman_guide.md";
    if(!/^f_[a-f0-9]{24}$/.test(item.id) || !folders.has(item.section) ||
       !item.title || item.title==="." || item.title===".." || item.title.includes("/") || item.title.includes(String.fromCharCode(92)))return null;
    const parts=[item.section,subdirectories[item.id],item.title].filter(Boolean);
    return repo+"public/files/"+parts.map(encodeURIComponent).join("/");
  }
  function clean(raw) {
    if(!raw||typeof raw.id!=="string"||typeof raw.title!=="string"||typeof raw.url!=="string")return null;
    let u;
    try{u=new URL(raw.url)}catch{return null}
    if(u.origin!==origin||u.username||u.password||u.pathname!=="/api/wiki/downloads/item"||u.searchParams.get("id")!==raw.id)return null;
    return {id:raw.id,title:raw.title,subject:subjects.some(s=>s[0]===raw.subject)?raw.subject:"other",
       section:typeof raw.section==="string"?raw.section:"",format:typeof raw.format==="string"?raw.format:"文件",
       bytes:Number.isFinite(raw.bytes)&&raw.bytes>0?raw.bytes:0,url:u.href};
  }
  const size=b=>b>=1048576?(b/1048576).toFixed(1)+" MB":Math.max(1,Math.round(b/1024))+" KB";
  class Catalog extends HTMLElement {
    connectedCallback() {
      if(this.abort)return;
      this.abort=new AbortController(); this.request=null;this.items=[];this.sections=new Map();this.expiry=0;this.unlocked=false;
      this.replaceChildren();
      const intro=node("section","knowledge-intro");
      intro.append(node("div","section-label","Wiki"),node("h1","cm-dl-title","学习资料"),node("p","cm-dl-lead","点击学习资料，在 GitHub 查看或下载原文件。带 ↓ 的在线笔记可直接保存。"));
      if(this.hasAttribute("native")){const ask=node("a","understated-link","知识库问答 ↗");ask.href="/wiki/ask";intro.append(ask)}
      this.append(intro);
      const tools=node("section","cm-dl-tools knowledge-section");
      const filterLabel=node("label","cm-dl-field");
      filterLabel.append(node("span","cm-dl-label","查找资料"));
      this.query=node("input","cm-dl-input");this.query.type="search";this.query.placeholder="输入文件名、学科或格式";filterLabel.append(this.query);
      this.query.oninput=()=>this.render();
      const initial=this.getAttribute("initial")||"";
      if(initial)this.query.value=initial;
      tools.append(filterLabel);
      this.form=node("form","cm-dl-unlock");
      const pwdLabel=node("label","cm-dl-field");pwdLabel.append(node("span","cm-dl-label","受保护资料"));
      this.pwd=node("input","cm-dl-input");this.pwd.type="password";this.pwd.autocomplete="current-password";this.pwd.required=true;this.pwd.placeholder="输入原 Wiki 密码";this.pwd.maxLength=1024;
      pwdLabel.append(this.pwd);this.submit=button("解锁下载","cm-dl-button");this.submit.type="submit";
      this.form.append(pwdLabel,this.submit);
      this.form.onsubmit=e=>{e.preventDefault();if(this.pwd.value.length){const value=this.pwd.value;this.pwd.value="";this.load(value)}};
      this.lock=button("重新锁定","cm-dl-button");this.lock.hidden=true;this.lock.onclick=()=>this.reset("已锁定。");
      tools.append(this.form,this.lock);
      this.message=node("p","cm-dl-message");this.message.setAttribute("role","status");this.message.setAttribute("aria-live","polite");
      this.retry=button("重新获取目录","cm-dl-mini");this.retry.hidden=true;this.retry.onclick=()=>this.load();
      tools.append(this.message,this.retry);this.append(tools);
      const list=node("section","knowledge-section cm-dl-list");list.setAttribute("aria-label","按学科下载");
      for(const [id,en,zh] of subjects) {
        const article=node("article","cm-dl-subject");article.dataset.subject=id;
        const h=node("h2","cm-dl-subtitle",en),name=node("p","cm-dl-subname",zh),rows=node("div","wiki-subject-group cm-dl-rows");
        article.append(h,name,rows);this.sections.set(id,{article,rows});list.append(article);
      }
      this.append(list);this.render();this.load();
    }
    disconnectedCallback() {clearTimeout(this.timer);this.request?.abort();this.abort?.abort();this.abort=null}
    reset(msg) {
      this.items=[];this.unlocked=false;this.expiry=0;clearTimeout(this.timer);
      this.form.hidden=false;this.lock.hidden=true;this.render();this.load(undefined,msg);
    }
    async load(password,notice="") {
      this.request?.abort();const req=new AbortController();this.request=req;
      this.submit.disabled=true;this.retry.hidden=true;
      this.message.textContent=password?"正在验证 Wiki 密码…":"正在读取最新资料目录…";
      try {
        const opt={method:password?"POST":"GET",credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",redirect:"error",signal:req.signal};
        if(password){opt.headers={"Content-Type":"application/json"};opt.body=JSON.stringify({password})}
        const response=await fetch(endpoint,opt);
        if(!response.ok){if(response.status===401)throw new Error("password");if(response.status===429)throw new Error("limit");throw new Error("service")}
        const data=await response.json();
        if(data.version!==1||!Array.isArray(data.items)||typeof data.unlocked!=="boolean")throw new Error("catalog");
        if(req.signal.aborted||!this.isConnected)return;
        this.items=data.items.map(clean).filter(Boolean);this.unlocked=data.unlocked;this.expiry=Number(data.expiresAt)||0;
        this.form.hidden=this.unlocked;this.lock.hidden=!this.unlocked;
        const count=this.items.length;
        this.message.textContent=notice+"可下载 "+count+" 份"+(this.unlocked?"资料。":"公开资料。")+(data.notesAvailable===false?" 在线笔记暂时无法读取。":"")+(this.unlocked?" 本次授权有效一小时。":"");
        clearTimeout(this.timer);
        if(this.unlocked&&this.expiry)this.timer=setTimeout(()=>this.reset("下载授权已到期，请再输入密码。"),Math.max(0,this.expiry-Date.now()));
        this.render();
      } catch(err) {
        if(req.signal.aborted||!this.isConnected)return;
        if(!password && !this.unlocked){
          this.items=publicCatalogue.map(clean).filter(Boolean);this.render();
          this.message.textContent="正在显示公开资料。暂时无法连接在线目录，稍后可重试。";
          this.retry.hidden=false;return;
        }
        this.message.textContent=err.message==="password"?"密码不正确，请重新输入。":err.message==="limit"?"请求过于频繁，请稍后再试。":"暂时无法连接资料服务，请检查网络并重试。";
        this.retry.hidden=!!password&&err.message==="password";if(password)this.pwd.focus();
      } finally {if(this.request===req&&this.isConnected)this.submit.disabled=false}
    }
    render() {
      const words=(this.query.value||"").toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
      for(const [subject,en,zh] of subjects){
        const {article,rows}=this.sections.get(subject);rows.replaceChildren();
        const items=this.items.filter(x=>x.subject===subject&&words.every(w=>[x.title,x.id.replace(/^p_/,""),label(x.section),x.format,en,zh].join(" ").toLocaleLowerCase().includes(w)));
        article.hidden=!!words.length&&!items.length;
        if(!items.length){rows.append(node("p","cm-dl-empty",this.unlocked?"暂无可下载资料。":"解锁后可查看该学科的完整资料。"));continue}
        const groups=new Map();for(const x of items){if(!groups.has(x.section))groups.set(x.section,[]);groups.get(x.section).push(x)}
        for(const [section,resources] of groups){
          const group=node("div","cm-dl-section");group.append(node("h3","cm-dl-label",label(section)));
          for(const x of resources){
            const a=node("a","cm-dl-row"), file=filePage(x);
            a.href=file||x.url;a.referrerPolicy="no-referrer";
            if(file){a.target="_blank";a.rel="noopener noreferrer";a.title="在 GitHub 打开原文件";}
            else a.download="";
            a.setAttribute("aria-label",(file?"在 GitHub 打开 ":"下载 ")+x.title+"（"+x.format+"）");
            const title=node("span","cm-dl-filename",x.title),meta=node("span","cm-dl-format",(file?"GitHub · ":"")+x.format+(x.bytes?" · "+size(x.bytes):"")),arrow=node("span","cm-dl-arrow",file?"↗":"↓");
            arrow.setAttribute("aria-hidden","true");a.append(title,meta,arrow);
            if(this.unlocked&&this.expiry)a.onclick=e=>{if(Date.now()>=this.expiry){e.preventDefault();this.reset("下载授权已到期，请再输入密码。")}};
            group.append(a);
          }
          rows.append(group);
        }
      }
      if(!this.empty){this.empty=node("p","cm-dl-empty");this.append(this.empty)}
      const none=words.length&&[...this.sections.values()].every(x=>x.article.hidden);
      this.empty.hidden=!none;this.empty.textContent=none?"当前目录没有匹配的资料。":"";
    }
  }
  customElements.define("cm-wiki-downloads",Catalog);
})();
