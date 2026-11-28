// LOCAL capture only: force preserveDrawingBuffer so screenshots after a manual render are reliable.
(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, attrs) { if (/webgl/.test(type)) attrs = { ...(attrs || {}), preserveDrawingBuffer: true }; return g.call(this, type, attrs); }; })();
