// Local portfolio server: serves the site and lets admin.html save changes automatically.
// Run: node server.js   then open http://localhost:3000/admin.html
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = __dirname, PORT = process.env.PORT || 3000;
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".mp4": "video/mp4", ".webm": "video/webm", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8" };
const WRITABLE = /^((videos|logos|images|images\/posters|images\/uploads)\/[^\/\\]+|js\/config(\.backup)?\.js)$/;

function send(res, code, text) { res.writeHead(code, { "Content-Type": "text/plain; charset=utf-8" }); res.end(text); }

http.createServer(function (req, res) {
  try {
    var host = (req.headers.host || "").split(":")[0];
    if (host !== "localhost" && host !== "127.0.0.1") return send(res, 403, "Forbidden");
    var u = new URL(req.url, "http://localhost");
    if (u.pathname === "/api/ping") return send(res, 200, "ok");
    if (u.pathname === "/api/file") {
      var rel = u.searchParams.get("path") || "", full = path.join(ROOT, rel);
      if (req.headers["x-admin"] !== "1" || rel.includes("..") || !WRITABLE.test(rel)) return send(res, 403, "Not allowed");
      if (req.method === "PUT") {
        fs.mkdirSync(path.dirname(full), { recursive: true });
        var tmp = full + ".part", ws = fs.createWriteStream(tmp);
        req.pipe(ws);
        ws.on("finish", function () { fs.renameSync(tmp, full); send(res, 200, "saved"); });
        ws.on("error", function (e) { send(res, 500, e.message); });
        return;
      }
      if (req.method === "DELETE") { fs.unlink(full, function () { send(res, 200, "deleted"); }); return; }
      return send(res, 405, "Method not allowed");
    }
    if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "Method not allowed");
    var p = decodeURIComponent(u.pathname), file = path.join(ROOT, p);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return send(res, 403, "Forbidden");
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file)) return send(res, 404, "Not found");
    var size = fs.statSync(file).size, head = { "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-store", "Accept-Ranges": "bytes" };
    var m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || "");
    if (m) {
      var a = m[1] === "" ? size - Number(m[2]) : Number(m[1]), b = m[1] !== "" && m[2] !== "" ? Number(m[2]) : size - 1;
      if (a > b || a >= size) { res.writeHead(416, { "Content-Range": "bytes */" + size }); return res.end(); }
      head["Content-Range"] = "bytes " + a + "-" + b + "/" + size; head["Content-Length"] = b - a + 1;
      res.writeHead(206, head); return fs.createReadStream(file, { start: a, end: b }).pipe(res);
    }
    head["Content-Length"] = size; res.writeHead(200, head);
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(file).pipe(res);
  } catch (e) { send(res, 500, e.message); }
}).listen(PORT, "127.0.0.1", function () {
  console.log("Portfolio:  http://localhost:" + PORT + "/");
  console.log("Admin:      http://localhost:" + PORT + "/admin.html");
  console.log("Keep this window open while you edit. Press Ctrl+C to stop.");
});
