/**
 * 自建词表（src/common/i18n.js）单元测试 —— node test/i18n.test.js
 *
 * 为什么要有：语言切换失效的根因是框架 setLocale 在 1050/1060 上都是静默 no-op
 * （pit-20261115-189 / -191），现在文案改由自家字典供给，字典就是唯一真相 ——
 * 它一旦缺 key，页面会直接渲染出 undefined，且运行时没有任何报错。
 *
 * 钉死的四条：
 *   1) zh / en 的 key 集合必须完全一致（缺一条即失败，不靠人眼对表）；
 *   2) getT 只认 'en'，其余一切（含 undefined）落中文，保证兜底永不空白；
 *   3) langFromPref：显式偏好优先，auto 才看系统语言，系统非 zh* 一律英文；
 *   4) ev-six 硬约束：英文每个单词 ≤8 字母（@28px），总纲 §3.21 第 9 条。
 */

const assert = require('assert')
const path = require('path')

const I18N = require(path.join(__dirname, '..', 'src', 'common', 'i18n.js'))

let pass = 0
function ok(name, fn) {
  fn()
  pass++
  console.log('  ✓ ' + name)
}

function keysOf(obj, prefix) {
  const out = []
  for (const k in obj) {
    const p = prefix ? prefix + '.' + k : k
    if (obj[k] && typeof obj[k] === 'object') out.push.apply(out, keysOf(obj[k], p))
    else out.push(p)
  }
  return out.sort()
}

console.log('\n1. zh / en / ja key 集合一致')
ok('三份词表 key 完全相同且非空', function () {
  const zh = keysOf(I18N.DICT.zh)
  assert.ok(zh.length > 0, 'zh 词表为空')
  assert.deepStrictEqual(keysOf(I18N.DICT.en), zh, 'en 与 zh 的 key 集合不一致')
  assert.deepStrictEqual(keysOf(I18N.DICT.ja), zh, 'ja 与 zh 的 key 集合不一致')
})

console.log('\n2. getT 兜底')
ok("getT('en') 返回 en", function () {
  assert.strictEqual(I18N.getT('en').settings.title, I18N.DICT.en.settings.title)
})
ok("getT('zh') / getT('zh-CN') / getT(undefined) 均返回 zh", function () {
  assert.strictEqual(I18N.getT('zh'), I18N.DICT.zh)
  assert.strictEqual(I18N.getT('zh-CN'), I18N.DICT.zh)
  assert.strictEqual(I18N.getT(undefined), I18N.DICT.zh)
})
ok("getT('ja-JP') 返回 ja（日语已接入）", function () {
  assert.strictEqual(I18N.getT('ja-JP'), I18N.DICT.ja)
  assert.strictEqual(I18N.getT('ja').settings.title, '設定')
})

console.log('\n3. langFromPref 解析')
ok("显式偏好优先于系统语言", function () {
  assert.strictEqual(I18N.langFromPref('en', 'zh'), 'en')
  assert.strictEqual(I18N.langFromPref('zh-CN', 'en'), 'zh')
})
ok('auto 跟随系统：zh* → zh，ja* → ja，其余 → en', function () {
  assert.strictEqual(I18N.langFromPref('auto', 'zh'), 'zh')
  assert.strictEqual(I18N.langFromPref('auto', 'zh-CN'), 'zh')
  assert.strictEqual(I18N.langFromPref('auto', 'zh-Hans'), 'zh')
  assert.strictEqual(I18N.langFromPref('auto', 'ja'), 'ja')
  assert.strictEqual(I18N.langFromPref('auto', 'ja-JP'), 'ja')
  assert.strictEqual(I18N.langFromPref('auto', 'en'), 'en')
  assert.strictEqual(I18N.langFromPref('auto', 'ko'), 'en')
})
ok('显式日语偏好直接生效', function () {
  assert.strictEqual(I18N.langFromPref('ja-JP', 'en'), 'ja')
})
ok('auto 且系统语言缺失时落中文（不空屏）', function () {
  assert.strictEqual(I18N.langFromPref('auto', undefined), 'zh')
  assert.strictEqual(I18N.langFromPref('auto', ''), 'zh')
})

console.log('\n4. ev-six：英文单词 ≤8 字母 @28px')
ok('settings 与 theme 的所有英文值均满足', function () {
  const bad = []
  const walk = function (obj, prefix) {
    for (const k in obj) {
      const v = obj[k]
      if (v && typeof v === 'object') walk(v, prefix + k + '.')
      else {
        String(v).split(/[\s\-/]+/).forEach(function (w) {
          if (w.length > 8) bad.push(prefix + k + ' = "' + v + '"（单词 ' + w + ' ' + w.length + ' 字母）')
        })
      }
    }
  }
  walk(I18N.DICT.en, '')
  assert.deepStrictEqual(bad, [], '超长英文单词：\n    ' + bad.join('\n    '))
})

console.log('\n4b. 首页工具行词条：模板引用的 key 必须在三语齐备')
// 回归护栏：a1e1af4 只换了词表没改 cd-list 模板，四个工具行标签硬编码中文，
// 原测试因词表齐全仍全绿。此断言把「模板实际引用的 home key」显式钉住。
ok('首页工具行 4 词条三语非空', function () {
  const keys = ['sortRecent', 'sortName', 'layoutHero', 'layoutList']
  ;['zh', 'en', 'ja'].forEach(function (lang) {
    const home = I18N.DICT[lang].home
    keys.forEach(function (k) {
      assert.ok(home[k] && String(home[k]).length > 0, lang + '.home.' + k + ' 缺失或为空')
    })
  })
})
ok('首页设置键已一词化（60px 定宽胶囊容量 2.5P）', function () {
  assert.strictEqual(I18N.DICT.en.home.setup, 'Set', '英文设置键须 ≤2.5P，Setup 会截成 Setu')
})

console.log('\n4c. 添加/编辑页词条：模板与脚本派生的 key 必须三语齐备')
// 回归护栏：cd-edit 历史上模板+脚本共 10+ 处中文硬编码从未接词条，
// 词表齐全但页面未必接——这里钉住「页面用到的 key 三语非空」与动态占位符。
ok('添加页 31 词条三语齐备', function () {
  const keys = ['titleAdd','titleEdit','name','namePh','namePhMax','mode','modeDown','modeUp',
    'date','y','m','d','calSolar','calLunar','color','showHome','save','confirm','del',
    'dayToday','dayUp','dayLeft','dayAgo','errNoName','errDateRange',
    'colorBlue','colorMint','colorAmber','colorRose','colorViolet','colorGold']
  ;['zh','en','ja'].forEach(function (lang) {
    const edit = I18N.DICT[lang].edit
    assert.ok(edit, lang + '.edit 段缺失')
    keys.forEach(function (k) {
      assert.ok(edit[k] && String(edit[k]).length > 0, lang + '.edit.' + k + ' 缺失或为空')
    })
  })
})
ok('动态天数占位符 {n} 三语保留（拼接在脚本，不在模板）', function () {
  ;['zh','en','ja'].forEach(function (lang) {
    const e = I18N.DICT[lang].edit
    ;['dayUp','dayLeft','dayAgo'].forEach(function (k) {
      assert.ok(e[k].indexOf('{n}') >= 0, lang + '.edit.' + k + ' 缺 {n} 占位符')
    })
  })
})
ok('英文定宽胶囊词不超宽（96px@24px=4P / 80px@24px=3.33P）', function () {
  assert.ok(I18N.DICT.en.edit.modeUp.length <= 7, '英文正计时词 ≤7 字母')
  assert.ok(I18N.DICT.en.edit.save.length <= 4, '英文保存词 ≤4 字母（80px 定宽）')
})

console.log('\n4d. 通用输入页 cd-name：模板实际引用的 input.* 必须三语齐备')
// 回归护栏：cd-name 长期是最后一个中文硬编码页（保存按钮 + 默认标题/占位）。
// 词表齐全但页面未接时测试仍会全绿——这里把模板引用的 key 显式钉住。
ok('输入页 3 词条三语齐备', function () {
  const keys = ['title', 'ph', 'save']
  ;['zh','en','ja'].forEach(function (lang) {
    const input = I18N.DICT[lang].input
    assert.ok(input, lang + '.input 段缺失')
    keys.forEach(function (k) {
      assert.ok(input[k] && String(input[k]).length > 0, lang + '.input.' + k + ' 缺失或为空')
    })
  })
})
ok('英文保存键 ≤4 字母（176px@28px 定宽按钮）', function () {
  assert.strictEqual(I18N.DICT.en.input.save, 'Save')
})
ok('forPref 返回的字典带 input 段（页面 data 初始化不会拿到 undefined）', function () {
  ;['zh-CN','en','ja-JP'].forEach(function (pref) {
    assert.ok(I18N.forPref(pref).input, pref + ' 的字典缺 input 段')
  })
})

console.log('\n4e. 诊断页收尾：值文案与探针结论三语齐备')
// 回归护栏：diag 页曾有 5 处动态中文硬编码（读失败 / 读取失败 / 万 / 失败+code / 无记录），
// probe.verdict 也直接吐中文。现全部改为词条 + 稳定 key，这里钉住页面实际引用的 key。
ok('诊断值 5 词条三语齐备', function () {
  const keys = ['readFail', 'osFail', 'dictUnit', 'fail', 'noRecord']
  ;['zh','en','ja'].forEach(function (lang) {
    const d = I18N.DICT[lang].diag
    assert.ok(d, lang + '.diag 段缺失')
    keys.forEach(function (k) {
      assert.ok(d[k] && String(d[k]).length > 0, lang + '.diag.' + k + ' 缺失或为空')
    })
  })
})
ok('verdict 5 key 三语齐备，英文单位改为 k', function () {
  const keys = ['ok', 'loadFail', 'open', 'enterFail', 'na']
  ;['zh','en','ja'].forEach(function (lang) {
    const v = I18N.DICT[lang].diag.verdict
    assert.ok(v, lang + '.diag.verdict 段缺失')
    keys.forEach(function (k) {
      assert.ok(v[k] && String(v[k]).length > 0, lang + '.diag.verdict.' + k + ' 缺失或为空')
    })
  })
  assert.strictEqual(I18N.DICT.en.diag.dictUnit, 'k', '英文词库数用 k，换算口径须为 1000')
})

console.log('\n4f. 末两处硬编码：nickname.saveFail 与键盘 ime.select')
ok('两词条三语齐备', function () {
  ;['zh','en','ja'].forEach(function (lang) {
    const d = I18N.DICT[lang]
    assert.ok(d.nickname && d.nickname.saveFail, lang + '.nickname.saveFail 缺失')
    assert.ok(d.ime && d.ime.select, lang + '.ime.select 缺失')
  })
})
ok('英文按宽度用短词（Failed / OK），不做直译', function () {
  assert.strictEqual(I18N.DICT.en.nickname.saveFail, 'Failed')
  assert.strictEqual(I18N.DICT.en.ime.select, 'OK')
})
ok('forPref 返回的字典带 ime 段（键盘 prop 不会拿到 undefined）', function () {
  ;['zh-CN','en','ja-JP'].forEach(function (pref) {
    const d = I18N.forPref(pref)
    assert.ok(d.ime && d.ime.select, pref + ' 的字典缺 ime.select')
  })
})
ok('InputMethod 模板不再写死中文「选择」', function () {
  const fs = require('fs')
  const path = require('path')
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'components', 'InputMethod', 'InputMethod.ux'), 'utf-8')
  assert.ok(src.indexOf('{{labelselect}}') >= 0, '键盘模板未使用 labelselect 属性')
  assert.ok(!/>选择</.test(src) && !/>\s*选择\s*</.test(src), '键盘模板仍有中文「选择」硬编码')
})

console.log('\n5. imeLangOf：界面语言 → 键盘语言（cn/en/jp）')
ok('zh/en/ja 三语映射', function () {
  assert.strictEqual(I18N.imeLangOf('zh-CN'), 'cn')
  assert.strictEqual(I18N.imeLangOf('en'), 'en')
  assert.strictEqual(I18N.imeLangOf('ja-JP'), 'jp')
})
ok('auto 跟随系统语言，不能落空', function () {
  const cases = [
    ['zh', 'cn'],
    ['zh-CN', 'cn'],
    ['en', 'en'],
    ['ja', 'jp'],
    ['en-US', 'en']
  ]
  cases.forEach(function (c) {
    assert.strictEqual(I18N.imeLangOf(c[0]), c[1], c[0] + ' → ' + c[1])
  })
})
ok('未知/空偏好不返回 undefined（兜底 cn）', function () {
  assert.strictEqual(I18N.imeLangOf(''), 'cn')
  assert.strictEqual(I18N.imeLangOf(undefined), 'cn')
  assert.strictEqual(I18N.imeLangOf('fr'), 'cn')
})

console.log('\n全部通过 ' + pass + ' 项\n')
