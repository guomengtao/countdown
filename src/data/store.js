/* 主题/会员读取兼容层：转发本产品 data/theme.js + data/auth.js，接口与 Ev课程表 store 对齐
   getTheme(cb) 回调形态 (themeObj, themeKey) 与课程表一致（2026-12-30 备份页/设置页对齐） */
var theme = require("./theme.js")
var auth = require("./auth.js")
var THEME_KEYS = Object.keys(theme.THEMES || {})
var DEFAULT_KEY = theme.DEFAULT_KEY || (theme.ORDER && theme.ORDER[0]) || THEME_KEYS[0] || "classic"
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
  }
}
