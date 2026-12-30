/* 兼容适配层：Ev课程表标准激活页 ↔ 本产品本地授权（03 · Ev倒数日）
 * 授权存储键沿用本产品 data/auth.js（cd_auth / cd_used_redeem），不迁移、不串号。
 * 只做接口形状适配，界面与交互逻辑与 Ev课程表完全一致。
 */
var storage = require("@system.storage")
var auth = require("./auth.js")
var deviceUuid = require("../utils/device-uuid.js")

var PRODUCT_ID = auth.PRODUCT_ID
var HISTORY_KEY = "cd_act_history"
var MASTER_USAGE_KEY = "cd_master_usage"
var INSTALL_KEY = "cd_first_install"
var MASTER_CODE = { enabled: true, code: "202656183702", duration: 1, maxUsesPerDevice: 30 }
var DAY_MS = 86400000

function _stamp() {
  var d = new Date()
  function p(n) { return n < 10 ? "0" + n : "" + n }
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " +
    p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds())
}

function _readJson(key, fallback, cb) {
  storage.get({
    key: key,
    success: function (v) {
      if (!v) return cb(fallback)
      try {
        var o = typeof v === "string" ? JSON.parse(v) : v
        cb(o || fallback)
      } catch (e) { cb(fallback) }
    },
    fail: function () { cb(fallback) }
  })
}

function _writeJson(key, value, cb) {
  storage.set({
    key: key,
    value: JSON.stringify(value),
    success: function () { if (cb) cb(true) },
    fail: function () { if (cb) cb(false) }
  })
}

function _appendHistory(item, cb) {
  _readJson(HISTORY_KEY, [], function (list) {
    if (Object.prototype.toString.call(list) !== "[object Array]") list = []
    list.unshift({
      type: "激活",
      duration: item.duration,
      codeType: item.codeType || "standard",
      status: "成功",
      date: _stamp(),
      timestamp: Date.now()
    })
    if (list.length > 50) list = list.slice(0, 50)
    _writeJson(HISTORY_KEY, list, function () { if (cb) cb() })
  })
}

function _installTime(cb) {
  _readJson(INSTALL_KEY, 0, function (v) {
    var ts = Number(v) || 0
    if (ts) return cb(ts)
    ts = Date.now()
    _writeJson(INSTALL_KEY, ts, function () { cb(ts) })
  })
}

function toFullStatus(st, installTime) {
  var now = Date.now()
  var s = st || {}
  var valid = auth.isValid(s, now)
  var permanent = !!s.permanent
  var exp = s.expireAt ? Number(s.expireAt) : 0
  var isExpired = !valid && !!s.activated && exp > 0 && exp <= now
  var isExpiring = valid && !permanent && exp > 0 && (exp - now) < 7 * DAY_MS
  var expireText = ""
  if (!valid) expireText = isExpired ? "已过期" : "未激活"
  else if (permanent) expireText = "永久有效"
  else if (!exp) expireText = "有效期未知"
  else expireText = "剩余" + Math.max(1, Math.ceil((exp - now) / DAY_MS)) + "天"
  return {
    isActivated: valid,
    isPermanent: permanent,
    isExpired: isExpired,
    isExpiring: isExpiring,
    expireAt: s.expireAt || null,
    installTime: installTime || 0,
    activatedAt: s.activatedAt || 0,
    lastActivatedAt: s.activatedAt || 0,
    displayStatus: valid ? "高级版" : "标准版",
    text: valid ? "高级版" : "标准版",
    color: valid ? "green" : "gray",
    expireText: expireText,
    deviceId: s.deviceId || "",
    productId: PRODUCT_ID,
    code: s.code || ""
  }
}

function getFullStatus(cb) {
  auth.load(function (st) {
    _installTime(function (ts) { cb(toFullStatus(st, ts)) })
  })
}

function getHistory(cb) {
  _readJson(HISTORY_KEY, [], function (list) {
    cb(Object.prototype.toString.call(list) === "[object Array]" ? list : [])
  })
}

function loadUsedRedeemCodes(cb) { auth.loadUsed(cb) }
function saveUsedCode(code, cb) { if (cb) cb() }
function saveUsedRedeemCode(redeemCode, cb) { auth.markUsed(redeemCode, cb) }

function markActivatedV2(days, productId, activationCode, redeemCode, cb) {
  var pid = productId || PRODUCT_ID
  if (pid !== PRODUCT_ID) { if (cb) cb(false); return }
  var isMaster = String(activationCode || "") === MASTER_CODE.code
  if (isMaster) {
    auth.load(function (st) {
      var now = Date.now()
      var base = auth.isValid(st, now) && !st.permanent && st.expireAt ? Number(st.expireAt) : now
      var next = {
        activated: true,
        permanent: false,
        months: 0,
        expireAt: base + MASTER_CODE.duration * DAY_MS,
        code: activationCode,
        redeem: "",
        deviceId: st.deviceId || "",
        activatedAt: st.activatedAt || now,
        lastCheckAt: 0,
        lastCheckOk: false,
        lastCheckReason: ""
      }
      auth.save(next, function (ok) {
        if (ok) _appendHistory({ duration: MASTER_CODE.duration + "天", codeType: "master" }, function () {
          if (cb) cb(true)
        })
        else if (cb) cb(false)
      })
    })
    return
  }
  auth.getDeviceId(function (deviceId) {
    auth.redeem(activationCode, deviceId, function (res) {
      if (!res || !res.ok) { if (cb) cb(false); return }
      var label = res.permanent ? "永久" : (res.months + "个月")
      _appendHistory({ duration: label, codeType: res.permanent ? "permanent" : "standard" }, function () {
        if (cb) cb(true)
      })
    })
  })
}

function markActivated(days, activationCode, redeemCode, cb) {
  markActivatedV2(days, PRODUCT_ID, activationCode, redeemCode, cb)
}

function getMasterUsage(deviceId, cb) {
  _readJson(MASTER_USAGE_KEY, {}, function (all) {
    cb((all && all[deviceId]) || 0)
  })
}

function setMasterUsage(deviceId, count, cb) {
  _readJson(MASTER_USAGE_KEY, {}, function (all) {
    if (!all || typeof all !== "object") all = {}
    all[deviceId] = count
    _writeJson(MASTER_USAGE_KEY, all, cb)
  })
}

function verifyMasterCode(code, deviceId, cb) {
  if (code !== MASTER_CODE.code) return cb({ success: false, reason: "无效的激活码" })
  if (!MASTER_CODE.enabled) return cb({ success: false, reason: "万能码已禁用" })
  auth.load(function (st) {
    var now = Date.now()
    var valid = auth.isValid(st, now)
    if (valid) return cb({ success: false, reason: "万能码仅限已过期用户使用", blockReason: "not_expired" })
    getMasterUsage(deviceId, function (usage) {
      var maxUses = MASTER_CODE.maxUsesPerDevice
      if (usage >= maxUses) return cb({ success: false, reason: "使用次数已达上限", blockReason: "limit_reached" })
      setMasterUsage(deviceId, usage + 1, function () {
        cb({
          success: true,
          isMasterCode: true,
          duration: MASTER_CODE.duration,
          expireAt: now + MASTER_CODE.duration * DAY_MS,
          remainingUses: maxUses - usage - 1,
          message: "万能码激活成功"
        })
      })
    })
  })
}

module.exports = {
  getFullStatus: getFullStatus,
  markActivated: markActivated,
  markActivatedV2: markActivatedV2,
  getHistory: getHistory,
  verifyMasterCode: verifyMasterCode,
  loadUsedRedeemCodes: loadUsedRedeemCodes,
  saveUsedCode: saveUsedCode,
  saveUsedRedeemCode: saveUsedRedeemCode,
  getAuthData: function (cb) { auth.load(cb) }
}
