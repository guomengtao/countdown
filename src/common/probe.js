/**
 * 崩溃探针（crash probe）
 *
 * 为什么要有它：测试用户只装一次、只肯测一次，而且手里没有 logcat。
 * 手环上的崩溃表现是「页面闪一下 / 回桌面 / 应用重启」，用户描述不出来，
 * 我们也拿不到堆栈。所以在磁盘上留脚印，崩溃后回首页看脚印断在哪一级。
 *
 *   enter  离开上一页时写（本页还没开始渲染）
 *   shown  本页 onReady 写（模板渲染成功）
 *   acted  键盘回调第一次触发时写（组件活着、能收按键）
 *   done   用户勾完用例写
 *
 * 判读：
 *   有 enter 无 shown  → 进页即崩（模板/组件初始化炸了）
 *   有 shown 无 acted  → 页面能开，一按键盘就崩
 *   有 acted 无 done   → 键盘能用，用例没勾完
 *
 * 全部写在一个 storage key，避免多 key 异步竞争。
 */

const storage = require('@system.storage')

const KEY = 'cd_probe_log'
const MAX = 150
const ORDER = { enter: 1, shown: 2, armed: 3, acted: 4, done: 5 }

let log = []
let loaded = false

function load() {
  if (loaded) return
  loaded = true
  storage.get({
    key: KEY,
    success: function (data) {
      let old = []
      try {
        old = JSON.parse(data) || []
      } catch (e) {
        old = []
      }
      // load 回调可能晚于 mark，内存里已有的新条目拼在后面不丢
      log = old.concat(log)
      if (log.length > MAX) log = log.slice(log.length - MAX)
    },
    fail: function () {}
  })
}

function save() {
  storage.set({
    key: KEY,
    value: JSON.stringify(log),
    fail: function () {}
  })
}

function mark(page, stage, extra) {
  load()
  log.push({ p: page, s: stage, t: Date.now(), x: extra || '' })
  if (log.length > MAX) log = log.slice(log.length - MAX)
  save()
}

function reset() {
  log = []
  loaded = true
  save()
}

function raw() {
  load()
  return log.slice()
}

/** 每页取最高一级脚印 */
function summary() {
  load()
  const map = {}
  for (let i = 0; i < log.length; i++) {
    const it = log[i]
    const cur = map[it.p]
    if (!cur || (ORDER[it.s] || 0) > (ORDER[cur.s] || 0)) {
      map[it.p] = it
    }
  }
  const out = []
  for (const k in map) {
    out.push({ page: k, stage: map[k].s, time: map[k].t })
  }
  return out
}

/** stage → 词条 key（2026-11-27 多语言收尾：probe 层不再持有界面文案） */
/**
 * 判读（2026-11-01 修）：原先把 shown 直接读成"按键即崩"，但诊断页本身就没有键盘，
 * 被误判成崩溃页，会让用户以为到处都崩。现在按"是否真的尝试加载键盘"分开说。
 *
 * 2026-11-27：文案搬进 src/i18n/*.json 的 message.diag.verdict，本模块只返回稳定 key，
 * 宿主页按当前语言查表。ev-six 要求译文短，key 本身不含任何文案。
 */
const VERDICT_KEYS = {
  done: 'ok',
  acted: 'ok',
  armed: 'loadFail',
  shown: 'open',
  enter: 'enterFail'
}
function verdictKey(stage) {
  return VERDICT_KEYS[stage] || 'na'
}
// t 为 t.diag.verdict；不传时返回 key（老调用方不会渲染中文）
function verdict(stage, t) {
  const key = verdictKey(stage)
  return t ? (t[key] || key) : key
}

/** 一屏文本，给用户截图（t 为 t.diag，含 verdict 与 noRecord） */
function report(t) {
  const list = summary()
  const lines = []
  for (let i = 0; i < list.length; i++) {
    lines.push(list[i].page + '  ' + verdict(list[i].stage, t && t.verdict))
  }
  if (!lines.length) lines.push(t && t.noRecord ? t.noRecord : 'none')
  return lines
}

module.exports = {
  KEY: KEY,
  load: load,
  mark: mark,
  reset: reset,
  raw: raw,
  summary: summary,
  verdict: verdict,
  report: report
}
