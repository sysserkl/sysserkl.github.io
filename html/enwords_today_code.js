function olds_words_batch_today_words(rnd_words_num=0,cn_def_words_num=0,add_recent_words=false,words_count_per_page=100){
    function sub_olds_words_batch_today_words_easy(){
        let result_t=[];
        for (let item of words_searched_arr_global){
            if (enwords_easy_global.includes(item[0]) && !en_words_temp_global.includes(item[0])){
                ignore_words.push(item[0]);
                continue;
            }
            result_t.push(item);
        }
        words_searched_arr_global=result_t;

        if (words_searched_arr_global.length>0){
            list_t=list_t.concat(words_searched_arr_global);        
            bljg=bljg+enwords_array_to_html_b(words_searched_arr_global,false)+'<hr />';
        }    
    }
    
    function sub_olds_words_batch_today_words_day_add(csdate){
        let today=parseInt(csdate.slice(-2));
        if (today==1){
            today=31;
        }
        today=(today-1)*words_count_per_page+1;
        
        date_set.add(today);    
    }
    
    var t0 = performance.now();

    en_word_temp_get_b();
    
    var month1,day1,month2,day2;
    [month1,day1,month2,day2]=month_day_get_today_words_b();
    
    var result_t=[];
    var bljg='';
    var blxl=1;
    var theday=validdate_b(new Date().getFullYear()+'-'+('0'+month1).slice(-2,)+'-'+('0'+day1).slice(-2,));
    
    var islast=false;
    var ignore_words=[];
    
    let date_set=new Set([1]);
    while (true){
        let bldate=date2str_b('-',theday);
        sub_olds_words_batch_today_words_day_add(bldate);
        
        bljg=bljg+'<h3 class="h3_enwords_today">'+blxl+'. '+bldate+'</h3>';
        var list_t=[];
        
        get_day_words_enwc_b(theday.getDate(),theday.getMonth()+1,'old',false,false);
        sub_olds_words_batch_today_words_easy();
        
        getlines_rnd_enwc_b(rnd_words_num,false);
        sub_olds_words_batch_today_words_easy();
        
        rnd_cn_search_enwc_b(cn_def_words_num,false);
        sub_olds_words_batch_today_words_easy();
        
        result_t=result_t.concat(list_t);
        
        if (theday.getMonth()+1==month2 && theday.getDate()==day2){break;}

        theday.setTime(theday.getTime()+24*60*60*1000);
        blxl=blxl+1;
        if (theday.getMonth()+1==month2 && theday.getDate()==day2){
            islast=true;
            continue;   //完成最后一天 - 保留注释
        }
        if (islast || blxl>30){break;}
    }

    console.log(date_set);
    if (add_recent_words){
        //let today=parseInt(today_str_b().slice(-2));
        //if (today==1){
            //today=31;
        //}
        //today=(today-1)*words_count_per_page+1;
        
        //date_set.add(today);

        for (let item of date_set){
            let list_t=recent_words_list_enwords_b(item,words_count_per_page,false,false);
            bljg=bljg+enwords_array_to_html_b(list_t,false)+'<hr />';
            result_t=result_t.concat(list_t);
        }
    }

    words_searched_arr_global=[].concat(result_t);

    
    var blhtml = document.getElementById('divhtml');
    blhtml.innerHTML=bljg+button_temp_batch_add_enwc_b()+enwords_batch_div_b(words_searched_arr_global)+enwords_js_wiki_textarea_b(words_searched_arr_global)+'<p class="p_ignore_words" style="font-size:1rem;">忽略('+ignore_words.length+')：'+ignore_words.join(', ')+'</p>';
    top_bottom_arrow_b('div_top_bottom',words_searched_arr_global.length+' ');    
    
    title_change_enwords_b('旧单词+rnd'+rnd_words_num+'+cn'+cn_def_words_num);
    console.log('忽略',ignore_words);

    en_words_show_check_b();
    console.log('olds_words_batch_today_words() 费时：'+(performance.now() - t0) + ' milliseconds');    
}

function rnd_batch_today_words(cstype=''){
    var blcount=document.getElementById('input_count').value;
    var blnum=document.getElementById('input_lines').value;
    if (blcount==1){
        if (cstype=='cn'){
            return rnd_cn_search_enwc_b();
        } else {
            return getlines_rnd_enwc_b();
        }
    }

    if (cstype=='cn'){
        title_change_enwords_b((blcount>1?'批量':'')+'中文释义单词');
    } else {
        title_change_enwords_b((blcount>1?'批量':'')+'随机单词');
    }
    var list_t=[];
    var bljg='';
    for (let blxl=1;blxl<=blcount;blxl++){
        if (cstype=='cn'){
            rnd_cn_search_enwc_b(blnum,false);
        } else {
            getlines_rnd_enwc_b(blnum,false);
        }
        list_t=list_t.concat(words_searched_arr_global);

        bljg=bljg+'<h3 class="h3_enwords_today">'+blxl+'</h3>'+enwords_array_to_html_b(words_searched_arr_global,false)+'<hr />';
    }
    
    words_searched_arr_global=[].concat(list_t);
    var blhtml = document.getElementById('divhtml');
    blhtml.innerHTML=bljg+button_temp_batch_add_enwc_b()+enwords_batch_div_b(words_searched_arr_global)+enwords_js_wiki_textarea_b(words_searched_arr_global);
    top_bottom_arrow_b('div_top_bottom',words_searched_arr_global.length+' ');
}

function set_today_words(cstype=''){
    if (typeof cstype == 'string'){
        if (cstype==''){
            var csdate = new Date();
        } else {
            var blstr=new Date().getFullYear()+'-'+document.getElementById('select_month_start').value+'-'+document.getElementById('select_day_start').value;
            if (cstype=='prev'){
                var csdate =previous_day_b(blstr,1,false);
            } else {//next
                var csdate =next_day_b(blstr,1,false);
            }
        }
    } else if (typeof cstype == 'object'){
        var csdate=cstype;
    } else {
        console.log('错误格式',cstype);
        return;
    }
        
    months_days_today_words(csdate.getMonth()+1,csdate.getDate());
    option_days_today_words('select_day_start',csdate.getMonth()+1,csdate.getDate());
    option_days_today_words('select_day_end',csdate.getMonth()+1,csdate.getDate());
}

function months_days_today_words(csm,csd){
    var list_t=[];
    for (let blxl=1;blxl<=12;blxl++){
        list_t.push('<option>'+blxl+'</option>');
    }
    var oselect=document.getElementById('select_month_start');
    oselect.innerHTML=list_t.join('\n');
    oselect.value=csm;
    var oselect=document.getElementById('select_month_end');
    oselect.innerHTML=list_t.join('\n');
    oselect.value=csm;
}

function option_days_today_words(csid,csm,csday=''){
    var days=month_day_b(csm);
    var list_t=[];
    for (let blxl=1;blxl<=days;blxl++){
        list_t.push('<option>'+blxl+'</option>');
    }    
    var oselect=document.getElementById(csid);
    if (csday==''){
        csday=oselect.value;
    }
    
    oselect.innerHTML=list_t.join('\n');
    if (csday!==''){
        oselect.value=csday;
    }
}

function menu_today_words(cstype){
    var str_t=klmenu_hide_b('');
    var klmenu1=[];

    var group_list=[
    ['例句中','show_new_words_enwc_b(\'span.span_enwords_sentence\');',true],
    ['释义中','show_new_words_enwc_b(\'span.span_explanation\');',true],
    ];    
    klmenu1.push(menu_container_b(str_t,group_list,'显示生词：'));
    
    klmenu1.push(menu_container_b(str_t,en_sentence_menu_generate_b(),''));
    klmenu1.push(pure_words_menu_b(str_t,(cstype=='ws'?false:'ASK')));

    document.getElementById('span_title').insertAdjacentHTML('beforebegin',klmenu_multi_button_div_b(klmenu_b(klmenu1,'🗓','24rem','1rem','1rem','60rem'),'','0rem')+' ');
    if (!ismobile_b()){
        klmenu_check_b('span_source_en_b',true);
    }    
    
    if (cstype=='wd'){
        klmenu_check_b('span_split_en_definitions_b',true);
    } else {
        klmenu_check_b('span_show_en_sentence_b',true);
    }
}

function init_today_words(){
    function sub_init_today_words_wait(){
        if (bltimes>15){
            console.log('失败，等待次数',bltimes);
            return;
        }
        let new_content=document.getElementById('divhtml').innerText;
        if (old_content!==new_content){
            old_content=new_content;
            bltimes=bltimes+1;
            setTimeout(sub_init_today_words_wait,1000);
            return;
        }
        console.log('成功，等待次数',bltimes);
        sub_init_today_words_save();
    }
    
    function sub_init_today_words_save(){
        switch (bltype){
            case 'ws':
                pure_words_sentences_b(false);
                save_today_words_b(bltype+'_');
                break;
            case 'wd':
                pure_words_sentences_b(false,'cnwords');
                save_today_words_b(bltype+'_');
                break;
        }
    }
    
    function sub_init_today_words_fn(){
        character_2_icon_b('🗓️');
        local_storage_today_b('enwords_statistics',40,enwords.length,'/');
        words_count_enwords_b();
        menu_today_words(bltype);
        set_today_words(bldate);
        enwords_mini_search_frame_form_b();
        olds_words_batch_today_words(rnd_cn_today_words_global[0],rnd_cn_today_words_global[1],document.getElementById('check_recent_words_today').checked);
        if (bltype!==''){
            old_content=document.getElementById('divhtml').innerText;
            setTimeout(sub_init_today_words_wait,1000);
        }
    }
    //-----------------------
    let blm,bld,bltype;
    [blm,bld,bltype]=args_today_words();
    let bldate='';
    if (blm!=='' && bld!==''){
        bldate=validdate_b(date_2_ymd_b(false,'y')+'-'+blm+'-'+bld);        
    }
    let bltimes=0;
    let old_content='';
    
    enwords_mini_search_frame_style_b();
    top_bottom_arrow_b('div_top_bottom','',false,(ismobile_b()?'1.8rem':'1.4rem'),true,false,2);
    document.getElementById('span_batch_button_today_words').innerText='指定日期单词+随机单词'+rnd_cn_today_words_global[0]+'个+随机中文释义单词≤'+rnd_cn_today_words_global[1]+'个';
    words_searched_arr_global=[];  //全局变量 - 保留注释

    enwords_init_b(false,true,sub_init_today_words_fn);
}

function args_today_words(){
    var blm='';
    var bld='';
    var bltype='';
    //ws 单词+例句
    //wd 单词+释义
    var cskeys=href_split_b(location.href);
    
    if (cskeys.length>0 && cskeys[0]!==''){
        //形如：.htm?s=english& - 保留注释
        for (let one_key of cskeys){
            one_key=one_key.trim();
            if (one_key.substring(0,2)=='m='){
                blm=one_key.substring(2,);
            } else if (one_key.substring(0,2)=='d='){
                bld=one_key.substring(2,);
            }            
        }
    }
    
    if (cskeys.length>0 && cskeys[0]!==''){
        //形如：.htm?s=english& - 保留注释
        for (let one_key of cskeys){
            one_key=one_key.trim();
            if (one_key.substring(0,2)=='t='){
                bltype=one_key.substring(2,);
                break;
            }
        }
    }
    return [blm,bld,bltype];
}
