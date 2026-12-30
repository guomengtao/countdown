/**
 * 应用内自带词表（自建 t）
 *
 * 为什么不用框架 $t / configuration.setLocale：1050 与 1060 上 setLocale 均为静默 no-op
 * （pit-20261115-189 / -191），界面语言只跟系统走。要「点了就变」只能自己查表渲染。
 * 完整流程见 docs/应用内语言切换-技术实现流程-20261115.md。
 *
 * 词条与 src/i18n/*.json 同源生成，不手抄；全量迁移完成后可删掉 i18n/*.json。
 * 加语言 = DICT 加一个顶层键 + 页面 LOCALES 加一项，模板零改动。
 */
const DICT = {
  zh: {
    settings: {
      title: '设置',
      language: '语言',
      theme: '主题',
      nickname: '昵称',
      unset: '未设置',
      diag: '诊断',
      open: '打开',
      exit: '退出',
      close: '关闭',
      clear: '清空数据',
      clearConfirm: '确认清空',
      premium: '高级版',
      backup: '备份',
      donate: '打赏',
      grpPerson: '个人',
      grpData: '数据',
      grpAbout: '关于',
      exitApp: '退出应用',
      exitConfirm: '再点退出'
    },
    theme: {
      classic: '经典黑',
      blue: '深空蓝',
      green: '翡翠绿',
      red: '珊瑚红',
      dark: '暗夜黑',
      gray: '深空灰',
      purple: '暗紫魅影',
      light: '晨光白',
      warm: '暖阳米',
      forest: '墨绿护眼',
      amber: '琥珀金'
    },
    nickname: {
      title: '设置昵称',
      ph: '输入昵称',
      save: '保存',
      saveFail: '保存失败'
    },
    ime: {
      select: '选择'
    },
    input: {
      title: '输入名称',
      ph: '输入名称',
      save: '保存'
    },
    diag: {
      title: '诊断信息',
      hint: '截图发给开发者',
      ver: '版本',
      model: '机型',
      screen: '屏幕',
      os: '系统',
      dict: '词库',
      lang: '语言',
      result: '测试结果',
      refresh: '刷新',
      clear: '清空',
      unknown: '未探测',
      readFail: '读失败',
      osFail: '读取失败',
      dictUnit: '万',
      fail: '失败',
      noRecord: '无记录',
      verdict: {
        ok: '可用',
        loadFail: '加载崩',
        open: '能开',
        enterFail: '进页崩',
        na: '未测'
      }
    },
    home: {
      title: '倒数日',
      ended: '已结束',
      today: '今天',
      todayBig: '就是今天',
      emptyMain: '还没有倒数日',
      emptySub: '点下方添加',
      addBtn: '＋添加',
      setup: '设置',
      unitDay: '天',
      unitAgo: '天前',
      unitFuture: '天后',
      sortRecent: '按时间',
      sortName: '按名称',
      layoutHero: '大字',
      layoutList: '列表'
    },
    edit: {
      titleAdd: '添加',
      titleEdit: '编辑',
      name: '名称',
      namePh: '输入名称',
      namePhMax: '输入名称（≤{n}字）',
      mode: '模式',
      modeDown: '倒数',
      modeUp: '正计时',
      date: '日期',
      y: '年',
      m: '月',
      d: '日',
      calSolar: '公历',
      calLunar: '农历',
      color: '颜色',
      showHome: '首页显示',
      save: '保存',
      confirm: '确认',
      del: '删除',
      dayToday: '就是今天',
      dayUp: '已经 {n} 天',
      dayLeft: '还有 {n} 天',
      dayAgo: '已过 {n} 天',
      errNoName: '请先输入名称',
      errDateRange: '日期超出可换算范围',
      colorBlue: '海蓝',
      colorMint: '薄荷',
      colorAmber: '暖橙',
      colorRose: '玫瑰',
      colorViolet: '紫罗',
      colorGold: '金黄'
    },
    purchase: {
      title: '购买高级版',
      hint: '手机扫码购买高级版',
      tip: '付款后按私信兑换码激活'
    },
    backup: {
      title: '数据备份',
      new: '新建备份',
      empty: '暂无备份',
      items: '项数据',
      restore: '恢复',
      del: '删除',
      done: '已备份',
      restored: '已恢复',
      delDone: '已删除'
    },
    donate: {
      title: '打赏支持',
      wx: '微信',
      ali: '支付宝',
      afd: '爱发电',
      tip: '手机扫码打赏',
      thanks: '谢谢支持'
    },
    redeem: {
      title: '兑换码',
      idpre: '本机后四位',
      need: '需要18位数字',
      fmt: '兑换码格式无效',
      prod: '这不是Ev倒数日的兑换码',
      dev: '该码绑定其他设备',
      used: '该码已在本机用过',
      save: '保存失败请重试',
      perm: '永久激活',
      ok: '激活成功，有效期至',
      online: '已联网核验',
      netfail: '联网核验未通过',
      offline: '未联网核验',
      toast: '激活成功'
    },
    activation: {
      title: '高级版',
      statusHint: '当前：标准版',
      buyTitle: '购买兑换码',
      buySub: '手机扫码付'
    }
  },
  en: {
    settings: {
      title: 'Setup',
      language: 'Lang',
      theme: 'Theme',
      nickname: 'Name',
      unset: 'None',
      diag: 'Diag',
      open: 'On',
      exit: 'Exit',
      close: 'Off',
      clear: 'Clear',
      clearConfirm: 'Confirm',
      premium: 'Pro',
      backup: 'Backup',
      donate: 'Donate',
      grpPerson: 'Personal',
      grpData: 'Data',
      grpAbout: 'About',
      exitApp: 'Exit App',
      exitConfirm: 'Tap to Exit'
    },
    theme: {
      classic: 'Dark',
      blue: 'Blue',
      green: 'Green',
      red: 'Coral',
      dark: 'Night',
      gray: 'Gray',
      purple: 'Violet',
      light: 'White',
      warm: 'Sand',
      forest: 'Moss',
      amber: 'Amber'
    },
    nickname: {
      title: 'Name',
      ph: 'Name',
      save: 'Save',
      saveFail: 'Failed'
    },
    ime: {
      select: 'OK'
    },
    input: {
      title: 'Name',
      ph: 'Name',
      save: 'Save'
    },
    diag: {
      title: 'Diag',
      hint: 'Send to dev',
      ver: 'Ver',
      model: 'Model',
      screen: 'Screen',
      os: 'OS',
      dict: 'Dict',
      lang: 'Lang',
      result: 'Result',
      refresh: 'Refresh',
      clear: 'Clear',
      unknown: 'Unknown',
      readFail: 'Read fail',
      osFail: 'Read fail',
      dictUnit: 'k',
      fail: 'Err',
      noRecord: 'None',
      verdict: {
        ok: 'OK',
        loadFail: 'Load',
        open: 'Open',
        enterFail: 'Enter',
        na: 'NA'
      }
    },
    home: {
      title: 'Timer',
      ended: 'Ended',
      today: 'Today',
      todayBig: 'Today',
      emptyMain: 'No items',
      emptySub: 'Add below',
      addBtn: 'Add',
      setup: 'Set',
      unitDay: 'days',
      unitAgo: 'ago',
      unitFuture: 'left',
      sortRecent: 'Date',
      sortName: 'Name',
      layoutHero: 'Big',
      layoutList: 'List'
    },
    edit: {
      titleAdd: 'Add',
      titleEdit: 'Edit',
      name: 'Name',
      namePh: 'Enter name',
      namePhMax: 'Name (≤{n})',
      mode: 'Mode',
      modeDown: 'Left',
      modeUp: 'Since',
      date: 'Date',
      y: 'Yr',
      m: 'Mo',
      d: 'Day',
      calSolar: 'Solar',
      calLunar: 'Lunar',
      color: 'Color',
      showHome: 'On home',
      save: 'Save',
      confirm: 'Sure',
      del: 'Del',
      dayToday: 'Today',
      dayUp: '{n} days ago',
      dayLeft: '{n} days left',
      dayAgo: '{n} days ago',
      errNoName: 'Enter name',
      errDateRange: 'Date out of range',
      colorBlue: 'Ocean',
      colorMint: 'Mint',
      colorAmber: 'Amber',
      colorRose: 'Rose',
      colorViolet: 'Violet',
      colorGold: 'Gold'
    },
    purchase: {
      title: 'Get Pro',
      hint: 'Scan to buy Pro',
      tip: 'Redeem code by DM'
    },
    backup: {
      title: 'Backup',
      new: 'New backup',
      empty: 'No backups',
      items: ' items',
      restore: 'Restore',
      del: 'Delete',
      done: 'Saved',
      restored: 'Restored',
      delDone: 'Deleted'
    },
    donate: {
      title: 'Donate',
      wx: 'WeChat',
      ali: 'Alipay',
      afd: 'Afdian',
      tip: 'Scan to donate',
      thanks: 'Thank you'
    },
    redeem: {
      title: 'Code',
      idpre: 'ID last4',
      need: '18 digits required',
      fmt: 'Invalid code format',
      prod: 'Wrong app code',
      dev: 'Code bound to another device',
      used: 'Code already used here',
      save: 'Save failed, retry',
      perm: 'Lifetime',
      ok: 'Valid until',
      online: 'Verified online',
      netfail: 'Online check failed',
      offline: 'Not verified online',
      toast: 'Success'
    },
    activation: {
      title: 'Premium',
      statusHint: 'Current: Standard',
      buyTitle: 'Buy Code',
      buySub: 'Scan to pay'
    }
  },
  ja: {
    settings: {
      title: '設定',
      language: '言語',
      theme: 'テーマ',
      nickname: '名前',
      unset: '未設定',
      diag: '診断',
      open: 'オン',
      exit: '終了',
      close: 'オフ',
      clear: '全消去',
      clearConfirm: '消去確認',
      premium: '有料版',
      backup: '保管',
      donate: '支援',
      grpPerson: '個人',
      grpData: 'データ',
      grpAbout: '情報',
      exitApp: 'アプリ終了',
      exitConfirm: 'もう一度押す'
    },
    theme: {
      classic: 'ダーク',
      blue: 'ブルー',
      green: 'グリーン',
      red: 'コーラル',
      dark: 'ナイト',
      gray: 'グレー',
      purple: 'ムラサキ',
      light: 'ホワイト',
      warm: 'サンド',
      forest: 'モス',
      amber: 'アンバー'
    },
    nickname: {
      title: '名前',
      ph: '名前',
      save: '保存',
      saveFail: '失敗'
    },
    ime: {
      select: '選択'
    },
    input: {
      title: '名前',
      ph: '名前',
      save: '保存'
    },
    diag: {
      title: '診断情報',
      hint: '開発者に送信',
      ver: '版',
      model: '機種',
      screen: '画面',
      os: 'OS',
      dict: '辞書',
      lang: '言語',
      result: '結果',
      refresh: '更新',
      clear: '消去',
      unknown: '未検出',
      readFail: '読失敗',
      osFail: '読込失敗',
      dictUnit: '万',
      fail: '失敗',
      noRecord: 'なし',
      verdict: {
        ok: '可用',
        loadFail: '読込崩',
        open: '開',
        enterFail: '遷移崩',
        na: '未測'
      }
    },
    home: {
      title: '残り日数',
      ended: '終了',
      today: '今日',
      todayBig: '今日',
      emptyMain: '項目なし',
      emptySub: '下から追加',
      addBtn: '追加',
      setup: '設定',
      unitDay: '日',
      unitAgo: '日前',
      unitFuture: '日後',
      sortRecent: '日付順',
      sortName: '名前順',
      layoutHero: '大字',
      layoutList: '一覧'
    },
    edit: {
      titleAdd: '追加',
      titleEdit: '編集',
      name: '名前',
      namePh: '名前を入力',
      namePhMax: '名前（≤{n}字）',
      mode: 'モード',
      modeDown: '残り',
      modeUp: '経過',
      date: '日付',
      y: '年',
      m: '月',
      d: '日',
      calSolar: '西暦',
      calLunar: '旧暦',
      color: '色',
      showHome: '表示',
      save: '保存',
      confirm: '確認',
      del: '削除',
      dayToday: '今日',
      dayUp: '{n}日前',
      dayLeft: 'あと{n}日',
      dayAgo: '{n}日前',
      errNoName: '名前を入力',
      errDateRange: '範囲外の日付',
      colorBlue: '青',
      colorMint: '緑',
      colorAmber: '橙',
      colorRose: '桃',
      colorViolet: '紫',
      colorGold: '金'
    },
    purchase: {
      title: '有料版購入',
      hint: 'QRで有料版を購入',
      tip: 'DMのコードで有効化'
    },
    backup: {
      title: 'データ保管',
      new: '新規保管',
      empty: '保管なし',
      items: '件',
      restore: '復元',
      del: '削除',
      done: '保管済み',
      restored: '復元済み',
      delDone: '削除済み'
    },
    donate: {
      title: '支援',
      wx: 'WeChat',
      ali: 'Alipay',
      afd: 'Afdian',
      tip: 'QRで支援',
      thanks: 'ありがとう'
    },
    redeem: {
      title: 'コード',
      idpre: '端末下4桁',
      need: '18桁必要',
      fmt: 'コード形式が無効',
      prod: 'EvCountdownのコードではありません',
      dev: '別端末に紐付け済み',
      used: 'この端末で使用済み',
      save: '保存失敗、再試行',
      perm: '永久版',
      ok: '有効期限',
      online: 'オンライン確認済み',
      netfail: 'オンライン確認失敗',
      offline: 'オフライン確認なし',
      toast: '有効化成功'
    },
    activation: {
      title: 'プレミアム',
      statusHint: '現在：標準版',
      buyTitle: 'コード購入',
      buySub: 'スマホで支払う'
    }
  }
}

// 只按字面量取属性；模板侧绝不拼 key（动态 key 会崩，pit-20261115-190）
// 入参兼容完整 locale（ja-JP / zh-CN / en-US），只取主语言段
function getT(lang) {
  const k = String(lang || '').split('-')[0]
  return DICT[k] || DICT.zh
}

// 偏好优先于系统语言；读不到系统语言时落中文（defaults 恒中文）
// pref 同样是完整 locale（ja-JP / zh-CN），只取主语言段再查
function langFromPref(pref, sysLang) {
  const p = String(pref || '').split('-')[0]
  if (DICT[p]) return p
  const s = String(sysLang || '').toLowerCase()
  if (!s) return 'zh'
  if (s.indexOf('zh') === 0) return 'zh'
  if (s.indexOf('ja') === 0) return 'ja'
  return 'en'
}

// 先按偏好解析出主语言段（zh / en / ja），一次取系统语言供多处复用
function resolveLang(pref) {
  let sysLang = ''
  try {
    const c = require('@system.configuration')
    const loc = c.getLocale()
    if (loc && loc.language) sysLang = String(loc.language)
  } catch (e) {}
  return langFromPref(pref, sysLang)
}

// 各页统一入口：给偏好，返回该用的字典。页面只写一行 I18N.forPref(pref)
function forPref(pref) {
  return getT(resolveLang(pref))
}

// 自建 input-method 组件的语言键：cn / en / jp（组件内既有三态）
// 注意映射不是恒等——界面 'zh' 对应键盘 'cn'、界面 'ja' 对应键盘 'jp'。
function imeLangOf(pref) {
  const l = String(resolveLang(pref) || '')
  if (l.indexOf('ja') === 0) return 'jp'
  if (l.indexOf('en') === 0) return 'en'
  return 'cn'
}

module.exports = {
  DICT: DICT,
  getT: getT,
  langFromPref: langFromPref,
  resolveLang: resolveLang,
  forPref: forPref,
  imeLangOf: imeLangOf
}

/* ---- __settings_compat__ 设置页对齐 Ev课程表（2026-12-30）：补 st 词表 + LOCALES/readPref/writePref
   2026-12-30 二修：本产品原生词典只分 zh / en / ja 三支（zh-TW 原被归一成 zh），
   设置页/备份页需要四语（简体 / 繁體 / English / 日本語）精确切换，故在此做四语 locale 归一。 ---- */
var __ST = require("../data/settings-st.js")

/* 任意语言标签 → 四语规范 locale（zh-CN / zh-TW / en / ja-JP）；识别不了返回 '' */
function __normFull(tag) {
  var s = String(tag || '').toLowerCase()
  if (s === 'zh-tw' || s === 'zh_tw' || s === 'zh-hk' || s === 'zh-hant' || s.indexOf('zh-hant') === 0 || s.indexOf('zh-tw') === 0 || s.indexOf('zh-hk') === 0) return 'zh-TW'
  if (s.indexOf('zh') === 0) return 'zh-CN'
  if (s.indexOf('ja') === 0) return 'ja-JP'
  if (s.indexOf('en') === 0) return 'en'
  return ''
}

var __getTBase = getT
var __TW = null   // zh-TW 独立包装对象：与 DICT.zh 共用原生词条，但 st 不写回 DICT.zh，避免简体/繁體互相污染
getT = function (lang) {
  var d = __getTBase(lang)   // 主语言段已由 __getTBase 内部截取，四语标签都能落到 zh/en/ja 原生词典
  if (!d) return d
  var loc = __normFull(lang) || 'zh-CN'
  if (loc === 'zh-TW') {
    if (!__TW) {
      __TW = {}
      for (var k in d) __TW[k] = d[k]
      __TW.st = __ST.getSt('zh-TW')
    }
    return __TW
  }
  /* zh-CN / en / ja-JP 各自主语言只对应一种完整 locale，可安全挂在原词典对象上（保持旧 test 的引用相等） */
  if (!d.st) d.st = __ST.getSt(loc)
  return d
}
module.exports.getT = getT

/* 对外 resolveLang 返回四语完整 locale：设置页拿它直接查 st；其余页面经 getT 仍回落 zh/en/ja 原生词典 */
var __resolveBase = resolveLang
resolveLang = function (pref) {
  var p = String(pref || '')
  if (p !== '' && p !== 'auto') {
    var n = __normFull(p)
    if (n) return n
  }
  return __normFull(__resolveBase(pref)) || 'zh-CN'
}
module.exports.resolveLang = resolveLang

module.exports.LOCALES = ["auto", "zh-CN", "zh-TW", "en", "ja-JP"]
module.exports.readPref = function (cb) {
  try {
    require("@system.storage").get({
      key: "cd_locale",
      success: function (v) { if (typeof cb === "function") cb(v || "auto") },
      fail: function () { if (typeof cb === "function") cb("auto") }
    })
  } catch (e) { if (typeof cb === "function") cb("auto") }
}
module.exports.writePref = function (code, cb) {
  try {
    require("@system.storage").set({
      key: "cd_locale",
      value: code,
      success: function () { if (typeof cb === "function") cb() },
      fail: function () { if (typeof cb === "function") cb() }
    })
  } catch (e) { if (typeof cb === "function") cb() }
}
