/*
 * 从 preference-profile_prepro.html 提取的顶层函数。
 * 所有函数名统一追加后缀 _pre_pro；函数内部引用的顶层数据/初始化变量
 * （如 default_model_global、app_css、ui_config 等）仍保留在 HTML 内联脚本中。
 * 本文件仅包含函数声明，不包含顶层立即执行代码，需在 HTML 主内联脚本之前加载。
 */
'use strict';

/* ============================ 基础工具 ============================ */

function esc_pre_pro(value) {
    if (value == null) return '';
    return String(value).replace(/[&<>"']/g, function (ch) {
        return {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        }[ch];
    });
}

function is_finite_number_pre_pro(value) {
    return typeof value === 'number' && Number.isFinite(value);
}

function clamp01_pre_pro(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return 0;
    return Math.min(1, Math.max(0, num));
}

function clone_json_pre_pro(value) {
    return JSON.parse(JSON.stringify(value));
}

function get_element_pre_pro(selector, root) {
    return (root || document).querySelector(selector);
}

function get_elements_pre_pro(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
}

function show_toast_pre_pro(message) {
    const toast = get_element_pre_pro('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toast_timer);
    toast_timer = setTimeout(function () {
        toast.classList.remove('show');
    }, 1900);
}

function load_ui_settings_pre_pro() {
    const fallback = {
        font_scale: 1,
        radar_font_size: 15
    };
    try {
        const raw = window.localStorage ? window.localStorage.getItem(ui_settings_key) : null;
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        return {
            font_scale: Math.max(0.85, Math.min(1.3, Number(parsed.font_scale) || 1)),
            radar_font_size: Math.max(10, Math.min(24, Number(parsed.radar_font_size) || 15))
        };
    } catch (error) {
        return fallback;
    }
}

function save_ui_settings_pre_pro() {
    try {
        if (window.localStorage) {
            window.localStorage.setItem(ui_settings_key, JSON.stringify({
                font_scale: ui_config.font_scale,
                radar_font_size: radar_font_size
            }));
        }
    } catch (error) {
        /* 隐私模式下忽略 */
    }
}

function get_radar_font_size_pre_pro() {
    const scaled = radar_font_size * ui_config.font_scale;
    return Math.max(10, Math.min(28, Math.round(scaled * 10) / 10));
}

function load_styles_pre_pro() {
    let style_element = document.getElementById('app-dynamic-styles');
    if (!style_element) {
        style_element = document.createElement('style');
        style_element.id = 'app-dynamic-styles';
        document.head.appendChild(style_element);
    }

    // CSS 仍集中维护在 JS 字符串中；加载时把固定 px 字号接到全局缩放变量。
    const css_source = app_css + ranking_picker_css;
    const scaled_css = css_source.replace(/font-size:\s*([0-9]+(?:\.[0-9]+)?)px/gi, function (match, size) {
        return 'font-size: calc(' + size + 'px * var(--ui-font-scale, 1))';
    });
    style_element.textContent = scaled_css;
    apply_ui_font_settings_pre_pro();
}

function apply_ui_font_settings_pre_pro() {
    const root = document.documentElement;
    root.style.setProperty('--ui-font-scale', String(ui_config.font_scale));
    root.style.setProperty('--radar-font-size', get_radar_font_size_pre_pro() + 'px');
}

function set_ui_font_scale_pre_pro(scale) {
    const next_scale = Number(scale);
    if (!Number.isFinite(next_scale)) return ui_config.font_scale;
    ui_config.font_scale = Math.max(0.85, Math.min(1.3, Math.round(next_scale * 100) / 100));
    apply_ui_font_settings_pre_pro();
    save_ui_settings_pre_pro();
    const select = get_element_pre_pro('#ui-font-select');
    if (select) select.value = String(ui_config.font_scale);
    if (current_profile) render_result_pre_pro(current_profile);
    return ui_config.font_scale;
}

function download_text_file_pre_pro(filename, text, mime_type) {
    const blob = new Blob([text], { type: mime_type || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () {
        URL.revokeObjectURL(url);
    }, 1500);
}

function make_id_pre_pro(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
}

function hex_to_rgb_pre_pro(hex) {
    let value = String(hex == null ? '' : hex).trim().replace('#', '');
    if (value.length === 3) {
        value = value[0] + value[0] + value[1] + value[1] + value[2] + value[2];
    }
    const number = parseInt(value, 16);
    if (!Number.isFinite(number)) return { r: 0, g: 0, b: 0 };
    return {
        r: (number >> 16) & 255,
        g: (number >> 8) & 255,
        b: number & 255
    };
}

function rgb_css_pre_pro(color) {
    return 'rgb(' + Math.round(color.r) + ',' + Math.round(color.g) + ',' + Math.round(color.b) + ')';
}

function rgba_css_pre_pro(color, alpha_value) {
    return 'rgba(' + Math.round(color.r) + ',' + Math.round(color.g) + ',' + Math.round(color.b) + ',' + alpha_value + ')';
}

function mix_color_pre_pro(a, b, ratio) {
    const ca = typeof a === 'string' ? hex_to_rgb_pre_pro(a) : a;
    const cb = typeof b === 'string' ? hex_to_rgb_pre_pro(b) : b;
    return rgb_css_pre_pro({
        r: ca.r * (1 - ratio) + cb.r * ratio,
        g: ca.g * (1 - ratio) + cb.g * ratio,
        b: ca.b * (1 - ratio) + cb.b * ratio
    });
}

function alpha_color_pre_pro(hex, alpha_value) {
    return rgba_css_pre_pro(hex_to_rgb_pre_pro(hex), alpha_value);
}

function color_luminance_pre_pro(hex) {
    const color = hex_to_rgb_pre_pro(hex);
    function channel(value) {
        value = value / 255;
        return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
}

function on_accent_color_pre_pro(hex) {
    return color_luminance_pre_pro(hex) > 0.48 ? '#0b1020' : '#ffffff';
}

function derive_theme_tokens_pre_pro(base) {
    const is_dark = color_luminance_pre_pro(base.bg) < 0.3;
    return {
        '--bg': base.bg,
        '--bg-top': mix_color_pre_pro(base.bg, base.accent, 0.14),
        '--card': base.surface,
        '--surface-2': mix_color_pre_pro(base.surface, base.bg, 0.6),
        '--input-bg': mix_color_pre_pro(base.surface, base.bg, 0.45),
        '--ink': base.ink,
        '--muted': mix_color_pre_pro(base.ink, base.bg, 0.42),
        '--line': mix_color_pre_pro(base.surface, base.ink, 0.13),
        '--line-strong': mix_color_pre_pro(base.surface, base.ink, 0.25),
        '--bar-track': mix_color_pre_pro(base.surface, base.ink, 0.08),
        '--accent': base.accent,
        '--accent2': base.accent2,
        '--accent-soft': alpha_color_pre_pro(base.accent, 0.12),
        '--accent-fade': alpha_color_pre_pro(base.accent, 0.22),
        '--accent-glow': alpha_color_pre_pro(base.accent, is_dark ? 0.35 : 0.28),
        '--on-accent': on_accent_color_pre_pro(base.accent),
        '--warn': base.warn,
        '--warn-soft': alpha_color_pre_pro(base.warn, is_dark ? 0.16 : 0.12),
        '--warn-line': alpha_color_pre_pro(base.warn, is_dark ? 0.45 : 0.35),
        '--warn-glow': alpha_color_pre_pro(base.warn, 0.2),
        '--ok': base.ok,
        '--danger': base.danger,
        '--shadow': is_dark ? 'rgba(0,0,0,.45)' : alpha_color_pre_pro(base.ink, 0.07),
        '--toast-bg': mix_color_pre_pro(base.ink, base.bg, 0.1),
        '--toast-ink': base.surface
    };
}

function saved_theme_name_pre_pro() {
    try {
        return window.localStorage ? window.localStorage.getItem(theme_storage_key) : null;
    } catch (error) {
        return null;
    }
}

function save_theme_name_pre_pro(name) {
    try {
        if (window.localStorage) window.localStorage.setItem(theme_storage_key, name);
    } catch (error) {
        /* 隐私模式下忽略 */
    }
}

function preferred_theme_name_pre_pro() {
    const saved = saved_theme_name_pre_pro();
    if (saved && theme_definitions[saved]) return saved;
    try {
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
    } catch (error) {
        /* 忽略 */
    }
    return 'light';
}

function apply_theme_pre_pro(name) {
    const key = theme_definitions[name] ? name : 'light';
    const tokens = derive_theme_tokens_pre_pro(theme_definitions[key].base);
    const root = document.documentElement;
    root.setAttribute('data-theme', key);
    Object.keys(tokens).forEach(function (token) {
        root.style.setProperty(token, tokens[token]);
    });
    root.style.colorScheme = color_luminance_pre_pro(theme_definitions[key].base.bg) < 0.3 ? 'dark' : 'light';
    return key;
}

function set_theme_pre_pro(name) {
    const key = apply_theme_pre_pro(name);
    save_theme_name_pre_pro(key);
    return key;
}

function init_theme_pre_pro() {
    return apply_theme_pre_pro(preferred_theme_name_pre_pro());
}

/* ============================ 动态模型 Schema ============================ */

function build_default_schema_pre_pro() {
    const needs = Object.keys(default_model_global.needs).map(function (need_id) {
        const item = default_model_global.needs[need_id];
        return {
            id: need_id,
            label: item.name,
            desc: item.desc || ''
        };
    });

    const categories = Object.keys(default_model_global.categories).map(function (category_id) {
        const source = default_model_global.categories[category_id];
        const descriptions = default_model_global.attr_desc[category_id] || [];
        const attrs = source.attrs.map(function (label, index) {
            return {
                id: category_id + '_a' + index,
                label: label,
                desc: descriptions[index] || ''
            };
        });
        const index_to_id = new Map(source.attrs.map(function (_, index) {
            return [index, attrs[index].id];
        }));
        const need_attrs = {};
        Object.keys(source.needAttrs || {}).forEach(function (need_id) {
            need_attrs[need_id] = source.needAttrs[need_id]
                .map(function (index) { return index_to_id.get(index); })
                .filter(Boolean);
        });
        return {
            id: category_id,
            label: source.name,
            example_name: default_model_global.category_example[category_id] || source.name + '体验',
            attrs: attrs,
            need_attrs: need_attrs
        };
    });

    return {
        version: 'prepro-1',
        needs: needs,
        categories: categories
    };
}

function find_category_pre_pro(schema, category_id) {
    if (!schema || !Array.isArray(schema.categories)) return null;
    return schema.categories.find(function (item) { return item.id === category_id; }) || null;
}

function find_need_pre_pro(schema, need_id) {
    if (!schema || !Array.isArray(schema.needs)) return null;
    return schema.needs.find(function (item) { return item.id === need_id; }) || null;
}

function category_attr_ids_pre_pro(category) {
    return category && Array.isArray(category.attrs) ? category.attrs.map(function (attr) { return attr.id; }) : [];
}

function category_example_name_pre_pro(category) {
    if (!category) return '示例对象';
    if (category.example_name && String(category.example_name).trim()) return String(category.example_name).trim();
    const built_in_example = default_model_global.category_example[category.id];
    if (built_in_example) return built_in_example;
    return category.label + '体验';
}

function is_default_object_title_pre_pro(title, category) {
    const value = String(title || '').trim();
    if (!value) return true;
    const example = category_example_name_pre_pro(category);
    return value === example || value === category.label + '体验';
}

function validate_schema_pre_pro(schema) {
    const errors = [];
    const warnings = [];

    if (!schema || typeof schema !== 'object') {
        errors.push('模型 Schema 必须是对象');
        return { ok: false, errors: errors, warnings: warnings };
    }
    if (!Array.isArray(schema.needs) || schema.needs.length === 0) {
        errors.push('schema.needs 必须是非空数组');
    }
    if (!Array.isArray(schema.categories) || schema.categories.length === 0) {
        errors.push('schema.categories 必须是非空数组');
    }

    const need_ids = new Set();
    (schema.needs || []).forEach(function (need, index) {
        if (!need || typeof need !== 'object') {
            errors.push('第 ' + (index + 1) + ' 个需求不是对象');
            return;
        }
        if (!need.id || !String(need.id).trim()) errors.push('第 ' + (index + 1) + ' 个需求缺少 id');
        if (!need.label || !String(need.label).trim()) errors.push('需求 ' + (need.id || index + 1) + ' 缺少名称');
        if (need.id) {
            if (need_ids.has(need.id)) errors.push('需求 id 重复：' + need.id);
            need_ids.add(need.id);
        }
    });

    const category_ids = new Set();
    (schema.categories || []).forEach(function (category, category_index) {
        if (!category || typeof category !== 'object') {
            errors.push('第 ' + (category_index + 1) + ' 个类别不是对象');
            return;
        }
        if (!category.id || !String(category.id).trim()) {
            errors.push('第 ' + (category_index + 1) + ' 个类别缺少 id');
        } else if (category_ids.has(category.id)) {
            errors.push('类别 id 重复：' + category.id);
        } else {
            category_ids.add(category.id);
        }
        if (!category.label || !String(category.label).trim()) {
            errors.push('类别 ' + (category.id || category_index + 1) + ' 缺少名称');
        }
        if (!Array.isArray(category.attrs) || category.attrs.length === 0) {
            errors.push('类别「' + (category.label || category.id || category_index + 1) + '」至少需要一个属性');
            return;
        }

        const attr_ids = new Set();
        category.attrs.forEach(function (attr, attr_index) {
            if (!attr || typeof attr !== 'object') {
                errors.push('类别「' + category.label + '」第 ' + (attr_index + 1) + ' 个属性不是对象');
                return;
            }
            if (!attr.id) errors.push('类别「' + category.label + '」第 ' + (attr_index + 1) + ' 个属性缺少 id');
            if (!attr.label) errors.push('类别「' + category.label + '」属性 ' + (attr.id || attr_index + 1) + ' 缺少名称');
            if (attr.id) {
                if (attr_ids.has(attr.id)) errors.push('类别「' + category.label + '」属性 id 重复：' + attr.id);
                attr_ids.add(attr.id);
            }
        });

        if (!category.need_attrs || typeof category.need_attrs !== 'object') {
            warnings.push('类别「' + category.label + '」没有 need_attrs 映射，将无法反推需求');
            return;
        }

        Object.keys(category.need_attrs).forEach(function (need_id) {
            if (!need_ids.has(need_id)) {
                errors.push('类别「' + category.label + '」映射了不存在的需求：' + need_id);
            }
            const mapped_attrs = category.need_attrs[need_id];
            if (!Array.isArray(mapped_attrs) || mapped_attrs.length === 0) {
                errors.push('类别「' + category.label + '」的需求「' + need_id + '」映射属性不能为空');
                return;
            }
            mapped_attrs.forEach(function (attr_id) {
                if (!attr_ids.has(attr_id)) {
                    errors.push('类别「' + category.label + '」的需求「' + need_id + '」引用了不存在的属性：' + attr_id);
                }
            });
        });
    });

    return { ok: errors.length === 0, errors: errors, warnings: warnings };
}

/* ============================ 输入校验与规范化 ============================ */

function validate_config_pre_pro(schema, person) {
    const schema_result = validate_schema_pre_pro(schema);
    const errors = schema_result.errors.slice();
    const warnings = schema_result.warnings.slice();

    if (!person || typeof person !== 'object') {
        errors.push('人物数据必须是对象');
        return { ok: false, errors: errors, warnings: warnings };
    }
    if (!Array.isArray(person.objects) || person.objects.length === 0) {
        errors.push('person.objects 必须是非空数组');
    }

    (person.objects || []).forEach(function (raw_object, index) {
        const label = (raw_object && (raw_object.title || raw_object.name)) || ('对象' + (index + 1));
        if (!raw_object || typeof raw_object !== 'object') {
            errors.push('第 ' + (index + 1) + ' 个对象不是对象');
            return;
        }

        const category = find_category_pre_pro(schema, raw_object.category || raw_object.id);
        if (!category) {
            errors.push('对象「' + label + '」的类别不存在：' + (raw_object.category || raw_object.id || '(缺失)'));
            return;
        }

        const attr_ids = category_attr_ids_pre_pro(category);

        if (raw_object.strength !== undefined && !is_finite_number_pre_pro(raw_object.strength)) {
            warnings.push('对象「' + label + '」的强度不是数字，计算时将使用默认值 5');
        } else if (raw_object.strength !== undefined && (raw_object.strength < 0 || raw_object.strength > 10)) {
            warnings.push('对象「' + label + '」的强度超出 0–10，计算时会截断');
        }

        if (raw_object.scores && typeof raw_object.scores === 'object') {
            Object.keys(raw_object.scores).forEach(function (attr_id) {
                if (attr_ids.indexOf(attr_id) === -1) {
                    warnings.push('对象「' + label + '」包含当前类别未定义的属性：' + attr_id);
                }
                if (!is_finite_number_pre_pro(raw_object.scores[attr_id])) {
                    warnings.push('对象「' + label + '」属性 ' + attr_id + ' 的分值不是数字');
                }
            });
        } else if (Array.isArray(raw_object.attrs)) {
            if (raw_object.attrs.length !== attr_ids.length) {
                warnings.push('对象「' + label + '」属性打分数为 ' + raw_object.attrs.length + '，当前类别需要 ' + attr_ids.length + ' 项，将补齐或截断');
            }
        }

        if (raw_object.rank_values && typeof raw_object.rank_values === 'object') {
            const ranks = Object.keys(raw_object.rank_values)
                .map(function (attr_id) {
                    return { attr_id: attr_id, rank: raw_object.rank_values[attr_id] };
                })
                .filter(function (item) { return item.rank !== '' && item.rank !== null && item.rank !== undefined; });

            ranks.forEach(function (item) {
                const rank = Number(item.rank);
                if (!Number.isInteger(rank) || rank < 1 || rank > attr_ids.length) {
                    errors.push('对象「' + label + '」存在非法重要性名次：' + item.rank);
                }
            });
        }

        const order = raw_object.weight_order || raw_object.weightOrder;
        if (Array.isArray(order)) {
            const seen = new Set();
            order.forEach(function (item) {
                const attr_id = typeof item === 'number' ? attr_ids[item] : item;
                if (attr_id && seen.has(attr_id)) {
                    errors.push('对象「' + label + '」的 weight_order 存在重复属性：' + attr_id);
                }
                if (attr_id) seen.add(attr_id);
                if (attr_id && attr_ids.indexOf(attr_id) === -1) {
                    errors.push('对象「' + label + '」的 weight_order 引用了不存在的属性：' + attr_id);
                }
            });
        }

        if (raw_object.matrix !== undefined) {
            const matrix_ok = Array.isArray(raw_object.matrix)
                && raw_object.matrix.length === attr_ids.length
                && raw_object.matrix.every(function (row) {
                    return Array.isArray(row) && row.length === attr_ids.length && row.every(is_finite_number_pre_pro);
                });
            if (!matrix_ok) {
                warnings.push('对象「' + label + '」的 matrix 不是 ' + attr_ids.length + '×' + attr_ids.length + ' 数字矩阵，将忽略并改用排序/等权');
            }
        }
    });

    if (person.need_scores && typeof person.need_scores === 'object') {
        const need_ids = new Set(schema.needs.map(function (need) { return need.id; }));
        Object.keys(person.need_scores).forEach(function (need_id) {
            if (!need_ids.has(need_id)) {
                warnings.push('直接打分引用了不存在的需求：' + need_id);
            }
            if (!is_finite_number_pre_pro(person.need_scores[need_id])) {
                warnings.push('需求 ' + need_id + ' 的直接打分不是数字');
            }
        });
    }

    return { ok: errors.length === 0, errors: errors, warnings: warnings };
}

function normalize_person_pre_pro(schema, person) {
    const warnings = [];
    const name = person && typeof person.name === 'string' && person.name.trim() ? person.name.trim() : '匿名';

    let raw_objects = [];
    if (person && Array.isArray(person.objects)) {
        raw_objects = person.objects;
    } else if (person && person.objects && typeof person.objects === 'object') {
        raw_objects = Object.keys(person.objects).map(function (key) {
            return Object.assign({ id: key, category: key }, person.objects[key]);
        });
    }

    const objects = raw_objects.map(function (raw_object, index) {
        const fallback_category = schema.categories[0] ? schema.categories[0].id : null;
        let category_id = raw_object.category || raw_object.id;
        if (!find_category_pre_pro(schema, category_id)) category_id = fallback_category;
        const category = find_category_pre_pro(schema, category_id);
        const attr_ids = category_attr_ids_pre_pro(category);
        const title = raw_object.title || raw_object.name || category_example_name_pre_pro(category);

        let strength = is_finite_number_pre_pro(raw_object.strength) ? raw_object.strength : 5;
        if (strength < 0 || strength > 10) {
            warnings.push('对象「' + title + '」强度 ' + strength + ' 超出 0–10，已截断');
            strength = Math.min(10, Math.max(0, strength));
        }

        let scores = {};
        if (raw_object.scores && typeof raw_object.scores === 'object') {
            attr_ids.forEach(function (attr_id) {
                const value = raw_object.scores[attr_id];
                scores[attr_id] = is_finite_number_pre_pro(value) ? value : 0;
            });
        } else if (Array.isArray(raw_object.attrs)) {
            attr_ids.forEach(function (attr_id, attr_index) {
                const value = raw_object.attrs[attr_index];
                scores[attr_id] = is_finite_number_pre_pro(value) ? value : 0;
            });
            if (raw_object.attrs.length !== attr_ids.length) {
                warnings.push('对象「' + title + '」属性打分数量不匹配，已补齐/截断为 ' + attr_ids.length + ' 项');
            }
        } else {
            attr_ids.forEach(function (attr_id) { scores[attr_id] = 0; });
        }

        const score_values = attr_ids.map(function (attr_id) { return scores[attr_id]; });
        if (score_values.some(function (value) { return value > 1; })) {
            warnings.push('对象「' + title + '」存在大于 1 的属性分，已按 1–9 标度除以 9 折算');
            attr_ids.forEach(function (attr_id) {
                scores[attr_id] = clamp01_pre_pro(scores[attr_id] / 9);
            });
        } else {
            attr_ids.forEach(function (attr_id) {
                scores[attr_id] = clamp01_pre_pro(scores[attr_id]);
            });
        }

        let weight_order = null;
        if (raw_object.rank_values && typeof raw_object.rank_values === 'object') {
            const ranked = attr_ids.map(function (attr_id) {
                const raw_rank = raw_object.rank_values[attr_id];
                return {
                    attr_id: attr_id,
                    rank: raw_rank === '' || raw_rank == null ? Infinity : Number(raw_rank)
                };
            }).filter(function (item) { return Number.isFinite(item.rank); })
                .sort(function (a, b) { return a.rank - b.rank; });
            weight_order = ranked.map(function (item) { return item.attr_id; });
            attr_ids.forEach(function (attr_id) {
                if (weight_order.indexOf(attr_id) === -1) weight_order.push(attr_id);
            });
        } else {
            const raw_order = raw_object.weight_order || raw_object.weightOrder;
            if (Array.isArray(raw_order)) {
                weight_order = [];
                raw_order.forEach(function (item) {
                    const attr_id = typeof item === 'number' ? attr_ids[item] : item;
                    if (attr_id && attr_ids.indexOf(attr_id) !== -1 && weight_order.indexOf(attr_id) === -1) {
                        weight_order.push(attr_id);
                    }
                });
                attr_ids.forEach(function (attr_id) {
                    if (weight_order.indexOf(attr_id) === -1) weight_order.push(attr_id);
                });
            }
        }

        let rank_values = {};
        if (raw_object.rank_values && typeof raw_object.rank_values === 'object') {
            attr_ids.forEach(function (attr_id) {
                const raw_rank = raw_object.rank_values[attr_id];
                if (raw_rank === '' || raw_rank == null) return;
                const rank = Number(raw_rank);
                if (Number.isInteger(rank) && rank >= 1 && rank <= attr_ids.length) {
                    rank_values[attr_id] = rank;
                }
            });
        }
        if (!Object.keys(rank_values).length && weight_order) {
            rank_values = rank_values_from_order_pre_pro(weight_order, category);
        }

        let matrix = null;
        if (Array.isArray(raw_object.matrix)
            && raw_object.matrix.length === attr_ids.length
            && raw_object.matrix.every(function (row) {
                return Array.isArray(row) && row.length === attr_ids.length && row.every(is_finite_number_pre_pro);
            })) {
            matrix = raw_object.matrix;
        }

        return {
            id: raw_object.id || (category_id + '_' + (index + 1)),
            category: category_id,
            title: title,
            strength: strength,
            scores: scores,
            rank_values: rank_values,
            weight_order: weight_order,
            matrix: matrix
        };
    });

    const need_scores = {};
    if (person && person.need_scores && typeof person.need_scores === 'object') {
        schema.needs.forEach(function (need) {
            const value = person.need_scores[need.id];
            if (is_finite_number_pre_pro(value)) {
                if (value < 0 || value > 1) warnings.push('需求「' + need.label + '」直接打分超出 0–1，已截断');
                need_scores[need.id] = clamp01_pre_pro(value);
            }
        });
    }

    return {
        name: name,
        objects: objects,
        need_scores: need_scores,
        warnings: warnings
    };
}

function ahp_weights_pre_pro(matrix, options) {
    options = options || {};
    const max_iterations = options.max_iterations || 200;
    const tolerance = options.tolerance || 1e-10;
    const n = matrix.length;

    if (n === 0) return { weights: [], lambda_max: 0, ci: 0, cr: 0, converged: true };
    if (n === 1) return { weights: [1], lambda_max: 1, ci: 0, cr: 0, converged: true };

    let weights = new Array(n).fill(1 / n);
    let converged = false;

    for (let iteration = 0; iteration < max_iterations; iteration++) {
        const next = new Array(n).fill(0);
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                next[i] += matrix[i][j] * weights[j];
            }
        }
        const sum = next.reduce(function (a, b) { return a + b; }, 0);
        if (!(sum > 0)) break;
        const normalized = next.map(function (value) { return value / sum; });
        let difference = 0;
        for (let i = 0; i < n; i++) {
            difference = Math.max(difference, Math.abs(normalized[i] - weights[i]));
        }
        weights = normalized;
        if (difference < tolerance) {
            converged = true;
            break;
        }
    }

    let ratio_sum = 0;
    for (let i = 0; i < n; i++) {
        let aw_i = 0;
        for (let j = 0; j < n; j++) aw_i += matrix[i][j] * weights[j];
        ratio_sum += weights[i] > 0 ? aw_i / weights[i] : 0;
    }
    const lambda_max = ratio_sum / n;
    const ci = n > 1 ? (lambda_max - n) / (n - 1) : 0;
    const ri = ri_table[n] !== undefined ? ri_table[n] : 1.59;
    const cr = ri > 0 ? ci / ri : 0;

    return {
        weights: weights,
        lambda_max: lambda_max,
        ci: ci,
        cr: cr,
        converged: converged
    };
}

function build_matrix_from_order_pre_pro(order, attr_ids, step) {
    const ratio_step = step || 1.4;
    const n = attr_ids.length;
    const rank_map = new Map();
    (order || []).forEach(function (attr_id, position) {
        rank_map.set(attr_id, position);
    });
    attr_ids.forEach(function (attr_id, index) {
        if (!rank_map.has(attr_id)) rank_map.set(attr_id, n + index);
    });

    const matrix = Array.from({ length: n }, function () {
        return new Array(n).fill(1);
    });

    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            if (i === j) continue;
            const rank_i = rank_map.get(attr_ids[i]);
            const rank_j = rank_map.get(attr_ids[j]);
            let value = Math.pow(ratio_step, rank_j - rank_i);
            value = Math.max(1 / 9, Math.min(9, value));
            matrix[i][j] = value;
        }
    }
    return matrix;
}

function normalize_rank_tiers_pre_pro(rank_values, attr_ids) {
    const valid_ranks = attr_ids.map(function (attr_id) {
        const raw_rank = rank_values ? rank_values[attr_id] : '';
        return raw_rank === '' || raw_rank == null ? null : Number(raw_rank);
    }).filter(function (rank) {
        return Number.isInteger(rank) && rank > 0;
    });
    const distinct_ranks = Array.from(new Set(valid_ranks)).sort(function (a, b) {
        return a - b;
    });
    const tier_map = new Map(distinct_ranks.map(function (rank, index) {
        return [rank, index + 1];
    }));
    const fallback_tier = distinct_ranks.length + 1;

    return attr_ids.map(function (attr_id) {
        const raw_rank = rank_values ? rank_values[attr_id] : '';
        const rank = Number(raw_rank);
        if (Number.isInteger(rank) && rank > 0 && tier_map.has(rank)) {
            return tier_map.get(rank);
        }
        return fallback_tier;
    });
}

function build_matrix_from_rank_pre_pro(rank_values, attr_ids, step) {
    const ratio_step = step || 1.4;
    const n = attr_ids.length;
    const tier_values = normalize_rank_tiers_pre_pro(rank_values, attr_ids);

    const matrix = Array.from({ length: n }, function () {
        return new Array(n).fill(1);
    });

    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            if (i === j) continue;
            const rank_i = tier_values[i];
            const rank_j = tier_values[j];
            if (rank_i === rank_j) {
                matrix[i][j] = 1;
                continue;
            }
            let value = Math.pow(ratio_step, rank_j - rank_i);
            value = Math.max(1 / 9, Math.min(9, value));
            matrix[i][j] = value;
        }
    }
    return matrix;
}

function normalize_linear_pre_pro(values) {
    const sum = values.reduce(function (a, b) { return a + b; }, 0);
    if (!(sum > 0)) return values.map(function () { return 1 / values.length; });
    return values.map(function (value) { return value / sum; });
}

function preference_shares_pre_pro(strengths, ratio) {
    if (ratio != null && strengths.length === 2 && is_finite_number_pre_pro(ratio) && ratio > 0) {
        return [1 / (1 + ratio), ratio / (1 + ratio)];
    }
    return normalize_linear_pre_pro(strengths);
}

function calc_object_weights_pre_pro(object, category) {
    const attr_ids = category_attr_ids_pre_pro(category);
    const n = attr_ids.length;

    if (object.matrix) {
        const result = ahp_weights_pre_pro(object.matrix);
        return Object.assign({}, result, { source: 'matrix' });
    }
    if (object.rank_values && Object.keys(object.rank_values).length) {
        const matrix = build_matrix_from_rank_pre_pro(object.rank_values, attr_ids);
        const result = ahp_weights_pre_pro(matrix);
        return Object.assign({}, result, { source: 'rank' });
    }
    if (Array.isArray(object.weight_order) && object.weight_order.length === n) {
        const matrix = build_matrix_from_order_pre_pro(object.weight_order, attr_ids);
        const result = ahp_weights_pre_pro(matrix);
        return Object.assign({}, result, { source: 'order' });
    }
    return {
        weights: new Array(n).fill(1 / n),
        lambda_max: n,
        ci: 0,
        cr: 0,
        converged: true,
        source: 'equal'
    };
}

/* ============================ 需求反推与画像主流程 ============================ */

function infer_need_scores_pre_pro(schema, objects, person) {
    const need_result = {};
    schema.needs.forEach(function (need) {
        need_result[need.id] = {
            score: 0,
            coverage_share: 0,
            covered: false,
            direct: false
        };
    });

    objects.forEach(function (object) {
        const category = find_category_pre_pro(schema, object.category);
        if (!category || !category.need_attrs) return;

        const total_weight = object.weights.reduce(function (sum, weight) { return sum + weight; }, 0) || 1;

        Object.keys(category.need_attrs).forEach(function (need_id) {
            if (!need_result[need_id]) return;
            const mapped_attr_ids = category.need_attrs[need_id];
            const mapped_weight = mapped_attr_ids.reduce(function (sum, attr_id) {
                const index = category.attrs.findIndex(function (attr) { return attr.id === attr_id; });
                return sum + (index >= 0 ? object.weights[index] : 0);
            }, 0);

            const local_score = mapped_weight / total_weight;

            object.need_local[need_id] = local_score;
            need_result[need_id].score += object.share * local_score;
            need_result[need_id].coverage_share += object.share;
            need_result[need_id].covered = true;
        });
    });

    if (person.need_scores && typeof person.need_scores === 'object') {
        schema.needs.forEach(function (need) {
            if (is_finite_number_pre_pro(person.need_scores[need.id])) {
                need_result[need.id].score = clamp01_pre_pro(person.need_scores[need.id]);
                need_result[need.id].direct = true;
                need_result[need.id].covered = true;
                need_result[need.id].coverage_share = Math.max(need_result[need.id].coverage_share, 1);
            }
        });
    }

    Object.keys(need_result).forEach(function (need_id) {
        const item = need_result[need_id];
        item.coverage_share = Math.max(0, Math.min(1, item.coverage_share));
        item.score = clamp01_pre_pro(item.score);
        if (item.coverage_share > 1e-12 || item.direct) item.covered = true;
    });

    return need_result;
}

function build_description_pre_pro(profile, schema) {
    const lines = [];
    if (profile.objects.length) {
        const sorted = profile.objects.slice().sort(function (a, b) { return b.share - a.share; });
        const parts = sorted.map(function (object) {
            return object.title + '（' + (object.share * 100).toFixed(1) + '%）';
        }).join(' >= ');
        lines.push('偏好份额：' + parts + '。');
    }

    if (profile.top_needs.length) {
        lines.push('需求层主导项：' + profile.top_needs.map(function (item) {
            return item.label + '(' + item.score.toFixed(3) + ')';
        }).join('、') + '。');
    }

    if (profile.low_needs.length) {
        lines.push('排在末位：' + profile.low_needs.map(function (item) {
            return item.label + '(' + item.score.toFixed(3) + ')';
        }).join('、') + '。');
    }

    if (profile.uncovered_needs.length) {
        lines.push('本次数据未覆盖的需求（没有对象属性映射，不能等同于得分 0）：' +
            profile.uncovered_needs.map(function (item) { return item.label; }).join('、') + '。');
    }

    if (profile.zero_needs.length) {
        lines.push('已覆盖但综合得分为 0 的需求：' +
            profile.zero_needs.map(function (item) { return item.label; }).join('、') + '。');
    }

    return lines;
}

function build_profile_pre_pro(schema, person, options) {
    options = options || {};
    const validation = validate_config_pre_pro(schema, person);
    if (!validation.ok) {
        return {
            ok: false,
            errors: validation.errors,
            warnings: validation.warnings,
            profile: null
        };
    }

    const normalized = normalize_person_pre_pro(schema, person);
    const warnings = validation.warnings.concat(normalized.warnings);

    const objects = normalized.objects.map(function (object) {
        const category = find_category_pre_pro(schema, object.category);
        const weight_result = calc_object_weights_pre_pro(object, category);
        const mapped_attr_ids = new Set();
        Object.keys(category.need_attrs || {}).forEach(function (need_id) {
            (category.need_attrs[need_id] || []).forEach(function (attr_id) {
                mapped_attr_ids.add(attr_id);
            });
        });
        const total_weight = weight_result.weights.reduce(function (sum, weight) { return sum + weight; }, 0) || 1;
        const mapped_weight = category.attrs.reduce(function (sum, attr, index) {
            return sum + (mapped_attr_ids.has(attr.id) ? weight_result.weights[index] : 0);
        }, 0);
        const score = mapped_weight / total_weight;

        return {
            id: object.id,
            category: object.category,
            category_name: category.label,
            title: object.title,
            strength: object.strength,
            scores: object.scores,
            rank_values: object.rank_values,
            schema: category.attrs,
            weight_order: object.weight_order,
            weights: weight_result.weights,
            lambda_max: weight_result.lambda_max,
            ci: weight_result.ci,
            cr: weight_result.cr,
            converged: weight_result.converged,
            weight_source: weight_result.source,
            score: score,
            share: 0,
            need_local: {}
        };
    });

    let ratio = options.ratio != null ? options.ratio : (person && person.preference_ratio);
    let shares_mode = '线性归一化（按 0–10 强度）';
    if (ratio != null) {
        if (objects.length === 2 && is_finite_number_pre_pro(ratio) && ratio > 0) {
            shares_mode = '两对象比值模式（后一个 / 前一个 = ' + ratio + '）';
        } else {
            warnings.push('ratio=' + ratio + ' 仅在恰好 2 个对象且 r>0 时生效，当前为 ' + objects.length + ' 个对象，已回退线性归一化');
            ratio = undefined;
        }
    }

    const shares = preference_shares_pre_pro(objects.map(function (object) { return object.strength; }), ratio);
    objects.forEach(function (object, index) { object.share = shares[index]; });

    const need_result = infer_need_scores_pre_pro(schema, objects, normalized);

    objects.forEach(function (object) {
        if (!object.converged) {
            warnings.push(object.category_name + '「' + object.title + '」AHP 幂迭代达到上限仍未收敛，权重可能不稳定');
        }
        if (object.cr > 0.1) {
            warnings.push(object.category_name + '「' + object.title + '」AHP 一致性 CR=' +
                object.cr.toFixed(4) + ' > 0.1，成对判断可能自相矛盾，建议复核');
        }
    });

    const need_ranking = schema.needs
        .map(function (need) {
            return Object.assign({}, need, need_result[need.id]);
        })
        .filter(function (item) { return item.covered; })
        .sort(function (a, b) {
            if (b.score !== a.score) return b.score - a.score;
            return b.coverage_share - a.coverage_share;
        });

    const uncovered_needs = schema.needs
        .map(function (need) { return Object.assign({}, need, need_result[need.id]); })
        .filter(function (item) { return !item.covered; });

    const zero_needs = need_ranking.filter(function (item) { return item.score <= 1e-12; });
    const top_needs = need_ranking.slice(0, 3);
    const low_needs = need_ranking.slice(-2);

    const profile = {
        name: normalized.name,
        objects: objects,
        need_result: need_result,
        need_ranking: need_ranking,
        uncovered_needs: uncovered_needs,
        zero_needs: zero_needs,
        top_needs: top_needs,
        low_needs: low_needs,
        direct_need_keys: schema.needs.filter(function (need) {
            return need_result[need.id].direct;
        }).map(function (need) { return need.id; }),
        warnings: warnings,
        shares_mode: shares_mode,
        behavior: person && person.behavior ? person.behavior : null
    };
    profile.description = build_description_pre_pro(profile, schema);

    return {
        ok: true,
        errors: [],
        warnings: warnings,
        profile: profile
    };
}

/* ============================ Markdown 报告 ============================ */

function attr_need_labels_pre_pro(category) {
    const map = {};
    if (!category || !category.need_attrs) return map;
    Object.keys(category.need_attrs).forEach(function (need_id) {
        category.need_attrs[need_id].forEach(function (attr_id) {
            if (!map[attr_id]) map[attr_id] = [];
            map[attr_id].push(need_id);
        });
    });
    return map;
}

function build_markdown_pre_pro(profile, schema) {
    const lines = [];
    const percent = function (value) { return (value * 100).toFixed(1) + '%'; };
    const need_label = function (need_id) {
        const need = find_need_pre_pro(schema, need_id);
        return need ? need.label : need_id;
    };

    lines.push('# ' + profile.name + ' 的偏好画像\n');
    lines.push('## 一、偏好份额\n');
    lines.push('| 对象 | 类别 | 强度 | 份额 | 映射覆盖 | CR |');
    lines.push('|---|---|---:|---:|---:|---:|');
    profile.objects.forEach(function (object) {
        lines.push('| ' + object.title + ' | ' + object.category_name + ' | ' + object.strength +
            '/10 | ' + percent(object.share) + ' | ' + percent(object.score) + ' | ' + object.cr.toFixed(3) + ' |');
    });
    lines.push('');
    lines.push('份额计算方式：' + profile.shares_mode + '\n');

    lines.push('## 二、需求层排序\n');
    lines.push('| 排名 | 需求 | 得分 | 覆盖度 | 状态 | 含义 |');
    lines.push('|---:|---|---:|---:|---|---|');
    profile.need_ranking.forEach(function (item, index) {
        const status = item.direct ? '直接打分' : (item.score <= 1e-12 ? '已覆盖但为 0' : '已覆盖');
        lines.push('| ' + (index + 1) + ' | ' + item.label + ' | ' + item.score.toFixed(3) +
            ' | ' + percent(item.coverage_share) + ' | ' + status + ' | ' + (item.desc || '') + ' |');
    });
    lines.push('');

    if (profile.uncovered_needs.length) {
        lines.push('未覆盖需求（无映射，不等同于 0 分）：' +
            profile.uncovered_needs.map(function (item) { return item.label; }).join('、') + '\n');
    }

    lines.push('## 三、对象层细目\n');
    profile.objects.forEach(function (object) {
        const category = find_category_pre_pro(schema, object.category);
        const labels = attr_need_labels_pre_pro(category);
        lines.push('### ' + object.title + '（' + object.category_name + '，份额 ' + percent(object.share) + '）\n');
        lines.push('| 属性 | 重要性名次 | 权重 | 支撑需求 |');
        lines.push('|---|---:|---:|---|');
        object.schema.forEach(function (attr, index) {
            const related = (labels[attr.id] || []).map(need_label).join('、') || '—';
            const rank = object.rank_values && object.rank_values[attr.id] ? object.rank_values[attr.id] : '未选';
            lines.push('| ' + attr.label + ' | ' + rank +
                ' | ' + object.weights[index].toFixed(3) + ' | ' + related + ' |');
        });
        lines.push('');
    });

    lines.push('## 四、人物描述\n');
    profile.description.forEach(function (line) { lines.push('- ' + line); });
    lines.push('');

    if (profile.behavior && Object.keys(profile.behavior).length) {
        lines.push('## 五、行为数据（参考）\n');
        lines.push('| 指标 | 数值 |');
        lines.push('|---|---:|');
        Object.keys(profile.behavior).forEach(function (key) {
            lines.push('| ' + key + ' | ' + profile.behavior[key] + ' |');
        });
        lines.push('');
    }

    if (profile.warnings.length) {
        lines.push('## 六、数据质量与一致性提示\n');
        profile.warnings.forEach(function (warning) { lines.push('- ⚠ ' + warning); });
        lines.push('');
    }

    return lines.join('\n');
}

/* ============================ 多系列雷达图 ============================ */

function render_radar_svg_pre_pro(options,ring_count=4,RADAR_GAIN=1) {
    options = options || {};
    const labels = Array.isArray(options.labels) ? options.labels : [];
    const n = labels.length;
    if (n < 3) return '';

    let series = Array.isArray(options.series) ? options.series.slice() : [];
    if (series.length === 0 && Array.isArray(options.values)) {
        series = [{
            name: options.title || '数据',
            values: options.values,
            color: options.color || 'var(--accent)',
            opacity: 0.18
        }];
    }
    series = series.filter(function (item) { return item && Array.isArray(item.values) && item.values.length === n; });
    if (series.length === 0) return '';

    const base_font_size = Math.max(10, Math.min(28, Number(options.font_size || get_radar_font_size_pre_pro())));
    const label_font_size = base_font_size;
    const value_font_size = Math.max(9, base_font_size - 1.5);
    const width = options.width || 480;
    const height = options.height || 420;
    const center_x = width / 2;
    const center_y = height / 2 + 4;
    const radius = Math.min(width, height) * 0.30;
    const dot_radius = Math.max(2.5, base_font_size * 0.2);

    function angle_at(index) {
        return -Math.PI / 2 + index * 2 * Math.PI / n;
    }

    function point_at(index, ratio) {
        const angle = angle_at(index);
        return [
            center_x + radius * ratio * Math.cos(angle),
            center_y + radius * ratio * Math.sin(angle)
        ];
    }

    //function normalized_value(value) {
        //const number = Number(value);
        //if (!Number.isFinite(number)) return 0;
        //return Math.max(0, Math.min(1, number));
    //}
    
    // 1.0 = 不放大；2.5 表示把 0.4 映射到满圈
    function normalized_value(value) {
        const number = Number(value);
        if (!Number.isFinite(number)) return 0;
        return Math.max(0, Math.min(1, number * RADAR_GAIN));
    }

    function ring_points(ratio) {
        return labels.map(function (_, index) {
            const point = point_at(index, ratio);
            return point[0].toFixed(1) + ',' + point[1].toFixed(1);
        }).join(' ');
    }

    let svg = '<svg class="radar" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="' +
        esc_pre_pro(options.title || '雷达图') + '" xmlns="http://www.w3.org/2000/svg" style="--radar-font-size:' +
        label_font_size + 'px;font-size:' + label_font_size + 'px;">';

    for (let ring = 1; ring <= ring_count; ring++) {
        svg += '<polygon class="radar-ring' + (ring === ring_count ? ' radar-ring-outer' : '') +
            '" points="' + ring_points(ring / ring_count) + '"/>';
    }

    for (let index = 0; index < n; index++) {
        const point = point_at(index, 1);
        svg += '<line class="radar-axis" x1="' + center_x + '" y1="' + center_y +
            '" x2="' + point[0].toFixed(1) + '" y2="' + point[1].toFixed(1) + '"/>';
    }

    series.forEach(function (item) {
        const color = item.color || 'var(--accent)';
        const opacity = item.opacity == null ? 0.16 : item.opacity;
        const dash = item.dash ? ' stroke-dasharray="' + esc_pre_pro(item.dash) + '"' : '';
        const points = item.values.map(function (value, index) {
            const point = point_at(index, normalized_value(value));
            return point[0].toFixed(1) + ',' + point[1].toFixed(1);
        }).join(' ');

        svg += '<polygon points="' + points + '" style="fill:' + color + ';fill-opacity:' + opacity +
            ';stroke:' + color + ';stroke-width:2;stroke-linejoin:round"' + dash + '/>';

        item.values.forEach(function (value, index) {
            const point = point_at(index, normalized_value(value));
            svg += '<circle cx="' + point[0].toFixed(1) + '" cy="' + point[1].toFixed(1) +
                '" r="' + dot_radius.toFixed(1) + '" style="fill:' + color + '"/>';
        });
    });

    for (let index = 0; index < n; index++) {
        const angle = angle_at(index);
        const cosine = Math.cos(angle);
        const sine = Math.sin(angle);
        const label_x = center_x + (radius + 18) * cosine;
        const label_y = center_y + (radius + 18) * sine + (sine > 0.6 ? 8 : (sine < -0.6 ? -2 : 4));
        const anchor = cosine > 0.25 ? 'start' : (cosine < -0.25 ? 'end' : 'middle');
        svg += '<text class="radar-label" x="' + label_x.toFixed(1) + '" y="' + label_y.toFixed(1) +
            '" text-anchor="' + anchor + '" style="font-size:' + label_font_size + 'px;">' +
            esc_pre_pro(labels[index]) + '</text>';
    }

    svg += '</svg>';
    return svg;
}

function render_need_radar_pre_pro(profile) {
    const labels = app_schema.needs.map(function (need) { return need.label; });
    const score_values = app_schema.needs.map(function (need) {
        return profile.need_result[need.id].score;
    });
    const coverage_values = app_schema.needs.map(function (need) {
        return profile.need_result[need.id].coverage_share;
    });

    return render_radar_svg_pre_pro({
        title: '需求得分与覆盖度叠加雷达图',
        font_size: get_radar_font_size_pre_pro(),
        labels: labels,
        series: [
            {
                name: '偏好得分',
                values: score_values,
                color: 'var(--accent)',
                opacity: 0.18
            },
            {
                name: '覆盖度',
                values: coverage_values,
                color: 'var(--warn)',
                opacity: 0.08,
                dash: '5 4'
            }
        ]
    });
}

/* ============================ 表单与页面渲染 ============================ */

function category_options_html_pre_pro(selected_id) {
    return app_schema.categories.map(function (category) {
        return '<option value="' + esc_pre_pro(category.id) + '"' + (category.id === selected_id ? ' selected' : '') + '>' +
            esc_pre_pro(category.label) + '</option>';
    }).join('');
}

function need_options_html_pre_pro(selected_id) {
    return app_schema.needs.map(function (need) {
        return '<option value="' + esc_pre_pro(need.id) + '"' + (need.id === selected_id ? ' selected' : '') + '>' +
            esc_pre_pro(need.label) + '</option>';
    }).join('');
}

function rank_values_from_order_pre_pro(weight_order, category) {
    const result = {};
    if (!Array.isArray(weight_order)) return result;
    weight_order.forEach(function (attr_id, position) {
        if (category.attrs.some(function (attr) { return attr.id === attr_id; })) {
            result[attr_id] = position + 1;
        }
    });
    return result;
}

function attr_rows_html_pre_pro(category, rank_values) {
    const current_ranks = rank_values || {};

    return category.attrs.map(function (attr, index) {
        const selected_rank = current_ranks[attr.id] == null ? '' : current_ranks[attr.id];
        const rank_number = Number(selected_rank);
        const has_rank = selected_rank !== '' && Number.isInteger(rank_number) && rank_number > 0;
        const rank_text = has_rank ? String(rank_number) : '未选';
        const rank_class = has_rank ? 'attr-rank-badge is-set' : 'attr-rank-badge is-empty';
        const rank_title = has_rank
            ? '当前重要性名次：' + rank_number + '；再次点击此框可取消，并按剩余属性重新计算竞赛名次，并列关系保留'
            : '点击“未选”框，按已选数量分配下一个竞赛名次；已有两个第 1 名时，下一项为第 3 名';
        const rank_aria_label = '选择「' + attr.label + '」的重要性名次，当前' + (has_rank ? '第 ' + rank_number + ' 名' : '未选');

        return '<div class="attr-row" data-attr-id="' + esc_pre_pro(attr.id) + '">' +
            '<div class="attr-info">' +
                '<div class="attr-head">' +
                    '<span class="attr-name">' + (index + 1) + '. ' + esc_pre_pro(attr.label) + '</span>' +
                    '<button type="button" class="' + rank_class + '" data-rank-badge data-attr-id="' + esc_pre_pro(attr.id) +
                        '" aria-label="' + esc_pre_pro(rank_aria_label) + '" title="' + esc_pre_pro(rank_title) + '">' + rank_text + '</button>' +
                    '<button type="button" class="attr-tie-btn" data-tie-rank data-attr-id="' + esc_pre_pro(attr.id) +
                        '" title="未选择时加入当前最大名次；已选择时并入比当前名次更小的最近已选名次">并列</button>' +
                    '<input type="hidden" class="attr-rank" value="' + esc_pre_pro(selected_rank) + '">' +
                '</div>' +
                '<div class="attr-desc">' + esc_pre_pro(attr.desc || '') + '</div>' +
            '</div>' +
        '</div>';
    }).join('');
}

function get_rank_inputs_pre_pro(card) {
    return get_elements_pre_pro('.attr-rank', card);
}

function sync_rank_badge_pre_pro(row) {
    if (!row) return;
    const input = row.querySelector('.attr-rank');
    const badge = row.querySelector('[data-rank-badge]');
    const attr_name = row.querySelector('.attr-name');
    if (!input || !badge) return;

    const rank_number = Number(input.value);
    const has_rank = input.value !== '' && Number.isInteger(rank_number) && rank_number > 0;
    const attr_label = attr_name ? attr_name.textContent.replace(/^\d+\.\s*/, '') : '该属性';
    badge.textContent = has_rank ? String(rank_number) : '未选';
    badge.classList.toggle('is-set', has_rank);
    badge.classList.toggle('is-empty', !has_rank);
    badge.title = has_rank
        ? '当前重要性名次：' + rank_number + '；再次点击此框可取消，并按剩余属性重新计算竞赛名次，并列关系保留'
        : '点击“未选”框，按已选数量分配下一个竞赛名次；已有两个第 1 名时，下一项为第 3 名';
    badge.setAttribute('aria-label', '选择「' + attr_label + '」的重要性名次，当前' + (has_rank ? '第 ' + rank_number + ' 名' : '未选'));
}

function update_rank_progress_pre_pro(card) {
    const progress = get_element_pre_pro('.rank-progress', card);
    if (!progress) return;
    const total = get_elements_pre_pro('.attr-row', card).length;
    const selected = get_rank_inputs_pre_pro(card).filter(function (input) { return input.value !== ''; }).length;
    if (selected === 0) {
        progress.textContent = '尚未选择重要性名次；也可以不选，系统会按等权处理。';
    } else if (selected < total) {
        const next_rank = next_competition_rank_pre_pro(card);
        progress.textContent = '已选择 ' + selected + '/' + total + ' 项；下一次点击“未选”将分配第 ' + next_rank + ' 名，已有并列时会跳号。“并列”可加入当前最大名次，或并入更小的已选名次。';
    } else {
        progress.textContent = '已完成 ' + total + '/' + total + ' 项；相同名次表示同等重要，再次点击名次可取消，剩余属性会重新计算竞赛名次，并列关系保留。';
    }
}

function sync_tie_button_pre_pro(row) {
    if (!row) return;
    const input = row.querySelector('.attr-rank');
    const button = row.querySelector('[data-tie-rank]');
    const card = row.closest('.attrs-box');
    if (!input || !button || !card) return;

    const current_rank = Number(input.value);
    const has_rank = input.value !== '' && Number.isInteger(current_rank) && current_rank > 0;
    const smaller_ranks = get_rank_inputs_pre_pro(card)
        .map(function (rank_input) { return Number(rank_input.value); })
        .filter(function (value) { return Number.isInteger(value) && value > 0 && value < current_rank; });
    button.title = has_rank
        ? (smaller_ranks.length
            ? '当前名次为 ' + current_rank + '；点击后并入比 ' + current_rank + ' 更小的最近已选名次'
            : '当前已是最小名次，没有可并入的更小名次')
        : '尚未选择；点击后加入当前最大已选名次，若尚无名次则设为 1';
}

function mark_rank_ui_pre_pro(card) {
    get_rank_inputs_pre_pro(card).forEach(function (input) {
        const row = input.closest('.attr-row');
        sync_rank_badge_pre_pro(row);
        sync_tie_button_pre_pro(row);
    });
    update_rank_progress_pre_pro(card);
}

function next_competition_rank_pre_pro(card) {
    const selected_count = get_rank_inputs_pre_pro(card)
        .filter(function (input) { return input.value !== ''; }).length;
    return selected_count + 1;
}

function renumber_competition_ranks_pre_pro(card) {
    const inputs = get_rank_inputs_pre_pro(card);
    const selected = inputs.filter(function (input) {
        const rank = Number(input.value);
        return input.value !== '' && Number.isInteger(rank) && rank > 0;
    });
    selected.sort(function (a, b) {
        const rank_diff = Number(a.value) - Number(b.value);
        if (rank_diff !== 0) return rank_diff;
        return inputs.indexOf(a) - inputs.indexOf(b);
    });

    let group_start = 0;
    let previous_rank = null;
    selected.forEach(function (input, index) {
        const current_rank = Number(input.value);
        if (current_rank !== previous_rank) {
            group_start = index;
            previous_rank = current_rank;
        }
        input.value = String(group_start + 1);
    });
}

function toggle_attribute_rank_pre_pro(card, attr_id) {
    const row = get_element_pre_pro('.attr-row[data-attr-id="' + attr_id + '"]', card);
    if (!row) return;
    const input = row.querySelector('.attr-rank');
    if (!input) return;

    if (input.value !== '') {
        input.value = '';
        renumber_competition_ranks_pre_pro(card);
    } else {
        input.value = String(next_competition_rank_pre_pro(card));
    }

    mark_rank_ui_pre_pro(card);
}

function tie_attribute_rank_pre_pro(card, attr_id) {
    const row = get_element_pre_pro('.attr-row[data-attr-id="' + attr_id + '"]', card);
    if (!row) return;
    const current_input = row.querySelector('.attr-rank');
    if (!current_input) return;

    const rank_values = get_rank_inputs_pre_pro(card)
        .filter(function (input) { return input.value !== '' && input !== current_input; })
        .map(function (input) { return Number(input.value); })
        .filter(function (rank) { return Number.isInteger(rank) && rank > 0; });

    if (current_input.value === '') {
        const target_rank = rank_values.length ? Math.max.apply(null, rank_values) : 1;
        current_input.value = String(target_rank);
        mark_rank_ui_pre_pro(card);
        return;
    }

    const current_rank = Number(current_input.value);
    const smaller_ranks = rank_values.filter(function (rank) { return rank < current_rank; });
    if (!smaller_ranks.length) {
        show_toast_pre_pro('当前名次已经是最高优先级，没有更小的已选名次可并列');
        return;
    }

    current_input.value = String(Math.max.apply(null, smaller_ranks));
    mark_rank_ui_pre_pro(card);
}

function reset_attribute_ranks_pre_pro(card) {
    get_rank_inputs_pre_pro(card).forEach(function (input) { input.value = ''; });
    mark_rank_ui_pre_pro(card);
}

function render_object_attrs_pre_pro(card, category_id, rank_values) {
    const category = find_category_pre_pro(app_schema, category_id);
    if (!category) return;
    const box = get_element_pre_pro('.attrs-box', card);
    box.innerHTML = attr_rows_html_pre_pro(category, rank_values);
    mark_rank_ui_pre_pro(card);
}

function create_object_card_pre_pro(object) {
    object = object || {};
    let current_category_id = find_category_pre_pro(app_schema, object.category) ? object.category : app_schema.categories[0].id;
    let category = find_category_pre_pro(app_schema, current_category_id);
    const rank_values = object.rank_values || rank_values_from_order_pre_pro(object.weight_order, category);
    const strength = object.strength == null ? 7 : object.strength;
    const example = category_example_name_pre_pro(category);
    const title = object.title || (object.prefill_example === false ? '' : example);

    const card = document.createElement('div');
    card.className = 'object-card';
    card.innerHTML =
        '<div class="obj-top">' +
            '<label class="field">类别<select class="obj-category">' + category_options_html_pre_pro(current_category_id) + '</select></label>' +
            '<label class="field">对象名<input class="obj-title" type="text" value="' + esc_pre_pro(title) +
                '" placeholder="如：' + esc_pre_pro(example) + '" autocomplete="off"></label>' +
            '<label class="field">强度（0–10）<input class="obj-strength" type="number" min="0" max="10" step="0.5" value="' + esc_pre_pro(strength) + '"></label>' +
            '<button type="button" class="btn tiny ghost obj-remove">删除</button>' +
        '</div>' +
        '<div class="attrs-box">' + attr_rows_html_pre_pro(category, rank_values) + '</div>' +
        '<div class="attrs-toolbar">' +
            '<div class="attrs-help-block">' +
                '<span class="attrs-tip attr-help">操作说明：点击属性右侧的“未选”框，按重要程度分配竞赛名次，数字越小越重要；已有两个第 1 名时，下一项显示第 3 名。“并列”规则：未选时加入当前最大名次（没有已选名次则设为 1）；已选时并入比当前名次更小的最近已选名次。再次点击已选名次可取消，剩余属性会重新计算竞赛名次并保留并列关系；未选择的属性按等权处理。权重计算时，并列名次会压缩为连续重要性档位。</span>' +
                '<span class="attrs-tip rank-progress" aria-live="polite"></span>' +
            '</div>' +
            '<span class="attrs-btns">' +
                '<button type="button" class="btn tiny ghost obj-reset-rank">重新选择</button>' +
            '</span>' +
        '</div>';

    get_element_pre_pro('.obj-category', card).addEventListener('change', function (event) {
        const new_category_id = event.target.value;
        const new_category = find_category_pre_pro(app_schema, new_category_id);
        const title_input = get_element_pre_pro('.obj-title', card);
        const old_category = category;
        const new_example = category_example_name_pre_pro(new_category);
        if (is_default_object_title_pre_pro(title_input.value, old_category)) {
            title_input.value = new_example;
        }
        title_input.placeholder = '如：' + new_example;
        current_category_id = new_category_id;
        category = new_category;
        render_object_attrs_pre_pro(card, new_category_id, {});
    });

    get_element_pre_pro('.attrs-box', card).addEventListener('click', function (event) {
        const rank_button = event.target.closest ? event.target.closest('[data-rank-badge]') : null;
        const tie_button = event.target.closest ? event.target.closest('[data-tie-rank]') : null;
        if (rank_button && get_element_pre_pro('.attrs-box', card).contains(rank_button)) {
            toggle_attribute_rank_pre_pro(card, rank_button.dataset.attrId);
            return;
        }
        if (tie_button && get_element_pre_pro('.attrs-box', card).contains(tie_button)) {
            tie_attribute_rank_pre_pro(card, tie_button.dataset.attrId);
        }
    });

    get_element_pre_pro('.obj-reset-rank', card).addEventListener('click', function () {
        reset_attribute_ranks_pre_pro(card);
    });

    get_element_pre_pro('.obj-remove', card).addEventListener('click', function () {
        if (get_elements_pre_pro('.object-card').length <= 1) {
            show_toast_pre_pro('至少保留一个对象');
            return;
        }
        card.remove();
    });

    mark_rank_ui_pre_pro(card);
    return card;
}

function build_need_direct_grid_pre_pro() {
    const grid = get_element_pre_pro('#need-direct-grid');
    grid.innerHTML = app_schema.needs.map(function (need) {
        return '<label class="need-direct-item">' +
            '<span>' + esc_pre_pro(need.label) + '</span>' +
            '<input class="need-direct-input" data-need="' + esc_pre_pro(need.id) + '" type="number" min="0" max="1" step="0.05" placeholder="留空 = 自动反推">' +
        '</label>';
    }).join('');
}

function fill_form_pre_pro(person) {
    const normalized = normalize_person_pre_pro(app_schema, person || sample_person);
    get_element_pre_pro('#name-input').value = normalized.name === '匿名' ? '' : normalized.name;
    const box = get_element_pre_pro('#objects');
    box.innerHTML = '';
    if (normalized.objects.length) {
        normalized.objects.forEach(function (object) { box.appendChild(create_object_card_pre_pro(object)); });
    } else {
        box.appendChild(create_object_card_pre_pro(null));
    }

    build_need_direct_grid_pre_pro();
    get_elements_pre_pro('.need-direct-input').forEach(function (input) {
        const value = normalized.need_scores[input.dataset.need];
        input.value = value == null ? '' : value;
    });
}

function read_object_card_pre_pro(card, index) {
    const category_id = get_element_pre_pro('.obj-category', card).value;
    const category = find_category_pre_pro(app_schema, category_id);
    const title = get_element_pre_pro('.obj-title', card).value.trim() || category_example_name_pre_pro(category);
    const strength_raw = get_element_pre_pro('.obj-strength', card).value.trim();
    const strength = strength_raw === '' ? 5 : Number(strength_raw);

    const rank_values = {};
    get_elements_pre_pro('.attr-row', card).forEach(function (row) {
        const attr_id = row.dataset.attrId;
        const rank = row.querySelector('.attr-rank').value;
        if (rank !== '') rank_values[attr_id] = Number(rank);
    });

    return {
        id: category_id + '-' + (index + 1),
        category: category_id,
        title: title,
        strength: strength,
        rank_values: rank_values
    };
}

function person_from_form_pre_pro() {
    const name = get_element_pre_pro('#name-input').value.trim() || '匿名';
    const objects = get_elements_pre_pro('.object-card').map(read_object_card_pre_pro);
    const need_scores = {};
    get_elements_pre_pro('.need-direct-input').forEach(function (input) {
        const value = input.value.trim();
        if (value !== '') need_scores[input.dataset.need] = Number(value);
    });

    const person = { name: name, objects: objects };
    if (Object.keys(need_scores).length) person.need_scores = need_scores;
    return person;
}

function render_bar_pre_pro(value) {
    const width = Math.max(0, Math.min(100, value * 100));
    return '<div class="bar"><i style="width:' + width.toFixed(1) + '%"></i></div>';
}

function render_result_pre_pro(profile) {
    const html = [];

    html.push('<section class="res-sec"><h3>偏好份额（更喜欢什么）</h3>');
    profile.objects.forEach(function (object) {
        html.push(
            '<div class="share-item">' +
                '<div class="share-line">' +
                    '<span class="share-title">' + esc_pre_pro(object.title) + '</span>' +
                    '<span class="share-cat">' + esc_pre_pro(object.category_name) + '</span>' +
                    '<span class="share-val">' + (object.share * 100).toFixed(1) + '%</span>' +
                '</div>' +
                render_bar_pre_pro(object.share) +
                '<div class="share-meta">强度 ' + object.strength + '/10 · 映射覆盖 ' + (object.score * 100).toFixed(1) + '%' +
                    ' · CR=' + object.cr.toFixed(3) + '</div>' +
            '</div>'
        );
    });
    html.push('<p class="hint">份额计算方式：' + esc_pre_pro(profile.shares_mode) + '</p></section>');

    html.push('<section class="res-sec"><h3>需求层雷达图（得分 + 覆盖度叠加）</h3>');
    html.push('<div class="radar-box">' + render_need_radar_pre_pro(profile) + '</div>');
    html.push('<div class="radar-legend" style="font-size:' + Math.max(11, get_radar_font_size_pre_pro() - 3) + 'px;">' +
        '<span class="legend-item"><i class="legend-swatch" style="background:var(--accent)"></i>偏好得分</span>' +
        '<span class="legend-item"><i class="legend-swatch" style="background:var(--warn)"></i>覆盖度（虚线）</span>' +
    '</div></section>');

    html.push('<section class="res-sec"><h3>需求层排序（在索取什么）</h3>');
    profile.need_ranking.forEach(function (item, index) {
        const badge = item.direct
            ? '<span class="tag">直接打分</span>'
            : (item.score <= 1e-12 ? '<span class="tag warn-tag">已覆盖·0分</span>' : '');
        html.push(
            '<div class="need-row">' +
                '<span class="need-rank">' + (index + 1) + '</span>' +
                '<div class="need-meta"><b>' + esc_pre_pro(item.label) + '</b>' +
                    '<small>' + esc_pre_pro(item.desc || '') + ' · 覆盖度 ' + (item.coverage_share * 100).toFixed(1) + '% ' + badge + '</small>' +
                '</div>' +
                render_bar_pre_pro(item.score) +
                '<span class="need-score">' + item.score.toFixed(3) + '</span>' +
            '</div>'
        );
    });

    if (profile.uncovered_needs.length) {
        html.push('<p class="hint uncovered-hint">未覆盖需求（没有对象属性映射，不能当作真实 0 分）：' +
            profile.uncovered_needs.map(function (item) { return esc_pre_pro(item.label); }).join('、') + '</p>');
    }
    if (profile.zero_needs.length) {
        html.push('<p class="hint">已覆盖但得分为 0：' +
            profile.zero_needs.map(function (item) { return esc_pre_pro(item.label); }).join('、') + '</p>');
    }
    if (profile.direct_need_keys.length) {
        html.push('<p class="hint">以下需求使用了直接打分：' +
            profile.direct_need_keys.map(function (need_id) {
                const need = find_need_pre_pro(app_schema, need_id);
                return esc_pre_pro(need ? need.label : need_id);
            }).join('、') + '</p>');
    }
    html.push('</section>');

    html.push('<section class="res-sec"><h3>对象层细目（喜欢它的哪一点）</h3>');
    profile.objects.forEach(function (object) {
        const category = find_category_pre_pro(app_schema, object.category);
        const labels = attr_need_labels_pre_pro(category);
        html.push('<div class="obj-detail">');
        html.push(
            '<div class="obj-detail-head">' +
                '<b>' + esc_pre_pro(object.title) + '</b>' +
                '<span class="tag">' + esc_pre_pro(object.category_name) + '</span>' +
                '<span class="muted">强度 ' + object.strength + '/10 · 份额 ' + (object.share * 100).toFixed(1) +
                    '% · ' + esc_pre_pro(weight_source_label_pre_pro(object.weight_source)) +
                    ' · λmax=' + object.lambda_max.toFixed(3) + '，CR=' + object.cr.toFixed(3) + '</span>' +
            '</div>'
        );

        html.push('<div class="radar-box radar-obj">' + render_radar_svg_pre_pro({
            labels: object.schema.map(function (attr) { return attr.label; }),
            values: object.schema.map(function (attr, index) { return object.weights[index]; }),
            font_size: get_radar_font_size_pre_pro(),
            title: object.title + ' 属性权重雷达图'
        },1,2.5) + '</div>');

        html.push('<div class="tbl-wrap"><table class="tbl"><thead><tr>' +
            '<th>属性</th><th>重要性名次</th><th>权重</th><th>支撑的需求</th>' +
            '</tr></thead><tbody>');
        object.schema.forEach(function (attr, index) {
            const related = (labels[attr.id] || []).map(function (need_id) {
                const need = find_need_pre_pro(app_schema, need_id);
                return need ? need.label : need_id;
            }).join('、') || '—';
            const rank = object.rank_values && object.rank_values[attr.id] ? object.rank_values[attr.id] : '未选';
            html.push('<tr><td>' + esc_pre_pro(attr.label) + '</td>' +
                '<td>' + esc_pre_pro(rank) + '</td>' +
                '<td>' + object.weights[index].toFixed(3) + '</td>' +
                '<td>' + esc_pre_pro(related) + '</td></tr>');
        });
        html.push('</tbody></table></div>');

        const local_keys = Object.keys(object.need_local);
        if (local_keys.length) {
            html.push('<details class="local-detail"><summary>需求层重要性覆盖与贡献</summary><div class="tbl-wrap"><table class="tbl"><thead><tr>' +
                '<th>需求</th><th>重要性覆盖</th><th>× 份额 = 贡献</th></tr></thead><tbody>');
            local_keys.forEach(function (need_id) {
                const need = find_need_pre_pro(app_schema, need_id);
                const local_score = object.need_local[need_id];
                html.push('<tr><td>' + esc_pre_pro(need ? need.label : need_id) + '</td><td>' + local_score.toFixed(3) +
                    '</td><td>' + object.share.toFixed(3) + ' × ' + local_score.toFixed(3) + ' = ' +
                    (object.share * local_score).toFixed(3) + '</td></tr>');
            });
            html.push('</tbody></table></div></details>');
        }
        html.push('</div>');
    });
    html.push('</section>');

    html.push('<section class="res-sec"><h3>人物描述</h3><ul class="desc-list">' +
        profile.description.map(function (line) { return '<li>' + esc_pre_pro(line) + '</li>'; }).join('') +
        '</ul></section>');

    if (profile.behavior && Object.keys(profile.behavior).length) {
        html.push('<section class="res-sec"><h3>行为数据（参考）</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>指标</th><th>数值</th></tr></thead><tbody>');
        Object.keys(profile.behavior).forEach(function (key) {
            html.push('<tr><td>' + esc_pre_pro(key) + '</td><td>' + esc_pre_pro(profile.behavior[key]) + '</td></tr>');
        });
        html.push('</tbody></table></div></section>');
    }

    if (profile.warnings.length) {
        html.push('<section class="res-sec"><h3>数据质量与一致性提示</h3><div class="warn-box"><ul>' +
            profile.warnings.map(function (warning) { return '<li>' + esc_pre_pro(warning) + '</li>'; }).join('') +
            '</ul></div></section>');
    }

    get_element_pre_pro('#result').innerHTML = html.join('');
}

function weight_source_label_pre_pro(source) {
    return {
        matrix: '自定义成对比较矩阵',
        rank: '重要性名次（支持并列）→ 一致矩阵',
        order: '重要度排序 → 一致矩阵',
        equal: '等权（未提供排序）'
    }[source] || source;
}

function render_blocked_result_pre_pro(result) {
    const html = ['<section class="res-sec"><h3>计算被阻断</h3><div class="error-box"><ul>'];
    result.errors.forEach(function (error) { html.push('<li>' + esc_pre_pro(error) + '</li>'); });
    html.push('</ul></div>');
    if (result.warnings.length) {
        html.push('<div class="warn-box"><ul>');
        result.warnings.forEach(function (warning) { html.push('<li>' + esc_pre_pro(warning) + '</li>'); });
        html.push('</ul></div>');
    }
    html.push('<p class="hint">请修正上述输入后重新计算；并列名次允许重复，CR 超标会作为警告保留。</p></section>');
    get_element_pre_pro('#result').innerHTML = html.join('');
    get_element_pre_pro('#result-panel').hidden = false;
}

function set_radar_font_size_pre_pro(size) {
    const next_size = Number(size);
    if (!Number.isFinite(next_size)) return radar_font_size;
    radar_font_size = Math.max(10, Math.min(24, Math.round(next_size)));
    apply_ui_font_settings_pre_pro();
    save_ui_settings_pre_pro();
    const select = get_element_pre_pro('#radar-font-select');
    if (select) select.value = String(radar_font_size);
    if (current_profile) render_result_pre_pro(current_profile);
    return radar_font_size;
}

function compute_from_form_pre_pro() {
    const person = person_from_form_pre_pro();
    const result = build_profile_pre_pro(app_schema, person);
    if (!result.ok) {
        current_profile = null;
        render_blocked_result_pre_pro(result);
        show_toast_pre_pro('输入校验未通过，请查看红色错误');
        get_element_pre_pro('#result-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
        return null;
    }
    current_profile = result.profile;
    render_result_pre_pro(current_profile);
    get_element_pre_pro('#result-panel').hidden = false;
    get_element_pre_pro('#result-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    return current_profile;
}

/* ============================ JSON / 导出 / 自检 ============================ */

function set_json_error_pre_pro(message) {
    const error_element = get_element_pre_pro('#json-error');
    error_element.hidden = !message;
    error_element.textContent = message || '';
}

function toggle_json_mode_pre_pro() {
    json_mode = !json_mode;
    const button = get_element_pre_pro('#btn-toggle-json');
    if (json_mode) {
        get_element_pre_pro('#json-input').value = JSON.stringify(person_from_form_pre_pro(), null, 4);
        set_json_error_pre_pro('');
        get_element_pre_pro('#form-mode').hidden = true;
        get_element_pre_pro('#json-mode').hidden = false;
        button.textContent = '返回表单';
        return;
    }

    try {
        const parsed = JSON.parse(get_element_pre_pro('#json-input').value);
        fill_form_pre_pro(parsed);
        set_json_error_pre_pro('');
        get_element_pre_pro('#json-mode').hidden = true;
        get_element_pre_pro('#form-mode').hidden = false;
        button.textContent = 'JSON 编辑';
    } catch (error) {
        set_json_error_pre_pro('JSON 解析失败：' + error.message + '；请修正后再返回表单。');
    }
}

function compute_from_json_pre_pro() {
    let parsed;
    try {
        parsed = JSON.parse(get_element_pre_pro('#json-input').value);
    } catch (error) {
        set_json_error_pre_pro('JSON 解析失败：' + error.message);
        return;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        set_json_error_pre_pro('JSON 顶层必须是对象');
        return;
    }

    const result = build_profile_pre_pro(app_schema, parsed);
    if (!result.ok) {
        set_json_error_pre_pro(result.errors.join('；'));
        current_profile = null;
        render_blocked_result_pre_pro(result);
        get_element_pre_pro('#result-panel').hidden = false;
        return;
    }

    set_json_error_pre_pro('');
    fill_form_pre_pro(parsed);
    current_profile = result.profile;
    render_result_pre_pro(current_profile);
    get_element_pre_pro('#result-panel').hidden = false;
    get_element_pre_pro('#result-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function format_json_pre_pro() {
    try {
        const parsed = JSON.parse(get_element_pre_pro('#json-input').value);
        get_element_pre_pro('#json-input').value = JSON.stringify(parsed, null, 4);
        set_json_error_pre_pro('');
    } catch (error) {
        set_json_error_pre_pro('JSON 解析失败：' + error.message);
    }
}

function download_markdown_pre_pro() {
    if (!current_profile) {
        show_toast_pre_pro('请先计算画像');
        return;
    }
    const markdown = build_markdown_pre_pro(current_profile, app_schema);
    const filename = (current_profile.name || '画像').replace(/[\\/:*?"<>|]/g, '_') + '_偏好画像_prepro.md';
    download_text_file_pre_pro(filename, markdown, 'text/markdown;charset=utf-8');
    show_toast_pre_pro('已导出 Markdown');
}

function copy_markdown_pre_pro() {
    if (!current_profile) {
        show_toast_pre_pro('请先计算画像');
        return;
    }
    const markdown = build_markdown_pre_pro(current_profile, app_schema);

    function fallback_copy() {
        const textarea = document.createElement('textarea');
        textarea.value = markdown;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand('copy');
            show_toast_pre_pro('已复制 Markdown');
        } catch (error) {
            show_toast_pre_pro('复制失败，请手动选择文本');
        }
        document.body.removeChild(textarea);
    }

    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(markdown).then(function () {
            show_toast_pre_pro('已复制 Markdown');
        }, fallback_copy);
    } else {
        fallback_copy();
    }
}

function run_self_test_pre_pro() {
    const results = [];
    function test(name, callback) {
        try {
            callback();
            results.push({ name: name, ok: true, message: '' });
        } catch (error) {
            results.push({ name: name, ok: false, message: error.message });
        }
    }
    function assert(condition, message) {
        if (!condition) throw new Error(message || '断言失败');
    }
    function approx(actual, expected, epsilon) {
        const eps = epsilon == null ? 1e-6 : epsilon;
        if (Math.abs(actual - expected) > eps) throw new Error('期望 ' + expected + '，实际 ' + actual);
    }

    test('默认 Schema 是合法业务模型', function () {
        const validation = validate_schema_pre_pro(app_schema);
        assert(validation.ok, validation.errors.join('；'));
        assert(app_schema.needs.length >= 3, '需求数过少');
        assert(app_schema.categories.length >= 3, '类别数过少');
    });

    test('动态属性数量不再要求固定 7 项', function () {
        const dynamic_schema = clone_json_pre_pro(app_schema);
        dynamic_schema.needs = [{ id: 'n1', label: '测试需求', desc: '' }];
        dynamic_schema.categories = [{
            id: 'c1',
            label: '测试类别',
            attrs: [
                { id: 'a1', label: '属性一', desc: '' },
                { id: 'a2', label: '属性二', desc: '' },
                { id: 'a3', label: '属性三', desc: '' }
            ],
            need_attrs: { n1: ['a1', 'a2'] }
        }];
        const person = {
            name: '动态模型',
            objects: [{
                category: 'c1',
                title: '对象',
                strength: 5,
                rank_values: { a1: 1, a2: 1, a3: 2 }
            }]
        };
        const result = build_profile_pre_pro(dynamic_schema, person);
        assert(result.ok, result.errors.join('；'));
        assert(result.profile.objects[0].weights.length === 3, '权重长度应为 3');
    });

    test('相同重要性名次允许并列', function () {
        const person = clone_json_pre_pro(sample_person);
        const film = person.objects[0];
        const film_category = find_category_pre_pro(app_schema, 'film');
        film.rank_values = {};
        film_category.attrs.slice(0, 2).forEach(function (attr) {
            film.rank_values[attr.id] = 1;
        });
        film_category.attrs.slice(2).forEach(function (attr, index) {
            film.rank_values[attr.id] = index + 2;
        });
        const result = build_profile_pre_pro(app_schema, person);
        assert(result.ok, result.errors.join('；'));
        const weights = result.profile.objects[0].weights;
        assert(weights.length === film_category.attrs.length, '权重长度应与属性数一致');
        assert(weights[0] > 0 && weights[1] > 0, '并列属性应生成有效权重');
    });

    test('竞赛名次跳号后按连续档位计算权重', function () {
        const attr_ids = ['a1', 'a2', 'a3'];
        const rank_values = { a1: 1, a2: 1, a3: 3 };
        const tiers = normalize_rank_tiers_pre_pro(rank_values, attr_ids);
        assert(JSON.stringify(tiers) === JSON.stringify([1, 1, 2]), '竞赛名次 1、1、3 应压缩为档位 1、1、2');

        const matrix = build_matrix_from_rank_pre_pro(rank_values, attr_ids, 1.4);
        assert(Math.abs(matrix[0][2] - 1.4) < 1e-9, '相邻连续档位的比较值应为 1.4，而不是 1.4 的平方');
        assert(matrix[0][1] === 1, '并列属性的比较值应为 1');

        const fake_card = {
            querySelectorAll: function () {
                return [{ value: '1' }, { value: '1' }];
            }
        };
        assert(next_competition_rank_pre_pro(fake_card) === 3, '已有两个第 1 名时，下一项应显示第 3 名');

        const renumber_card = {
            inputs: [{ value: '1' }, { value: '3' }],
            querySelectorAll: function () {
                return this.inputs;
            }
        };
        renumber_competition_ranks_pre_pro(renumber_card);
        assert(renumber_card.inputs.map(function (input) { return input.value; }).join(',') === '1,2', '取消后应按剩余项重新计算竞赛名次');

        const tied_card = {
            inputs: [{ value: '1' }, { value: '2' }, { value: '4' }],
            querySelectorAll: function () {
                return this.inputs;
            }
        };
        renumber_competition_ranks_pre_pro(tied_card);
        assert(tied_card.inputs.map(function (input) { return input.value; }).join(',') === '1,2,3', '取消后重排应消除失效跳号');

        const tied_keep_card = {
            inputs: [{ value: '1' }, { value: '2' }, { value: '2' }, { value: '4' }],
            querySelectorAll: function () {
                return this.inputs;
            }
        };
        renumber_competition_ranks_pre_pro(tied_keep_card);
        assert(tied_keep_card.inputs.map(function (input) { return input.value; }).join(',') === '1,2,2,4', '未取消时应保留原有并列和竞赛跳号');
    });

    test('CR 超标进入 warnings 而不是静默降级', function () {
        const person = clone_json_pre_pro(sample_person);
        const n = app_schema.categories[0].attrs.length;
        const matrix = Array.from({ length: n }, function () { return new Array(n).fill(1); });
        matrix[0][1] = 9;
        matrix[1][0] = 1 / 9;
        matrix[1][2] = 9;
        matrix[2][1] = 1 / 9;
        matrix[2][0] = 1 / 9;
        matrix[0][2] = 9;
        person.objects[0].matrix = matrix;
        const result = build_profile_pre_pro(app_schema, person);
        assert(result.ok, result.errors.join('；'));
        assert(result.warnings.some(function (warning) { return warning.indexOf('CR') >= 0; }), result.warnings.join('；'));
    });

    test('coverage_share 区分未覆盖与已覆盖但 0 分', function () {
        const profile = build_profile_pre_pro(app_schema, clone_json_pre_pro(sample_person)).profile;
        const service = profile.need_result.service;
        assert(service.coverage_share === 0 && !service.covered, 'service 应未覆盖');
        assert(profile.uncovered_needs.some(function (need) { return need.id === 'service'; }));

        const zero_person = clone_json_pre_pro(sample_person);
        zero_person.need_scores = { service: 0 };
        const zero_profile = build_profile_pre_pro(app_schema, zero_person).profile;
        const service_zero = zero_profile.need_result.service;
        assert(service_zero.covered && service_zero.score === 0, '直接 0 分应视为已覆盖');
        assert(zero_profile.zero_needs.some(function (need) { return need.id === 'service'; }));
        assert(!zero_profile.uncovered_needs.some(function (need) { return need.id === 'service'; }));
    });

    test('多系列雷达图可生成叠加多边形', function () {
        const svg = render_radar_svg_pre_pro({
            labels: ['A', 'B', 'C', 'D'],
            series: [
                { name: '得分', values: [0.2, 0.4, 0.6, 0.8], color: 'var(--accent)' },
                { name: '覆盖', values: [0.1, 0.3, 0.5, 0.7], color: 'var(--warn)', dash: '4 4' }
            ]
        });
        assert(svg.indexOf('<svg') >= 0);
        assert((svg.match(/<polygon/g) || []).length >= 6, '应有网格和两个系列多边形');
    });

    test('Markdown 报告包含覆盖度字段', function () {
        const profile = build_profile_pre_pro(app_schema, clone_json_pre_pro(sample_person)).profile;
        const markdown = build_markdown_pre_pro(profile, app_schema);
        assert(markdown.indexOf('覆盖度') >= 0);
        assert(markdown.indexOf('未覆盖需求') >= 0);
    });

    const passed = results.filter(function (item) { return item.ok; }).length;
    return { passed: passed, failed: results.length - passed, results: results };
}

function render_self_test_pre_pro() {
    const output = get_element_pre_pro('#selftest-out');
    const result = run_self_test_pre_pro();
    const html = ['<div class="st-summary ' + (result.failed ? 'fail' : 'ok') + '">' +
        (result.failed ? '✗ ' : '✓ ') + '自检结果：' + result.passed + ' 通过，' + result.failed + ' 失败</div>'];
    result.results.forEach(function (item) {
        html.push('<div class="st-item ' + (item.ok ? 'ok' : 'fail') + '">' + esc_pre_pro(item.name) +
            (item.ok ? '' : ' — ' + esc_pre_pro(item.message)) + '</div>');
    });
    output.innerHTML = html.join('');
}

/* ============================ 模型配置 UI ============================ */

function render_schema_editor_pre_pro() {
    const category_select = get_element_pre_pro('#schema-category-select');
    const need_select = get_element_pre_pro('#schema-need-select');
    if (!category_select || !need_select) return;

    if (!find_category_pre_pro(app_schema, schema_ui_state.category_id)) {
        schema_ui_state.category_id = app_schema.categories[0].id;
    }
    if (!find_need_pre_pro(app_schema, schema_ui_state.need_id)) {
        schema_ui_state.need_id = app_schema.needs[0].id;
    }

    category_select.innerHTML = category_options_html_pre_pro(schema_ui_state.category_id);
    need_select.innerHTML = need_options_html_pre_pro(schema_ui_state.need_id);
    render_schema_category_fields_pre_pro();
    render_schema_need_fields_pre_pro();
    render_schema_mapping_pre_pro();
}

function render_schema_category_fields_pre_pro() {
    const category = find_category_pre_pro(app_schema, schema_ui_state.category_id);
    if (!category) return;
    get_element_pre_pro('#schema-category-label').value = category.label;
    get_element_pre_pro('#schema-category-example').value = category.example_name || category_example_name_pre_pro(category);
    get_element_pre_pro('#schema-attrs').innerHTML = category.attrs.map(function (attr) {
        return '<div class="schema-attr-row" data-attr-id="' + esc_pre_pro(attr.id) + '">' +
            '<input class="schema-attr-label" type="text" value="' + esc_pre_pro(attr.label) + '" aria-label="属性名称">' +
            '<button type="button" class="btn tiny ghost schema-attr-delete">删除</button>' +
        '</div>';
    }).join('');
}

function render_schema_need_fields_pre_pro() {
    const need = find_need_pre_pro(app_schema, schema_ui_state.need_id);
    if (!need) return;
    get_element_pre_pro('#schema-need-label').value = need.label;
    get_element_pre_pro('#schema-need-desc').value = need.desc || '';
}

function render_schema_mapping_pre_pro() {
    const category = find_category_pre_pro(app_schema, schema_ui_state.category_id);
    const need = find_need_pre_pro(app_schema, schema_ui_state.need_id);
    const box = get_element_pre_pro('#schema-mapping');
    if (!category || !need || !box) return;

    const selected = category.need_attrs[need.id] || [];
    box.innerHTML = '<div class="mapping-title">为「' + esc_pre_pro(category.label) + '」勾选支撑「' + esc_pre_pro(need.label) + '」的属性：</div>' +
        category.attrs.map(function (attr) {
            const checked = selected.indexOf(attr.id) >= 0 ? ' checked' : '';
            return '<label class="mapping-item"><input type="checkbox" data-attr-id="' + esc_pre_pro(attr.id) + '"' + checked + '>' +
                '<span>' + esc_pre_pro(attr.label) + '</span></label>';
        }).join('');
}

function refresh_form_after_schema_change_pre_pro() {
    build_need_direct_grid_pre_pro();
    try {
        const person = person_from_form_pre_pro();
        fill_form_pre_pro(person);
    } catch (error) {
        fill_form_pre_pro(sample_person);
    }
    current_profile = null;
    get_element_pre_pro('#result-panel').hidden = true;
    get_element_pre_pro('#result').innerHTML = '';
}

function export_schema_pre_pro() {
    download_text_file_pre_pro('preference-profile-schema_prepro.json', JSON.stringify(app_schema, null, 4), 'application/json;charset=utf-8');
    show_toast_pre_pro('模型 Schema 已导出');
}

function import_schema_file_pre_pro(file) {
    const reader = new FileReader();
    reader.onload = function () {
        try {
            const imported = JSON.parse(String(reader.result));
            const validation = validate_schema_pre_pro(imported);
            if (!validation.ok) throw new Error(validation.errors.join('；'));
            app_schema = imported;
            schema_ui_state.category_id = app_schema.categories[0].id;
            schema_ui_state.need_id = app_schema.needs[0].id;
            render_schema_editor_pre_pro();
            refresh_form_after_schema_change_pre_pro();
            show_toast_pre_pro('模型已导入');
        } catch (error) {
            show_toast_pre_pro('模型导入失败：' + error.message);
        }
    };
    reader.readAsText(file, 'utf-8');
}

function reset_schema_pre_pro() {
    if (!window.confirm('确定恢复默认 15 类、11 需求模型？当前自定义模型会丢失。')) return;
    app_schema = build_default_schema_pre_pro();
    schema_ui_state.category_id = 'film';
    schema_ui_state.need_id = 'cognitive';
    render_schema_editor_pre_pro();
    refresh_form_after_schema_change_pre_pro();
    show_toast_pre_pro('已恢复默认模型');
}

function bind_schema_editor_pre_pro() {
    get_element_pre_pro('#btn-toggle-schema').addEventListener('click', function () {
        const panel = get_element_pre_pro('#schema-panel');
        panel.hidden = !panel.hidden;
        if (!panel.hidden) render_schema_editor_pre_pro();
    });
    get_element_pre_pro('#schema-close').addEventListener('click', function () {
        get_element_pre_pro('#schema-panel').hidden = true;
    });

    get_element_pre_pro('#schema-category-select').addEventListener('change', function (event) {
        schema_ui_state.category_id = event.target.value;
        render_schema_category_fields_pre_pro();
        render_schema_mapping_pre_pro();
    });

    get_element_pre_pro('#schema-need-select').addEventListener('change', function (event) {
        schema_ui_state.need_id = event.target.value;
        render_schema_need_fields_pre_pro();
        render_schema_mapping_pre_pro();
    });

    get_element_pre_pro('#schema-category-label').addEventListener('change', function (event) {
        const category = find_category_pre_pro(app_schema, schema_ui_state.category_id);
        if (category) category.label = event.target.value.trim() || category.label;
        refresh_form_after_schema_change_pre_pro();
        render_schema_editor_pre_pro();
    });

    get_element_pre_pro('#schema-category-example').addEventListener('change', function (event) {
        const category = find_category_pre_pro(app_schema, schema_ui_state.category_id);
        if (category) category.example_name = event.target.value.trim() || category_example_name_pre_pro(category);
        refresh_form_after_schema_change_pre_pro();
        render_schema_editor_pre_pro();
    });

    get_element_pre_pro('#schema-need-label').addEventListener('change', function (event) {
        const need = find_need_pre_pro(app_schema, schema_ui_state.need_id);
        if (need) need.label = event.target.value.trim() || need.label;
        refresh_form_after_schema_change_pre_pro();
        render_schema_editor_pre_pro();
    });

    get_element_pre_pro('#schema-need-desc').addEventListener('change', function (event) {
        const need = find_need_pre_pro(app_schema, schema_ui_state.need_id);
        if (need) need.desc = event.target.value.trim();
    });

    get_element_pre_pro('#schema-add-attr').addEventListener('click', function () {
        const category = find_category_pre_pro(app_schema, schema_ui_state.category_id);
        if (!category) return;
        category.attrs.push({ id: make_id_pre_pro('attr'), label: '新属性', desc: '' });
        render_schema_category_fields_pre_pro();
        render_schema_mapping_pre_pro();
        refresh_form_after_schema_change_pre_pro();
    });

    get_element_pre_pro('#schema-attrs').addEventListener('change', function (event) {
        const row = event.target.closest('.schema-attr-row');
        if (!row) return;
        const category = find_category_pre_pro(app_schema, schema_ui_state.category_id);
        const attr = category.attrs.find(function (item) { return item.id === row.dataset.attrId; });
        if (attr && event.target.classList.contains('schema-attr-label')) {
            attr.label = event.target.value.trim() || attr.label;
            refresh_form_after_schema_change_pre_pro();
            render_schema_mapping_pre_pro();
        }
    });

    get_element_pre_pro('#schema-attrs').addEventListener('click', function (event) {
        if (!event.target.classList.contains('schema-attr-delete')) return;
        const row = event.target.closest('.schema-attr-row');
        const category = find_category_pre_pro(app_schema, schema_ui_state.category_id);
        if (!row || !category) return;
        if (category.attrs.length <= 1) {
            show_toast_pre_pro('每个类别至少保留一个属性');
            return;
        }
        const attr_id = row.dataset.attrId;
        category.attrs = category.attrs.filter(function (attr) { return attr.id !== attr_id; });
        Object.keys(category.need_attrs).forEach(function (need_id) {
            category.need_attrs[need_id] = category.need_attrs[need_id].filter(function (id) { return id !== attr_id; });
        });
        render_schema_category_fields_pre_pro();
        render_schema_mapping_pre_pro();
        refresh_form_after_schema_change_pre_pro();
    });

    get_element_pre_pro('#schema-add-need').addEventListener('click', function () {
        const need = { id: make_id_pre_pro('need'), label: '新需求', desc: '' };
        app_schema.needs.push(need);
        schema_ui_state.need_id = need.id;
        render_schema_editor_pre_pro();
        refresh_form_after_schema_change_pre_pro();
    });

    get_element_pre_pro('#schema-delete-need').addEventListener('click', function () {
        if (app_schema.needs.length <= 1) {
            show_toast_pre_pro('至少保留一个需求');
            return;
        }
        const need = find_need_pre_pro(app_schema, schema_ui_state.need_id);
        if (!window.confirm('确定删除需求「' + need.label + '」？相关映射也会删除。')) return;
        app_schema.needs = app_schema.needs.filter(function (item) { return item.id !== need.id; });
        app_schema.categories.forEach(function (category) {
            if (category.need_attrs) delete category.need_attrs[need.id];
        });
        schema_ui_state.need_id = app_schema.needs[0].id;
        render_schema_editor_pre_pro();
        refresh_form_after_schema_change_pre_pro();
    });

    get_element_pre_pro('#schema-mapping').addEventListener('change', function (event) {
        if (!event.target.matches('input[type="checkbox"]')) return;
        const category = find_category_pre_pro(app_schema, schema_ui_state.category_id);
        const need_id = schema_ui_state.need_id;
        if (!category) return;
        if (!category.need_attrs[need_id]) category.need_attrs[need_id] = [];
        const attr_id = event.target.dataset.attrId;
        const mapped = category.need_attrs[need_id];
        if (event.target.checked) {
            if (mapped.indexOf(attr_id) === -1) mapped.push(attr_id);
        } else {
            category.need_attrs[need_id] = mapped.filter(function (id) { return id !== attr_id; });
        }
    });

    get_element_pre_pro('#schema-export').addEventListener('click', export_schema_pre_pro);
    get_element_pre_pro('#schema-import-btn').addEventListener('click', function () {
        get_element_pre_pro('#schema-file').click();
    });
    get_element_pre_pro('#schema-file').addEventListener('change', function (event) {
        const file = event.target.files && event.target.files[0];
        if (file) import_schema_file_pre_pro(file);
        event.target.value = '';
    });
    get_element_pre_pro('#schema-reset').addEventListener('click', reset_schema_pre_pro);
}

/* ============================ 初始化与事件绑定 ============================ */

function init_theme_select_pre_pro() {
    const select = get_element_pre_pro('#theme-select');
    if (!select) return;
    select.innerHTML = Object.keys(theme_definitions).map(function (key) {
        return '<option value="' + key + '">' + esc_pre_pro(theme_definitions[key].label) + '</option>';
    }).join('');
    select.value = document.documentElement.getAttribute('data-theme') || 'light';
    select.addEventListener('change', function () {
        set_theme_pre_pro(select.value);
    });

    try {
        if (window.matchMedia) {
            const media = window.matchMedia('(prefers-color-scheme: dark)');
            const follow_system = function () {
                if (saved_theme_name_pre_pro()) return;
                select.value = init_theme_pre_pro();
            };
            if (media.addEventListener) media.addEventListener('change', follow_system);
            else if (media.addListener) media.addListener(follow_system);
        }
    } catch (error) {
        /* 忽略 */
    }
}

function bind_events_pre_pro() {
    get_element_pre_pro('#btn-sample').addEventListener('click', function () {
        fill_form_pre_pro(sample_person);
        if (json_mode) get_element_pre_pro('#json-input').value = JSON.stringify(person_from_form_pre_pro(), null, 4);
        compute_from_form_pre_pro();
        show_toast_pre_pro('已载入示例：肖申克的救赎 + 雁荡山');
    });

    get_element_pre_pro('#btn-toggle-json').addEventListener('click', toggle_json_mode_pre_pro);
    get_element_pre_pro('#btn-add-object').addEventListener('click', function () {
        const used = {};
        get_elements_pre_pro('.obj-category').forEach(function (select) { used[select.value] = true; });
        const next_category = app_schema.categories.find(function (category) { return !used[category.id]; }) || app_schema.categories[0];
        get_element_pre_pro('#objects').appendChild(create_object_card_pre_pro({
            category: next_category.id,
            strength: 7,
            prefill_example: true
        }));
    });
    get_element_pre_pro('#btn-compute').addEventListener('click', compute_from_form_pre_pro);
    get_element_pre_pro('#btn-clear').addEventListener('click', function () {
        get_element_pre_pro('#name-input').value = '';
        get_element_pre_pro('#objects').innerHTML = '';
        get_element_pre_pro('#objects').appendChild(create_object_card_pre_pro({ category: app_schema.categories[0].id, strength: 7 }));
        build_need_direct_grid_pre_pro();
        current_profile = null;
        get_element_pre_pro('#result-panel').hidden = true;
        get_element_pre_pro('#result').innerHTML = '';
    });
    get_element_pre_pro('#btn-compute-json').addEventListener('click', compute_from_json_pre_pro);
    get_element_pre_pro('#btn-format-json').addEventListener('click', format_json_pre_pro);
    get_element_pre_pro('#btn-export').addEventListener('click', download_markdown_pre_pro);
    get_element_pre_pro('#btn-copy').addEventListener('click', copy_markdown_pre_pro);
    get_element_pre_pro('#radar-font-select').addEventListener('change', function (event) {
        set_radar_font_size_pre_pro(event.target.value);
    });
    get_element_pre_pro('#ui-font-select').addEventListener('change', function (event) {
        set_ui_font_scale_pre_pro(event.target.value);
    });
    get_element_pre_pro('#btn-selftest').addEventListener('click', render_self_test_pre_pro);
    bind_schema_editor_pre_pro();
}

function init_ui_settings_select_pre_pro() {
    const ui_select = get_element_pre_pro('#ui-font-select');
    if (ui_select) ui_select.value = String(ui_config.font_scale);
    const radar_select = get_element_pre_pro('#radar-font-select');
    if (radar_select) radar_select.value = String(radar_font_size);
}

function init_app_pre_pro() {
    load_styles_pre_pro();
    init_theme_pre_pro();
    init_theme_select_pre_pro();
    init_ui_settings_select_pre_pro();
    build_need_direct_grid_pre_pro();
    fill_form_pre_pro(sample_person);
    bind_events_pre_pro();
    compute_from_form_pre_pro();
}
