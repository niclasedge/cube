// Local development only. All application files are in dist/.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "dist");
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png"
};
function serve(req, res) {
  const request = req.url.split("?")[0];
  const file = request === "/" ? "index.html" : request.slice(1);
  const type = types[path.extname(file)];
  if (!type || !/^[a-zA-Z0-9._-]+$/.test(file)) {
    res.writeHead(404).end();
    return;
  }
  fs.readFile(path.join(root, file), (err, body) => {
    if (err) return res.writeHead(404).end();
    res.writeHead(200, {"Content-Type": type, "Cache-Control":"no-store"});
    res.end(body);
  });
}
if (require.main === module) {
  const server = http.createServer(serve);
  server.listen(Number(process.env.PORT || 8080), "127.0.0.1", () => {
    console.log("CubeCoach läuft auf http://127.0.0.1:" + server.address().port);
  });
}
module.exports = serve;
