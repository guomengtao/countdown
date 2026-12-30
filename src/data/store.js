/* 主题/会员/设置读取兼容层：转发 data/theme.js + data/auth.js，接口与 Ev课程表 store 对齐
   （2026-12-30 设置页/备份页对齐 Ev课程表标准） */
var theme = require("./theme.js")
var auth = require("./auth.js")
var storage = require("@system.storage")
var THEME_KEYS = Object.keys(theme.THEMES || {})
var DEFAULT_KEY = theme.DEFAULT_KEY || (theme.ORDER && theme.ORDER[0]) || THEME_KEYS[0] || "classic"
var NICK_KEY = "cd_nickname"
var WEEKEND_KEY = "cd_hide_weekend"

module.exports = {
  DEFAULT_THEME: (theme.THEMES && theme.THEMES[DEFAULT_KEY]) || {},
  THEMES: theme.THEMES,
  getTheme: function (callback) { theme.getTheme(callback) },
  setTheme: function (key, cb) {
    if (typeof theme.setTheme === "function") theme.setTheme(key, cb || function () {})
    else if (typeof cb === "function") cb()
  },
  isPremiumUnlocked: function (callback) {
    try {
      auth.load(function (st) { callback(!!(st && auth.isValid(st, Date.now()))) })
    } catch (e) { callback(false) }
  },
  getAvailableThemes: function () {
    var out = []
    var order = (theme.ORDER && theme.ORDER.length) ? theme.ORDER : THEME_KEYS
    for (var i = 0; i < order.length; i++) {
      var k = order[i]
      var t = theme.THEMES && theme.THEMES[k]
      if (!t) continue
      out.push({ key: k, name: t.name, icon: t.icon || "●", accent: t.accent, bg: t.bg, card: t.card })
    }
    return out
  },
  getHideWeekend: function (callback) {
    try {
      storage.get({
        key: WEEKEND_KEY,
        success: function (v) {
          var off = (v === false || v === "false" || v === 0 || v === "0")
          callback(!off)
        },
        fail: function () { callback(true) }
      })
    } catch (e) { callback(true) }
  },
  setHideWeekend: function (hide) {
    try {
      storage.set({ key: WEEKEND_KEY, value: hide ? "true" : "false", success: function () {} })
    } catch (e) {}
  }
}
