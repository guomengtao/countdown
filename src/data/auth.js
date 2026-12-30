/* Ev单词卡 本地授权存储（2026-12-30 高级版 03）
   存储键：
   - cd_auth：当前激活状态 { activated, permanent, months, expireAt, code, redeem, deviceId, activatedAt, lastCheckAt, lastCheckOk, lastCheckReason }
   - cd_used_redeem：本机已用过的兑换码数组（防同码重复激活）
   规则与 evbox/data/auth-store.js 同口径：18 位码离线解密校验（产品 05 + 设备后 4 位 + 兑换码未用过），
   服务端联网核验只做对账，连不上不阻塞本地激活。 */

var storage = require('@system.storage')
var crypto = require('../lib/crypto.js')
var deviceUuid = require('../utils/device-uuid.js')

var AUTH_KEY = 'cd_auth'
var USED_KEY = 'cd_used_redeem'
var PRODUCT_ID = '03'

function defaultState() {
  return {
    activated: false,
    permanent: false,
    months: 0,
    expireAt: null,
    code: '',
    redeem: '',
    deviceId: '',
    activatedAt: null,
    lastCheckAt: 0,
    lastCheckOk: false,
    lastCheckReason: ''
  }
}

function load(cb) {
  storage.get({
    key: AUTH_KEY,
    success: function (data) {
      var st = defaultState()
      if (data) {
        try {
          var obj = typeof data === 'string' ? JSON.parse(data) : data
          if (obj && typeof obj === 'object') {
            for (var k in st) {
              if (obj[k] !== undefined && obj[k] !== null) st[k] = obj[k]
            }
          }
        } catch (e) {}
      }
      cb(st)
    },
    fail: function () {
      cb(defaultState())
    }
  })
}

function save(st, cb) {
  storage.set({
    key: AUTH_KEY,
    value: JSON.stringify(st),
    success: function () { if (cb) cb(true) },
    fail: function () { if (cb) cb(false) }
  })
}

function loadUsed(cb) {
  storage.get({
    key: USED_KEY,
    success: function (data) {
      var list = []
      if (data) {
        try {
          var obj = typeof data === 'string' ? JSON.parse(data) : data
          if (Object.prototype.toString.call(obj) === '[object Array]') list = obj
        } catch (e) {}
      }
      cb(list)
    },
    fail: function () { cb([]) }
  })
}

function markUsed(redeemCode, cb) {
  loadUsed(function (list) {
    if (list.indexOf(redeemCode) === -1) list.push(redeemCode)
    storage.set({ key: USED_KEY, value: JSON.stringify(list), success: function () { if (cb) cb() }, fail: function () { if (cb) cb() } })
  })
}

/* 是否有效：已激活，且未过期（永久或 expireAt 在未来） */
function isValid(st, now) {
  if (!st || !st.activated) return false
  if (st.permanent) return true
  if (!st.expireAt) return true
  return Number(st.expireAt) > (now || Date.now())
}

/* 设备号：@system.device getDeviceId，失败回退本地 uuid（与 evbox 同口径） */
function getDeviceId(cb) {
  try {
    var device = require('@system.device')
    device.getDeviceId({
      success: function (data) {
        var raw = data && data.deviceId ? String(data.deviceId) : ''
        if (!raw || raw === 'NA' || raw === 'unknown' || raw === 'null') {
          deviceUuid.getLocalDeviceId(cb)
        } else {
          cb(raw)
        }
      },
      fail: function () { deviceUuid.getLocalDeviceId(cb) }
    })
  } catch (e) {
    deviceUuid.getLocalDeviceId(cb)
  }
}

/* 离线校验兑换码。cb({ ok, reason, dec })
   reason：format | product | device | used | savefail */
function redeem(code, deviceId, cb) {
  var c = String(code || '').replace(/\s/g, '')
  if (!/^\d{18}$/.test(c)) return cb({ ok: false, reason: 'format' })
  var dec = crypto.decryptActivationCode(c)
  if (!dec || !dec.valid) return cb({ ok: false, reason: 'format', dec: dec })
  if (String(dec.productIdIndex) !== PRODUCT_ID) return cb({ ok: false, reason: 'product', dec: dec })
  var last4 = String(deviceId || '').slice(-4)
  if (!last4 || String(dec.deviceId).toUpperCase() !== last4.toUpperCase()) {
    return cb({ ok: false, reason: 'device', dec: dec, last4: last4 })
  }
  loadUsed(function (used) {
    if (used.indexOf(dec.redeemCode) !== -1) return cb({ ok: false, reason: 'used', dec: dec })
    var months = parseInt(dec.months, 10) || 0
    var isPermanent = months === 99
    var now = Date.now()
    load(function (st) {
      // 已是高级版且未过期：再叠一个码时，从较晚的到期时间续期
      var base = isValid(st, now) && !st.permanent && months !== 99 ? Number(st.expireAt) : now
      var expireAt = isPermanent ? null : base + months * 30 * 24 * 60 * 60 * 1000
      var next = {
        activated: true,
        permanent: st.permanent || isPermanent,
        months: months,
        expireAt: st.permanent || isPermanent ? null : expireAt,
        code: c,
        redeem: dec.redeemCode,
        deviceId: String(deviceId || ''),
        activatedAt: now,
        lastCheckAt: 0,
        lastCheckOk: false,
        lastCheckReason: ''
      }
      markUsed(dec.redeemCode, function () {
        save(next, function (ok) {
          if (!ok) return cb({ ok: false, reason: 'savefail', dec: dec })
          cb({ ok: true, dec: dec, months: months, permanent: isPermanent, expireAt: next.expireAt, state: next })
        })
      })
    })
  })
}

/* 联网核验结果对账：服务端明确说无效（not_found/device_mismatch/product_mismatch/invalid_format）→ 降级为未激活；
   服务端确认有效 → 刷新 lastCheckAt/lastCheckOk；网络失败/接口异常 → 保留本地状态，仅标 lastCheckOk=false。 */
function reconcile(st, result, cb) {
  var now = Date.now()
  var next = {}
  for (var k in st) next[k] = st[k]
  next.lastCheckAt = now
  if (result && result.reached) {
    if (result.reason === 'not_found' || result.reason === 'device_mismatch' || result.reason === 'product_mismatch' || result.reason === 'invalid_format') {
      next.lastCheckOk = false
      next.lastCheckReason = result.reason
      next.activated = false
    } else if (result.reason === 'expired') {
      next.lastCheckOk = false
      next.lastCheckReason = 'expired'
    } else if (result.valid) {
      next.lastCheckOk = true
      next.lastCheckReason = ''
      next.activated = true
    } else {
      next.lastCheckOk = false
      next.lastCheckReason = result.reason || ''
    }
  } else {
    next.lastCheckOk = false
    next.lastCheckReason = 'offline'
  }
  save(next, function () { cb(next) })
}

module.exports = {
  PRODUCT_ID: PRODUCT_ID,
  defaultState: defaultState,
  load: load,
  save: save,
  loadUsed: loadUsed,
  isValid: isValid,
  getDeviceId: getDeviceId,
  redeem: redeem,
  reconcile: reconcile
}
