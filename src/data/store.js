/* 主题读取兼容层：转发本产品 data/theme.js，接口与 Ev课程表 store.getTheme 一致 */
var theme = require("./theme.js")
module.exports = {
  getTheme: function (callback) { theme.getTheme(callback) },
  THEMES: theme.THEMES
}
