
/* ================= 主题配色 ================= */
function apply_theme_pray(id) {
    let t = PRAY.THEMES[0];
    for (let i = 0; i < PRAY.THEMES.length; i++) if (PRAY.THEMES[i].id === id) t = PRAY.THEMES[i];
    document.body.setAttribute("data-theme", t.id);
    PRAY.themeBtn.textContent = "配色 · " + t.name;
    try { localStorage.setItem(PRAY.TKEY, t.id); } catch (e) {}
}

function init_theme_pray() {
    let saved = null;
    try { saved = localStorage.getItem(PRAY.TKEY); } catch (e) {}
    apply_theme_pray(saved || "classic");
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
    console.log(y,m,d);
    let blno=day_of_year_b(validdate_b([y,m,d].join('-')));
    return blno;
    
    //let n = y * 10000 + m * 100 + d;
    //let h = (n * 2654435761) % 4294967296;
    //h = (h ^ (h >>> 13)) >>> 0;
    //h = (h * 1274126177) % 4294967296;
    //h = (h ^ (h >>> 16)) >>> 0;
    //return (h % 366 + 366) % 366 + 1;
}

function qian_by_no_pray(no) {
    for (let i = 0; i < QIANS.length; i++) if (QIANS[i].no === no) return QIANS[i];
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

/* ================= 加权抽签 ================= */
function pick_qian_pray() {
    let total = 0, i;
    for (let i = 0; i < QIANS.length; i++) {
        total += (PRAY.LEVEL_WEIGHT[QIANS[i].level] || 1);
    }
    let r = Math.random() * total;
    for (let i = 0; i < QIANS.length; i++) {
        r -= (PRAY.LEVEL_WEIGHT[QIANS[i].level] || 1);
        if (r <= 0) return QIANS[i];
    }
    return QIANS[QIANS.length - 1];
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

function copy_text_pray(csno){
    copy_2_clipboard_b('诗句：\n'+QIANS[csno-1]['poem']+'\n\n意思：'+QIANS[csno-1]['jie']+'\n\n要求：首先查看诗句是否押韵（第三句无须押韵）、通顺、平仄、与意思是否相符。没有问题就不用修改。如须修改，在意思不变的情况下，修改诗句使得诗句押韵、通顺，可以直接复制名人诗句，也可以自己编写。');
}

/* ================= 展示签纸 ================= */
function show_paper_pray(q, opt) {
    opt = opt || {};
    PRAY.qpNo.innerHTML = "<span style='cursor:pointer;' onclick='copy_text_pray("+q.no+");'>第" + q.no + "签</span>";
    PRAY.qpLevel.textContent = q.level + "签";
    PRAY.qpPoem.textContent = "";
    for (let i = 0; i < q.poem.length; i++) {
        let line = document.createElement("span");
        line.className = "pline";
        line.textContent = q.poem[i];   /* 首句在右，四句由右向左 */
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
    PRAY.overlay.classList.add("show");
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
    PRAY.allBtn = document.getElementById("allBtn");    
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
    PRAY.allBtn.addEventListener("click", function () {
        show_qian_range_pray(1, 366, (ismobile_b()?1:6));
    });
    PRAY.tabDraw.addEventListener("click", function () { set_mode_pray("draw"); });
    PRAY.tabCal.addEventListener("click", function () { set_mode_pray("cal"); });
    PRAY.calPrev.addEventListener("click", function () {
        PRAY.calM--; if (PRAY.calM < 1) { PRAY.calM = 12; PRAY.calY--; }
        render_calendar_pray();
    });
    PRAY.calNext.addEventListener("click", function () {
        PRAY.calM++; if (PRAY.calM > 12) { PRAY.calM = 1; PRAY.calY++; }
        render_calendar_pray();
    });
    PRAY.closeBtn.addEventListener("click", function () {
        PRAY.overlay.classList.remove("show");
    });
    PRAY.overlay.addEventListener("click", function (e) {
        if (e.target === PRAY.overlay) PRAY.overlay.classList.remove("show");
    });
    PRAY.drawBtn.addEventListener("click", do_draw_pray);
    PRAY.tube.addEventListener("click", do_draw_pray);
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
    PRAY.today = new Date();
    PRAY.calY = PRAY.today.getFullYear();
    PRAY.calM = PRAY.today.getMonth() + 1;
    PRAY.QIAN_INDEX = build_qian_index_pray();
    build_sticks_pray();
    bind_events_pray();
    init_theme_pray();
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
function show_qian_range_pray(startNo, endNo, col, opt) {
    opt = opt || {};
    var minW = Number(opt.minW) > 0 ? Number(opt.minW) : 200;

    var lo, hi;
    if (startNo === undefined || startNo === null || startNo === "") { lo = 1; hi = null; }
    else if (endNo === "all") { lo = Number(startNo) || 1; hi = null; }
    else { lo = Number(startNo); hi = Number(endNo); }
    if (isNaN(lo)) lo = 1;
    if (hi === null || isNaN(hi)) hi = 100000;
    if (lo > hi) { var t = lo; lo = hi; hi = t; }

    var picked = [];
    for (let i = 0; i < QIANS.length; i++) {
        var no = Number(QIANS[i].no);
        if (no >= lo && no <= hi) picked.push(QIANS[i]);
    }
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
    sp.className = "sp";
    var colLabel = document.createElement("span");
    colLabel.className = "col";
    colLabel.textContent = " 每行 " + (col && col > 0 ? col : "自动") + " 列 · 宽 " + minW + "px ";
    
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
    bar.appendChild(colLabel); 
    bar.appendChild(quit);
    bar.appendChild(close);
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
