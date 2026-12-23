// ime_webpy_b.js (Trie 前缀树 + 元音约束子序列简拼 + 可编辑拼音缓冲)
// 特性：Trie 前缀树、前缀搜索、元音子序列简拼、模糊音、隔音符、中文标点、无候选保留面板
// 说明：配置与状态统一收纳在 ime_webpy_global 字典；顶层独立函数，统一 _webpy_b 后缀；缩进 4 空格

// ========== 全局字典：配置 + 状态 + 运行时变量 ==========
function var_set_webpy_b(){
    //if (typeof ime_webpy_global !== 'undefined'){return;}
    console.log('执行','var_set_webpy_b');

    ime_webpy_global = {
        // 常量表
        INITIALS_webpy_b: ["zh", "ch", "sh", "b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "r", "z", "c", "s", "y", "w"],
        FINALS_webpy_b: ["ang", "eng", "ing", "ong", "ian", "iang", "iao", "uan", "uang", "iong", "uai", "iai", "an", "en", "in", "un", "ai", "ei", "ao", "ou", "iu", "ie", "ue", "ua", "uo", "ia", "er", "a", "o", "e", "i", "u", "v"],
        FUZZY_INITIAL_KEYS_webpy_b: ["zh", "ch", "sh", "z", "c", "s"],
        config: {
            page_size: 5,
            fuzzy_enable: true,
            enable_prefix_search: true,
            enable_vowel_subseq: false,
            enable_simple_spell: true,
            enable_cn_punct: true,
            fuzzy_map: {
                "z": "zh", "zh": "z",
                "c": "ch", "ch": "c",
                "s": "sh", "sh": "s",
                "an": "ang", "ang": "an",
                "en": "eng", "eng": "en",
                "on": "ong", "ong": "on",
                "in": "ing", "ing": "in",
                "ian": "iang", "iang": "ian"
            },
            // 英文标点键 -> 中文标点（中文标点模式直出）
            punct_map: {
                ".": "。",
                ",": "，",
                "!": "！",
                "?": "？",
                ":": "：",
                ";": "；",
                "(": "（",
                ")": "）",
                "[": "【",
                "]": "】",
                "<": "《",
                ">": "》",
                "\\": "、",
                "/": "、",
                "-": "——",
            }
        },
        state: {
            target_el: null,
            panel_el: null,
            tip_el: null,
            edit_el: null,
            pinyin_buf: "",
            candidates: [],
            cur_page: 0,
            active_idx: 0,
        },
        // 运行时变量
        root_trie: null,
        global_dict: null,
        all_keys: [],
        word_sm_list: [],
        suppress_edit_blur: false,
        quote_open: false,
        single_quote_open: false,
        ime_listener_ref: null,
        div_id:'',
    };
}
// ========== Trie 工具 ==========
function trie_create_node_webpy_b() {
    return {
        children: {},
        values: []
    };
}

function trie_insert_webpy_b(node, key, words) {
    let cur = node;
    for (const ch of key) {
        if (!cur.children[ch]) {
            cur.children[ch] = trie_create_node_webpy_b();
        }
        cur = cur.children[ch];
    }
    cur.values.push(...words);
}

function trie_walk_webpy_b(node, buf) {
    let cur = node;
    for (const ch of buf) {
        if (!cur.children[ch]) return { node: null, ok: false };
        cur = cur.children[ch];
    }
    return { node: cur, ok: true };
}

function trie_collect_all_webpy_b(node, out) {
    out.push(...node.values);
    for (const k in node.children) {
        trie_collect_all_webpy_b(node.children[k], out);
    }
}

function trie_prefix_query_webpy_b(buf) {
    const ret = trie_walk_webpy_b(ime_webpy_global.root_trie, buf);
    if (!ret.ok) return [];
    if (!ime_webpy_global.config.enable_prefix_search) {
        return ret.node.values.slice();
    }
    const list = [];
    trie_collect_all_webpy_b(ret.node, list);
    return list;
}

// 元音约束子序列简拼：zg -> z.*[aeiou].*g
function trie_vowel_subseq_query_webpy_b(seq) {
    if (!seq) return [];
    const chars = seq.split("");
    const reg_str = chars.join(".*[aeiou].*");
    const reg = new RegExp(reg_str);
    const result = new Set();
    for (const key of ime_webpy_global.all_keys) {
        if (!reg.test(key)) continue;
        const ret = trie_walk_webpy_b(ime_webpy_global.root_trie, key);
        if (ret.ok) {
            ret.node.values.forEach(w => result.add(w));
        }
    }
    return Array.from(result);
}

function build_trie_webpy_b(dict) {
    ime_webpy_global.root_trie = trie_create_node_webpy_b();
    ime_webpy_global.all_keys = Object.keys(dict);
    ime_webpy_global.word_sm_list = [];
    for (const k of ime_webpy_global.all_keys) {
        trie_insert_webpy_b(ime_webpy_global.root_trie, k, dict[k]);
        // 预切音节、提取声母序列，供声母简拼匹配
        const syllables = segment_syllables_webpy_b(k);
        const sm_list = [];
        for (const syl of syllables) {
            const sm = extract_initial_webpy_b(syl);
            if (sm) sm_list.push(sm);
        }
        ime_webpy_global.word_sm_list.push({ py: k, words: dict[k], sm_list });
    }
}

// ========== 声母简拼 ==========
// 声母表：长声母优先，避免 zh 被 z 拆开

// 韵母表（用于把连写拼音切成音节）

// 提取一个音节的声母；零声母返回 null
function extract_initial_webpy_b(syl) {
    for (const sm of ime_webpy_global.INITIALS_webpy_b) {
        if (syl.startsWith(sm)) return sm;
    }
    return null;
}

// 贪心切分连写拼音为音节（演示用轻量切分，依赖内置韵母表）
function segment_syllables_webpy_b(py) {
    const out = [];
    let i = 0;
    while (i < py.length) {
        let ini = null;
        for (const sm of ime_webpy_global.INITIALS_webpy_b) {
            if (py.startsWith(sm, i)) { ini = sm; break; }
        }
        let j = ini ? i + ini.length : i;
        let fin = "";
        for (const f of ime_webpy_global.FINALS_webpy_b) {
            if (py.startsWith(f, j) && f.length > fin.length) fin = f;
        }
        if (!fin) {
            out.push(py.slice(i));
            break;
        }
        out.push((ini || "") + fin);
        i = j + fin.length;
    }
    return out;
}

// 把输入串解析成声母序列（跳过韵母字母）
function parse_input_initials_webpy_b(str) {
    const out = [];
    let i = 0;
    while (i < str.length) {
        let hit = null;
        for (const sm of ime_webpy_global.INITIALS_webpy_b) {
            if (str.startsWith(sm, i)) { hit = sm; break; }
        }
        if (hit) {
            out.push(hit);
            i += hit.length;
        } else {
            i++;
        }
    }
    return out;
}

// 两个声母是否相等（模糊音开启时按映射等价）
function fuzzy_equal_webpy_b(a, b) {
    if (a === b) return true;
    if (!ime_webpy_global.config.fuzzy_enable) return false;
    const m = ime_webpy_global.config.fuzzy_map;
    return m[a] === b || m[b] === a;
}

// 声母简拼匹配：输入声母序列与词声母序列前缀模糊对齐
function simple_spell_match_webpy_b(input) {
    if (!ime_webpy_global.config.enable_simple_spell) return [];
    const input_sms = parse_input_initials_webpy_b(input.toLowerCase());
    if (input_sms.length === 0) return [];
    const res = new Set();
    for (const item of ime_webpy_global.word_sm_list) {
        if (item.sm_list.length < input_sms.length) continue;
        let ok = true;
        for (let k = 0; k < input_sms.length; k++) {
            if (!fuzzy_equal_webpy_b(input_sms[k], item.sm_list[k])) {
                ok = false;
                break;
            }
        }
        if (ok) item.words.forEach(w => res.add(w));
    }
    return Array.from(res);
}

// ========== 面板渲染 ==========
function sync_tip_webpy_b() {
    if (!ime_webpy_global.state.tip_el) return;
    ime_webpy_global.state.tip_el.textContent = ime_webpy_global.state.pinyin_buf
        ? `拼音：${ime_webpy_global.state.pinyin_buf}`
        : "点击此处编辑拼音";
}

//function render_panel_webpy_b() {
    //const panel = ime_webpy_global.state.panel_el;
    //if (!panel) return;

    //// 缓冲为空：收起面板；有缓冲：面板保留，无候选也显示“无候选”
    //if (!ime_webpy_global.state.pinyin_buf) {
        //panel.style.display = "none";
        //sync_tip_webpy_b();
        //return;
    //}
    //panel.style.display = "block";
    //sync_tip_webpy_b();

    //const total_page = Math.max(1, Math.ceil(ime_webpy_global.state.candidates.length / ime_webpy_global.config.page_size));
    //const page = ime_webpy_global.state.cur_page;
    //const start = page * ime_webpy_global.config.page_size;
    //const slice = ime_webpy_global.state.candidates.slice(start, start + ime_webpy_global.config.page_size);

    //let html = `<div style="padding:2px 4px;font-size:12px;color:#666;">${ime_webpy_global.state.pinyin_buf}  ${page + 1}/${total_page}</div>`;
    //if (ime_webpy_global.state.candidates.length === 0) {
        //html += `<div style="padding:3px 6px;color:#aaa;">无候选</div>`;
    //} else {
        //slice.forEach((word, off) => {
            //const real_idx = start + off;
            //const cls = real_idx === ime_webpy_global.state.active_idx ? "background:#e6f2ff;" : "";
            //html += `<div class="ime-cand-item" data-idx="${real_idx}" style="padding:3px 6px;cursor:pointer;${cls}">${off + 1}. ${word}</div>`;
        //});
    //}
    //panel.innerHTML = html;
    //bind_panel_event_webpy_b();
//}

function render_panel_webpy_b() {
    const panel = ime_webpy_global.state.panel_el;
    if (!panel) return;

    // 缓冲为空：收起面板；有缓冲：面板保留，无候选也显示“无候选”
    if (!ime_webpy_global.state.pinyin_buf) {
        panel.style.display = "none";
        sync_tip_webpy_b();
        return;
    }
    panel.style.display = "block";
    sync_tip_webpy_b();

    const total_page = Math.max(1, Math.ceil(ime_webpy_global.state.candidates.length / ime_webpy_global.config.page_size));
    const page = ime_webpy_global.state.cur_page;
    const start = page * ime_webpy_global.config.page_size;
    const slice = ime_webpy_global.state.candidates.slice(start, start + ime_webpy_global.config.page_size);

    // 使用 scheme_global 变量替换硬编码颜色
    // 顶部拼音和页码：使用次要文本颜色，确保在暗/亮模式下都能看清
    let html = `<div style="padding:2px 4px;font-size:12px;color:${scheme_global['textSecondary']};">${ime_webpy_global.state.pinyin_buf}  ${page + 1}/${total_page}</div>`;
    
    if (ime_webpy_global.state.candidates.length === 0) {
        // 无候选提示：使用次要文本颜色
        html += `<div style="padding:3px 6px;color:${scheme_global['textSecondary']};">无候选</div>`;
    } else {
        slice.forEach((word, off) => {
            const real_idx = start + off;
            // 选中项高亮：使用 highlight 变量，暗色模式下为深邃背景，亮色模式下为浅色背景
            const cls = real_idx === ime_webpy_global.state.active_idx ? `background:${scheme_global['highlight']};` : "";
            // 候选项：确保文字颜色跟随主题
            html += `<div class="ime-cand-item" data-idx="${real_idx}" style="padding:3px 6px;cursor:pointer;color:${scheme_global['color']};${cls}">${off + 1}. ${word}</div>`;
        });
    }
    panel.innerHTML = html;
    bind_panel_event_webpy_b();
}

function bind_panel_event_webpy_b() {
    const panel = ime_webpy_global.state.panel_el;
    if (!panel) return;
    panel.querySelectorAll(".ime-cand-item").forEach(el => {
        el.addEventListener("mouseenter", () => {
            ime_webpy_global.state.active_idx = Number(el.dataset.idx);
            render_panel_webpy_b();
        });
        el.addEventListener("mousedown", (e) => {
            e.preventDefault();
            commit_candidate_webpy_b(Number(el.dataset.idx));
        });
    });
}

// ========== 模糊音 ==========
// 单层映射展开：声母对（z/zh、c/ch、s/sh）只在开头匹配；韵母对（an/ang 等）只在结尾匹配。
// 这样避免 an 是 ang 子串、on 是 ong 子串造成的重叠误替换；只做一次替换，候选数量有界。

function apply_fuzzy_webpy_b(syl) {
    if (!ime_webpy_global.config.fuzzy_enable) return [syl];
    const map = ime_webpy_global.config.fuzzy_map;
    const res = new Set([syl]);
    // 声母：前缀替换，只取最长匹配的那一个声母（长声母优先，命中即停）
    let matched_initial = null;
    for (const k of ime_webpy_global.FUZZY_INITIAL_KEYS_webpy_b) {
        if (syl.startsWith(k)) {
            matched_initial = k;
            break;
        }
    }
    if (matched_initial) {
        res.add(map[matched_initial] + syl.slice(matched_initial.length));
    }
    // 韵母：后缀替换
    for (const k of Object.keys(map)) {
        if (ime_webpy_global.FUZZY_INITIAL_KEYS_webpy_b.includes(k)) continue;
        if (syl.endsWith(k)) {
            res.add(syl.slice(0, syl.length - k.length) + map[k]);
        }
    }
    return Array.from(res);
}

// ========== 查询主逻辑 ==========
//function query_candidate_webpy_b() {
    //ime_webpy_global.state.candidates = [];
    //ime_webpy_global.state.active_idx = 0;
    //ime_webpy_global.state.cur_page = 0;
    //const buf = ime_webpy_global.state.pinyin_buf.trim();
    //if (!buf || !ime_webpy_global.root_trie) {
        //render_panel_webpy_b();
        //return;
    //}
    //const fuzzy_list = apply_fuzzy_webpy_b(buf);
    //let all_candidates = [];
    //for (const fb of fuzzy_list) {
        //all_candidates.push(...trie_prefix_query_webpy_b(fb));
        //if (ime_webpy_global.config.enable_vowel_subseq) {
            //all_candidates.push(...trie_vowel_subseq_query_webpy_b(fb));
        //}
    //}
    //// 声母简拼匹配（独立于前缀/子序列，受简拼开关控制）
    //all_candidates.push(...simple_spell_match_webpy_b(buf));
    //ime_webpy_global.state.candidates = [...new Set(all_candidates)];

    //// =========新增：把原始拼音放到候选第0位=========
    //ime_webpy_global.state.candidates.unshift(buf);

    //render_panel_webpy_b();
//}

function query_candidate_webpy_b() {
    ime_webpy_global.state.candidates = [];
    ime_webpy_global.state.active_idx = 0;
    ime_webpy_global.state.cur_page = 0;
    const buf = ime_webpy_global.state.pinyin_buf.trim();
    if (!buf || !ime_webpy_global.root_trie) {
        render_panel_webpy_b();
        return;
    }
    const fuzzy_list = apply_fuzzy_webpy_b(buf);
    let hanzi_candidates = [];
    for (const fb of fuzzy_list) {
        hanzi_candidates.push(...trie_prefix_query_webpy_b(fb));
        if (ime_webpy_global.config.enable_vowel_subseq) {
            hanzi_candidates.push(...trie_vowel_subseq_query_webpy_b(fb));
        }
    }
    // 汉字去重
    const seen = new Set();
    hanzi_candidates = hanzi_candidates.filter(item => {
        if (seen.has(item)) return false;
        seen.add(item);
        return true;
    });

    const pageSize = ime_webpy_global.config.page_size;
    let all_candidates = [];

    if (hanzi_candidates.length === 0) {
        // 没有汉字，直接放拼音
        all_candidates.push(buf);
    } else {
        // 第一个汉字拿出来
        const firstHan = hanzi_candidates[0];
        // 剩下所有汉字
        const restHan = hanzi_candidates.slice(1);
        // 首页构造：[首汉字, 拼音, 后续汉字]
        const firstPageChunk = [firstHan, buf, ...restHan];
        all_candidates = firstPageChunk;
    }

    ime_webpy_global.state.candidates = all_candidates;
    render_panel_webpy_b();
}





// ========== 文本插入 ==========
function insert_text_webpy_b(text) {
    const el = ime_webpy_global.state.target_el;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const val = el.value;
    el.value = val.slice(0, start) + text + val.slice(end);
    el.selectionStart = el.selectionEnd = start + text.length;
    ime_webpy_global.state.pinyin_buf = "";
    ime_webpy_global.state.candidates = [];
    render_panel_webpy_b();
    el.focus();
}

// 标点按键处理：返回 true 表示已接管
function handle_punct_key_webpy_b(key) {
    if (!ime_webpy_global.config.enable_cn_punct) return false;
    if (key === '"') {
        const quote = ime_webpy_global.quote_open ? "”" : "“";
        ime_webpy_global.quote_open = !ime_webpy_global.quote_open;
        insert_text_webpy_b(quote);
        return true;
    }
    // 单引号：组字缓冲非空时作为隔音符交给后续逻辑；缓冲为空时输出中文单引号
    if (key === "'") {
        if (ime_webpy_global.state.pinyin_buf.length > 0) return false;
        const quote = ime_webpy_global.single_quote_open ? "’" : "‘";
        ime_webpy_global.single_quote_open = !ime_webpy_global.single_quote_open;
        insert_text_webpy_b(quote);
        return true;
    }
    if (ime_webpy_global.config.punct_map[key]) {
        insert_text_webpy_b(ime_webpy_global.config.punct_map[key]);
        return true;
    }
    return false;
}

// ========== 上屏 ==========
function commit_candidate_webpy_b(idx) {
    const word = ime_webpy_global.state.candidates[idx];
    if (!word) return;
    const el = ime_webpy_global.state.target_el;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const val = el.value;
    el.value = val.slice(0, start) + word + val.slice(end);
    el.selectionStart = el.selectionEnd = start + word.length;

    // 抑制blur，选词瞬间不要收起编辑框
    ime_webpy_global.suppress_edit_blur = true;

    ime_webpy_global.state.pinyin_buf = "";
    ime_webpy_global.state.candidates = [];
    render_panel_webpy_b();
    el.focus();

    setTimeout(()=>{
        ime_webpy_global.suppress_edit_blur = false;
    },0);
}

// ========== 拼音缓冲编辑 ==========
function open_edit_webpy_b() {
    const edit = ime_webpy_global.state.edit_el;
    const tip = ime_webpy_global.state.tip_el;
    if (!edit || !tip) return;
    edit.value = ime_webpy_global.state.pinyin_buf;
    tip.style.display = "none";
    edit.style.display = "inline-block";
    edit.focus();
    edit.select();
}

function close_edit_webpy_b(commit) {
    const edit = ime_webpy_global.state.edit_el;
    const tip = ime_webpy_global.state.tip_el;
    if (!edit || !tip) return;
    if (commit) {
        ime_webpy_global.state.pinyin_buf = edit.value.trim().toLowerCase();
        query_candidate_webpy_b();
    }
    edit.style.display = "none";
    tip.style.display = "inline-block";
}

// ========== 键盘事件 ==========
// 组合键标识：ctrl+a / meta+c / alt+...
function format_hotkey_webpy_b(e) {
    const parts = [];
    if (e.ctrlKey) parts.push("ctrl");
    if (e.metaKey) parts.push("meta");
    if (e.altKey) parts.push("alt");
    if (e.shiftKey) parts.push("shift");
    parts.push((e.key || "").toLowerCase());
    return parts.join("+");
}

function handle_keydown_webpy_b(e) {
    const el = ime_webpy_global.state.target_el;
    if (e.target !== el) return;
    const key = e.key;

    // Ctrl / Cmd / Alt 组合键一律放行，不进拼音缓冲；
    // 保证 Ctrl+A 全选、Ctrl+C/V/X、Ctrl+Z 等默认行为正常。
    // Shift 组合多用于输入字符/标点，此处不放行。
    if (e.ctrlKey || e.metaKey || e.altKey) {
        const hotkey = format_hotkey_webpy_b(e);
        if (typeof window._ime_on_hotkey === "function") {
            window._ime_on_hotkey(hotkey, e);
        }
        return;
    }

    if (key === "Escape") {
        ime_webpy_global.state.pinyin_buf = "";
        ime_webpy_global.state.candidates = [];
        render_panel_webpy_b();
        return;
    }
    // 中文标点直出（优先于其他按键处理）
    if (handle_punct_key_webpy_b(key)) {
        e.preventDefault();
        return;
    }
    if (key === "Backspace") {
        if (ime_webpy_global.state.pinyin_buf.length > 0) {
            e.preventDefault();
            ime_webpy_global.state.pinyin_buf = ime_webpy_global.state.pinyin_buf.slice(0, -1);
            query_candidate_webpy_b();
        }
        return;
    }

    if (key === "ArrowUp") {
        e.preventDefault();
        const pageStart = ime_webpy_global.state.cur_page * ime_webpy_global.config.page_size;
        const pageSize = ime_webpy_global.config.page_size;
        // 计算当前是页内偏移
        let off = ime_webpy_global.state.active_idx - pageStart;
        off--;
        if (off < 0) off = pageSize - 1;
        const newIdx = pageStart + off;
        // 防止越界（最后一页候选不足page_size）
        ime_webpy_global.state.active_idx = Math.min(newIdx, ime_webpy_global.state.candidates.length - 1);
        render_panel_webpy_b();
        return;
    }
    if (key === "ArrowDown") {
        e.preventDefault();
        const pageStart = ime_webpy_global.state.cur_page * ime_webpy_global.config.page_size;
        const pageSize = ime_webpy_global.config.page_size;
        let off = ime_webpy_global.state.active_idx - pageStart;
        off++;
        if (off >= pageSize) off = 0;
        const newIdx = pageStart + off;
        ime_webpy_global.state.active_idx = Math.min(newIdx, ime_webpy_global.state.candidates.length - 1);
        render_panel_webpy_b();
        return;
    }

    if (key === "PageUp") {
        e.preventDefault();
        ime_webpy_global.state.cur_page--;
        if (ime_webpy_global.state.cur_page < 0) {
            const totalPage = Math.ceil(ime_webpy_global.state.candidates.length / ime_webpy_global.config.page_size) - 1;
            ime_webpy_global.state.cur_page = Math.max(0, totalPage);
        }
        // ✅ 新增：翻页后 active_idx 跳到当前页第一项
        ime_webpy_global.state.active_idx = ime_webpy_global.state.cur_page * ime_webpy_global.config.page_size;
        render_panel_webpy_b();
        return;
    }
    if (key === "PageDown") {
        e.preventDefault();
        ime_webpy_global.state.cur_page++;
        const maxp = Math.ceil(ime_webpy_global.state.candidates.length / ime_webpy_global.config.page_size) - 1;
        if (ime_webpy_global.state.cur_page > maxp) ime_webpy_global.state.cur_page = 0;
        // ✅ 新增：翻页后 active_idx 跳到当前页第一项
        ime_webpy_global.state.active_idx = ime_webpy_global.state.cur_page * ime_webpy_global.config.page_size;
        render_panel_webpy_b();
        return;
    }

    const candidates = ime_webpy_global.state.candidates || [];
    const hasCandidate = candidates.length > 0;

    // ========== 前置：没有候选 或者 按下 Shift → 全部放行，不接管 ==========
    if (!/^[a-z']$/.test(key)) {    //只考虑小写
        if (!hasCandidate || e.shiftKey) {return;} // 不 preventDefault，直接 return，原生输入生效
    }
    // ========== 下面只有【有候选 并且 没有按住Shift】才会走到 ==========
    if (/^[1-9]$/.test(key)) {
        const off = Number(key) - 1;
        const pos = ime_webpy_global.state.cur_page * ime_webpy_global.config.page_size + off;
        if (pos < candidates.length) {
            e.preventDefault();
            commit_candidate_webpy_b(pos);
        }
        return;
    }

    if (key === " ") {
        e.preventDefault();
        commit_candidate_webpy_b(ime_webpy_global.state.active_idx);
        return;
    }

    if (/^[a-z']$/i.test(key)) {
        e.preventDefault();
        ime_webpy_global.state.pinyin_buf += key.toLowerCase();
        query_candidate_webpy_b();
        return;
    }
}

// ========== 对外开关接口 ==========
function set_fuzzy_webpy_b(enable) {
    ime_webpy_global.config.fuzzy_enable = !!enable;
    query_candidate_webpy_b();
}

function set_prefix_search_webpy_b(enable) {
    ime_webpy_global.config.enable_prefix_search = !!enable;
    query_candidate_webpy_b();
}

function set_vowel_subseq_webpy_b(enable) {
    ime_webpy_global.config.enable_vowel_subseq = !!enable;
    query_candidate_webpy_b();
}

function set_simple_spell_webpy_b(enable) {
    ime_webpy_global.config.enable_simple_spell = !!enable;
    query_candidate_webpy_b();
}

function set_cn_punct_webpy_b(enable) {
    ime_webpy_global.config.enable_cn_punct = !!enable;
}

function init_webpy_b(target_selector, div_id,odiv) {
    if (typeof ime_webpy_global == 'undefined'){
        style_webpy_b();
        var_set_webpy_b();
    }
    
    ime_webpy_global.div_id=div_id;
    if (ime_webpy_raw_global!==null){
        ime_webpy_global.global_dict = ime_webpy_raw_global;
        ime_webpy_raw_global=null;
        build_trie_webpy_b(ime_webpy_global.global_dict);
    }
    set_prefix_search_webpy_b(true);
    set_simple_spell_webpy_b(true);
    set_vowel_subseq_webpy_b(true);
    set_fuzzy_webpy_b(true);
    set_cn_punct_webpy_b(true);

    const st = ime_webpy_global.state;
    
    if (typeof target_selector == 'string'){
        st.target_el = document.querySelector(target_selector);
    } else {
        st.target_el = target_selector;
    }
    
    st.panel_el = odiv.querySelector(".div_panel_webpy_b");
    st.tip_el = odiv.querySelector(".span_tip_webpy_b");
    st.edit_el = odiv.querySelector(".pinyin-edit");
    
    st.ime_listener_ref = handle_keydown_webpy_b;
    st.target_el.addEventListener("keydown", st.ime_listener_ref);
    render_panel_webpy_b();
    bind_pinyin_edit_webpy_b();
}

function destroy_webpy_b() {
    if (typeof ime_webpy_global =='undefined'){return;}
    
    const st = ime_webpy_global.state;
    if (st.target_el && st.ime_listener_ref) {
        st.target_el.removeEventListener("keydown", st.ime_listener_ref);
    }
    st.ime_listener_ref = null;
    var odiv=document.getElementById(ime_webpy_global.div_id);
    if (odiv){
        console.log('移除',ime_webpy_global.div_id);
        odiv.parentNode.removeChild(odiv);
    }
}

function hint_webpy_b(){
    return `操作说明：<br>
· 字母 a-z 累积拼音缓冲；隔音符 <code>'</code> 分隔音节（如 <code>xi'an</code>）<br>
· 数字 1~9 / 空格上屏；↑↓ 移动高亮，PageUp/PageDn 翻页；Backspace 回退拼音，Esc 清空<br>
· 点击拼音提示行可直接编辑拼音，编辑框内按 1~9 也能选词；无候选时面板保留并提示「无候选」<br>
· 声母简拼：<code>zs / zsi / zsh / zhsh</code> 可命中「知识」；前缀搜索：<code>piny</code> 匹配 <code>pinyin</code><br>
· 中文标点开启时，按 <code>. , ! ? : ; ( ) [ ] \\ /</code> 直出中文标点，引号自动配对；组字中 <code>'</code> 仍作隔音符。
`;
}

function style_webpy_b(){
    //if (typeof ime_webpy_global !== 'undefined'){return;}
    console.log('执行','style_webpy_b');
    //let list_t=[
    //'.span_tip_webpy_b {font-size: 14px; color: #336; cursor: pointer; display: inline-block; padding: 4px 8px; border-radius: 6px; background: #eef2fb; }',
    //'.span_tip_webpy_b:hover { background: #e2eafb;  }',
    //'.pinyin-edit {font-size: 14px; padding: 4px 8px; border: 1px solid #88a; border-radius: 6px; outline: none; display: none; width: 220px; }',
    //'.div_panel_webpy_b {border: 1px solid #e6e8ec; background: #fafbfc; border-radius: 10px; padding: 10px; min-height: 48px; display: none; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 8px; }',
    //'.div_panel_webpy_b .ime-cand-item {padding: 6px 12px; cursor: pointer; font-size: 15px; background: #fff; border: 1px solid #e2e6ec; border-radius: 8px; }',
    //'.div_panel_webpy_b .ime-cand-item:hover { background: #eef6ff;  }',
    //'.div_hint_webpy_b {color: #6b7280; font-size: 13px; margin-top: 16px; line-height: 1.8; }',
    //'.div_hint_webpy_b code {background: #f1f3f7; border-radius: 4px; padding: 1px 5px; font-size: 12px; }',
    //'.div_hotkey_log_webpy_b {margin-top: 12px; font-size: 12px; color: #8a9099; }',
    //];    


// 假设 scheme_generation_b() 已经执行完毕，scheme_global 已生成

let list_t = [
    `.span_tip_webpy_b {font-size: 14px; color: ${scheme_global['textSecondary']}; cursor: pointer; display: inline-block; padding: 4px 8px; border-radius: 6px; background: ${scheme_global['skyblue']}; }`,
    
    // 提示标签悬停：使用修复后的 highlight
    `.span_tip_webpy_b:hover { background: ${scheme_global['highlight']}; }`,
    
    `.pinyin-edit {font-size: 14px; padding: 4px 8px; border: 1px solid ${scheme_global['shadow']}; border-radius: 6px; outline: none; display: none; width: 220px; color: ${scheme_global['color']}; background: ${scheme_global['background']}; }`,
    
    `.div_panel_webpy_b {border: 1px solid ${scheme_global['shadow']}; background: ${scheme_global['menubg']}; border-radius: 10px; padding: 10px; min-height: 48px; display: none; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 8px; }`,
    
    `.div_panel_webpy_b .ime-cand-item {padding: 6px 12px; cursor: pointer; font-size: 15px; background: ${scheme_global['background']}; border: 1px solid ${scheme_global['shadow']}; border-radius: 8px; color: ${scheme_global['color']}; }`,
    
    // 候选词项悬停：使用修复后的 highlight，暗色模式下会呈现深邃的暗蓝色/暗红色，文字清晰可见
    `.div_panel_webpy_b .ime-cand-item:hover { background: ${scheme_global['highlight']}; }`,
    
    `.div_hint_webpy_b {color: ${scheme_global['textSecondary']}; font-size: 13px; margin-top: 16px; line-height: 1.8; }`,
    
    `.div_hint_webpy_b code {background: ${scheme_global['button']}; border-radius: 4px; padding: 1px 5px; font-size: 12px; }`,
    
    `.div_hotkey_log_webpy_b {margin-top: 12px; font-size: 12px; color: ${scheme_global['textSecondary']}; }`,
];

    style_generate_b(list_t,true);
}

function move_webpy_b(div_id,ospan){
    make_draggable_b(document.getElementById(div_id),ospan);
}

function bind_pinyin_edit_webpy_b() {
    const st = ime_webpy_global.state;
    // 增加空判断，防止DOM不存在时报错
    if (!st.tip_el || !st.edit_el) {
        console.warn("bind_pinyin_edit_webpy_b tip_el/edit_el 为空，跳过绑定");
        return;
    }

    st.tip_el.onclick = () => {
        open_edit_webpy_b(); //复用已经写好的open_edit_webpy_b，不要重复写代码
    };

    st.edit_el.oninput = () => {
        st.pinyin_buf = st.edit_el.value.toLowerCase();
        query_candidate_webpy_b();
    };

    st.edit_el.onblur = () => {
        if (ime_webpy_global.suppress_edit_blur) return;
        close_edit_webpy_b(true);
    };

    st.edit_el.onkeydown = (e) => {
        const key = e.key;
        if(key === "Enter"){
            e.preventDefault();
            e.stopImmediatePropagation(); //加上这句防止事件穿透到外层textarea
            close_edit_webpy_b(true);
            // 提交第0项（拼音原串）上屏
            commit_candidate_webpy_b(0);
            st.target_el.focus();
            return;
        }
        if(key === "Escape"){
            e.preventDefault();
            close_edit_webpy_b(false);
            st.target_el.focus();
            return;
        }
        //编辑框内数字选词
        if(/^[1-9]$/.test(key)){
            const num = Number(key)-1;
            const pos = st.cur_page * ime_webpy_global.config.page_size + num;
            if(pos < st.candidates.length){
                e.preventDefault();
                commit_candidate_webpy_b(pos);
            }
        }
    };
}

function button_generate_webpy_b(event,input_query_str,div_id){
    destroy_webpy_b();
    if (input_query_str===''){
        console.log('未指定input_query_str');
        return;
    }
    
    let bljg=`
<div>
<span class="span_tip_webpy_b">点击此处编辑拼音</span>
<span class="oblong_box" style="color:${scheme_global['a-hover']};" onclick="move_webpy_b('${div_id}',this);">✥​</span>
<span class="oblong_box" style="color:${scheme_global['a-hover']};" onclick="destroy_webpy_b();">✕</span>
<input type="text" class="pinyin-edit" autocomplete="off">
</div>
<div class="div_panel_webpy_b"></div>
<div class="div_hotkey_log_webpy_b">最近组合键：—</div>
`;
    popup_event_div_b(event,div_id,bljg,'');
    var odiv=document.getElementById(div_id);
    mouseover_mouseout_oblong_span_b(odiv.querySelectorAll('span.oblong_box'));

    window._ime_on_hotkey = (hotkey) => {
        odiv.querySelector(".div_hotkey_log_webpy_b").textContent = "最近组合键：" + hotkey;
    };
    init_webpy_b(input_query_str, div_id,odiv);
}
