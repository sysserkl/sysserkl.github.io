
/* ================= 主题配色 ================= */
function apply_theme_pray(id) {
    setTheme_pray(id);
    let tname=id;
    for (let item of PRAY.THEMES){
        if (item['id']==id){
            tname=item['name'];
            break;
        }
    }
    PRAY.themeBtn.textContent = tname;
}

function load_theme_pray() {
    init_theme_pray();
    const cur = document.body.dataset.theme || "classic";
    apply_theme_pray(cur);
}

/* ================= 视图切换 ================= */
function set_mode_pray(mode) {
    let isCal = mode === "cal";
    PRAY.viewDraw.hidden = isCal;
    PRAY.viewCal.hidden = !isCal;
    PRAY.tabDraw.classList.toggle("active", !isCal);
    PRAY.tabCal.classList.toggle("active", isCal);
    if (isCal) render_calendar_pray();
}

/* ================= 日签：按日期取签 ================= */
function day_index_pray(y, m, d) {
    let blno=day_of_year_b(validdate_b([y,m,d].join('-'))); //从1开始 - 保留注释
    let result_t=[blno];
    let bllen=QIANS.length;
    while (blno+366<=bllen){
        blno=blno+366;
        result_t.push(blno);
    }
    result_t.sort(randomsort_b);
    return result_t[0];
}

function qian_by_no_pray(no) {
    if (no>=1 && no<=QIANS.length){
        return QIANS[no-1];
    }
    //for (let i = 0; i < QIANS.length; i++) if (QIANS[i].no === no) return QIANS[i];   //此行保留 - 保留注释
    return QIANS[0];
}

function pad2_pray(n) {
    return n < 10 ? "0" + n : "" + n;
}

function day_key_pray(y, m, d) {
    return y + "-" + pad2_pray(m) + "-" + pad2_pray(d);
}

function cn_date_pray(y, m, d) {
    return y + " 年 " + m + " 月 " + d + " 日";
}

/* ================= 日历 ================= */
function history_by_day_pray() {
    let map = {};
    let list = load_history_pray();
    for (let i = 0; i < list.length; i++) {
        let h = list[i], dt = null;
        if (h.ts) dt = new Date(h.ts);
        else if (h.time) {
            let mm = String(h.time).match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
            if (mm) dt = new Date(+mm[1], +mm[2] - 1, +mm[3]);
        }
        if (!dt || isNaN(dt.getTime())) continue;
        let k = day_key_pray(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
        map[k] = (map[k] || 0) + 1;
    }
    return map;
}

function render_calendar_pray() {
    PRAY.calTitle.textContent = PRAY.calY + " 年 " + PRAY.calM + " 月";
    let first = new Date(PRAY.calY, PRAY.calM - 1, 1).getDay();
    let days = new Date(PRAY.calY, PRAY.calM, 0).getDate();
    let marks = history_by_day_pray();
    let frag = document.createDocumentFragment();
    for (let b = 0; b < first; b++) {
        let blank = document.createElement("div");
        blank.className = "cal-day blank";
        frag.appendChild(blank);
    }
    for (let d = 1; d <= days; d++) {
        (function (day) {
            let btn = document.createElement("button");
            btn.className = "cal-day";
            btn.type = "button";
            let isToday = (PRAY.calY === PRAY.today.getFullYear() && PRAY.calM === PRAY.today.getMonth() + 1 && day === PRAY.today.getDate());
            if (isToday) btn.classList.add("today");
            let num = document.createElement("span");
            num.textContent = String(day);
            btn.appendChild(num);
            if (marks[day_key_pray(PRAY.calY, PRAY.calM, day)]) {
                let dot = document.createElement("i");
                dot.className = "dot";
                btn.appendChild(dot);
            }
            btn.addEventListener("click", function () {
                let all = PRAY.calGrid.querySelectorAll(".cal-day.picked");
                for (let i = 0; i < all.length; i++) all[i].classList.remove("picked");
                btn.classList.add("picked");
                open_day_pray(PRAY.calY, PRAY.calM, day);
            });
            frag.appendChild(btn);
        })(d);
    }
    PRAY.calGrid.textContent = "";
    PRAY.calGrid.appendChild(frag);
}

/* ================= 音效 ================= */
function rattle_pray(times, gap) {
    try {
        if (!PRAY.actx) PRAY.actx = new (window.AudioContext || window.webkitAudioContext)();
        for (let i = 0; i < times; i++) {
            (function (idx) {
                setTimeout(function () {
                    let o = PRAY.actx.createOscillator();
                    let g = PRAY.actx.createGain();
                    o.type = "square";
                    o.frequency.value = 700 + Math.random() * 900;
                    g.gain.setValueAtTime(0.06, PRAY.actx.currentTime);
                    g.gain.exponentialRampToValueAtTime(0.0001, PRAY.actx.currentTime + 0.06);
                    o.connect(g); 
                    g.connect(PRAY.actx.destination);
                    o.start(); 
                    o.stop(PRAY.actx.currentTime + 0.07);
                }, idx * gap);
            })(i);
        }
    } catch (e) {}
}

function temp_qian_pray(){
    let wish=PRAY.wishInput.value.trim();
    if (!wish.match(/^{.*},$/)){
        alert('不符合正则表达式^{.*},$');
        return;
    }
    
    let tmp_dict={};
    try {
        tmp_dict=eval('['+wish+'];')[0];
    } catch (e) {
        alert(e);
        return;
    }
    console.log(tmp_dict);  //此行保留 - 保留注释

    let keys=Object.keys(QIANS[0]);
    for (let one_key of keys){
        if (tmp_dict[one_key]==undefined){
            alert('未发现key: '+one_key);
            return;
        }
    }
    
    let blfound=false;
    for (let item of QIANS){
        if (item['poem']==tmp_dict['poem']){
            alert('已存在：'+item['poem']);
            blfound=true;
            break;
        }
        if (item['jie']==tmp_dict['jie']){
            alert('已存在：'+item['jie']);
            blfound=true;
            break;
        }
    }  
      
    if (!blfound){
        tmp_dict['no']=QIANS.length+1;
        tmp_dict['tags'].push('temp');        
        QIANS.push(tmp_dict);
        alert('添加为第'+tmp_dict['no']+'签');
    }
}

/* ================= 加权抽签 ================= */
function pick_qian_pray() {
    let wish=PRAY.wishInput.value.trim();
    if (wish.match(/^[0-9]+$/)){
        let blno=parseInt(wish)-1;
        if (blno>=0 && blno<QIANS.length){
            PRAY.wishInput.value='';
            return QIANS[blno];
        }   
    }

    let csreg=false;
    [wish,csreg]=str_reg_check_b(wish,csreg,true);
    
    var bllen=QIANS.length;
    var picked=[];
    if (wish!==''){
        picked = qians_sub_pray(wish,csreg);
        if (picked.length>0){
            bllen=picked.length;
        }
    }

    let list_t=randint_list_b(0,bllen-1,bllen);
    for (let blxl=0,lent=randint_b(5,10);blxl<lent;blxl++){
        list_t.sort(randomsort_b);
    }
    
    if (picked.length>0){
        return picked[list_t[0]];
    } else {
        return QIANS[list_t[0]];
    }
}

/* ================= 求签流程 ================= */
function do_draw_pray() {
    if (PRAY.busy) return;
    PRAY.busy = true;
    PRAY.drawBtn.disabled = true;
    let q = pick_qian_pray();
    PRAY.tube.classList.add("shaking");
    PRAY.sticksBox.classList.add("shaking");
    rattle_pray(16, 120);
    setTimeout(function () {
        PRAY.tube.classList.remove("shaking");
        PRAY.sticksBox.classList.remove("shaking");
        PRAY.flyNum.textContent = String(q.no);
        PRAY.flyStick.classList.add("fly");
        rattle_pray(3, 90);
        setTimeout(function () {
            PRAY.flyStick.classList.remove("fly");
            show_paper_pray(q, { save: true });
            PRAY.busy = false;
            PRAY.drawBtn.disabled = false;
            PRAY.drawBtn.textContent = "再 求 一 签";
        }, 1000);
    }, 2100);
}

function copy_text_pray(csno,return_ai=true,do_copy=true){
    let blstr='诗句：'+QIANS[csno-1]['poem'].join('，')+'。\n意思：'+QIANS[csno-1]['jie'];
    if (return_ai){
        blstr=blstr+'\n要求：首先查看诗句是否押韵（第三句无须押韵）、通顺、平仄、与意思是否相符。没有问题就不用修改。如须修改，在意思不变的情况下，修改诗句使得诗句押韵、通顺，可以直接复制名人诗句，也可以自己编写。'
    }
    if (do_copy){
        copy_2_clipboard_b(blstr);
    }
    return blstr;
}

/* ================= 展示签纸 ================= */
function show_paper_pray(q, opt) {
    opt = opt || {};
    PRAY.qpNo.innerHTML = "<span style='cursor:pointer;' onclick='copy_text_pray("+q.no+");'>第" + (q.tags.includes('temp')?asc_sum_b(q.poem+q.jie).toString().slice(0,5):q.no) + "签</span>";
    PRAY.qpLevel.textContent = q.level + "签";
    PRAY.qpPoem.textContent = "";
    
    let list_t=[].concat(q.poem);
    if (double_lines_pray_global){
        let lent=list_t.length;
        
        let result_t=[];
        for (let blxl=0;blxl<lent/2;blxl++){
            result_t.push(list_t[blxl]);
        }

        for (let blxl=lent/2;blxl<lent;blxl++){
            result_t[blxl-lent/2]=result_t[blxl-lent/2]+' <span class="span_double_pray">'+list_t[blxl]+'</span>';
        }
        
        list_t=result_t;   
    }
    
    for (let i = 0; i < list_t.length; i++) {
        let line = document.createElement("span");
        line.className = "pline";
        line.style.fontFamily=font_family_pray_global;
        line.innerHTML = list_t[i];   /* 首句在右，四句由右向左 */
        PRAY.qpPoem.appendChild(line);
    }
    
    PRAY.qpStory.textContent = "所 问 · " + q.theme;
    PRAY.qpJie.textContent = q.jie;
    if (opt.dateLabel) {
        PRAY.qpDate.hidden = false;
        PRAY.qpDate.textContent = opt.dateLabel;
    } else {
        PRAY.qpDate.hidden = true;
        PRAY.qpDate.textContent = "";
    }
    if (opt.save) {
        let wish = PRAY.wishInput.value.trim();
        PRAY.qpWish.textContent = wish ? "所求：「" + wish + "」" : "所求：心中默念之事";
        save_history_pray(q);
    } else {
        PRAY.qpWish.textContent = opt.note || "";
    }
    //PRAY.overlay.classList.add("show");
    overlay_show_hide(false);
}

/* ================= 日历取签 ================= */
function open_day_pray(y=0, m=0, d=0,no=false) {
    if (no===false){
        no = day_index_pray(y, m, d);
    }
    
    let q = qian_by_no_pray(no);
    if (y===0 || m===0 || d===0){
        show_paper_pray(q);    
    } else {
        let cnt = history_by_day_pray()[day_key_pray(y, m, d)] || 0;
        let note = cnt ? "此日曾求得 " + cnt + " 签" : "未曾于此日求签 · 点上方「摇签」可求";
        show_paper_pray(q, { dateLabel: cn_date_pray(y, m, d), note: note });
    }
}

/* ================= 求签记录 ================= */
function load_history_pray() {
    try { return JSON.parse(localStorage.getItem(PRAY.HKEY)) || []; }
    catch (e) { return []; }
}

function save_history_pray(q) {
    let list = load_history_pray();
    list.unshift({ no: q.no, level: q.level, theme: q.theme, ts: Date.now() });
    if (list.length > 12){
        list.length = 12;
    }
    try {
        localStorage.setItem(PRAY.HKEY, JSON.stringify(list));
    } catch (e) {}
    render_history_pray();
}

function fmt_time_pray(ts) {
    let d = new Date(ts);
    return d.getFullYear() + "/" + pad2_pray(d.getMonth() + 1) + "/" + pad2_pray(d.getDate()) +
        " " + pad2_pray(d.getHours()) + ":" + pad2_pray(d.getMinutes());
}

function render_history_pray() {
    let list = load_history_pray();
    if (!list.length) {
        PRAY.hlist.innerHTML = '<div class="hempty">尚无求签记录。</div>';
        return;
    }
    let frag = document.createDocumentFragment();
    for (let i = 0; i < list.length; i++) {
        let it = document.createElement("div");
        it.className = "hitem";
        let a = document.createElement("span");
        a.innerHTML = "<span style='cursor:pointer;' onclick='open_day_pray(0,0,0,"+list[i].no+");'>第" + list[i].no + "签</span>";
        
        let b = document.createElement("span");
        b.className = "lv";
        b.textContent = list[i].level;
        let c = document.createElement("span");
        c.textContent = list[i].theme || "—";
        let dd = document.createElement("span");
        dd.className = "t";
        dd.textContent = list[i].ts ? fmt_time_pray(list[i].ts) : (list[i].time || "");
        it.appendChild(a); it.appendChild(b); it.appendChild(c); it.appendChild(dd);
        frag.appendChild(it);
    }
    PRAY.hlist.textContent = "";
    PRAY.hlist.appendChild(frag);
}

/* ================= 隐藏的情境索引（供查找，不在界面显示） ================= */
function find_by_tag_pray(tag) {
    return (PRAY.QIAN_INDEX[tag] || []).map(qian_by_no_pray);
}

/* ================= 初始化 DOM refs ================= */
function init_dom_pray() {
    PRAY.themeBtn = document.getElementById("themeBtn");
    PRAY.tabDraw = document.getElementById("tabDraw");
    PRAY.tabCal = document.getElementById("tabCal");
    PRAY.viewDraw = document.getElementById("viewDraw");
    PRAY.viewCal = document.getElementById("viewCal");
    PRAY.calTitle = document.getElementById("calTitle");
    PRAY.calGrid = document.getElementById("calGrid");
    PRAY.calPrev = document.getElementById("calPrev");
    PRAY.calNext = document.getElementById("calNext");
    PRAY.tube = document.getElementById("tube");
    PRAY.sticksBox = document.getElementById("sticks");
    PRAY.flyStick = document.getElementById("flyStick");
    PRAY.flyNum = document.getElementById("flyNum");
    PRAY.drawBtn = document.getElementById("drawBtn");
    PRAY.wishInput = document.getElementById("wish");
    PRAY.overlay = document.getElementById("overlay");
    PRAY.qpNo = document.getElementById("qpNo");
    PRAY.qpDate = document.getElementById("qpDate");
    PRAY.qpLevel = document.getElementById("qpLevel");
    PRAY.qpPoem = document.getElementById("qpPoem");
    PRAY.qpStory = document.getElementById("qpStory");
    PRAY.qpJie = document.getElementById("qpJie");
    PRAY.qpWish = document.getElementById("qpWish");
    PRAY.closeBtn = document.getElementById("closeBtn");
    PRAY.hlist = document.getElementById("hlist");
    
    double_lines_pray_global=false;
    font_family_pray_global='';
    list_2_option_b(['全部','迷你','临时','手机','截图','黑白','并行','字体'],'select_tools_pray',true);
}

function run_tools_pray(){
    let bltype=document.getElementById('select_tools_pray').value;
    switch (bltype){
        case '全部':
            show_qian_range_pray(1, -1);
            break;
        case '迷你':
            mini_qian_pray();
            break;
        case '临时':
            temp_qian_pray();
            break;
        case '手机':
            mobile_style_qian_pray();
            break;
        case '截图':
            screen_style_qian_pray();
            break;
        case '黑白':
            style_generate_b('.pline, #qpJie, .qp-title {color:black;}',true);
            break;
        case '并行':
            double_lines_pray_global=!double_lines_pray_global;
            break;
        case '字体':
            font_pray();
            break;
    }
}

function font_pray(){
    let blstr=prompt('输入字体名称');
    if (blstr==null){return;}
    console.log(blstr);
    blstr=blstr.trim();
    font_family_pray_global=blstr;
}

/* ================= 构建签支 ================= */
function build_sticks_pray() {
    let n = 12;
    for (let i = 0; i < n; i++) {
        let s = document.createElement("div");
        s.className = "stick";
        s.style.left = (6 + i * (138 / n)) + "px";
        let rot = (i % 2 === 0 ? -1 : 1) * (2 + (i % 3));
        s.style.setProperty("--r", rot + "deg");
        s.style.transform = "rotate(var(--r))";
        s.style.height = (86 + (i % 4) * 5) + "px";
        let tip = document.createElement("span");
        tip.className = "tip";
        s.appendChild(tip);
        PRAY.sticksBox.appendChild(s);
    }
}

/* ================= 绑定事件 ================= */
function bind_events_pray() {
    PRAY.themeBtn.addEventListener("click", function () {
        let cur = document.body.getAttribute("data-theme"), idx = 0;
        for (let i = 0; i < PRAY.THEMES.length; i++) if (PRAY.THEMES[i].id === cur) idx = i;
        apply_theme_pray(PRAY.THEMES[(idx + 1) % PRAY.THEMES.length].id);
    });
                
    PRAY.tabDraw.addEventListener("click", function () { set_mode_pray("draw"); });
    PRAY.tabCal.addEventListener("click", function () { set_mode_pray("cal"); });
    PRAY.calPrev.addEventListener("click", function () {
        PRAY.calM--; 
        if (PRAY.calM < 1) { PRAY.calM = 12; PRAY.calY--; }
        render_calendar_pray();
    });
    PRAY.calNext.addEventListener("click", function () {
        PRAY.calM++; 
        if (PRAY.calM > 12) { PRAY.calM = 1; PRAY.calY++; }
        render_calendar_pray();
    });
    PRAY.closeBtn.addEventListener("click", function () {
        overlay_show_hide(true);
    });
    
    //PRAY.overlay.addEventListener("click", function (e) {
        
        //if (e.target === PRAY.overlay){
            //overlay_show_hide(true);
        //} else {
            //overlay_show_hide(false);
        //}
    //});
    PRAY.drawBtn.addEventListener("click", do_draw_pray);
    PRAY.tube.addEventListener("click", do_draw_pray);
}

function overlay_show_hide(do_remove=true){
    let blstyle='';
    if (do_remove){
        PRAY.overlay.classList.remove("show");
    } else {
        PRAY.overlay.classList.add("show");
        blstyle='none';
    }
    for (let item of ['div.topbar','div.plaque','div.motto','#viewDraw','div.history','#footer','#viewCal']){
        document.querySelector(item).style.display=blstyle;
    }
}

/* ================= 构建情境索引 ================= */
function build_qian_index_pray() {
    let m = {};
    QIANS.forEach(function (q) {
        (q.tags || []).forEach(function (t) {
            (m[t] = m[t] || []).push(q.no);
        });
    });
    return m;
}

/* ================= 入口 ================= */
function main_pray() {
    init_dom_pray();
    character_2_icon_b('🙏');    
    document.getElementById('footer').innerHTML='共 '+QIANS.length+' 签 · 签诗四句竖排，由右向左读，解曰列于诗右 · 每签一题，凡事业、财货、学业、婚姻、家庭、身心、交游、居止、行旅、讼事、心性诸事皆有对应<br>依传统签诗体裁新撰，押平声韵，供民俗文化与自我省思参考 · 仅以 HTML/CSS/JavaScript 绘制，未使用任何图片';
    document.getElementById('hint').innerHTML='民间旧俗：求签前先净手静心，心中只问一事。共 '+QIANS.length+' 签，每签四句七言，依签旨给出可行的方法与心法，供民俗文化与自我省思参考，不构成任何现实决策依据。';
    PRAY.today = new Date();
    PRAY.calY = PRAY.today.getFullYear();
    PRAY.calM = PRAY.today.getMonth() + 1;
    PRAY.QIAN_INDEX = build_qian_index_pray();
    build_sticks_pray();
    bind_events_pray();
    load_theme_pray();
    render_calendar_pray();
    render_history_pray();
    window.QIANS = QIANS;
    window.findByTag = find_by_tag_pray;
    window.QIAN_INDEX = PRAY.QIAN_INDEX;
    window.showPaper = show_paper_pray;
    window.openDay = open_day_pray;
    window.dayIndex = day_index_pray;
    window.showQianRange = show_qian_range_pray;
}

function mini_qian_pray(query_str='div.qp-levelrow, #closeBtn, #qpStory'){
    var odoms=document.querySelectorAll(query_str);
    for (let one_dom of odoms){
        one_dom.style.display=(one_dom.style.display=='none'?'':'none');
    }
}

function qians_sub_pray(wish,csreg,lo=-1,hi=-1){
    var picked = [];
    for (let i = 0; i < QIANS.length; i++) {
        var no = Number(QIANS[i].no);
        if ((lo===-1 || no >= lo) && (hi===-1 || no <= hi)){
            if (wish!==''){
                let blfound=str_reg_search_b(object2array_b(QIANS[i]),wish,csreg);
                if (blfound==-1){break;}
                if (!blfound){continue;}
            }
            picked.push(QIANS[i]);
        }
    }
    return picked;
}

/* ================= 全部展示指定 no 范围的签（整页铺开，样式同单签） =================
 * startNo : 起始签号（可省略，默认 1）
 * endNo   : 结束签号（可省略，则只展示 startNo 一支；传 "all" 展示全部）
 * col     : 每行列数；0/省略 = 自动铺满
 * opt     : { minW: 200 } 自动模式下每张签的基准宽度
 * ------------------------------------------------------------------
 * showQianRange();                  // 全部
 * showQianRange(1, 10);             // 第 1~10 签
 * showQianRange(1, 100, 4);         // 固定 4 列
 * showQianRange(1, 100, 0, {minW:260});
 */
function show_qian_range_pray(startNo, endNo=-1, col=false, opt={},wish=false) {
    if (endNo===-1){
        endNo=QIANS.length;
    }
    
    if (wish===false){
        wish=PRAY.wishInput.value.trim();
    }
    let num=wish.match(/^[0-9]+/);  //开头数字表示列数 - 保留注释
    if (num){
        col=parseInt(num[0]);
        wish=wish.slice(num[0].length,);    //获取过滤关键词 - 保留注释
    }
    let csreg=false;
    [wish,csreg]=str_reg_check_b(wish,csreg,true);

    if (col===false){
        col=(ismobile_b()?1:6);
    }    
    
    opt = opt || {};
    var minW = Number(opt.minW) > 0 ? Number(opt.minW) : 200;

    var lo, hi;
    if (startNo === undefined || startNo === null || startNo === "") {
        lo = 1; 
        hi = null;
    }
    else if (endNo === "all") {
        lo = Number(startNo) || 1; 
        hi = null;
    }
    else {
        lo = Number(startNo); 
        hi = Number(endNo);
    }
    
    if (isNaN(lo)) lo = 1;
    if (hi === null || isNaN(hi)){
        hi = 100000;
    }
    if (lo > hi) {
        var t = lo; 
        lo = hi; 
        hi = t;
    }

    var picked = qians_sub_pray(wish,csreg,lo,hi);
    //for (let i = 0; i < QIANS.length; i++) {
        //var no = Number(QIANS[i].no);
        //if (no >= lo && no <= hi){
            //if (wish!==''){
                //let blfound=str_reg_search_b(object2array_b(QIANS[i]),wish,csreg);
                //if (blfound==-1){break;}
                //if (!blfound){continue;}
            //}
            //picked.push(QIANS[i]);
        //}
    //}
    
    picked.sort(function (a, b) { return Number(a.no) - Number(b.no); });
    if (!picked.length) { alert("该范围内没有签"); return picked; }

    var mask = document.getElementById("qianWallMask");
    if (!mask) {
        mask = document.createElement("div");
        mask.id = "qianWallMask";
        mask.className = "qian-wall-mask";
        document.body.appendChild(mask);
    }
    mask.textContent = "";

    /* 顶栏 */
    var bar = document.createElement("div");
    bar.className = "qian-wall-bar";
    var title = document.createElement("b");
    title.textContent = "第 " + lo + " ~ " + (hi > 90000 ? "末" : hi) +" 签 · 共 " + picked.length + " 支";
    var sp = document.createElement("span");
    sp.className = "sp";    //用于撑开按钮到右侧 - 保留注释
    //var colLabel = document.createElement("span");
    //colLabel.className = "col";
    //colLabel.textContent = " 每行 " + (col && col > 0 ? col : "自动") + " 列 · 宽 " + minW + "px ";

    var mini = document.createElement("button");
    mini.type = "button";
    mini.textContent = "MINI";
    mini.onclick = function () {
        mini_qian_pray('#qianWallMask div.qp-level, #qianWallMask div.qp-story')
    };

    var copy = document.createElement("button");
    copy.type = "button";
    copy.textContent = "COPY";
    copy.onclick = function () { copy_curren_all_pray(); };
    
    var quit = document.createElement("button");
    quit.type = "button";
    quit.textContent = "QUIT";
    quit.onclick = function () { mask.hidden = true; };

    var close = document.createElement("button");
    close.type = "button";
    close.textContent = "CLOSE";
    close.onclick = function () { this.parentNode.parentNode.removeChild(this.parentNode); };
    
    bar.appendChild(title); 
    bar.appendChild(sp); 
    //bar.appendChild(colLabel); 
    bar.appendChild(mini);
    bar.appendChild(copy);
    bar.appendChild(close);
    bar.appendChild(quit);
    mask.appendChild(bar);

    /* 签纸墙 */
    var wall = document.createElement("div");
    wall.className = "qian-wall";
    wall.style.setProperty("--qw-min", minW + "px");
    if (col && col > 0) {
        wall.style.gridTemplateColumns = "repeat(" + col + ",minmax(0,1fr))";
    }
    for (let j = 0; j < picked.length; j++) {
        wall.appendChild(build_qian_paper_pray(picked[j]));
    }
    mask.appendChild(wall);
    mask.hidden = false;                       // 先显示，浏览器才会排版

    equalize_qpaper_height_pray(wall);         // 再统一高度

    var rt;
    window.addEventListener("resize", function () {
        clearTimeout(rt);
        rt = setTimeout(function () {
            if (mask.hidden) return;           // 关闭状态下量出来全是 0，跳过
            equalize_qpaper_height_pray(wall);
        }, 150);
    });

    return picked;
}

/* 造一张与单签同构的签纸。不克隆、不设 id，避免 getElementById 只命中第一份 */
function build_qian_paper_pray(q) {
    var paper = document.createElement("div");
    paper.className = "qpaper";

    var no = document.createElement("div");
    no.className = "qp-no";
    no.innerHTML = "<span style='cursor:pointer;' onclick='copy_text_pray("+q.no+");'>第" + q.no + "签</span>";

    var lv = document.createElement("div");
    lv.className = "qp-level";
    lv.textContent = (q.level || "") + "签";

    var poem = document.createElement("div");
    poem.className = "qp-poem";
    var lines = q.poem || [];
    for (let i = 0; i < lines.length; i++) {
        var s = document.createElement("span");
        s.className = "pline";
        s.textContent = lines[i];
        s.style.fontFamily=font_family_pray_global;
        poem.appendChild(s);
    }

    var story = document.createElement("div");
    story.className = "qp-story";
    story.textContent = "所 问 · " + (q.theme || "—");

    var jie = document.createElement("div");
    jie.className = "qp-jie";
    jie.textContent = q.jie || "";

    paper.appendChild(no);
    paper.appendChild(lv);
    paper.appendChild(poem);
    paper.appendChild(story);
    paper.appendChild(jie);

    paper.addEventListener("click", function () {
        show_paper_pray(q, { note: "第" + q.no + "签 · " + (q.level || "") + "签" });
    });
    return paper;
}

/* 让墙内每张 .qpaper 高度都等于最高那一张（全局等高） */
function equalize_qpaper_height_pray(wall) {
    var cards = wall.querySelectorAll(".qpaper");
    if (!cards.length) return;

    for (let i = 0; i < cards.length; i++) {   // 1) 清掉上次写死的高度
        cards[i].style.height = "";
        cards[i].style.minHeight = "";
    }
    void wall.offsetHeight;                    // 2) 强制重排，读到真实高度

    var max = 0;                               // 3) 量最高
    for (let j = 0; j < cards.length; j++) {
        let h = cards[j].getBoundingClientRect().height;
        if (h > max) max = h;
    }
    if (max < 1) return;

    for (let k = 0; k < cards.length; k++) {   // 4) 统一 min-height，只撑不压
        cards[k].style.minHeight = Math.ceil(max) + "px";
    }
}

// 颜色运算原子函数
function hexToRgb_pray(hex) {
    const h = String(hex).replace('#', '');
    const s = h.length === 3 ? h.replace(/(.)/g, '$1$1') : h;
    const n = parseInt(s.slice(0, 6), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function mix_pray(a, b, t) {
    const x = hexToRgb_pray(a);
    const y = hexToRgb_pray(b);
    const to_pray = function (v) {
        return ('0' + Math.round(v).toString(16)).slice(-2);
    };
    return '#' + to_pray(x.r + (y.r - x.r) * t) + to_pray(x.g + (y.g - x.g) * t) + to_pray(x.b + (y.b - x.b) * t);
}

function shade_pray(c, t) {
    return mix_pray(c, '#000000', t);
}

function tint_pray(c, t) {
    return mix_pray(c, '#ffffff', t);
}

function rgba_pray(c, a) {
    const x = hexToRgb_pray(c);
    return 'rgba(' + x.r + ',' + x.g + ',' + x.b + ',' + a + ')';
}

function luminance_pray(c) {
    const x = hexToRgb_pray(c);
    return (0.2126 * x.r + 0.7152 * x.g + 0.0722 * x.b) / 255;
}

// 由4个种子推导整套css变量，只输出页面实际用到的令牌
function deriveTheme_pray(seed) {
    const base = seed.base;
    const fg = seed.fg;
    const accent = seed.accent;
    const gold = seed.gold;
    const paper = seed.paper || tint_pray(gold, 0.75);
    const darkBg = luminance_pray(base) < 0.5;
    const paperLight = luminance_pray(paper) >= 0.5;
    const accentLight = luminance_pray(accent) >= 0.5;

    const panel = darkBg ? 'rgba(0,0,0,.28)' : 'rgba(255,255,255,.55)';
    const paperInk = paperLight ? shade_pray(base, 0.45) : tint_pray(fg, 0.6);
    const paperEdge = paperLight ? mix_pray(base, '#000000', 0.4) : gold;
    const onAccent = accentLight ? base : tint_pray(gold, 0.4);

    return {
        '--bg': 'radial-gradient(ellipse at 50% -10%, ' + rgba_pray(gold, 0.18) +
            ', transparent 55%), linear-gradient(180deg, ' + base + ', ' +
            shade_pray(base, 0.35) + ' 60%, ' + shade_pray(base, 0.6) + ')',
        '--fg': fg,
        '--muted': rgba_pray(fg, 0.62),
        '--faint': rgba_pray(fg, 0.40),
        '--line': rgba_pray(gold, 0.35),
        '--panel': panel,
        '--panel-line': rgba_pray(gold, 0.25),
        '--hover': rgba_pray(gold, 0.12),
        '--accent': accent,
        '--accent-deep': shade_pray(accent, 0.28),
        '--gold': gold,
        '--gold-light': tint_pray(gold, 0.35),
        '--btn-fg': onAccent,
        '--plaque-bg': 'linear-gradient(180deg, ' + accent + ', ' + shade_pray(accent, 0.3) + ')',
        '--plaque-fg': onAccent,
        '--plaque-border': (luminance_pray(gold) > 0.6) ? gold : accent,
        '--plaque-shadow': '0 6px 24px ' + rgba_pray(accent, 0.35) +
            ', inset 0 0 18px ' + rgba_pray(accent, 0.18),
        '--paper-bg': 'radial-gradient(circle at 12% 8%, ' + rgba_pray(accent, 0.08) +
            ', transparent 40%), linear-gradient(180deg, ' + paper + ', ' +
            shade_pray(paper, 0.08) + ')',
        '--paper-solid': paper,
        '--paper-ink': paperInk,
        '--paper-accent': accent,
        '--paper-line': rgba_pray(paperInk, 0.4),
        '--paper-ring': paperLight ? shade_pray(paper, 0.12) : tint_pray(base, 0.25),
        '--paper-edge': paperEdge,
        '--tube-a': shade_pray(base, 0.2),
        '--tube-b': mix_pray(base, gold, 0.35),
        '--tube-c': mix_pray(base, gold, 0.6),
        '--tube-line': shade_pray(base, 0.55),
        '--band-a': accent,
        '--band-b': shade_pray(accent, 0.3),
        '--stick-a': tint_pray(gold, 0.45),
        '--stick-b': gold,
        '--stick-c': shade_pray(gold, 0.12),
        '--stick-line': shade_pray(gold, 0.45)
    };
}

// 根据种子构建单套主题tokens
function buildThemeFromSeed_pray(name) {
    const seed = PRAY.THEME_SEEDS[name];
    if (!seed) return null;
    return deriveTheme_pray(seed);
}

// 构建全部主题
function buildAllFromSeeds_pray() {
    const out = {};
    for (const name in PRAY.THEME_SEEDS) {
        out[name] = buildThemeFromSeed_pray(name);
    }
    return out;
}

// 生成body[data-theme] CSS文本
function buildThemeRule_pray(name, tokens) {
    const lines = [];
    for (const key in tokens) {
        lines.push('  ' + key + ': ' + tokens[key] + ';');
    }
    return 'body[data-theme="' + name + '"] {\n' + lines.join('\n') + '\n}';
}

function buildThemesCSS_pray() {
    const list = [];
    for (const id in THEME_TOKENS) {
        list.push(buildThemeRule_pray(id, THEME_TOKENS[id]));
    }
    return list.join('\n\n');
}

// 注入style标签到head
function injectThemesCSS_pray(styleId) {
    const id = styleId || 'theme-vars';
    let el = document.getElementById(id);
    if (!el) {
        el = document.createElement('style');
        el.id = id;
        document.head.appendChild(el);
    }
    el.textContent = buildThemesCSS_pray();
    return el;
}

// 设置主题，保存localStorage，更新body属性，派发事件
function setTheme_pray(name, opt) {
    opt = opt || {};
    if (!THEME_TOKENS[name]) {
        console.warn('[theme] 未注册主题：' + name);
        return false;
    }
    document.body.dataset.theme = name;
    if (opt.persist !== false && window.localStorage) {
        try {
            localStorage.setItem(opt.storageKey || PRAY.TKEY, name);
        } catch (e) { }
    }
    document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: name } }));
    return true;
}

// 获取css变量计算值
//function getVar_pray(key, el) {
    //return getComputedStyle(el || document.body).getPropertyValue(key).trim();
//}

// 初始化：构建全部主题、注入样式、读取本地存储恢复主题
function init_theme_pray(opt) {
    opt = opt || {};
    THEME_TOKENS = buildAllFromSeeds_pray();
    injectThemesCSS_pray();

    let saved = null;
    if (window.localStorage) {
        try {
            saved = localStorage.getItem(opt.storageKey || PRAY.TKEY);
        } catch (e) { }
    }
    const target = saved || opt.defaultTheme || "classic";
    setTheme_pray(target, { persist: false });
    return target;
}

// DOM就绪自动初始化
function domReadyHandler_pray() {
    //ThemeManager.init
    init_theme_pray({ defaultTheme: "classic" });
}

function draw_lines_between_words_pray(dom=false, word_pairs,color_list=['red','blue','green','orange','tomato','brown']){
    if (dom===false){
        dom=document.getElementById('qpaper');
    }
    
    if (!dom) {
        console.log('未发现dom');
        return;
    }

    const container_rect = dom.getBoundingClientRect();

    if (!dom.style.position) {
        dom.style.position = 'relative';
    }

    let blxl=0;
    let bllen=color_list.length;
    word_pairs.forEach(function (pair) {
        let blcolor=color_list[blxl];
        blxl=blxl+1;
        if (blxl>=bllen){
            blxl=0;
        }
        
        if (typeof pair=='string'){
            pair=pair.split('');
        }
        for (let blno=0,lent=pair.length;blno<lent-1;blno++){
            const start_word = pair[blno];
            const end_word = pair[blno+1];

            const start_range = find_text_range_b(dom, start_word);
            const end_range = find_text_range_b(dom, end_word);

            if (!start_range) {
                console.log('未发现',start_word);
                continue;
            }
            if (!end_range) {
                console.log('未发现',end_word);
                continue;
            }
            
            const start_rect = start_range.getBoundingClientRect();
            const end_rect = end_range.getBoundingClientRect();

            draw_line_pray(
                dom,
                start_rect.left + start_rect.width / 2 - container_rect.left,
                start_rect.top + start_rect.height / 2 - container_rect.top,
                end_rect.left + end_rect.width / 2 - container_rect.left,
                end_rect.top + end_rect.height / 2 - container_rect.top,
                blcolor,
            );
        }
    });
}

function draw_line_pray(parent, x1, y1, x2, y2, cscolor = 'red') {
    const line = document.createElement('div');
    const length = Math.hypot(x2 - x1, y2 - y1);
    const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;

    line.style.position = 'absolute';
    line.style.left = x1 + 'px';
    line.style.top = y1 + 'px';
    line.style.width = length + 'px';
    line.style.height = '1px';

    // ===== 虚线核心 =====
    line.style.background =
        'repeating-linear-gradient(' +
        'to right,' +
        cscolor + ' 0,' +
        cscolor + ' 4px,' +
        'transparent 4px,' +
        'transparent 8px' +
        ')';

    line.style.transformOrigin = '0 0';
    line.style.transform = 'rotate(' + angle + 'deg)';

    parent.appendChild(line);
}

function mobile_style_qian_pray(){
    let blstr=`
/* 强制签纸：诗句在上、解曰在下，不再左右并排 */
#qpaper .qp-main {
    flex-direction: column;
}
#qpaper .qp-poem-col {
    border-right: none;
    padding: 0 0 10px;
}
#qpaper .qp-jie-col {
    border-top: 1px solid var(--paper-ink);

    padding: 10px 0 0;
}
`;
    style_generate_b(blstr,true);
}

function screen_style_qian_pray(){
    blstr=`/* 截图前临时添加，截图后移除 */
.overlay {
    position: absolute;
    inset: auto;
    overflow: visible;
    padding: 0;
    background: transparent;
}

#qpaper {
    margin: 0 auto;
}
`;
    style_generate_b(blstr,true);
}

function copy_curren_all_pray(){
    let result_t=[];
    let odoms=document.querySelectorAll('#qianWallMask div.qp-no');
    for (let one_dom of odoms){
        let blno=parseInt((one_dom.innerText.match(/^第(\d+)签$/) || ['', '0'])[1])-1;
        if (blno<1){continue;}
        result_t.push(copy_text_pray(blno,false,false));
    }
    copy_2_clipboard_b(result_t.join('\n\n'));
}

function random_god_pray(){
    let deityNames = {
        '关帝':[
        '關聖帝君', 
        '協天大帝', '伏魔大帝', '三界伏魔大帝', '翊漢天尊', '崇富真君',
        '武安尊王', '文衡帝君', '關壯繆侯',
        '伽藍菩薩', '蓋天古佛', '蕩魔天尊',
        ],
        '道教':[
        '玉皇大帝', '三清道祖', '元始天尊', '靈寶天尊',
        '道德天尊', '太上老君', 
        '玄天上帝', '真武大帝', '文昌帝君', '呂祖純陽帝君', '純陽祖師',
        '王重陽祖師', '丘長春祖師', '葛仙翁', '許真君',
        '東華帝君',
        '太乙救苦天尊','太乙真人','三太子哪吒',
        ],
        '民间':[
        '觀音菩薩', '觀世音菩薩',
        '保生大帝', '清水祖師', '廣澤尊王', '開漳聖王',
        '三山國王', '福德正神',
        '五路財神', '月老星君', '月下老人', '註生娘娘',
        '九天玄女', '聖母娘娘',
        '陳十四娘娘','九天司命灶君','福德正神',
        ],
        '西游记':['鬥戰聖佛','天蓬大元帥',],
        '反封神榜':['千手老怪','獅首力士','陳十四娘娘','和事大老','五洋龍母','水金書生','鴻鈞老祖','燃燈古佛',],

        '佛教':[
        '釋迦牟尼佛', '彌勒佛',
        '文殊菩薩', '普賢菩薩', '地藏王菩薩', '大勢至菩薩', '準提菩薩',
        '韋馱菩薩', '達摩祖師', '濟公活佛',
        ],
        '儒家':[
        '至聖先師', '魁星星君', '閻羅天子','東嶽大帝',
        ],
        '现实':['川普大帝',],
        '金庸':['一燈大師','黃藥師','金蛇郎君','金輪法王','滅絕師太','天山童姥','血刀老祖','建寧公主',],
        '古龙':['西門吹雪','邀月宮主',],
        '梁羽生':['納蘭明慧','冰川天女',],
        '圣经':['亞伯拉罕','以實瑪利','施洗約翰',],
        '希腊罗马':['普羅米修斯','拉達曼迪斯','阿喀琉斯','奧德修斯','阿伽門農','西西弗斯'],
        '日漫':['妮可羅賓','旗木卡卡西','宇智波鼬','自來也','宇智波斑','波風水門','魔人布歐','藍染惣右介','京樂春水','兩面宿儺','竈門炭治郎','煉獄杏壽郎','鬼舞辻無慘','樞木朱雀','葛城美裏','草薙素子','格裏菲斯','野比大雄','娜烏西卡',],
        '影视导演':['希區柯克','庫布裏克','小津安二郎','黑澤明','溝口健二','查理·卓別林','馬丁·斯科塞斯','伍迪·艾倫','斯皮爾伯格','雷德利·斯科特','大衛·芬奇','昆汀·塔倫蒂諾','科恩兄弟','伊斯特伍德','扎克·施奈德','彼得·傑克遜','奧利弗·斯通','斯派克·李','喬治·盧卡斯','宮崎駿','是枝裕和','北野武','今敏','大島渚','李安','侯孝賢','楊德昌','趙婷','溫子仁','奉俊昊','樸贊鬱','金基德'],
        '剧中人物':['Frankie Dunn'],
    };
    
    let wish=PRAY.wishInput.value.trim();
    let result_t=dict_and_list_search_b(deityNames,wish);
    if (result_t.length==0){
        result_t=['匿名神君'];
    }
    result_t.sort(randomsort_b);
    //result_t.sort(function (a,b){return a.length>b.length?-1:1;});  //测试用 - 保留注释
    let blname=result_t[0];
    document.title=blname+'靈簽';
    let odoms=document.querySelectorAll('div.plaque, span.qp-title');
    for (let one_dom of odoms){
        one_dom.innerHTML=blname+'靈簽';        
    }   
}
