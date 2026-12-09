(function () {
  "use strict";
  var existing = window.adq;
  var queued = (existing && Array.isArray(existing.cmd)) ? existing.cmd.slice() :
               (existing && existing.cmd && typeof existing.cmd.length === "number") ?
               Array.prototype.slice.call(existing.cmd) : [];

  function run(fn) {
    if (typeof fn !== "function") return;
    try { fn(); } catch (e) {}
  }

  var cmd = [];
  cmd.push = function () {
    for (var i = 0; i < arguments.length; i++) run(arguments[i]);
    return cmd.length;
  };

  window.adq = {
    loaded: true,
    cmd: cmd,
    display: function () {}
  };

  for (var i = 0; i < queued.length; i++) run(queued[i]);
})();
