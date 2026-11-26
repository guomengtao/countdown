// ===== 倒数日统一数据层（版本化迁移 + 共享读写） =====
// 历史问题：旧实现直接读写裸数组 JSON（key="countdownDays"），无版本、无 id、无迁移；
// 且首页/管理页各写一套解析逻辑。现收敛为单一模块：新增/编辑/删除/开关/排序/清空
// 全部经本模块读写 v2 版本化对象 { version:2, items:[{id,title,date,enabled}] }。
// 只允许走 v2 键；读到旧 v1 键时自动迁移并归档，保证旧数据平滑升级。

var storage = require("@system.storage")

// v3（2026-11-15）：与 EvBox 倒数日并轨 —— 新增 repeat / pinnedHome 两个字段，
// 存档结构与 EvBox 完全一致，三处（Ev倒数日 / EvBox / Ev课程表）共用同一份模型。
// v2 与更早的裸数组键一律保留不删：回滚安全，旧版本误读也不会看到空列表。
var KEY = "countdownDays.v3"
var V2_KEY = "countdownDays.v2"
var OLD_KEY = "countdownDays"

// 重复：只改「算哪一天」，不改落盘的 date（date 永远是首次登记的公历日）
var REPEAT_NONE = "none"
var REPEAT_WEEKLY = "weekly"
var REPEAT_MONTHLY = "monthly"
var REPEAT_YEARLY = "yearly"

var REPEAT_ORDER = [REPEAT_NONE, REPEAT_WEEKLY, REPEAT_MONTHLY, REPEAT_YEARLY]
var REPEAT_LABELS = {
  none: "不重复",
  weekly: "每周",
  monthly: "每月",
  yearly: "每年"
}

var seq = 0

// ===== 颜色：倒数日色块的唯一来源 =====
// 为什么固定 6 个而不是自由取色：手环只有一列卡片、屏宽 192，色相一多就互相吃掉
// 区分度；6 个足够表达分类（生日/节日/考试/出行/缴费/纪念），且每个都在深色与
// 浅色主题下经过 adaptColor() 校正，保证当天数文字级别仍然清晰。
// hex 取中间调：偏浅在浅色主题糊、偏深在深色主题糊，两头都留了可调空间。
var COLORS = [
  { id: "blue", name: "海蓝", hex: "#4aa3d8" },
  { id: "mint", name: "薄荷", hex: "#3aa87a" },
  { id: "amber", name: "暖橙", hex: "#e0894a" },
  { id: "rose", name: "玫瑰", hex: "#dd6a94" },
  { id: "violet", name: "紫罗", hex: "#9179d6" },
  { id: "gold", name: "金黄", hex: "#c9a13c" }
]

// 未选色时回落主题强调色（与改动前视觉一致，旧数据不会突然变色）
var DEFAULT_COLOR = "#7ec8e3"

function dlog() {
  // 发布态关闭日志，避免手环上字符串拼接开销
}

// ---- 颜色工具 ----
// 自写两位 hex 解析，不用 parseInt(radix)：与 lunar.js 同口径，精简引擎上更保险
function hex2(s, i) {
  var hi = s.charCodeAt(i)
  var lo = s.charCodeAt(i + 1)
  hi = hi < 58 ? hi - 48 : hi - 87
  lo = lo < 58 ? lo - 48 : lo - 87
  return hi * 16 + lo
}

function rgbOf(hex) {
  var s = String(hex || "").replace("#", "")
  if (s.length !== 6) return null
  return { r: hex2(s, 0), g: hex2(s, 2), b: hex2(s, 4) }
}

// 只接受调色板内的值：手输/旧数据/被改过的存储一律回落默认色
function normalizeColor(hex) {
  var s = String(hex || "").toLowerCase()
  for (var i = 0; i < COLORS.length; i++) {
    if (COLORS[i].hex.toLowerCase() === s) return COLORS[i].hex
  }
  return ""
}

function colorOf(item) {
  return normalizeColor(item && item.color) || DEFAULT_COLOR
}

// 色块底色（低透明度）：叠在页面底色上，深浅主题都只留一层薄色
function tintColor(hex, alpha) {
  var c = rgbOf(hex) || rgbOf(DEFAULT_COLOR)
  return "rgba(" + c.r + "," + c.g + "," + c.b + "," + alpha + ")"
}

// 文字/进度条用色：深色主题往白提亮、浅色主题往黑压暗，
// 让「金黄」「海蓝」这类中间调在两种主题下都能当正文色用
function adaptColor(hex, isLight) {
  var c = rgbOf(hex) || rgbOf(DEFAULT_COLOR)
  var t = 0.32
  var target = isLight ? 0 : 255
  var r = Math.round(c.r + (target - c.r) * t)
  var g = Math.round(c.g + (target - c.g) * t)
  var b = Math.round(c.b + (target - c.b) * t)
  return "rgb(" + r + "," + g + "," + b + ")"
}

function newId() {
  seq = seq + 1
  return "cd-" + Date.now() + "-" + Math.floor(Math.random() * 10000) + "-" + seq
}

// ===== 新装机演示数据 =====
// 为什么内置一条：全新安装打开倒数日是「暂无倒数日」一片空白，用户不知道这栏目
// 能干什么，也不会去点「+ 添加」试。演示条目必须一条就把卖点讲完，所以选
// 「农历生日」—— 它同时展示三件事：农历录入、卡片上的农历行回显、颜色色块。
//
// 这里只放「农历八月初八」预先换算好的公历表（2026-2040，lunardate 算出），
// 不引入 lunar.js：为一条演示数据让 countdown.js 背上 5.5KB 农历表，
// 会把首页日程面板的 jsc 一起拖大，代价和收益完全不成比例。
var DEMO_LUNAR_TEXT = "八月初八"
var DEMO_LUNAR_SOLAR = [
  "2026-09-18", "2027-09-08", "2028-09-26", "2029-09-15", "2030-09-05",
  "2031-09-24", "2032-09-12", "2033-09-01", "2034-09-20", "2035-09-09",
  "2036-09-27", "2037-09-17", "2038-09-06", "2039-09-25", "2040-09-13"
]

// 取「今天之后最近的八月初八」；表用尽则取最后一条（至少不会变成已过期的负数）
function demoLunarDate() {
  var today = todayStartMs()
  for (var i = 0; i < DEMO_LUNAR_SOLAR.length; i++) {
    var t = parseDate(DEMO_LUNAR_SOLAR[i])
    if (t && t.getTime() >= today) return DEMO_LUNAR_SOLAR[i]
  }
  return DEMO_LUNAR_SOLAR[DEMO_LUNAR_SOLAR.length - 1]
}

// 高考固定在 6 月 7 日，取「今天之后最近的一个」——写死年份的演示数据第二年就过期了
function demoGaokaoDate() {
  var today = todayStartMs()
  var y = new Date().getFullYear()
  for (var i = 0; i < 20; i++) {
    var s = (y + i) + "-06-07"
    var d = parseDate(s)
    if (d && d.getTime() >= today) return s
  }
  return (y + 20) + "-06-07"
}

// 相对今天偏移 offsetDays 的日期串（负数=过去）；演示数据只用它算起点，不参与展示
function offsetDateStr(offsetDays) {
  var d = new Date(todayStartMs() + offsetDays * 86400000)
  var m = d.getMonth() + 1
  var dd = d.getDate()
  return d.getFullYear() + "-" + (m < 10 ? "0" + m : m) + "-" + (dd < 10 ? "0" + dd : dd)
}

// 演示数据：3 条，一条只讲一件事，且都贴着学生的真实场景——
//   高考冲刺 → 未来目标（倒数 + 进度条）
//   背单词   → 已经坚持了多少天（正计时，文案落在「N 天前」）
//   我的生日 → 农历录入与卡片上的农历行回显
// 为什么不是 1 条：单看一条分不出「倒数 / 正计时」两种模式的区别，
// 也看不出多条并排时标题、数字、单位三列的排版会不会打架。
// 为什么不是 5 条以上：192 屏一屏只放得下 3 条，Demo 撑出滚动条反而像数据没清干净。
//
// ⚠️ 标题一律控制在 4 个汉字以内：卡片内标题列只有 96px，
// 实测 5 字（如「高考倒计时」）会折成两行、把卡片撑高。
// 这是版式现状（不是本函数能修的），演示数据不该撞上去。
function demoItems() {
  var today = todayStartMs()
  return [
    normalizeItem({
      id: "cd-demo-gaokao",
      title: "高考冲刺",
      date: demoGaokaoDate(),
      color: "#e0894a",
      enabled: true,
      mode: "down",
      // 备考起点取「今天往前 90 天」：进度条一开始就有一小段，
      // 既不贴满（假），也不是空的（看不出这是进度条）
      createdAt: today - 90 * 86400000
    }),
    normalizeItem({
      id: "cd-demo-words",
      title: "背单词",
      date: offsetDateStr(-100),
      color: "#3aa87a",
      enabled: true,
      mode: "up",
      // 起点与 createdAt 同日：正计时条目进度条本来就该满（坚持到今天的完整跨度）
      createdAt: today - 100 * 86400000
    }),
    normalizeItem({
      id: "cd-demo-birthday",
      title: "我的生日",
      date: demoLunarDate(),
      cal: "lunar",
      lunarText: DEMO_LUNAR_TEXT,
      color: "#dd6a94",
      enabled: true,
      createdAt: Date.now()
    })
  ]
}

function emptyObject() {
  return { version: 3, items: [] }
}

// 归一化单条：保证 id/title/date/enabled 字段齐全且类型安全
function normalizeItem(it) {
  var o = {}
  o.id = (it && it.id) ? String(it.id) : newId()
  o.title = (it && it.title) ? String(it.title) : ""
  o.date = (it && it.date && /^\d{4}-\d{2}-\d{2}$/.test(String(it.date))) ? String(it.date) : "2030-01-01"
  o.enabled = (it && it.enabled !== undefined && it.enabled !== null) ? !!it.enabled : true
  // 计时方向（2026-11-02 新增）：down = 倒数（目标在未来，显示「还有 N 天」）
  //                          up   = 正计时（起点在过去，显示「已经 N 天」）
  // 老数据没有这个字段 → 一律 down，语义与升级前完全一致，不需要迁移。
  o.mode = (it && it.mode === "up") ? "up" : "down"
  // 重复（2026-11-15 与 EvBox 并轨）：只影响「下一次算哪一天」，不改落盘 date。
  // 老数据没有这个字段 → none，语义与升级前完全一致。
  o.repeat = (it && REPEAT_LABELS[it.repeat]) ? it.repeat : REPEAT_NONE
  // 钉到首页大数字（EvBox 独有语义，此处仅保留字段；互斥由 setPinned 保证）
  o.pinnedHome = (it && it.pinnedHome === true)
  // 进度口径：createdAt 存在则保留，否则按「目标日 − 90 天」回填（兼容 v1 迁移/旧数据）
  o.createdAt = (it && it.createdAt && isFinite(Number(it.createdAt))) ? Number(it.createdAt) : backfillCreatedAt(o.date)
  // 输入时用的日历：只影响卡片上要不要多显示一行农历，落盘 date 永远是公历
  o.cal = (it && it.cal === "lunar") ? "lunar" : "solar"
  // 农历文案是保存那一刻的快照（如「八月十五」）。不在展示页现算，
  // 是为了让倒数日列表页不必背 5.5KB 的农历表 —— 日期只会在编辑页改，
  // 那里本来就有 lunar.js，改完顺手刷新快照，不会漂移。
  o.lunarText = (o.cal === "lunar" && it && it.lunarText) ? String(it.lunarText) : ""
  o.color = normalizeColor(it && it.color)
  return o
}

// 无 createdAt 的旧数据回填起点：目标日前 90 天。目标过近/非法则用当前时间
function backfillCreatedAt(dateStr) {
  var target = parseDate(dateStr)
  if (!target) return Date.now()
  target.setHours(0, 0, 0, 0)
  var ms = target.getTime() - 90 * 86400000
  return ms > 0 ? ms : Date.now()
}

// 状态派生：today(0) / active(>0 进行中) / done(<0 已结束)
function statusOf(it) {
  var d = it.daysLeft
  if (d === undefined || d === null) d = computeItem(it.date)
  if (d < 0) return "done"
  if (d === 0) return "today"
  return "active"
}

// 进度 0..1：从 createdAt 走到目标日的完成比例（done 自然趋近 1）
// 重复条目（每周/每月/每年）返回 -1 = 不画进度条：base date 可能是几年前的一天，
// 拿它当终点会算出恒 100% 的假进度，而每轮起点本身没有语义（生日没有「从哪天开始等」）。
function progressOf(it) {
  if (it && it.repeat && it.repeat !== REPEAT_NONE) return -1
  var target = parseDate(it.date)
  if (!target) return 0
  target.setHours(0, 0, 0, 0)
  var start = (it.createdAt && isFinite(it.createdAt)) ? it.createdAt : backfillCreatedAt(it.date)
  var total = target.getTime() - start
  if (total <= 0) return 1
  var elapsed = todayStartMs() - start
  if (elapsed <= 0) return 0
  var p = elapsed / total
  return p > 1 ? 1 : p
}

// 分组排序：进行中(含今天)在前，已结束在后；组内按 mode（recent/name）
// 一个条目算不算「进行中」：正计时（mode=up）永远算，倒数看 daysLeft >= 0
function isActive(it) {
  return (it.mode === "up") ? true : (it.daysLeft >= 0)
}

function sortForDisplay(list, mode) {
  list.sort(function(a, b) {
    var gA = isActive(a) ? 0 : 1
    var gB = isActive(b) ? 0 : 1
    if (gA !== gB) return gA - gB
    if (mode !== "name") {
      // 正计时按「已过天数」、倒数按「还剩天数」，两组都取绝对值比较
      var rA = Math.abs(a.daysLeft)
      var rB = Math.abs(b.daysLeft)
      if (rA !== rB) return rA - rB
      return 0
    }
    var c = (a.title || "").localeCompare(b.title || "")
    if (c !== 0) return c
    return 0
  })
}

function todayStartMs() {
  var t = new Date()
  t.setHours(0, 0, 0, 0)
  return t.getTime()
}

// 手动 split 解析日期，避免 new Date(string) 在部分环境的解析漂移问题
function parseDate(dateStr) {
  var p = String(dateStr || "").split("-")
  if (p.length < 3) return null
  var y = parseInt(p[0], 10)
  var m = parseInt(p[1], 10)
  var d = parseInt(p[2], 10)
  if (isNaN(y) || isNaN(m) || isNaN(d)) return null
  return new Date(y, m - 1, d)
}

// 计算单条剩余天数（今天 = 0 天）
function computeItem(dateStr) {
  var target = parseDate(dateStr)
  if (!target) return 0
  target.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - todayStartMs()) / 86400000)
}

// 为列表逐条附上 daysLeft / dateDisplay（仅计算，不落盘）
function recompute(list) {
  var today = todayStartMs()
  for (var i = 0; i < list.length; i++) {
    var it = list[i]
    var target = parseDate(it.date)
    var d = target ? Math.round((target.getTime() - today) / 86400000) : 0
    it.daysLeft = d
    it.dateDisplay = it.date || ""
  }
}

// 排序：按与今天的天数差绝对值升序（同日按日期升序）
function sortByAbsDays(list) {
  list.sort(function(a, b) {
    var da = Math.abs(a.daysLeft)
    var db = Math.abs(b.daysLeft)
    if (da !== db) return da - db
    return (a.date || "").localeCompare(b.date || "")
  })
}

// 排序：按标题拼音序
function sortByTitle(list) {
  list.sort(function(a, b) {
    return (a.title || "").localeCompare(b.title || "")
  })
}

// 读取：优先 v2；无 v2 或 v2 无有效数据时，回落读旧 v1 键并迁移归档
function load(cb) {
  // 全新安装：种一条演示数据并落盘，回调用 source:"demo" 标记。
  // 必须先写进存储再回调，否则下一次 load 又会重复种一遍。
  function freshInstall() {
    var items = demoItems()
    var seed = emptyObject()
    seed.items = items
    storage.set({
      key: KEY,
      value: JSON.stringify(seed),
      success: function() {
        cb({ version: 3, items: items, source: "demo" })
      },
      fail: function() {
        cb({ version: 3, items: items, source: "demo" })
      }
    })
  }

  // 读旧 v1 并迁移到 v2（归档删除旧键）
  function migrateOld() {
    storage.get({
      key: OLD_KEY,
      success: function(oldData) {
        var items = []
        var hadOld = false
        if (oldData) {
          try {
            var arr = JSON.parse(oldData)
            items = (Array.isArray(arr) ? arr : []).map(normalizeItem)
            hadOld = true
          } catch (e2) {
            items = []
          }
        }
        // 键不存在时 Vela 的 storage.get 可能回调 success("") 而不是 fail()，
        // 所以判据放在「值是否为空」上，而不是放在回调分支上。
        // hadOld 为假 = 这台机器从来没有过倒数日数据 = 全新安装 → 种演示。
        // 用户自己清空全部时写的是 {items: []}（键存在、值非空），走不到这里。
        if (!hadOld && items.length === 0) {
          freshInstall()
          return
        }
        var obj = emptyObject()
        obj.items = items
        storage.set({
          key: KEY,
          value: JSON.stringify(obj),
          success: function() {
            storage.delete({
              key: OLD_KEY,
              success: function() {
                cb({ version: 3, items: items, source: "v1migrated" })
              },
              fail: function() {
                cb({ version: 3, items: items, source: "v1migrated" })
              }
            })
          },
          fail: function() {
            cb({ version: 3, items: items, source: "v1migrated" })
          }
        })
      },
      fail: function() {
        freshInstall()
      }
    })
  }
  // 读 v2 并升级到 v3：旧键保留不删（回滚安全），写 v3 后再回调
  function migrateV2() {
    storage.get({
      key: V2_KEY,
      success: function(data) {
        if (data) {
          var items = []
          try {
            var obj2 = JSON.parse(data)
            items = Array.isArray(obj2.items) ? obj2.items.map(normalizeItem) : []
          } catch (e3) {
            items = []
          }
          var up = emptyObject()
          up.items = items
          storage.set({
            key: KEY,
            value: JSON.stringify(up),
            success: function() {
              cb({ version: 3, items: items, source: "v2migrated" })
            },
            fail: function() {
              cb({ version: 3, items: items, source: "v2migrated" })
            }
          })
          return
        }
        migrateOld()
      },
      fail: function() {
        migrateOld()
      }
    })
  }

  storage.get({
    key: KEY,
    success: function(data) {
      if (data) {
        try {
          var obj = JSON.parse(data)
          var items = Array.isArray(obj.items) ? obj.items.map(normalizeItem) : []
          cb({ version: 3, items: items, source: "v3" })
          return
        } catch (e) {
          dlog(e)
        }
      }
      migrateV2()
    },
    fail: function() {
      migrateV2()
    }
  })
}

// 写入（落 v3 键；done 里统一回调，成功/失败都放行以免卡界面）
function save(items, cb) {
  var obj = emptyObject()
  obj.items = items
  storage.set({
    key: KEY,
    value: JSON.stringify(obj),
    success: function() {
      if (cb) cb()
    },
    fail: function() {
      if (cb) cb()
    }
  })
}

// 按 id 定位条目下标；找不到返回 -1。
// 存在理由：列表落盘后会按剩余天数重排，任何基于数组下标的延迟操作
// （二次确认删除、3 秒窗口内的编辑）都会指向错误条目。
function findIndexById(items, id) {
  if (!items || !items.length) return -1
  var target = String(id)
  for (var i = 0; i < items.length; i++) {
    if (String(items[i].id) === target) return i
  }
  return -1
}

// 按 id 存在则更新、不存在则追加，返回新数组（不原地改）
function upsert(items, item) {
  var list = (items || []).slice()
  var idx = findIndexById(list, item && item.id)
  if (idx >= 0) {
    list[idx] = item
  } else {
    list.push(item)
  }
  return list
}

module.exports = {
  isActive: isActive,
  V3_KEY: KEY,
  V2_KEY: V2_KEY,
  OLD_KEY: OLD_KEY,
  COLORS: COLORS,
  DEFAULT_COLOR: DEFAULT_COLOR,
  normalizeColor: normalizeColor,
  colorOf: colorOf,
  tintColor: tintColor,
  adaptColor: adaptColor,
  findIndexById: findIndexById,
  upsert: upsert,
  newId: newId,
  load: load,
  save: save,
  recompute: recompute,
  sortByAbsDays: sortByAbsDays,
  sortByTitle: sortByTitle,
  sortForDisplay: sortForDisplay,
  statusOf: statusOf,
  progressOf: progressOf,
  computeItem: computeItem
}