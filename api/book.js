module.exports = async (req, res) => {
  const id = String(req.query.id || "");
  if (!/^\d{1,6}$/.test(id)) return res.status(400).send("Bad book");
  try {
    const base = "https://www.gutenberg.org/cache/epub/" + id + "/";
    const r = await fetch(base + "pg" + id + "-images.html");
    if (!r.ok) return res.status(404).send("Not found");
    let h = await r.text();
    h = h.replace(/<script[\s\S]*?<\/script>/gi, "");
    h = h.replace(/(<img[^>]+src=")(?!https?:|data:)/gi, "$1" + base);
    if (Buffer.byteLength(h) > 4300000) return res.status(413).send("Too big");
    res.setHeader("Cache-Control", "s-maxage=604800, stale-while-revalidate");
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.send(h);
  } catch (e) {
    console.error("book:", e);
    res.status(500).send("Error");
  }
};
