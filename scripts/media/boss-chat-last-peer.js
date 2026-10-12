// BOSS 直聘 · 对方最后一条聊天文案（函数体，无入参）
// 约定返回：{ title, text, url } 或 { ok:false, error }
// 适用：www.zhipin.com/web/chat/* 沟通对话页（需已打开具体会话）

function txt(el) {
  if (!el) return '';
  return String(el.innerText || el.textContent || '')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function firstText(selectors) {
  for (var i = 0; i < selectors.length; i++) {
    var el = document.querySelector(selectors[i]);
    var t = txt(el);
    if (t) return t;
  }
  return '';
}

function isBossHost() {
  try {
    return /(^|\.)zhipin\.com$/i.test(location.hostname);
  } catch (e) {
    return false;
  }
}

function isSelfMessage(node) {
  if (!node) return false;
  var cls = String(node.className || '');
  if (/item-myself|myself|msg-self|is-me|is-mine|message-self|from-me/i.test(cls)) {
    return true;
  }
  if (node.getAttribute) {
    var mine = node.getAttribute('data-mine') || node.getAttribute('data-self');
    if (mine === 'true' || mine === '1') return true;
  }
  // 气泡在右侧通常是自己
  try {
    var style = window.getComputedStyle(node);
    if (style && style.justifyContent === 'flex-end') return true;
  } catch (e) {}
  if (node.querySelector && node.querySelector('.item-myself, .msg-self, [class*="myself"]')) {
    return true;
  }
  return false;
}

function messageBody(node) {
  if (!node) return '';
  var body =
    txt(
      node.querySelector(
        '.text, .msg-text, .message-text, .message-content, .chat-text, .bubble .text, pre, p',
      ),
    ) || '';
  if (body) return body.replace(/\n+/g, '\n').trim();
  // 去掉时间/状态等噪音后再取整块
  var clone = node.cloneNode(true);
  if (clone.querySelectorAll) {
    clone
      .querySelectorAll(
        '.time, .msg-time, .status, .message-status, .read-status, img, svg, button, .avatar',
      )
      .forEach(function (el) {
        el.remove();
      });
  }
  return txt(clone).replace(/\n+/g, '\n').trim();
}

function collectMessageNodes() {
  var sels = [
    '.chat-message-list .message-item',
    '.chat-conversation .message-item',
    '.chat-content .message-item',
    '.message-list .message-item',
    '.chat-message-list li',
    '[class*="chat-message"] [class*="message-item"]',
    '[class*="message-item"]',
  ];
  for (var i = 0; i < sels.length; i++) {
    var nodes = document.querySelectorAll(sels[i]);
    if (nodes && nodes.length) {
      return Array.prototype.slice.call(nodes);
    }
  }
  return [];
}

function peerName() {
  return firstText([
    '.chat-user-info .name',
    '.base-info .name',
    '.geek-name',
    '.base-info-content .name',
    '.user-name',
    '.chat-top .name',
    '[class*="chat-opposite"] .name',
    '[class*="geek-name"]',
  ]);
}

if (!isBossHost()) {
  return {
    ok: false,
    error: '当前不是 zhipin.com，请打开 BOSS 直聘沟通页后再执行',
  };
}

var nodes = collectMessageNodes();
if (!nodes.length) {
  return {
    ok: false,
    error:
      '未找到聊天消息列表。请打开 www.zhipin.com 沟通页，并点进具体会话后再 @本脚本',
  };
}

var lastPeer = null;
var lastPeerText = '';
for (var i = nodes.length - 1; i >= 0; i--) {
  var n = nodes[i];
  if (isSelfMessage(n)) continue;
  var body = messageBody(n);
  if (!body || body.length < 1) continue;
  // 过滤纯系统提示（很短且像状态）
  if (/^(已读|未读|对方正在输入|撤回了一条消息)$/i.test(body)) continue;
  lastPeer = n;
  lastPeerText = body;
  break;
}

if (!lastPeerText) {
  return {
    ok: false,
    error:
      '会话里没有识别到「对方」消息（可能全是自己发的，或 DOM 结构变更）。请确认已打开对方有回复的会话。',
  };
}

var name = peerName();
var title = (name ? name + ' · ' : '') + '对方最后一条消息';
var text = lastPeerText;

return {
  title: title,
  text: text,
  url: location.href,
};
