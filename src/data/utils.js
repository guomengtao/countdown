/* 通用工具：退出应用（接口对齐 Ev课程表 data/utils.js） */
function exitApp() {
  var app = null
  try {
    app = require("@system.app")
  } catch (e) {
    return false
  }
  if (!app) return false
  var methods = ["exit", "terminate", "finish"]
  for (var i = 0; i < methods.length; i++) {
    var name = methods[i]
    if (typeof app[name] === "function") {
      try {
        app[name]()
        return true
      } catch (e) {}
    }
  }
  return false
}
module.exports = { exitApp: exitApp }
