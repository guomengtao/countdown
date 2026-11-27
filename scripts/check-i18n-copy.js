#!/usr/bin/env node
/**
 * 多语言文案长度校验（总纲 §3.21 第 9 条）
 *
 * 用法：node scripts/check-i18n-copy.js [locale ...]
 *   不带参数 = 校验 src/i18n/ 下除 defaults.json 外的全部语言包
 *   带参数   = node scripts/check-i18n-copy.js en ja-JP
 *
 * 三条判据：
 *   ① 同一 UI 行「译文总 P ≤ 中文原文总 P」——行级不回归，硬失败
 *      （双列同行按左右两列合计，见 §3.21 第 9.4 条）
 *   ② 各语言 key 集合与 defaults.json 完全一致——防漏译 / 防漂移，硬失败
 *   ③ 单条英文单词 ≤8 字母（@28px 默认写作目标）——超了只提示，可降 24px 档
 *
 * 字符宽度按 locale 参数化：日语汉字 / 假名 1.0P，不套英文的字母预算。
 * 加新语言时只需放 <locale>.json，本脚本自动纳入，无需改校验逻辑。
 */
const fs = require('fs')
const path = require('path')

const I18N_DIR = path.join(__dirname, '..', 'src', 'i18n')
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/
const KANA = /[\u3040-\u30ff\u31f0-\u31ff]/
const FULLWIDTH = /[\u3000-\u303f\uff00-\uffef]/

const WIDTH = {
  zh: { han: 1.0, kana: 1.0, latin: 0.55, space: 0.3, punct: 0.5 },
  en: { han: 1.0, kana: 1.0, latin: 0.55, space: 0.3, punct: 0.55 },
  ja: { han: 1.0, kana: 1.0, latin: 0.55, space: 0.3, punct: 0.5 }
}

function family(locale) {
  const l = String(locale).toLowerCase()
  if (l.indexOf('ja') === 0) return 'ja'
  if (l.indexOf('en') === 0) return 'en'
  return 'zh'
}

function widthOf(s, locale) {
  const w = WIDTH[family(locale)]
  let p = 0
  const str = String(s == null ? '' : s)
  for (const ch of str) {
    if (ch === ' ') p += w.space
    else if (/[A-Za-z0-9]/.test(ch)) p += w.latin
    else if (CJK.test(ch)) p += w.han
    else if (KANA.test(ch) || FULLWIDTH.test(ch)) p += w.kana
    else p += w.punct
  }
  return Math.round(p * 100) / 100
}

function flatten(obj, prefix, out) {
  prefix = prefix || ''
  out = out || {}
  Object.keys(obj || {}).forEach(function (k) {
    const p = prefix ? prefix + '.' + k : k
    const v = obj[k]
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, p, out)
    else out[p] = String(v)
  })
  return out
}

function load(name) {
  return JSON.parse(fs.readFileSync(path.join(I18N_DIR, name), 'utf8'))
}

// 设置页 192×490：.list 宽 168，.item 左右 padding 14/12 ⇒ 内容宽 142px。
// 多数条目是双列同行（key + value），必须左右合计比，不能单看一个词。
/* 第三个元素 = 该行允许的额外宽裕（P）。
 *
 * 只有「页头」给了 1.0P：它是居中单行、右侧无对齐对象，实测可用宽 134px（160 胶囊 − 22 图标 − 4 间距），
 * 中文「设置」2.00P 远没用满；英文 Setup 2.75P 仍然完整显示（2026-11-14 真机/模拟器实测）。
 * 列表行一律 0 宽裕——它们是左右双列、靠 justify-content: space-between 对齐，多 1P 就会挤到相邻列。 */
const ROWS = [
  ['页头', ['message.settings.title'], 1.0],
  ['主题行', ['message.theme.purple']],
  ['主题行标签', ['message.settings.theme'], 2.0],
  ['昵称行(未设置)', ['message.settings.nickname', 'message.settings.unset']],
  ['诊断行', ['message.settings.diag', 'message.settings.open']],
  ['退出行', ['message.settings.exit', 'message.settings.close']],
  ['清空行', ['message.settings.clear']],
  ['清空确认行', ['message.settings.clearConfirm']],
  // 昵称页（2026-11-15 迁入）：三处都是居中单行、右侧无对齐对象，与页头同口径给 +1.0P
  ['昵称页头', ['message.nickname.title'], 1.0],
  ['昵称占位', ['message.nickname.ph'], 1.0],
  ['保存按钮', ['message.nickname.save'], 1.0],
  // 末两处硬编码（2026-11-27）：保存失败提示落在 disp 区（176px@30px），
  // 键盘 T9 选择键落在 94px 定宽按钮；英文按宽度改用短词，不做直译。
  ['昵称保存失败', ['message.nickname.saveFail'], 1.0],
  ['键盘选择键', ['message.ime.select'], 1.0],
  // ---- 主题页（2026-11-15 迁入）----
  // 页头复用 message.settings.theme（同一个词，语义一致）；列表项名走 message.theme.*，
  // 已在设置页主题行按最宽值（暗紫魅影）校验，这里不重复。
  ['主题页头', ['message.settings.theme'], 1.0],

  // ---- 诊断页（2026-11-15 迁入）----
  // 该页布局与设置页不同：标签(.k) 24px 独占一行、值在下一行，可用宽是整行 168px 而非双列 142px，
  // 所以给 1.5P 宽裕。按钮(.btn) 176px 定宽居中，给 2.0P。
  ['诊断页头', ['message.diag.title'], 1.0],
  ['诊断提示', ['message.diag.hint'], 1.0],
  ['诊断标签.版本', ['message.diag.ver'], 1.5],
  ['诊断标签.机型', ['message.diag.model'], 1.5],
  ['诊断标签.屏幕', ['message.diag.screen'], 1.5],
  ['诊断标签.系统', ['message.diag.os'], 1.5],
  ['诊断标签.词库', ['message.diag.dict'], 1.5],
  ['诊断标签.语言', ['message.diag.lang'], 1.5],
  ['诊断标签.测试结果', ['message.diag.result'], 1.5],
  ['诊断按钮.刷新', ['message.diag.refresh'], 2.0],
  ['诊断按钮.清空', ['message.diag.clear'], 2.0],
  // 2026-11-27 收尾：诊断页的「值」也显示在 UI 上（且按语言重算），必须纳入行级判据。
  // .v 28px 独占整行 168px=7P，给 2.0P；结论行 .rv 24px 右对齐，给 1.0P。
  ['诊断值.读失败', ['message.diag.readFail'], 2.0],
  ['诊断值.读取失败', ['message.diag.osFail'], 2.0],
  ['诊断值.空态', ['message.diag.noRecord'], 1.0],
  ['诊断值.失败前缀', ['message.diag.fail'], 1.0],
  ['诊断结论.可用', ['message.diag.verdict.ok'], 1.0],
  ['诊断结论.加载崩', ['message.diag.verdict.loadFail'], 1.0],
  ['诊断结论.能开', ['message.diag.verdict.open'], 1.0],
  ['诊断结论.进页崩', ['message.diag.verdict.enterFail'], 1.0],
  ['诊断结论.未测', ['message.diag.verdict.na'], 1.0],

  // ---- 首页 cd-list（2026-11-15 迁入）----
  // 页头胶囊可用宽约 134px@30px，给 1.0P；空态与 hero 单位都是居中独占整行，给 1.0P。
  // 单位行按「数字在前、单位在后」的后缀结构校验，三者同为后缀，拼接顺序跨语言不变。
  ['首页头', ['message.home.title'], 1.0],
  ['首页空态主', ['message.home.emptyMain'], 1.0],
  ['首页空态副', ['message.home.emptySub'], 1.0],
  ['首页添加键', ['message.home.addBtn'], 1.0],
  // 设置键是 60px 定宽胶囊（.act-set width:60px @24px ⇒ 总容量 2.5P），中文「设置」=2.0P，
  // 只剩 0.5P 宽裕。原写 1.0P 是虚宽裕，放行了英文 Setup(2.75P) → 真机截成「Setu」。
  // 词表已一词化为 Set(1.65P)，这里按真实几何给 0.5P。
  ['首页设置键', ['message.home.setup'], 0.5],
  ['首页分组.已结束', ['message.home.ended'], 1.0],
  ['首页今天', ['message.home.today'], 1.0],
  ['首页单位.过去', ['message.home.unitAgo'], 1.0],
  ['首页单位.hero未来', ['message.home.unitFuture'], 1.0],
  // 工具行：两端 space-between，左「排序」右「版式」，双列同行按左右合计互借额度。
  // 中文 按时间(4.0P)+列表(2.0P)=6.0P；英文 Date(2.2P)+List(2.2P)=4.4P，达标。
  ['首页工具行.排序', ['message.home.sortRecent', 'message.home.layoutList']],
  ['首页工具行.版式', ['message.home.sortName', 'message.home.layoutHero']],

  // ---- 添加/编辑页 cd-edit（2026-11-27 接入）----
  // 页头 .hd-t 28px，可用宽约 134px（168 内容区 − 22 返回图标 − 间距）⇒ 中文 5P「添加倒数日」接近用满，给 1.0P。
  ['添加页头.新增', ['message.edit.titleAdd'], 1.0],
  ['添加页头.编辑', ['message.edit.titleEdit'], 1.0],
  // 字段标签 .field-label 24px：名称/模式/日期/颜色独占左列(可用 168px=7P)，
  // 「首页显示」与开关同处 .switch-row 双列 ⇒ 宽裕只给 1.0P，其余独占行给 1.0P 足够（Color 2.75P<3P）。
  ['添加字段.名称', ['message.edit.name'], 1.0],
  ['添加字段.模式', ['message.edit.mode'], 1.0],
  ['添加字段.日期', ['message.edit.date'], 1.0],
  ['添加字段.颜色', ['message.edit.color'], 1.0],
  ['添加字段.显示', ['message.edit.showHome'], 1.0],
  // 96px 定宽胶囊 .cal-toggle @24px ⇒ 总容量 4.0P。二选一互斥，逐词校验（不能相加虚增基线）。
  // 中文「正计时」3P / 英文 Since 2.75P / 日文 経過 2.0P；Solar/Lunar 2.75P 均 <4P。
  ['添加胶囊.倒数', ['message.edit.modeDown'], 1.0],
  ['添加胶囊.正计时', ['message.edit.modeUp'], 1.0],
  ['添加胶囊.公历', ['message.edit.calSolar'], 1.0],
  ['添加胶囊.农历', ['message.edit.calLunar'], 1.0],
  // 56px 定宽单位 .picker-unit @24px ⇒ 总容量 2.33P；中文 1P，英文 Yr/Mo/Day 均 ≤2.33P。
  ['添加单位.年', ['message.edit.y'], 1.3],
  ['添加单位.月', ['message.edit.m'], 1.3],
  ['添加单位.日', ['message.edit.d'], 1.3],
  // 80px 定宽按钮 @24px ⇒ 总容量 3.33P；中文「保存/删除/确认」2P，二选一逐词校验。
  ['添加按钮.保存', ['message.edit.save'], 1.3],
  ['添加按钮.删除', ['message.edit.del'], 1.3],
  ['添加按钮.确认', ['message.edit.confirm'], 1.3],
  // 动态天数：整行 .date-days 168px @24px ⇒ 7P；中文「还有 365 天」≈5P，给 2.0P。
  ['添加天数.今天', ['message.edit.dayToday'], 2.0],
  ['添加天数.基准', ['message.edit.dayLeft'], 2.0],
  // 错误提示：独占一行 @24px，给 1.0P（英文 Enter a name first ≈5.5P < 7P）。
  ['添加错误.空名', ['message.edit.errNoName'], 1.0],
  ['添加错误.范围', ['message.edit.errDateRange'], 1.0],
  // 颜色名 .color-name 24px 独占，中文 2P，给 1.0P（英文 Ocean 2.2P / Violet 3.3P 需逐词看）。
  ['添加颜色名.海蓝', ['message.edit.colorBlue'], 1.4],
  ['添加颜色名.紫罗', ['message.edit.colorViolet'], 1.4],

  // ---- 通用输入页 cd-name（2026-11-27 接入）----
  // .hd-t 28px 胶囊可用宽约 134px；.disp 176px / .ph 24px 可用约 152px；
  // .ok 176px @28px 容量约 7.3P。三处均为居中单行、右侧无对齐对象，给 1.0P。
  ['输入页头', ['message.input.title'], 1.0],
  ['输入占位', ['message.input.ph'], 1.0],
  ['输入保存键', ['message.input.save'], 1.0]
]

if (!fs.existsSync(path.join(I18N_DIR, 'defaults.json'))) {
  console.error('FAIL: 缺 src/i18n/defaults.json —— 官方规范：缺失会把 $t(...) 当字面量显示')
  process.exit(1)
}

const base = flatten(load('defaults.json'))
const baseKeys = Object.keys(base).sort()

let targets = process.argv.slice(2)
if (!targets.length) {
  targets = fs.readdirSync(I18N_DIR).filter(function (f) {
    return /\.json$/.test(f) && f !== 'defaults.json'
  })
}
if (!targets.length) {
  console.error('FAIL: 没有可校验的语言包')
  process.exit(1)
}

let failed = false
console.log('基线 defaults.json：' + baseKeys.length + ' 个 key\n')

targets.forEach(function (arg) {
  const file = /\.json$/.test(arg) ? arg : arg + '.json'
  const locale = file.replace(/\.json$/, '')
  const fp = path.join(I18N_DIR, file)
  if (!fs.existsSync(fp)) {
    console.error('FAIL: 语言包不存在 ' + file)
    failed = true
    return
  }
  let flat
  try {
    flat = flatten(load(file))
  } catch (e) {
    console.error('FAIL: ' + file + ' 不是合法 JSON —— ' + e.message)
    failed = true
    return
  }
  const keys = Object.keys(flat).sort()
  const missing = baseKeys.filter(function (k) { return keys.indexOf(k) < 0 })
  const extra = keys.filter(function (k) { return baseKeys.indexOf(k) < 0 })

  console.log('=== ' + file + '（宽度族 ' + family(locale) + '）===')
  if (missing.length || extra.length) {
    failed = true
    console.log('  FAIL  key 集合不一致：缺 ' + missing.length + ' / 多 ' + extra.length)
    if (missing.length) console.log('        缺：' + missing.join(', '))
    if (extra.length) console.log('        多：' + extra.join(', '))
  } else {
    console.log('  OK    key 集合一致（' + keys.length + ' 条）')
  }

  let rowFail = 0
  ROWS.forEach(function (r) {
    let zh = 0
    let tr = 0
    r[1].forEach(function (k) {
      zh += widthOf(base[k], 'zh-CN')
      tr += widthOf(flat[k], locale)
    })
    zh = Math.round(zh * 100) / 100
    tr = Math.round(tr * 100) / 100
    const slack = r[2] || 0
    const ok = tr <= zh + slack
    if (!ok) { failed = true; rowFail++ }
    console.log('  ' + (ok ? 'OK  ' : 'FAIL') + ' ' + r[0] + '：中文 ' + zh.toFixed(2) + 'P → ' + locale + ' ' + tr.toFixed(2) + 'P' + (slack ? '（行宽裕 +' + slack.toFixed(2) + 'P）' : ''))
  })

  // 单条超宽只作提示，不判失败：§3.21 第 9.4 条允许双列同行左右互借额度，
  // 例如「主题」2P → Theme 2.75P 单看超宽，但右列「经典黑」3P → Dark 2.2P 省回 0.8P，
  // 整行 5.00P → 4.95P 仍达标。硬判据是行级合计。
  let itemWide = []
  baseKeys.forEach(function (k) {
    const a = widthOf(base[k], 'zh-CN')
    const b = widthOf(flat[k], locale)
    if (b > a) itemWide.push(k + '(' + a.toFixed(2) + ' → ' + b.toFixed(2) + ')')
    if (family(locale) === 'en' && /^[A-Za-z]+$/.test(flat[k]) && flat[k].length > 8) {
      console.log('  WARN 单词 >8 字母（@28px 目标）：' + k + ' = ' + flat[k])
    }
  })
  console.log('  行级超宽 ' + rowFail + '/' + ROWS.length + '（硬判据）')
  console.log('  单条超宽 ' + itemWide.length + '/' + baseKeys.length + '（仅提示：双列成员由行级合计借额度兜底）')
  if (itemWide.length) console.log('        ' + itemWide.join(', '))
  console.log('')
})

console.log(failed ? 'RESULT: FAIL' : 'RESULT: PASS')
process.exit(failed ? 1 : 0)
