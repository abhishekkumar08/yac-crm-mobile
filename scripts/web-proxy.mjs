import http from "node:http";

const PORT = Number(process.env.PROXY_PORT ?? 8090);
const API = new URL(process.env.API_TARGET ?? "http://127.0.0.1:4400");
const WEB = new URL(process.env.WEB_TARGET ?? "http://127.0.0.1:8081");

http.createServer((req, res) => {
  const target = req.url.startsWith("/api") ? API : WEB;
  const upstream = http.request({ host: target.hostname, port: target.port, path: req.url, method: req.method, headers: { ...req.headers, host: target.host } }, (up) => {
    res.writeHead(up.statusCode, up.headers);
    up.pipe(res);
  });
  upstream.on("error", (err) => {
    res.writeHead(502, { "content-type": "text/plain" });
    res.end(`Upstream ${target.host} unavailable: ${err.message}`);
  });
  req.pipe(upstream);
}).listen(PORT, "127.0.0.1", () => process.stdout.write(`web proxy on http://127.0.0.1:${PORT} → api ${API.host}, web ${WEB.host}\n`));
