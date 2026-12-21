/* 白雞跳跳 — 蜿蜒關卡地圖背景（由下往上爬的 S 型路線）。THEME: meadow 柔和粉彩草原。與「綠燈放行」共用同一套版型：390x1500、8 個節點、終點分岔成無盡模式與每日挑戰。 */
(function () {
  "use strict";
  var W = 390, H = 1500;
  var NODES = [[104, 1350], [286, 1232], [104, 1114], [286, 996], [104, 878], [286, 760], [104, 642], [286, 524]];
  var FORK = [195, 440];
  var LM = { endless: [108, 300], daily: [282, 300] };

  function roadPath() {
    var d = "M195 1432 C195 1396 104 1392 104 1350";
    for (var i = 0; i < NODES.length - 1; i++) {
      var a = NODES[i], b = NODES[i + 1], my = (a[1] + b[1]) / 2;
      d += " C" + a[0] + " " + my + " " + b[0] + " " + my + " " + b[0] + " " + b[1];
    }
    var a2 = NODES[7], my2 = (a2[1] + FORK[1]) / 2;
    d += " C" + a2[0] + " " + my2 + " " + FORK[0] + " " + my2 + " " + FORK[0] + " " + FORK[1];
    return d;
  }
  function branch(to) {
    var my = (FORK[1] + to[1]) / 2 + 8;
    return "M" + FORK[0] + " " + FORK[1] + " C" + FORK[0] + " " + my + " " + to[0] + " " + (to[1] + 60) + " " + to[0] + " " + (to[1] + 30);
  }
  function sh(x, y, rx, ry) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="#5a4636" opacity=".13"/>'; }

  function tree(x, y, s, blossom) {
    s = s || 1;
    var c1 = blossom ? "#f9c3d2" : "#8fd68a", c2 = blossom ? "#fbd6e0" : "#a9e3a0", c3 = blossom ? "#f6a9c0" : "#74c477";
    var o = '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' + sh(0, 2, 22, 7);
    o += '<rect x="-5" y="-30" width="10" height="32" rx="4" fill="#a97b55"/><rect x="-5" y="-30" width="4" height="32" rx="2" fill="#bf8f66"/>';
    o += '<circle cx="0" cy="-48" r="26" fill="' + c1 + '"/><circle cx="-16" cy="-38" r="16" fill="' + c3 + '"/><circle cx="17" cy="-40" r="15" fill="' + c1 + '"/><circle cx="-6" cy="-58" r="13" fill="' + c2 + '"/>';
    [[-10, -50], [9, -44], [2, -62], [-18, -36]].forEach(function (p) { o += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.6" fill="' + (blossom ? "#fff4f6" : "#fff0a8") + '"/>'; });
    return o + "</g>";
  }
  function bush(x, y, s, flowers) {
    s = s || 1;
    var o = '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' + sh(0, 2, 20, 5);
    o += '<ellipse cx="-10" cy="-8" rx="14" ry="11" fill="#86d08d"/><ellipse cx="9" cy="-9" rx="15" ry="12" fill="#9bdca0"/><ellipse cx="0" cy="-14" rx="12" ry="10" fill="#aee6b0"/>';
    if (flowers) [[-12, -12, "#f7a8c0"], [-2, -18, "#fff4d6"], [8, -14, "#f9d36b"], [14, -7, "#f7a8c0"], [-7, -5, "#fff"]].forEach(function (p) { o += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.8" fill="' + p[2] + '"/>'; });
    return o + "</g>";
  }
  function flowers(x, y, s) {
    s = s || 1;
    var o = '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">';
    [[0, 0, "#f7a8c0"], [11, -4, "#fff4d6"], [20, 2, "#f9d36b"], [6, 7, "#fff"], [16, 9, "#f7a8c0"], [-8, 5, "#cdb6f2"]].forEach(function (p) {
      o += '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + p[0] + '" y2="' + (p[1] + 9) + '" stroke="#6fbf7a" stroke-width="2" stroke-linecap="round"/>';
      o += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.4" fill="' + p[2] + '"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.7" fill="#f2b64e"/>';
    });
    return o + "</g>";
  }
  function house(x, y, s, roof) {
    s = s || 1; roof = roof || "#f7a8b8";
    var o = '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' + sh(2, 2, 40, 8);
    o += '<rect x="-30" y="-36" width="60" height="38" rx="6" fill="#fff6e4"/><rect x="-30" y="-36" width="60" height="6" rx="3" fill="#f3e3c4"/>';
    o += '<path d="M-38 -34 L0 -66 L38 -34 Z" fill="' + roof + '"/><path d="M-38 -34 L0 -66 L0 -34 Z" fill="#fff" opacity=".18"/>';
    o += '<rect x="-7" y="-22" width="14" height="24" rx="5" fill="#c98d62"/><circle cx="3" cy="-9" r="1.4" fill="#fff0c8"/>';
    o += '<rect x="-25" y="-26" width="12" height="12" rx="3" fill="#bfe5f5"/><rect x="13" y="-26" width="12" height="12" rx="3" fill="#bfe5f5"/>';
    o += '<rect x="14" y="-62" width="9" height="16" rx="2" fill="#e9c7a7"/>';
    return o + "</g>";
  }
  function fence(x, y, n, s) {
    s = s || 1;
    var o = '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">';
    o += '<rect x="-4" y="-14" width="' + (n * 16 + 8) + '" height="3.4" rx="1.7" fill="#e9d2ac"/><rect x="-4" y="-7" width="' + (n * 16 + 8) + '" height="3.4" rx="1.7" fill="#e9d2ac"/>';
    for (var i = 0; i <= n; i++) o += '<rect x="' + (i * 16 - 3) + '" y="-18" width="6" height="22" rx="3" fill="#f4e2c0"/>';
    return o + "</g>";
  }
  function cloud(x, y, s) {
    s = s || 1;
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')" opacity=".95"><ellipse cx="0" cy="0" rx="30" ry="13" fill="#fff"/><ellipse cx="-15" cy="-8" rx="17" ry="13" fill="#fff"/><ellipse cx="9" cy="-12" rx="19" ry="15" fill="#fff"/></g>';
  }
  function egg(x, y, s, c) {
    s = s || 1; c = c || "#fff6e4";
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' + sh(0, 3, 10, 3) + '<ellipse cx="0" cy="-9" rx="8" ry="10.5" fill="' + c + '" stroke="#f0dcc0" stroke-width="1.5"/><ellipse cx="-2.6" cy="-13" rx="2.2" ry="3.2" fill="#fff" opacity=".7"/></g>';
  }
  function pad(x, y, s) {
    s = s || 1;
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' + sh(0, 5, 22, 6) + '<ellipse cx="0" cy="2" rx="21" ry="8" fill="#e56f97"/><ellipse cx="0" cy="-2" rx="19" ry="7" fill="#f58fae"/><ellipse cx="0" cy="-4" rx="14" ry="4.6" fill="#ffc2d4"/><path d="M-6 -3 L0 -8 L6 -3" fill="none" stroke="#fff4dc" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>';
  }
  function goldEgg(x, y, s) {
    s = s || 1;
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')"><circle cx="0" cy="-10" r="16" fill="url(#glowG)"/><ellipse cx="0" cy="-10" rx="8" ry="10.5" fill="#ffd25a" stroke="#e6a92e" stroke-width="1.5"/><ellipse cx="-2.6" cy="-14" rx="2.2" ry="3.2" fill="#fff" opacity=".8"/></g>';
  }
  function stone(x, y, s) {
    s = s || 1;
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' + sh(0, 3, 15, 5) + '<ellipse cx="0" cy="-3" rx="13" ry="8" fill="#d8d3c6"/><ellipse cx="-2" cy="-6" rx="8" ry="4" fill="#ece8dc"/></g>';
  }
  function defs() {
    return '<defs>' +
      '<linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9ecf7"/><stop offset=".28" stop-color="#dcf3ea"/><stop offset=".5" stop-color="#c3ebcb"/><stop offset="1" stop-color="#a8dd9c"/></linearGradient>' +
      '<radialGradient id="glowG"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".85"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient>' +
      '</defs>';
  }
  function bg() {
    var o = '<rect width="' + W + '" height="' + H + '" fill="url(#skyG)"/>';
    // 草地色塊（柔和粉彩，由下往上漸淡）
    [[60, 1440, 150], [330, 1380, 140], [180, 1290, 170], [40, 1150, 120], [350, 1080, 130], [200, 980, 160], [30, 840, 110], [360, 780, 120], [190, 690, 150], [60, 560, 130], [340, 520, 120], [200, 420, 150], [40, 300, 130], [350, 280, 120]].forEach(function (p, i) {
      o += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + p[2] + '" ry="' + (p[2] * 0.5) + '" fill="' + (i % 2 ? "#b4e6a9" : "#c2edb4") + '" opacity=".7"/>';
    });
    // 天空區的遠山
    o += '<path d="M0 230 Q60 170 130 215 T270 200 T390 215 V280 H0Z" fill="#cdeee0" opacity=".9"/><path d="M0 250 Q80 200 170 240 T330 230 T390 240 V300 H0Z" fill="#bfe8d2" opacity=".95"/>';
    o += cloud(66, 74, 1.1) + cloud(300, 120, 0.9) + cloud(190, 40, 0.7) + cloud(348, 40, 0.6);
    [[40, 22], [120, 40], [300, 18], [350, 44], [230, 30], [80, 56]].forEach(function (p) { o += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.6" fill="#fff"/>'; });
    return o;
  }
  function deco() {
    var o = "";
    // 終點區（上方）
    o += tree(36, 200, 1.0, true) + tree(356, 204, 0.95, true) + house(352, 372, 0.9, "#f7a8b8") + bush(30, 392, 1.0, true) + flowers(300, 200, 1.0) + flowers(70, 190, 0.9) + bush(195, 188, 0.9, true) + egg(166, 360, 0.9) + egg(223, 352, 0.9, "#ffeab0");
    // 一路往下的兩側裝飾
    o += tree(44, 470, 1.15) + bush(342, 486, 1.0, true) + tree(352, 560, 1.05, true) + house(46, 560, 0.95, "#f6c98a") + flowers(190, 560, 1.0) + bush(66, 700, 1.0, true);
    o += pad(196, 700, 1.0) + tree(350, 690, 1.15) + fence(268, 640, 4, 1.0) + flowers(60, 804, 1.0) + tree(40, 786, 1.1, true) + bush(348, 850, 1.05) + house(344, 944, 0.9, "#f7a8b8") + stone(196, 880, 1.0);
    o += tree(42, 960, 1.15) + flowers(196, 1062, 1.0) + bush(46, 1030, 1.0, true) + tree(340, 1112, 1.05, true) + fence(30, 1180, 3, 1.0) + goldEgg(196, 1140, 1.0) + house(352, 1352, 0.85, "#f6c98a");
    o += tree(36, 1290, 1.2, true) + bush(200, 1346, 1.0, true) + flowers(300, 1370, 0.9) + tree(344, 1400, 1.1) + bush(50, 1420, 0.9, true) + egg(262, 1478, 1.0) + egg(128, 1484, 0.9, "#ffeab0") + flowers(58, 1470, 0.8);
    return o;
  }
  function buildSVG() {
    var o = '<svg class="mapsvg" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMin slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">';
    o += defs() + bg();
    var rp = roadPath(), b1 = branch(LM.endless), b2 = branch(LM.daily), all = [rp, b1, b2];
    function strokes(w, color, extra) { return all.map(function (d) { return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" ' + (extra || "") + "/>"; }).join(""); }
    // 踏石小徑：外框蜜桃、內側奶油、中間一顆顆圓踏石
    o += '<g transform="translate(0 7)">' + strokes(64, "#d9a98a", 'opacity=".42"') + "</g>";
    o += strokes(64, "#fbe3d2") + strokes(50, "#fff6e4");
    o += strokes(7, "#f4c6b4", 'stroke-dasharray="0.1 22" opacity=".95"');
    o += deco();
    o += '<g transform="translate(195 1450)"><ellipse cx="2" cy="4" rx="44" ry="7" fill="#5a4636" opacity=".15"/><rect x="-42" y="-16" width="84" height="24" rx="12" fill="#fff6e4" stroke="#f0cdb8" stroke-width="2"/><text x="0" y="1" font-size="13" font-weight="800" text-anchor="middle" fill="#8a6a4a">起　點</text></g>';
    return o + "</svg>";
  }
  window.LevelMap = { THEME: "meadow", W: W, H: H, NODES: NODES, LM: LM, buildSVG: buildSVG };
})();
